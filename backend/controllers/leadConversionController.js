const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const { createDeal } = require('../services/dealService');

// An error the global error handler understands
const fail = (statusCode, message) => Object.assign(new Error(message), { statusCode });

// Reuse the owner's company with the same name, or create it
const findOrCreateCompany = async (lead, session) => {
    const exactName = lead.companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await Company.findOne({
        owner: lead.owner,
        isArchived: false,
        name: new RegExp(`^${exactName}$`, 'i')
    }).session(session);
    if (existing) return existing;

    const [company] = await Company.create(
        [{ name: lead.companyName, owner: lead.owner }],
        { session }
    );
    return company;
};

// Reuse a contact with the same email or phone, or create one
const findOrCreateContact = async (lead, company, session) => {
    const findBy = (field) => lead[field]
        ? Contact.find({ owner: lead.owner, isArchived: false, [field]: lead[field] }).session(session)
        : [];

    // One at a time: a transaction session cannot run queries in parallel
    const byEmail = await findBy('email');
    const byPhone = await findBy('phone');
    const matchesBoth = byEmail.filter((e) => byPhone.some((p) => p.id === e.id));

    // Email and phone point to different people: let the user decide
    if (byEmail.length && byPhone.length && !matchesBoth.length) {
        throw fail(409, 'Email and phone match different contacts');
    }

    const matches = matchesBoth.length ? matchesBoth : [...byEmail, ...byPhone];

    const sameCompany = matches.find((c) => String(c.company) === String(company._id));
    if (sameCompany) return sameCompany;

    const noCompany = matches.find((c) => !c.company);
    if (noCompany) {
        noCompany.company = company._id;
        await noCompany.save({ session });
        return noCompany;
    }

    if (matches.length) throw fail(409, 'This contact belongs to another company');

    const [contact] = await Contact.create(
        [{ name: lead.name, email: lead.email, phone: lead.phone, company: company._id, owner: lead.owner }],
        { session }
    );
    return contact;
};

exports.convertLead = async (req, res) => {
    const { title, value, expectedCloseDate } = req.body || {};
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'Lead not found');

    let result;

    // Everything inside succeeds together or is rolled back together
    await mongoose.connection.transaction(async (session) => {
        const lead = await Lead.findOne({
            _id: req.params.id,
            isArchived: false,
            ...(req.user.role === 'manager' ? {} : { owner: req.user.userId })
        }).session(session);

        if (!lead) throw fail(404, 'Lead not found');
        if (lead.status === 'Converted' || lead.deal) throw fail(409, 'Lead is already converted');
        if (lead.status !== 'Qualified') throw fail(400, 'Only Qualified leads can be converted');
        if (!lead.companyName) throw fail(400, 'Add a company name to the lead before converting');

        const company = await findOrCreateCompany(lead, session);
        const contact = await findOrCreateContact(lead, company, session);

        const deal = await createDeal(
            {
                title,
                value,
                expectedCloseDate,
                leadId: lead._id,
                companyId: company._id,
                contactIds: [contact._id],
                primaryContactId: contact._id
            },
            req.user,
            session
        );

        lead.set({
            status: 'Converted',
            deal: deal._id,
            company: company._id,
            contact: contact._id,
            convertedAt: new Date()
        });
        await lead.save({ session });

        result = { lead, deal };
    });

    res.status(201).json({ success: true, message: 'Lead converted', data: result });
};
const mongoose = require('mongoose');
const Contact = require('../models/Contact');
const Company = require('../models/Company');

const FIELDS = ['name', 'email', 'phone', 'jobTitle', 'company'];

const pick = (body = {}) =>
    Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

const access = (req) => ({
    isArchived: false,
    ...(req.user.role === 'manager' ? {} : { owner: req.user.userId })
});

const send = (res, status, message, data, extra = {}) =>
    res.status(status).json({ success: status < 400, message, data, ...extra });

const findContact = (req) =>
    mongoose.isValidObjectId(req.params.id)
        ? Contact.findOne({ _id: req.params.id, ...access(req) })
        : null;

// Is this user allowed to link this company?
const badCompany = async (req, data) => {
    if (data.company === '') data.company = null;
    if (!data.company) return false;
    if (!mongoose.isValidObjectId(data.company)) return true;
    return !(await Company.exists({ _id: data.company, ...access(req) }));
};

// Other contacts with the same email or phone
const findDuplicates = (req, contact) => {
    const matches = ['email', 'phone']
        .filter((f) => contact[f])
        .map((f) => ({ [f]: contact[f] }));
    if (!matches.length) return [];
    return Contact.find({ ...access(req), _id: { $ne: contact._id }, $or: matches })
        .select('name email phone');
};

exports.createContact = async (req, res) => {
    const data = pick(req.body);
    if (await badCompany(req, data)) return send(res, 400, 'Company not found or not allowed');
    const contact = await Contact.create({ ...data, owner: req.user.userId });
    const duplicates = await findDuplicates(req, contact);
    send(res, 201, 'Contact created', contact, { duplicates });
};

exports.getContacts = async (req, res) => {
    const contacts = await Contact.find(access(req)).sort({ createdAt: -1 });
    send(res, 200, 'Contacts fetched', contacts);
};

exports.getContact = async (req, res) => {
    const contact = await findContact(req);
    if (!contact) return send(res, 404, 'Contact not found');
    send(res, 200, 'Contact fetched', contact);
};

exports.updateContact = async (req, res) => {
    const contact = await findContact(req);
    if (!contact) return send(res, 404, 'Contact not found');
    const data = pick(req.body);
    if (String(data.company) === String(contact.company)) delete data.company; // NEW
    if (await badCompany(req, data)) return send(res, 400, 'Company not found or not allowed');
    contact.set(data);
    await contact.save();
    const duplicates = await findDuplicates(req, contact);
    send(res, 200, 'Contact updated', contact, { duplicates });
};

exports.archiveContact = async (req, res) => {
    const contact = await findContact(req);
    if (!contact) return send(res, 404, 'Contact not found');
    contact.isArchived = true;
    await contact.save();
    send(res, 200, 'Contact archived', contact);
};
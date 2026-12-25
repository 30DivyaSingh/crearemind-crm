const mongoose = require('mongoose');
const Lead = require('../models/Lead');

const FIELDS = ['name', 'email', 'phone', 'companyName', 'source', 'status', 'notes'];

const pick = (body = {}) =>
    Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

const access = (req) => ({
    isArchived: false,
    ...(req.user.role === 'manager' ? {} : { owner: req.user.userId })
});

const send = (res, status, message, data, extra = {}) =>
    res.status(status).json({ success: status < 400, message, data, ...extra });

const findLead = (req) =>
    mongoose.isValidObjectId(req.params.id)
        ? Lead.findOne({ _id: req.params.id, ...access(req) })
        : null;

const findDuplicates = (req, lead) => {
    const matches = ['email', 'phone']
        .filter((f) => lead[f])
        .map((f) => ({ [f]: lead[f] }));
    if (!matches.length) return [];
    return Lead.find({ ...access(req), _id: { $ne: lead._id }, $or: matches })
        .select('name email phone status');
};

exports.createLead = async (req, res) => {
    const data = pick(req.body);
    if (data.status === 'Converted') return send(res, 400, 'Use conversion to mark a lead Converted');
    const lead = await Lead.create({ ...data, owner: req.user.userId });
    const duplicates = await findDuplicates(req, lead);
    send(res, 201, 'Lead created', lead, { duplicates });
};

exports.getLeads = async (req, res) => {
    const filter = access(req);
    const { q, status } = req.query;
    if (status) {
        if (!Lead.schema.path('status').enumValues.includes(status)) {
            return send(res, 400, 'Invalid status');
        }
        filter.status = status;
    }
    if (q) {
        // Treat the search text as plain text, not a pattern
        const text = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(text, 'i');
        filter.$or = ['name', 'email', 'phone', 'companyName'].map((f) => ({ [f]: regex }));
    }
    const leads = await Lead.find(filter).sort({ createdAt: -1 });
    send(res, 200, 'Leads fetched', leads);
};

exports.getLead = async (req, res) => {
    const lead = await findLead(req);
    if (!lead) return send(res, 404, 'Lead not found');
    send(res, 200, 'Lead fetched', lead);
};

exports.updateLead = async (req, res) => {
    const lead = await findLead(req);
    if (!lead) return send(res, 404, 'Lead not found');
    const data = pick(req.body);
    if (data.status !== undefined && (lead.status === 'Converted') !== (data.status === 'Converted')) {
        return send(res, 400, 'Converted status can only be set by conversion');
    }
    lead.set(data);
    await lead.save();
    const duplicates = await findDuplicates(req, lead);
    send(res, 200, 'Lead updated', lead, { duplicates });
};

exports.archiveLead = async (req, res) => {
    const lead = await findLead(req);
    if (!lead) return send(res, 404, 'Lead not found');
    lead.isArchived = true;
    await lead.save();
    send(res, 200, 'Lead archived', lead);
};
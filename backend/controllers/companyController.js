const mongoose = require('mongoose');
const Company = require('../models/Company');

const FIELDS = ['name', 'industry', 'website', 'email', 'phone', 'address'];

// Accept only these fields, so nobody can set "owner" themselves
const pick = (body = {}) =>
    Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Managers see everything; sales reps see only their own
const access = (req) => ({
    isArchived: false,
    ...(req.user.role === 'manager' ? {} : { owner: req.user.userId })
});

const findCompany = (req) =>
    mongoose.isValidObjectId(req.params.id)
        ? Company.findOne({ _id: req.params.id, ...access(req) })
        : null;

const send = (res, status, message, data) =>
    res.status(status).json({ success: status < 400, message, data });

exports.createCompany = async (req, res) => {
    const company = await Company.create({ ...pick(req.body), owner: req.user.userId });
    send(res, 201, 'Company created', company);
};

exports.getCompanies = async (req, res) => {
    const companies = await Company.find(access(req)).sort({ createdAt: -1 });
    send(res, 200, 'Companies fetched', companies);
};

exports.getCompany = async (req, res) => {
    const company = await findCompany(req);
    if (!company) return send(res, 404, 'Company not found');
    send(res, 200, 'Company fetched', company);
};

exports.updateCompany = async (req, res) => {
    const company = await findCompany(req);
    if (!company) return send(res, 404, 'Company not found');
    company.set(pick(req.body));
    await company.save();
    send(res, 200, 'Company updated', company);
};

exports.archiveCompany = async (req, res) => {
    const company = await findCompany(req);
    if (!company) return send(res, 404, 'Company not found');
    company.isArchived = true;
    await company.save();
    send(res, 200, 'Company archived', company);
};
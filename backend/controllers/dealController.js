const mongoose = require("mongoose");
const Deal = require("../models/Deal");
const { createDeal, updateDeal, changeStage } = require("../services/dealService");

// Accept only these fields. owner, stage and leadId cannot be set here
const FIELDS = ["title", "value", "companyId", "contactIds",
  "primaryContactId", "expectedCloseDate"];

const pick = (body = {}) =>
  Object.fromEntries(
    FIELDS.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]])
  );

// Archived deals are hidden. Managers see all deals; sales reps only their own
const access = (req) => ({
  isArchived: { $ne: true },
  ...(req.user.role === "manager" ? {} : { owner: req.user.userId })
});

// One deal this user is allowed to use, or null for a bad id
const findDeal = (req) =>
  mongoose.isValidObjectId(req.params.id)
    ? Deal.findOne({ _id: req.params.id, ...access(req) })
    : null;

const send = (res, status, message, data) =>
  res.status(status).json({ success: status < 400, message, data });

exports.addDeal = async (req, res) => {
  const deal = await createDeal(pick(req.body), req.user);
  send(res, 201, "Deal created", deal);
};

exports.getDeals = async (req, res) => {
  const deals = await Deal.find(access(req))
    .populate("companyId", "name")
    .populate("primaryContactId", "name email phone")
    .sort({ createdAt: -1 });
  send(res, 200, "Deals fetched", deals);
};

exports.getDeal = async (req, res) => {
  const query = findDeal(req);
  const deal = query && await query
    .populate("companyId", "name")
    .populate("contactIds", "name email phone")
    .populate("primaryContactId", "name email phone");
  if (!deal) return send(res, 404, "Deal not found");
  send(res, 200, "Deal fetched", deal);
};

exports.editDeal = async (req, res) => {
  const deal = await findDeal(req);
  if (!deal) return send(res, 404, "Deal not found");
  await updateDeal(deal, req.body);
  send(res, 200, "Deal updated", deal);
};

// "Delete" only archives: the deal is hidden but stays in the database
exports.archiveDeal = async (req, res) => {
  const deal = await findDeal(req);
  if (!deal) return send(res, 404, "Deal not found");
  deal.isArchived = true;
  await deal.save();
  send(res, 200, "Deal archived", deal);
};

exports.moveStage = async (req, res) => {
  const deal = await findDeal(req);
  if (!deal) return send(res, 404, "Deal not found");
  const updated = await changeStage(deal, req.body, req.user);
  send(res, 200, "Deal stage updated", updated);
};

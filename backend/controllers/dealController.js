const mongoose = require("mongoose");
const Deal = require("../models/Deal");
const { createDeal } = require("../services/dealService");

// Accept only these fields. owner, stage and leadId cannot be set here
const FIELDS = ["title", "value", "companyId", "contactIds",
  "primaryContactId", "expectedCloseDate"];

const pick = (body = {}) =>
  Object.fromEntries(
    FIELDS.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]])
  );

// Managers see all deals; sales reps see only their own
const access = (req) =>
  req.user.role === "manager" ? {} : { owner: req.user.userId };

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
  const deal = mongoose.isValidObjectId(req.params.id)
    ? await Deal.findOne({ _id: req.params.id, ...access(req) })
        .populate("companyId", "name")
        .populate("contactIds", "name email phone").populate("primaryContactId", "name email phone")
    : null;
  if (!deal) return send(res, 404, "Deal not found");
  send(res, 200, "Deal fetched", deal);
};
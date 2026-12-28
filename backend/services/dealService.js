const mongoose = require("mongoose");
const Deal = require("../models/Deal");

// Create an error that the global error handler understands
const fail = (statusCode, message) =>
  Object.assign(new Error(message), { statusCode });

const isId = (id) => mongoose.isValidObjectId(id);

// Accepts a Date or a real calendar date like "2027-01-31"
const isDate = (value) => {
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return false;
  const day = value.slice(0, 10);
  const parsed = new Date(day);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(day);
};

const buildDeal = async (data, user, session = null) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw fail(400, "Deal data is required");
  }

  const { title, value, companyId, contactIds, primaryContactId, leadId,
    expectedCloseDate } = data;

  // 1. Check the input
  if (typeof title !== "string" || !title.trim()) {
    throw fail(400, "Title is required");
  }
  if (!Number.isFinite(value) || value < 0) {
    throw fail(400, "Value must be a number, 0 or more");
  }
  if (!isId(companyId)) throw fail(400, "A valid company is required");
  if (!Array.isArray(contactIds) || !contactIds.length || !contactIds.every(isId)) {
    throw fail(400, "At least one valid contact is required");
  }
  const uniqueIds = [...new Set(contactIds.map(String))];
  if (!uniqueIds.includes(String(primaryContactId))) {
    throw fail(400, "Primary contact must be one of the deal contacts");
  }

  if (expectedCloseDate && !isDate(expectedCloseDate)) {
    throw fail(400, "Expected close date is invalid");
  }

  // 2. Find the company. Its owner becomes the deal owner
  const company = await mongoose.model("Company").findById(companyId).session(session);
  if (!company || company.isArchived) throw fail(404, "Company not found");

  const owner = company.owner;
  const isManager = user.role === "manager";

  if (!isManager && String(owner) !== String(user.userId)) {
    throw fail(403, "You are not allowed to use this company");
  }

  // Extra checks when the deal comes from a lead
  if (leadId) {
    if (!isId(leadId)) throw fail(400, "Invalid lead ID");
    const lead = await mongoose.model("Lead").findById(leadId).session(session);
    if (!lead || lead.isArchived) throw fail(404, "Lead not found");
    if (!isManager && String(lead.owner) !== String(user.userId)) {
      throw fail(403, "You are not allowed to convert this lead");
    }
    if (String(lead.owner) !== String(owner)) {
      throw fail(400, "Lead and company must have the same owner");
    }
  }

  // 3. Check the contacts: same owner and same company
  const contacts = await mongoose.model("Contact")
    .find({ _id: { $in: uniqueIds }, isArchived: { $ne: true } })
    .session(session);
  if (contacts.length !== uniqueIds.length) throw fail(404, "Contact not found");

  if (contacts.some((contact) => String(contact.owner) !== String(owner))) {
    throw fail(400, "Contacts must have the same owner as the company");
  }
  if (contacts.some((contact) => String(contact.company) !== String(companyId))) {
    throw fail(400, "Every contact must belong to the selected company");
  }

  // 4. Save the deal
  const deal = new Deal({
    title,
    value,
    companyId,
    contactIds: uniqueIds,
    primaryContactId,
    leadId: leadId || undefined,
    expectedCloseDate: expectedCloseDate || undefined,
    owner,
    stage: "New",
    stageHistory: [{ to: "New", changedBy: user.userId }]
  });

  try {
    await deal.save({ session });
  } catch (error) {
    if (error.code === 11000) throw fail(409, "A deal already exists for this lead");
    if (error.name === "ValidationError") throw fail(400, error.message);
    throw error;
  }

  return deal;
};

const createDeal = async (data, user, session = null) => {
  try {
    return await buildDeal(data, user, session);
  } catch (error) {
    if (error.name === "CastError") throw fail(400, "Invalid value for " + error.path);
    throw error;
  }
};

module.exports = { createDeal };
const mongoose = require("mongoose");
const Deal = require("../models/Deal");

// Create an error that the global error handler understands
const fail = (statusCode, message) =>
  Object.assign(new Error(message), { statusCode });

const isId = (id) => mongoose.isValidObjectId(id);

const createDeal = async (data, user, session = null) => {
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

  // 2. Decide the owner (never taken from the frontend)
  let owner = user.userId;

  if (leadId) {
    if (!isId(leadId)) throw fail(400, "Invalid lead ID");
    const lead = await mongoose.model("Lead").findById(leadId).session(session);
    if (!lead || lead.isArchived) throw fail(404, "Lead not found");
    if (user.role !== "manager" && String(lead.owner) !== String(user.userId)) {
      throw fail(403, "You are not allowed to convert this lead");
    }
    owner = lead.owner;
  }

  // 3. Check that the linked records exist and belong to the owner
  const company = await mongoose.model("Company").findById(companyId).session(session);
  if (!company || company.isArchived) throw fail(404, "Company not found");

  const contacts = await mongoose.model("Contact")
    .find({ _id: { $in: uniqueIds }, isArchived: { $ne: true } })
    .session(session);
  if (contacts.length !== uniqueIds.length) throw fail(404, "Contact not found");

  if ([company, ...contacts].some((record) => String(record.owner) !== String(owner))) {
    throw fail(400, "Company and contacts must belong to the deal owner");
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

module.exports = { createDeal };
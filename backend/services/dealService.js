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

// ---------- Edit a deal ----------
// Only these fields can change. Owner, company, lead and stage cannot
const EDITABLE = ["title", "value", "contactIds", "primaryContactId",
  "expectedCloseDate"];

const CLOSED = ["Won", "Lost"];

const applyChanges = async (deal, data) => {
  if (CLOSED.includes(deal.stage)) throw fail(400, "Closed deals cannot be edited");
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw fail(400, "Deal data is required");
  }
  const has = (field) => data[field] !== undefined;
  if (has("companyId") && String(data.companyId) !== String(deal.companyId)) {
    throw fail(400, "Company cannot be changed");
  }
  if (!EDITABLE.some(has)) throw fail(400, "Nothing to update");

  // 1. Check only the fields that were sent
  if (has("title")) {
    if (typeof data.title !== "string" || !data.title.trim()) {
      throw fail(400, "Title is required");
    }
    deal.title = data.title;
  }
  if (has("value")) {
    if (!Number.isFinite(data.value) || data.value < 0) {
      throw fail(400, "Value must be a number, 0 or more");
    }
    deal.value = data.value;
  }
  if (has("expectedCloseDate")) {
    // null or "" removes the date
    const date = data.expectedCloseDate;
    if (date && !isDate(date)) throw fail(400, "Expected close date is invalid");
    deal.expectedCloseDate = date || undefined;
  }

  // 2. Contacts: same owner and same company as the deal
  if (has("contactIds") || has("primaryContactId")) {
    const ids = has("contactIds") ? data.contactIds : deal.contactIds;
    if (!Array.isArray(ids) || !ids.length || !ids.every(isId)) {
      throw fail(400, "At least one valid contact is required");
    }
    const uniqueIds = [...new Set(ids.map(String))];
    const primary = has("primaryContactId") ? data.primaryContactId : deal.primaryContactId;
    if (!uniqueIds.includes(String(primary))) {
      throw fail(400, "Primary contact must be one of the deal contacts");
    }

    if (has("contactIds")) {
      const contacts = await mongoose.model("Contact")
        .find({ _id: { $in: uniqueIds }, isArchived: { $ne: true } });
      if (contacts.length !== uniqueIds.length) throw fail(404, "Contact not found");
      if (contacts.some((c) => String(c.owner) !== String(deal.owner))) {
        throw fail(400, "Contacts must have the same owner as the deal");
      }
      if (contacts.some((c) => String(c.company) !== String(deal.companyId))) {
        throw fail(400, "Every contact must belong to the deal's company");
      }
      deal.contactIds = uniqueIds;
    }
    deal.primaryContactId = primary;
  }

  await deal.save();
  return deal;
};

const updateDeal = async (deal, data) => {
  try {
    return await applyChanges(deal, data);
  } catch (error) {
    if (error.name === "CastError") throw fail(400, "Invalid value for " + error.path);
    if (error.name === "ValidationError") throw fail(400, error.message);
    throw error;
  }
};

module.exports.updateDeal = updateDeal;

// ---------- Change the stage ----------
const OPEN = ["New", "Qualified", "Proposal", "Negotiation"];

// Open stages move one step forward or back. Won only after Negotiation
const canMove = (from, to) => {
  if (to === "Lost") return true;
  if (to === "Won") return from === "Negotiation";
  return Math.abs(OPEN.indexOf(to) - OPEN.indexOf(from)) === 1;
};

const changeStage = async (deal, data, user) => {
  const to = data?.stage;
  const from = deal.stage;

  if (![...OPEN, ...CLOSED].includes(to)) throw fail(400, "Invalid stage");
  if (CLOSED.includes(from)) throw fail(400, "Closed deals cannot change stage");
  if (to === from) throw fail(400, "Deal is already in this stage");
  if (!canMove(from, to)) {
    throw fail(400, "Cannot move a deal from " + from + " to " + to);
  }

  const changes = { stage: to };
  if (to === "Lost") {
    const reason = typeof data.lostReason === "string" ? data.lostReason.trim() : "";
    if (!reason) throw fail(400, "Lost reason is required");
    if (reason.length > 500) throw fail(400, "Lost reason is too long");
    changes.lostReason = reason;
  }
  if (CLOSED.includes(to)) changes.closedAt = new Date();

  // One database operation, so stage and history are saved together.
  // It only matches if nobody changed the stage in the meantime
  const updated = await mongoose.model("Deal").findOneAndUpdate(
    { _id: deal._id, stage: from, isArchived: { $ne: true } },
    {
      $set: changes,
      $push: { stageHistory: { from, to, changedBy: user.userId, changedAt: new Date() } }
    },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) throw fail(409, "The deal was just changed. Please try again");
  return updated;
};

module.exports.changeStage = changeStage;

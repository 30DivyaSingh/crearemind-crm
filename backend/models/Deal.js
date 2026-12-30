const mongoose = require("mongoose");

const { Schema } = mongoose;

const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];

// One entry is saved every time the stage changes
const stageHistorySchema = new Schema(
  {
    from: { type: String, enum: STAGES },
    to: { type: String, enum: STAGES, required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    changedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const dealSchema = new Schema(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },
    value: {
      type: Number,
      required: [true, "Value is required"],
      min: [0, "Value must be 0 or more"]
    },
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true },
    contactIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Contact" }],
      required: true,
      validate: {
        validator: (ids) => ids.length > 0,
        message: "At least one contact is required"
      }
    },
    primaryContactId: {
      type: Schema.Types.ObjectId,
      ref: "Contact",
      required: true,
      validate: {
        validator: function (id) {
          return this.contactIds.some((contactId) => contactId.equals(id));
        },
        message: "Primary contact must be one of the deal contacts"
      }
    },
    leadId: { type: Schema.Types.ObjectId, ref: "Lead" },
    stage: { type: String, enum: STAGES, default: "New" },
    stageHistory: [stageHistorySchema],
    expectedCloseDate: { type: Date },
    isArchived: { type: Boolean, default: false },
    closedAt: { type: Date },
    lostReason: { type: String, trim: true, maxlength: 500 },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

// One lead can have only one deal
dealSchema.index(
  { leadId: 1 },
  { unique: true, partialFilterExpression: { leadId: { $type: "objectId" } } }
);

const Deal = mongoose.model("Deal", dealSchema);

module.exports = Deal;
module.exports.STAGES = STAGES;
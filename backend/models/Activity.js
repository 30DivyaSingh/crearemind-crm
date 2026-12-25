const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    // Type of activity
    type: {
      type: String,
      enum: ["call", "meeting", "email", "note"],
      required: true
    },

    // Activity title
    title: {
      type: String,
      required: true,
      trim: true
    },

    // Activity details
    description: {
      type: String,
      trim: true,
      default: ""
    },

    // User who created this activity
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Date and time when activity happened
    activityDate: {
      type: Date,
      required: true,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Index for chronological timeline
activitySchema.index({ activityDate: -1 });

// Index for finding activities created by a user
activitySchema.index({ createdBy: 1 });

const Activity = mongoose.model("Activity", activitySchema);

module.exports = Activity;

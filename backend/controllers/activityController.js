
const mongoose = require("mongoose");

const Activity = require("../models/Activity");
const Lead = require("../models/Lead");
const Contact = require("../models/Contact");
const Company = require("../models/Company");
const Deal = require("../models/Deal");

const LINK_FIELDS = [
  "relatedLead",
  "relatedContact",
  "relatedCompany",
  "relatedDeal"
];

const ALLOWED_TYPES = ["call", "meeting", "email", "note"];

// Validate that the request body is a valid plain object.
const isValidRequestBody = (body) => {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body) &&
    Object.getPrototypeOf(body) === Object.prototype
  );
};

// Validate activity date: must be a non-empty valid date string.
const isValidActivityDate = (value) => {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    Number.isFinite(new Date(value).getTime())
  );
};

// Validate access to a Lead, Contact or Company.
const validateRelatedRecord = async (Model, recordId, user) => {
  if (!mongoose.Types.ObjectId.isValid(recordId)) {
    return {
      valid: false,
      statusCode: 400,
      message: "Invalid linked record ID."
    };
  }

  const record = await Model.findById(recordId);

  if (!record || record.isArchived) {
    return {
      valid: false,
      statusCode: 404,
      message: "Linked CRM record not found or archived."
    };
  }

  const isOwner =
    record.owner?.toString() === user.userId.toString();
  const isManager = user.role === "manager";

  if (!isOwner && !isManager) {
    return {
      valid: false,
      statusCode: 403,
      message: "You are not authorized to link this CRM record."
    };
  }

  return { valid: true, record };
};

// Validate access to an active Deal.
const validateRelatedDeal = async (dealId, user) => {
  if (!mongoose.Types.ObjectId.isValid(dealId)) {
    return {
      valid: false,
      statusCode: 400,
      message: "Invalid linked Deal ID."
    };
  }

  const deal = await Deal.findOne({
    _id: dealId,
    isArchived: { $ne: true }
  });

  if (!deal) {
    return {
      valid: false,
      statusCode: 404,
      message: "Linked Deal not found or archived."
    };
  }

  const isOwner =
    deal.owner?.toString() === user.userId.toString();
  const isManager = user.role === "manager";

  if (!isOwner && !isManager) {
    return {
      valid: false,
      statusCode: 403,
      message: "You are not authorized to link this Deal."
    };
  }

  return { valid: true, record: deal };
};

// Validate one linked CRM record according to its type.
const validateActivityLink = async (field, recordId, user) => {
  switch (field) {
    case "relatedLead":
      return validateRelatedRecord(Lead, recordId, user);

    case "relatedContact":
      return validateRelatedRecord(Contact, recordId, user);

    case "relatedCompany":
      return validateRelatedRecord(Company, recordId, user);

    case "relatedDeal":
      return validateRelatedDeal(recordId, user);

    default:
      return {
        valid: false,
        statusCode: 400,
        message: "Invalid linked CRM record type."
      };
  }
};

// @desc    Create a new activity
// @route   POST /api/activities
// @access  Private
const createActivity = async (req, res) => {
  try {
    // Validate request body.
    if (!isValidRequestBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a valid object."
      });
    }

    const {
      type,
      title,
      description,
      activityDate
    } = req.body;

    const links = Object.fromEntries(
      LINK_FIELDS.map((field) => [
        field,
        req.body[field] || null
      ])
    );

    if (
      typeof type !== "string" ||
      !ALLOWED_TYPES.includes(type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Activity type must be call, meeting, email or note."
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Activity title cannot be empty."
      });
    }

    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a text value."
      });
    }

    if (
      activityDate !== undefined &&
      !isValidActivityDate(activityDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid, non-empty activity date string."
      });
    }

    // An activity can be linked to only one CRM record.
    const linkedRecords = Object.values(links).filter(Boolean);

    if (linkedRecords.length > 1) {
      return res.status(400).json({
        success: false,
        message: "An activity can be linked to only one CRM record."
      });
    }

    // Validate the selected linked record.
    for (const field of LINK_FIELDS) {
      if (links[field]) {
        const result = await validateActivityLink(
          field,
          links[field],
          req.user
        );

        if (!result.valid) {
          return res.status(result.statusCode).json({
            success: false,
            message: result.message
          });
        }
      }
    }

    const activity = await Activity.create({
      ...links,
      type,
      title: title.trim(),
      description: description ? description.trim() : "",
      createdBy: req.user.userId,
      activityDate: activityDate || Date.now()
    });

    return res.status(201).json({
      success: true,
      message: "Activity created successfully.",
      activity
    });
  } catch (error) {
    console.error("Create activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating activity."
    });
  }
};

// @desc    Get activities visible to the logged-in user
// @route   GET /api/activities
// @access  Private
const getActivities = async (req, res) => {
  try {
    let filter = {};

    // Get all active Deals.
    // Missing isArchived fields are treated as active.
    const activeDeals = await Deal.find({
      isArchived: { $ne: true }
    }).select("_id");

    const activeDealIds = activeDeals.map(
      (deal) => deal._id
    );

    // Managers can view all activities, subject to archived Deal filtering.
    if (req.user.role !== "manager") {
      const userId = req.user.userId;

      const [leads, contacts, companies, deals] = await Promise.all([
        Lead.find({ owner: userId, isArchived: false }).select("_id"),
        Contact.find({ owner: userId, isArchived: false }).select("_id"),
        Company.find({ owner: userId, isArchived: false }).select("_id"),
        Deal.find({
          owner: userId,
          isArchived: { $ne: true }
        }).select("_id")
      ]);

      filter = {
        $or: [
          { createdBy: userId },
          {
            relatedLead: {
              $in: leads.map((record) => record._id)
            }
          },
          {
            relatedContact: {
              $in: contacts.map((record) => record._id)
            }
          },
          {
            relatedCompany: {
              $in: companies.map((record) => record._id)
            }
          },
          {
            relatedDeal: {
              $in: deals.map((record) => record._id)
            }
          }
        ]
      };
    }

    // Exclude activities linked to archived or missing Deals.
    // Keep activities that are not linked to any Deal.
    filter.$and = [
      {
        $or: [
          { relatedDeal: null },
          {
            relatedDeal: {
              $in: activeDealIds
            }
          }
        ]
      }
    ];

    const activities = await Activity.find(filter)
      .populate("createdBy", "name email")
      .populate("relatedLead", "name email companyName")
      .populate("relatedContact", "name email phone")
      .populate("relatedCompany", "name industry")
      .populate("relatedDeal", "title value stage expectedCloseDate")
      .sort({ activityDate: -1 });

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities
    });
  } catch (error) {
    console.error("Get activities error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching activities."
    });
  }
};

// @desc    Update an existing activity
// @route   PUT /api/activities/:id
// @access  Private
const updateActivity = async (req, res) => {
  try {
    // Validate request body.
    if (!isValidRequestBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a valid object."
      });
    }

    // Reject empty update requests.
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required to update an activity."
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID."
      });
    }

    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found."
      });
    }

    // Only the creator or a manager can update an activity.
    const isManager = req.user.role === "manager";
    const isCreator =
      activity.createdBy.toString() === req.user.userId.toString();

    if (!isManager && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this activity."
      });
    }

    const {
      type,
      title,
      description,
      activityDate
    } = req.body;

    // Validate activity type.
    if (
      type !== undefined &&
      (typeof type !== "string" || !ALLOWED_TYPES.includes(type))
    ) {
      return res.status(400).json({
        success: false,
        message: "Activity type must be call, meeting, email or note."
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Activity title cannot be empty."
      });
    }

    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a text value."
      });
    }

    // Validate date only when a new date is supplied.
    if (
      activityDate !== undefined &&
      !isValidActivityDate(activityDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid, non-empty activity date string."
      });
    }

    // Preserve existing links unless explicitly changed.
    const updatedLinks = {};

    for (const field of LINK_FIELDS) {
      updatedLinks[field] =
        req.body[field] !== undefined
          ? req.body[field] || null
          : activity[field];
    }

    const linkedRecords = Object.values(updatedLinks).filter(Boolean);

    if (linkedRecords.length > 1) {
      return res.status(400).json({
        success: false,
        message: "An activity can be linked to only one CRM record."
      });
    }

    // Revalidate every resulting link, including existing links.
    for (const field of LINK_FIELDS) {
      if (updatedLinks[field]) {
        const result = await validateActivityLink(
          field,
          updatedLinks[field],
          req.user
        );

        if (!result.valid) {
          return res.status(result.statusCode).json({
            success: false,
            message: result.message
          });
        }
      }
    }

    if (type !== undefined) activity.type = type;
    if (title !== undefined) activity.title = title.trim();

    if (description !== undefined) {
      activity.description = description.trim();
    }

    if (activityDate !== undefined) {
      activity.activityDate = activityDate;
    }

    // Apply all linked-record changes, including explicit clearing.
    for (const field of LINK_FIELDS) {
      activity[field] = updatedLinks[field];
    }

    await activity.save();

    return res.status(200).json({
      success: true,
      message: "Activity updated successfully.",
      activity
    });
  } catch (error) {
    console.error("Update activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating activity."
    });
  }
};

// @desc    Delete an existing activity
// @route   DELETE /api/activities/:id
// @access  Private
const deleteActivity = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID."
      });
    }

    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found."
      });
    }

    // Only the creator or a manager can delete an activity.
    const isManager = req.user.role === "manager";
    const isCreator =
      activity.createdBy.toString() === req.user.userId.toString();

    if (!isManager && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this activity."
      });
    }

    await activity.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Activity deleted successfully."
    });
  } catch (error) {
    console.error("Delete activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting activity."
    });
  }
};

module.exports = {
  createActivity,
  getActivities,
  updateActivity,
  deleteActivity
};

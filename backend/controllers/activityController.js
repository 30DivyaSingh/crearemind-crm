const mongoose = require("mongoose");
const Activity = require("../models/Activity");
const Lead = require("../models/Lead");
const Contact = require("../models/Contact");
const Company = require("../models/Company");
// Validate that the user can access a linked CRM record
const validateRelatedRecord = async (Model, recordId, user) => {
  if (!recordId) {
    return { valid: true, record: null };
  }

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
      message: "Linked CRM record not found."
    };
  }

  const isOwner = record.owner?.toString() === user.userId.toString();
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

// @desc    Create a new activity
// @route   POST /api/activities
// @access  Private
const createActivity = async (req, res) => {
  try {
    const {
      type,
      title,
      description,
      activityDate,
      relatedLead,
      relatedContact,
      relatedCompany
    } = req.body;

    // Validate required fields
    if (!type || !title) {
      return res.status(400).json({
        success: false,
        message: "Activity type and title are required."
      });
    }

    // Validate activity type
    const allowedTypes = ["call", "meeting", "email", "note"];

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity type."
      });
    }

    // Validate title
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Activity title cannot be empty."
      });
    }

    // Validate description
    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a text value."
      });
    }

    // Validate activity date
    if (
      activityDate !== undefined &&
      isNaN(Date.parse(activityDate))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid activity date."
      });
    }
    // Only one CRM record can be linked to an activity
    const linkedRecords = [
      relatedLead,
      relatedContact,
      relatedCompany
    ].filter(Boolean);

    if (linkedRecords.length > 1) {
      return res.status(400).json({
        success: false,
        message: "An activity can be linked to only one CRM record."
      });
    }

    // Validate linked Lead
    if (relatedLead) {
      const result = await validateRelatedRecord(Lead, relatedLead, req.user);

      if (!result.valid) {
        return res.status(result.statusCode).json({
          success: false,
          message: result.message
        });
      }
    }

    // Validate linked Contact
    if (relatedContact) {
      const result = await validateRelatedRecord(Contact, relatedContact, req.user);

      if (!result.valid) {
        return res.status(result.statusCode).json({
          success: false,
          message: result.message
        });
      }
    }

    // Validate linked Company
    if (relatedCompany) {
      const result = await validateRelatedRecord(Company, relatedCompany, req.user);

      if (!result.valid) {
        return res.status(result.statusCode).json({
          success: false,
          message: result.message
        });
      }
    }

    // Create activity
    
    const activity = await Activity.create({
      relatedLead: relatedLead || null,
      relatedContact: relatedContact || null,
      relatedCompany: relatedCompany || null,
      type,
      title: title.trim(),
      description: description ? description.trim() : "",
      createdBy: req.user.userId,
      activityDate: activityDate || Date.now()
    });

    res.status(201).json({
      success: true,
      message: "Activity created successfully.",
      activity
    });

  } catch (error) {
    console.error("Create activity error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while creating activity."
    });
  }
};

// @desc    Get activities for the logged-in user
// @route   GET /api/activities
// @access  Private
const getActivities = async (req, res) => {
  try {
    let filter = {};

    // Managers can view all activities
    if (req.user.role !== "manager") {
      const userId = req.user.userId;

      const [leads, contacts, companies] = await Promise.all([
        Lead.find({ owner: userId, isArchived: false }).select("_id"),
        Contact.find({ owner: userId, isArchived: false }).select("_id"),
        Company.find({ owner: userId, isArchived: false }).select("_id")
      ]);

      filter = {
        $or: [
          { createdBy: userId },
          { relatedLead: { $in: leads.map(record => record._id) } },
          { relatedContact: { $in: contacts.map(record => record._id) } },
          { relatedCompany: { $in: companies.map(record => record._id) } }
        ]
      };
    }

    const activities = await Activity.find(filter)
      .populate("createdBy", "name email")
      .populate("relatedLead", "name email companyName")
      .populate("relatedContact", "name email phone")
      .populate("relatedCompany", "name industry")
      .sort({ activityDate: -1 });


    res.status(200).json({
      success: true,
      count: activities.length,
      activities
    });

  } catch (error) {
    console.error("Get activities error:", error);
    res.status(500).json({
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
    // Validate activity ID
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

    // Check permissions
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
      activityDate,
      relatedLead,
      relatedContact,
      relatedCompany
    } = req.body;

    // Validate activity type
    if (
      type !== undefined &&
      !["call", "meeting", "email", "note"].includes(type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity type."
      });
    }

    // Validate title
    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Activity title cannot be empty."
      });
    }

    // Validate description
    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a text value."
      });
    }

    // Validate activity date
    if (
      activityDate !== undefined &&
      isNaN(Date.parse(activityDate))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid activity date."
      });
    }
    // Validate linked CRM records when provided
    const linkFields = [
      { field: "relatedLead", Model: Lead },
      { field: "relatedContact", Model: Contact },
      { field: "relatedCompany", Model: Company }
    ];

    const updatedLinks = {
      relatedLead: relatedLead !== undefined ? relatedLead : activity.relatedLead,
      relatedContact: relatedContact !== undefined ? relatedContact : activity.relatedContact,
      relatedCompany: relatedCompany !== undefined ? relatedCompany : activity.relatedCompany
    };

    const linkedRecords = Object.values(updatedLinks).filter(Boolean);

    if (linkedRecords.length > 1) {
      return res.status(400).json({
        success: false,
        message: "An activity can be linked to only one CRM record."
      });
    }

    for (const { field, Model } of linkFields) {
      if (req.body[field] !== undefined && req.body[field] !== null && req.body[field] !== "") {
        const result = await validateRelatedRecord(Model, req.body[field], req.user);

        if (!result.valid) {
          return res.status(result.statusCode).json({
            success: false,
            message: result.message
          });
        }
      }
    }

    // Update permitted fields
    if (type !== undefined) activity.type = type;
    if (title !== undefined) activity.title = title.trim();
    if (description !== undefined) {
      activity.description = description.trim();
    }
    if (activityDate !== undefined) {
      activity.activityDate = activityDate;
    }
    // Update linked CRM records
    if (relatedLead !== undefined) {
      activity.relatedLead = relatedLead || null;
    }

    if (relatedContact !== undefined) {
      activity.relatedContact = relatedContact || null;
    }

    if (relatedCompany !== undefined) {
      activity.relatedCompany = relatedCompany || null;
    }

    await activity.save();

    res.status(200).json({
      success: true,
      message: "Activity updated successfully.",
      activity
    });

  } catch (error) {
    console.error("Update activity error:", error);
    res.status(500).json({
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
    // Validate activity ID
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

    // Check permissions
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

    res.status(200).json({
      success: true,
      message: "Activity deleted successfully."
    });

  } catch (error) {
    console.error("Delete activity error:", error);
    res.status(500).json({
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
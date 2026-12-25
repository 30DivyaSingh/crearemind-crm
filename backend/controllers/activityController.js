const mongoose = require("mongoose");
const Activity = require("../models/Activity");

// @desc    Create a new activity
// @route   POST /api/activities
// @access  Private
const createActivity = async (req, res) => {
  try {
    const {
      type,
      title,
      description,
      activityDate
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

    // Create activity
    const activity = await Activity.create({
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
      filter = {
        createdBy: req.user.userId
      };
    }

    const activities = await Activity.find(filter)
      .populate("createdBy", "name email")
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

    const { type, title, description, activityDate } = req.body;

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

    // Update permitted fields
    if (type !== undefined) activity.type = type;
    if (title !== undefined) activity.title = title.trim();
    if (description !== undefined) {
      activity.description = description.trim();
    }
    if (activityDate !== undefined) {
      activity.activityDate = activityDate;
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
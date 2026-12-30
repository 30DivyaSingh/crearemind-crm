
const mongoose = require("mongoose");
const Task = require("../models/Task");
const User = require("../models/User");

// Validate that the request body is a valid plain object
const isValidRequestBody = (body) => {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body) &&
    Object.getPrototypeOf(body) === Object.prototype
  );
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res) => {
  try {
    // Validate request body
    if (!isValidRequestBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a valid object."
      });
    }

    const {
      title,
      description,
      assignedTo,
      dueDate,
      reminderAt,
      priority
    } = req.body;

    const isManager = req.user.role === "manager";
    const finalAssignedTo = isManager ? assignedTo : req.user.userId;

    // Validate required fields
    if (
      !title ||
      typeof title !== "string" ||
      !title.trim() ||
      (!isManager && !req.user.userId) ||
      (isManager && !assignedTo) ||
      !dueDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, assigned user and due date are required."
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

    // Validate assigned user ID
    if (!mongoose.Types.ObjectId.isValid(finalAssignedTo)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assigned user ID."
      });
    }

    // Validate due date
    const parsedDueDate = new Date(dueDate);

    if (
      !Number.isFinite(parsedDueDate.getTime()) ||
      typeof dueDate !== "string" ||
      !dueDate.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid due date."
      });
    }

    // Validate reminder date
    if (reminderAt !== undefined && reminderAt !== null && reminderAt !== "") {
      const parsedReminderAt = new Date(reminderAt);

      if (
        typeof reminderAt !== "string" ||
        !reminderAt.trim() ||
        !Number.isFinite(parsedReminderAt.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid reminder date."
        });
      }
    }

    // Reminder should not be later than the due date
    if (reminderAt && new Date(reminderAt) > new Date(dueDate)) {
      return res.status(400).json({
        success: false,
        message: "Reminder date cannot be later than the due date."
      });
    }

    // Validate priority
    if (priority && !["low", "medium", "high"].includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Priority must be low, medium or high."
      });
    }

    // Check whether the assigned user exists
    const assignedUser = await User.findById(finalAssignedTo);

    if (!assignedUser || !assignedUser.isActive) {
      return res.status(404).json({
        success: false,
        message: "Assigned user not found or inactive."
      });
    }

    // Create task
    const task = await Task.create({
      title: title.trim(),
      description: description ? description.trim() : "",
      createdBy: req.user.userId,
      assignedTo: finalAssignedTo,
      dueDate,
      reminderAt: reminderAt || null,
      priority: priority || "medium"
    });

    res.status(201).json({
      success: true,
      message: "Task created successfully.",
      task
    });

  } catch (error) {
    console.error("Create task error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while creating task."
    });
  }
};

// @desc    Get tasks for the logged-in user
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res) => {
  try {
    let filter = {};

    // Managers can view all tasks
    if (req.user.role !== "manager") {
      filter = {
        $or: [
          { createdBy: req.user.userId },
          { assignedTo: req.user.userId }
        ]
      };
    }

    const tasks = await Task.find(filter)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ dueDate: 1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching tasks."
    });
  }
};

// @desc    Get overdue tasks
// @route   GET /api/tasks/overdue
// @access  Private
const getOverdueTasks = async (req, res) => {
  try {
    let filter = {
      dueDate: { $lt: new Date() },
      status: { $nin: ["completed", "cancelled"] }
    };

    // Sales representatives can only view their own tasks
    if (req.user.role !== "manager") {
      filter.$or = [
        { createdBy: req.user.userId },
        { assignedTo: req.user.userId }
      ];
    }

    const tasks = await Task.find(filter)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ dueDate: 1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get overdue tasks error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching overdue tasks."
    });
  }
};

// @desc    Get upcoming task reminders
// @route   GET /api/tasks/reminders
// @access  Private
const getUpcomingReminders = async (req, res) => {
  try {
    let filter = {
      reminderAt: { $ne: null },
      status: { $nin: ["completed", "cancelled"] }
    };

    // Sales representatives can only view their own tasks
    if (req.user.role !== "manager") {
      filter.$or = [
        { createdBy: req.user.userId },
        { assignedTo: req.user.userId }
      ];
    }

    const tasks = await Task.find(filter)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ reminderAt: 1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get upcoming reminders error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching upcoming reminders."
    });
  }
};

// @desc    Update an existing task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res) => {
  try {
    // Validate request body
    if (!isValidRequestBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a valid object."
      });
    }

    // Reject empty update requests
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required to update a task."
      });
    }

    // Validate task ID
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID."
      });
    }

    const task = await Task.findById(req.params.id);

    // Check whether task exists
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    // Check whether user has permission
    const isManager = req.user.role === "manager";

    const isCreator =
      task.createdBy.toString() === req.user.userId.toString();

    const isAssignedUser =
      task.assignedTo.toString() === req.user.userId.toString();

    // Assigned users who are not creators can update status only.
    const isStatusOnlyUser =
      !isManager && !isCreator && isAssignedUser;

    const nonStatusFields = [
      "title",
      "description",
      "assignedTo",
      "dueDate",
      "reminderAt",
      "priority"
    ];

    if (
      isStatusOnlyUser &&
      nonStatusFields.some((field) =>
        Object.prototype.hasOwnProperty.call(req.body, field)
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "Assigned users can only update task status."
      });
    }

    if (!isManager && !isCreator && !isAssignedUser) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this task."
      });
    }

    const {
      title,
      description,
      assignedTo,
      dueDate,
      reminderAt,
      status,
      priority
    } = req.body;

    const finalAssignedTo = assignedTo !== undefined
      ? assignedTo
      : task.assignedTo;

    // Validate title
    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Task title cannot be empty."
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

    // Validate status
    if (
      status !== undefined &&
      !["pending", "in-progress", "completed", "cancelled"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status."
      });
    }

    // Validate priority
    if (
      priority !== undefined &&
      !["low", "medium", "high"].includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority."
      });
    }

    // Validate due date
    if (dueDate !== undefined) {
      const parsedDueDate = new Date(dueDate);

      if (
        typeof dueDate !== "string" ||
        !dueDate.trim() ||
        !Number.isFinite(parsedDueDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid due date."
        });
      }
    }

    // Validate reminder date
    if (reminderAt !== undefined && reminderAt !== null && reminderAt !== "") {
      const parsedReminderAt = new Date(reminderAt);

      if (
        typeof reminderAt !== "string" ||
        !reminderAt.trim() ||
        !Number.isFinite(parsedReminderAt.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid reminder date."
        });
      }
    }

    // Only managers can assign tasks to other users
    if (
      assignedTo !== undefined &&
      !isManager &&
      String(assignedTo) !== String(req.user.userId)
    ) {
      return res.status(403).json({
        success: false,
        message: "Sales representatives can only assign tasks to themselves."
      });
    }

    // Verify new assigned user
    if (assignedTo) {
      if (!mongoose.Types.ObjectId.isValid(finalAssignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assigned user ID."
        });
      }

      const assignedUser = await User.findById(finalAssignedTo);

      if (!assignedUser || !assignedUser.isActive) {
        return res.status(404).json({
          success: false,
          message: "Assigned user not found or inactive."
        });
      }

      task.assignedTo = assignedTo;
    }

    // Validate reminder date against due date
    const finalDueDate = dueDate !== undefined
      ? new Date(dueDate)
      : task.dueDate;

    const finalReminderAt = reminderAt !== undefined
      ? (reminderAt ? new Date(reminderAt) : null)
      : task.reminderAt;

    if (
      finalReminderAt &&
      finalReminderAt > finalDueDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Reminder date cannot be later than the due date."
      });
    }

    // Update permitted fields
    if (title !== undefined) task.title = title.trim();

    if (description !== undefined) {
      task.description = description.trim();
    }

    if (dueDate !== undefined) task.dueDate = dueDate;

    if (reminderAt !== undefined) {
      task.reminderAt =
        reminderAt === "" || reminderAt === null
          ? null
          : reminderAt;
    }

    if (status !== undefined) task.status = status;
    if (priority !== undefined) task.priority = priority;

    await task.save();

    res.status(200).json({
      success: true,
      message: "Task updated successfully.",
      task
    });

  } catch (error) {
    console.error("Update task error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while updating task."
    });
  }
};

// @desc    Delete an existing task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res) => {
  try {
    // Validate task ID
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID."
      });
    }

    const task = await Task.findById(req.params.id);

    // Check whether task exists
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    // Check user permissions
    const isManager = req.user.role === "manager";

    const isCreator =
      task.createdBy.toString() === req.user.userId.toString();

    if (!isManager && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "Only the manager or task creator can delete this task."
      });
    }

    await task.deleteOne();

    res.status(200).json({
      success: true,
      message: "Task deleted successfully."
    });

  } catch (error) {
    console.error("Delete task error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while deleting task."
    });
  }
};

module.exports = {
  createTask,
  getTasks,
  getOverdueTasks,
  getUpcomingReminders,
  updateTask,
  deleteTask
};

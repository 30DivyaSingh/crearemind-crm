const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");

const {
  createTask,
  getTasks,
  getOverdueTasks,
  getUpcomingReminders,
  updateTask,
  deleteTask
} = require("../controllers/taskController");

// Task API routes
router.post("/", protect, createTask);
router.get("/", protect, getTasks);
router.get("/overdue", protect, getOverdueTasks);
router.get("/reminders", protect, getUpcomingReminders);
router.put("/:id", protect, updateTask);
router.delete("/:id", protect, deleteTask);
module.exports = router;
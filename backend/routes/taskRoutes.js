const express = require("express");
const router = express.Router();

const {
  createTask,
  getTasks,
  getOverdueTasks,
  getUpcomingReminders,
  updateTask,
  deleteTask
} = require("../controllers/taskController");

// Task API routes
router.post("/", createTask);
router.get("/", getTasks);
router.get("/overdue", getOverdueTasks);
router.get("/reminders", getUpcomingReminders);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

module.exports = router;
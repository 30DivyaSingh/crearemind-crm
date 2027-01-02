const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const {
  createActivity,
  getActivities,
  updateActivity,
  deleteActivity
} = require("../controllers/activityController");
// Activity API routes
router.post("/", protect, createActivity);
router.get("/", protect, getActivities);
router.put("/:id", protect, updateActivity);
router.delete("/:id", protect, deleteActivity);
module.exports = router;
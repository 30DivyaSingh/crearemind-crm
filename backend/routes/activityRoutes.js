const express = require("express");
const router = express.Router();

const {
  createActivity,
  getActivities,
  updateActivity,
  deleteActivity
} = require("../controllers/activityController");
// Activity API routes
router.post("/", createActivity);
router.get("/", getActivities);
router.put("/:id", updateActivity);
router.delete("/:id", deleteActivity);

module.exports = router;
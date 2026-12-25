const express = require("express");

const router = express.Router();

// Import authentication middleware
const protect = require("../middleware/authMiddleware");

// Import authorization middleware
const authorizeRoles = require("../middleware/roleMiddleware");

// Route accessible to all authenticated users
router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You have accessed your profile successfully!",
    user: req.user
  });
});

// Route accessible only to managers
router.get(
  "/manager",
  protect,
  authorizeRoles("manager"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome, Manager! You have manager-level access."
    });
  }
);

module.exports = router;
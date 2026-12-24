const express = require("express");

const router = express.Router();

const {
  registerUser,
  loginUser,
  getCurrentUser
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

const { loginLimiter } = require("../middleware/rateLimitMiddleware");

// User registration
router.post("/register", registerUser);

// User login
router.post("/login", loginLimiter, loginUser);

// Get current authenticated user
router.get("/me", protect, getCurrentUser);

module.exports = router;
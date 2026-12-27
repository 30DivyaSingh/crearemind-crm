const express = require("express");
const router = express.Router();

const { getActiveUsers } = require("../controllers/userController");
const protect = require("../middleware/authMiddleware");

router.get("/active", protect, getActiveUsers);

module.exports = router;
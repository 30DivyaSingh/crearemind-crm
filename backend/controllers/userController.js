const User = require("../models/User");

// @desc    Get active team members
// @route   GET /api/users/active
// @access  Manager only
const getActiveUsers = async (req, res) => {
  try {
    if (req.user.role !== "manager") {
      return res.status(403).json({
        success: false,
        message: "Only managers can view the active team members."
      });
    }

    const users = await User.find({ isActive: true })
      .select("name email role")
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error("Get active users error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching active users."
    });
  }
};

module.exports = { getActiveUsers };
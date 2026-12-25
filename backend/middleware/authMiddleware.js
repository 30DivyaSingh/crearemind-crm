const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verify whether the user is authenticated
const protect = async (req, res, next) => {
  try {
    // Get the Authorization header
    const authHeader = req.headers.authorization;

    // Check whether the token is provided
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Please log in."
      });
    }

    // Extract the token from the header
    const token = authHeader.split(" ")[1];

    // Verify the JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find the user in MongoDB
    const user = await User.findById(decoded.userId);

    // Check whether the user exists and is active
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User not found or account is inactive."
      });
    }

    // Attach authenticated user details to the request
    req.user = {
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    // Continue to the next middleware or route
    next();

  } catch (error) {
    // Handle invalid or expired tokens
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token."
      });
    }

    console.error("Authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during authentication."
    });
  }
};

module.exports = protect;
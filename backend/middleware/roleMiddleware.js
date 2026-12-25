// Middleware to check whether the user has the required role
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {

    // Check whether the user is authenticated
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in to access this resource."
      });
    }

    // Check whether the user's role is allowed
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission."
      });
    }

    // Allow access if the role is authorized
    next();
  };
};

module.exports = authorizeRoles;
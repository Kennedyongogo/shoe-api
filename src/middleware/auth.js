const jwt = require("jsonwebtoken");
const { User } = require("../models");
const config = require("../config/config");

const ADMIN_ROLES = ["super-admin", "admin"];

const attachUser = async (decoded) => {
  return User.findByPk(decoded.id, {
    attributes: { exclude: ["password"] },
  });
};

exports.authenticateToken = async (req, res, next) => {
  const authHeader = req.header("Authorization");
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access denied, no token provided",
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await attachUser(decoded);

    if (!user || !user.is_active) {
      return res.status(403).json({
        success: false,
        message: "Access denied, invalid or inactive account",
      });
    }

    req.userId = user.id;
    req.user = user;
    req.userRole = user.role;

    next();
  } catch (error) {
    console.error("Auth error:", error);
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

exports.optionalAuth = async (req, res, next) => {
  const authHeader = req.header("Authorization");
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await attachUser(decoded);

    if (user && user.is_active) {
      req.userId = user.id;
      req.user = user;
      req.userRole = user.role;
    }
  } catch (error) {
    // Continue without authentication
  }

  next();
};

exports.requireSuperAdmin = (req, res, next) => {
  if (req.userRole !== "super-admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied, super-admin privileges required",
    });
  }
  next();
};

exports.requireAdmin = (req, res, next) => {
  if (!ADMIN_ROLES.includes(req.userRole)) {
    return res.status(403).json({
      success: false,
      message: "Access denied, admin privileges required",
    });
  }
  next();
};

exports.requireCustomer = (req, res, next) => {
  if (req.userRole !== "customer") {
    return res.status(403).json({
      success: false,
      message: "Access denied, customer account required",
    });
  }
  next();
};

exports.verifyOwnership = (userIdParam = "userId") => {
  return (req, res, next) => {
    if (ADMIN_ROLES.includes(req.userRole)) {
      return next();
    }

    const resourceUserId =
      req.params[userIdParam] ||
      req.body[userIdParam] ||
      req.query[userIdParam];

    if (!resourceUserId || resourceUserId === req.userId) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "Access denied, you can only access your own resources",
    });
  };
};

// Backward-compatible aliases
exports.authenticateAdmin = exports.authenticateToken;
exports.requireAdminOrHigher = exports.requireAdmin;

module.exports = exports;

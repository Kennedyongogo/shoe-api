const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const config = require("../config/config");
const { logLogin } = require("../utils/auditLogger");

const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: "7d" }
  );

const sanitizeUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  profile_image: user.profile_image,
  is_active: user.is_active,
  is_verified: user.is_verified,
  last_login: user.last_login,
});

const register = async (req, res) => {
  try {
    const { full_name, email, password, phone } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide full_name, email, and password",
      });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      full_name,
      email,
      password: hashedPassword,
      phone: phone || null,
      role: "customer",
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: "Registration successful",
      data: { user: sanitizeUser(user), token },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({
      success: false,
      message: "Error registering user",
      error: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      await logLogin(null, req, false, "Invalid email");
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.is_active) {
      await logLogin(user.id, req, false, "Account is inactive");
      return res.status(403).json({
        success: false,
        message: "Account is inactive",
      });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      await logLogin(user.id, req, false, "Invalid password");
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    await user.update({ last_login: new Date() });
    await logLogin(user.id, req, true);

    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: { user: sanitizeUser(user), token },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Error logging in",
      error: error.message,
    });
  }
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    data: sanitizeUser(req.user),
  });
};

const changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({
        success: false,
        message: "Please provide current_password and new_password",
      });
    }

    const user = await User.findByPk(req.userId);
    const isValid = await bcrypt.compare(current_password, user.password);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    await user.update({ password: await bcrypt.hash(new_password, 10) });

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      success: false,
      message: "Error changing password",
      error: error.message,
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  changePassword,
};

const express = require("express");
const router = express.Router();
const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");
const {
  authenticateToken,
  requireAdmin,
  requireSuperAdmin,
} = require("../middleware/auth");
const { uploadProfileImage, handleUploadError } = require("../middleware/upload");

router.use(authenticateToken, requireAdmin);

router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.post("/", requireSuperAdmin, uploadProfileImage, handleUploadError, createUser);
router.put("/:id", uploadProfileImage, handleUploadError, updateUser);
router.delete("/:id", requireSuperAdmin, deleteUser);

module.exports = router;

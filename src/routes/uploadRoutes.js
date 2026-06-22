const express = require("express");
const router = express.Router();
const { uploadImages } = require("../controllers/uploadController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { uploadImages: uploadMiddleware, handleUploadError } = require("../middleware/upload");

router.post(
  "/images",
  authenticateToken,
  requireAdmin,
  uploadMiddleware,
  handleUploadError,
  uploadImages
);

module.exports = router;

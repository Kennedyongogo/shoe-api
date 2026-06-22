const express = require("express");
const router = express.Router();
const {
  getPublicCategories,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { uploadCategoryImage, handleUploadError } = require("../middleware/upload");

router.get("/public", getPublicCategories);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllCategories);
router.post("/", uploadCategoryImage, handleUploadError, createCategory);
router.put("/:id", uploadCategoryImage, handleUploadError, updateCategory);
router.delete("/:id", deleteCategory);

module.exports = router;

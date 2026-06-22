const express = require("express");
const router = express.Router();
const {
  getPublicCategories,
  getAllCategories,
  getParentCategories,
  getChildCategories,
  createCategory,
  createParentCategory,
  createChildCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { uploadCategoryImage, handleUploadError } = require("../middleware/upload");

router.get("/public", getPublicCategories);

router.use(authenticateToken, requireAdmin);
router.get("/parents", getParentCategories);
router.get("/children", getChildCategories);
router.post("/parents", uploadCategoryImage, handleUploadError, createParentCategory);
router.post("/children", uploadCategoryImage, handleUploadError, createChildCategory);
router.get("/", getAllCategories);
router.post("/", uploadCategoryImage, handleUploadError, createCategory);
router.put("/:id", uploadCategoryImage, handleUploadError, updateCategory);
router.delete("/:id", deleteCategory);

module.exports = router;

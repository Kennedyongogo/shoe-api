const express = require("express");
const router = express.Router();
const {
  getPublicBlogs,
  getPublicBlogBySlug,
  getAllBlogs,
  createBlog,
  updateBlog,
  deleteBlog,
} = require("../controllers/blogController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { uploadBlogImage, handleUploadError } = require("../middleware/upload");

router.get("/public", getPublicBlogs);
router.get("/public/:slug", getPublicBlogBySlug);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllBlogs);
router.post("/", uploadBlogImage, handleUploadError, createBlog);
router.put("/:id", uploadBlogImage, handleUploadError, updateBlog);
router.delete("/:id", deleteBlog);

module.exports = router;

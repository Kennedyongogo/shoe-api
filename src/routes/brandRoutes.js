const express = require("express");
const router = express.Router();
const {
  getPublicBrands,
  getAllBrands,
  createBrand,
  updateBrand,
  deleteBrand,
} = require("../controllers/brandController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { uploadBrandLogo, handleUploadError } = require("../middleware/upload");

router.get("/public", getPublicBrands);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllBrands);
router.post("/", uploadBrandLogo, handleUploadError, createBrand);
router.put("/:id", uploadBrandLogo, handleUploadError, updateBrand);
router.delete("/:id", deleteBrand);

module.exports = router;

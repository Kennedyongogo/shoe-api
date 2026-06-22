const express = require("express");
const router = express.Router();
const {
  getPublicProducts,
  getPublicProductBySlug,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addVariant,
  updateVariant,
  deleteVariant,
  addProductImages,
  deleteProductImage,
} = require("../controllers/productController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { uploadProductImages, handleUploadError } = require("../middleware/upload");

router.get("/public", getPublicProducts);
router.get("/public/:slug", getPublicProductBySlug);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllProducts);
router.get("/:id", getProductById);
router.post("/", uploadProductImages, handleUploadError, createProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);
router.post("/:id/variants", addVariant);
router.put("/:id/variants/:variantId", updateVariant);
router.delete("/:id/variants/:variantId", deleteVariant);
router.post("/:id/images", uploadProductImages, handleUploadError, addProductImages);
router.delete("/:id/images/:imageId", deleteProductImage);

module.exports = router;

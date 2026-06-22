const express = require("express");
const router = express.Router();
const {
  getProductReviews,
  createReview,
  getAllReviews,
  updateReviewStatus,
  deleteReview,
} = require("../controllers/reviewController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

router.get("/product/:productId", getProductReviews);

router.post("/", authenticateToken, createReview);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllReviews);
router.put("/:id/status", updateReviewStatus);
router.delete("/:id", deleteReview);

module.exports = router;

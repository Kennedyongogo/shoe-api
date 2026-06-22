const express = require("express");
const router = express.Router();
const {
  getPublicFAQs,
  getAllFAQs,
  createFAQ,
  updateFAQ,
  deleteFAQ,
} = require("../controllers/faqController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

router.get("/public", getPublicFAQs);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllFAQs);
router.post("/", createFAQ);
router.put("/:id", updateFAQ);
router.delete("/:id", deleteFAQ);

module.exports = router;

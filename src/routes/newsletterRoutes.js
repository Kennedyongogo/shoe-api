const express = require("express");
const router = express.Router();
const {
  subscribe,
  getAllSubscribers,
  updateStatus,
  deleteSubscriber,
} = require("../controllers/newsletterController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

router.post("/subscribe", subscribe);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllSubscribers);
router.put("/:id/status", updateStatus);
router.delete("/:id", deleteSubscriber);

module.exports = router;

const express = require("express");
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  updateShipment,
} = require("../controllers/orderController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

router.use(authenticateToken);

router.post("/", createOrder);
router.get("/my", getMyOrders);
router.get("/admin", requireAdmin, getAllOrders);
router.get("/:id", getOrderById);
router.put("/:id/status", requireAdmin, updateOrderStatus);
router.put("/:id/shipment", requireAdmin, updateShipment);

module.exports = router;

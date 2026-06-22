const express = require("express");
const router = express.Router();
const { getAuditTrails } = require("../controllers/auditTrailController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

router.use(authenticateToken, requireAdmin);
router.get("/", getAuditTrails);

module.exports = router;

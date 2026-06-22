const express = require("express");
const router = express.Router();
const {
  submitContact,
  getAllContacts,
  updateContactStatus,
  deleteContact,
} = require("../controllers/contactController");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

router.post("/", submitContact);

router.use(authenticateToken, requireAdmin);
router.get("/", getAllContacts);
router.put("/:id/status", updateContactStatus);
router.delete("/:id", deleteContact);

module.exports = router;

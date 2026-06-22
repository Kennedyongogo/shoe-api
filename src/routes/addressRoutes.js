const express = require("express");
const router = express.Router();
const {
  getMyAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} = require("../controllers/addressController");
const { authenticateToken } = require("../middleware/auth");

router.use(authenticateToken);

router.get("/", getMyAddresses);
router.post("/", createAddress);
router.put("/:id", updateAddress);
router.delete("/:id", deleteAddress);

module.exports = router;

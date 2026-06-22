const { Address } = require("../models");

const getMyAddresses = async (req, res) => {
  try {
    const addresses = await Address.findAll({
      where: { user_id: req.userId },
      order: [
        ["is_default", "DESC"],
        ["createdAt", "DESC"],
      ],
    });

    res.status(200).json({ success: true, data: addresses });
  } catch (error) {
    console.error("Get addresses error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching addresses",
      error: error.message,
    });
  }
};

const createAddress = async (req, res) => {
  try {
    const {
      label,
      full_name,
      phone,
      line1,
      line2,
      city,
      state,
      postal_code,
      country,
      is_default,
    } = req.body;

    if (!full_name || !phone || !line1 || !city || !postal_code || !country) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required address fields",
      });
    }

    if (is_default) {
      await Address.update(
        { is_default: false },
        { where: { user_id: req.userId } }
      );
    }

    const address = await Address.create({
      user_id: req.userId,
      label,
      full_name,
      phone,
      line1,
      line2,
      city,
      state,
      postal_code,
      country,
      is_default: is_default || false,
    });

    res.status(201).json({
      success: true,
      message: "Address created successfully",
      data: address,
    });
  } catch (error) {
    console.error("Create address error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating address",
      error: error.message,
    });
  }
};

const updateAddress = async (req, res) => {
  try {
    const address = await Address.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    if (req.body.is_default) {
      await Address.update(
        { is_default: false },
        { where: { user_id: req.userId } }
      );
    }

    await address.update(req.body);

    res.status(200).json({
      success: true,
      message: "Address updated successfully",
      data: address,
    });
  } catch (error) {
    console.error("Update address error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating address",
      error: error.message,
    });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    await address.destroy();

    res.status(200).json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("Delete address error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting address",
      error: error.message,
    });
  }
};

module.exports = {
  getMyAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};

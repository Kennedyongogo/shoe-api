const { Brand } = require("../models");
const { Op } = require("sequelize");
const { convertToRelativePath } = require("../utils/filePath");
const { logCreate, logUpdate, logDelete } = require("../utils/auditLogger");

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const getPublicBrands = async (req, res) => {
  try {
    const brands = await Brand.findAll({
      where: { is_active: true },
      order: [["name", "ASC"]],
    });

    res.status(200).json({ success: true, data: brands });
  } catch (error) {
    console.error("Get public brands error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching brands",
      error: error.message,
    });
  }
};

const getAllBrands = async (req, res) => {
  try {
    const { search, is_active } = req.query;
    const where = {};

    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (is_active !== undefined) where.is_active = is_active === "true";

    const brands = await Brand.findAll({
      where,
      order: [["name", "ASC"]],
    });

    res.status(200).json({ success: true, data: brands });
  } catch (error) {
    console.error("Get brands error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching brands",
      error: error.message,
    });
  }
};

const createBrand = async (req, res) => {
  try {
    const { name, description, is_active } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Brand name is required",
      });
    }

    const slug = slugify(name);
    let logoUrl = null;
    if (req.file) {
      logoUrl = convertToRelativePath(req.file.path);
    }

    const parseBool = (val, defaultVal = true) => {
      if (val === undefined || val === null || val === "") return defaultVal;
      if (typeof val === "boolean") return val;
      return val === "true" || val === "1";
    };

    const brand = await Brand.create({
      name,
      slug,
      description,
      logo_url: logoUrl,
      is_active: parseBool(is_active, true),
    });

    await logCreate(req.user.id, "brand", brand.id, { name }, req);

    res.status(201).json({
      success: true,
      message: "Brand created successfully",
      data: brand,
    });
  } catch (error) {
    console.error("Create brand error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating brand",
      error: error.message,
    });
  }
};

const updateBrand = async (req, res) => {
  try {
    const brand = await Brand.findByPk(req.params.id);
    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    const updates = { ...req.body };
    if (updates.name) updates.slug = slugify(updates.name);
    if (req.file) updates.logo_url = convertToRelativePath(req.file.path);
    if (updates.is_active !== undefined) {
      updates.is_active =
        updates.is_active === true ||
        updates.is_active === "true" ||
        updates.is_active === "1";
    }

    const oldValues = brand.toJSON();
    await brand.update(updates);
    await logUpdate(req.user.id, "brand", brand.id, oldValues, updates, req);

    res.status(200).json({
      success: true,
      message: "Brand updated successfully",
      data: brand,
    });
  } catch (error) {
    console.error("Update brand error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating brand",
      error: error.message,
    });
  }
};

const deleteBrand = async (req, res) => {
  try {
    const brand = await Brand.findByPk(req.params.id);
    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    await logDelete(req.user.id, "brand", brand.id, { name: brand.name }, req);
    await brand.destroy();

    res.status(200).json({
      success: true,
      message: "Brand deleted successfully",
    });
  } catch (error) {
    console.error("Delete brand error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting brand",
      error: error.message,
    });
  }
};

module.exports = {
  getPublicBrands,
  getAllBrands,
  createBrand,
  updateBrand,
  deleteBrand,
};

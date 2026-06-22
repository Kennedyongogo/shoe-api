const { Category } = require("../models");
const { Op } = require("sequelize");
const { convertToRelativePath } = require("../utils/filePath");
const { logCreate, logUpdate, logDelete } = require("../utils/auditLogger");

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const getPublicCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({
      where: { is_active: true, parent_id: null },
      include: [
        {
          model: Category,
          as: "children",
          where: { is_active: true },
          required: false,
        },
      ],
      order: [
        ["sort_order", "ASC"],
        ["name", "ASC"],
        [{ model: Category, as: "children" }, "sort_order", "ASC"],
      ],
    });

    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error("Get public categories error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching categories",
      error: error.message,
    });
  }
};

const getAllCategories = async (req, res) => {
  try {
    const { search, is_active } = req.query;
    const where = {};

    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (is_active !== undefined) where.is_active = is_active === "true";

    const categories = await Category.findAll({
      where,
      include: [{ model: Category, as: "parent", attributes: ["id", "name"] }],
      order: [
        ["sort_order", "ASC"],
        ["name", "ASC"],
      ],
    });

    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching categories",
      error: error.message,
    });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description, parent_id, sort_order, is_active } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    let imageUrl = null;
    if (req.file) {
      imageUrl = convertToRelativePath(req.file.path);
    }

    const category = await Category.create({
      name,
      slug: slugify(name),
      description,
      parent_id: parent_id || null,
      image_url: imageUrl,
      sort_order: sort_order ? parseInt(sort_order, 10) : 0,
      is_active: is_active !== undefined ? is_active : true,
    });

    await logCreate(req.user.id, "category", category.id, { name }, req);

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    console.error("Create category error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating category",
      error: error.message,
    });
  }
};

const updateCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const updates = { ...req.body };
    if (updates.name) updates.slug = slugify(updates.name);
    if (req.file) updates.image_url = convertToRelativePath(req.file.path);
    if (updates.sort_order !== undefined) {
      updates.sort_order = parseInt(updates.sort_order, 10);
    }

    const oldValues = category.toJSON();
    await category.update(updates);
    await logUpdate(req.user.id, "category", category.id, oldValues, updates, req);

    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Update category error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating category",
      error: error.message,
    });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    await logDelete(req.user.id, "category", category.id, { name: category.name }, req);
    await category.destroy();

    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    console.error("Delete category error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting category",
      error: error.message,
    });
  }
};

module.exports = {
  getPublicCategories,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};

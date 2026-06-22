const { Category } = require("../models");
const { Op } = require("sequelize");
const { convertToRelativePath } = require("../utils/filePath");
const { logCreate, logUpdate, logDelete } = require("../utils/auditLogger");
const { assertSlugAvailable, handleCategoryWriteError } = require("../utils/categorySlug");

const parseBool = (val, defaultVal = true) => {
  if (val === undefined || val === null || val === "") return defaultVal;
  if (typeof val === "boolean") return val;
  return val === "true" || val === "1";
};

const parseParentId = (val) => {
  if (val === undefined || val === null || val === "" || val === "null") return null;
  return val;
};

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
    const { search, is_active, parents_only, parent_id } = req.query;
    const where = {};

    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (is_active !== undefined) where.is_active = is_active === "true";
    if (parents_only === "true") where.parent_id = null;
    if (parent_id) where.parent_id = parent_id;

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

const getParentCategories = async (req, res) => {
  try {
    const { search, is_active } = req.query;
    const where = { parent_id: null };

    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (is_active !== undefined) where.is_active = is_active === "true";

    const parents = await Category.findAll({
      where,
      include: [
        {
          model: Category,
          as: "children",
          attributes: ["id", "name", "is_active", "sort_order"],
        },
      ],
      order: [
        ["sort_order", "ASC"],
        ["name", "ASC"],
        [{ model: Category, as: "children" }, "sort_order", "ASC"],
        [{ model: Category, as: "children" }, "name", "ASC"],
      ],
    });

    res.status(200).json({ success: true, data: parents });
  } catch (error) {
    console.error("Get parent categories error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching parent categories",
      error: error.message,
    });
  }
};

const getChildCategories = async (req, res) => {
  try {
    const { search, is_active, parent_id } = req.query;
    const where = { parent_id: { [Op.ne]: null } };

    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (is_active !== undefined) where.is_active = is_active === "true";
    if (parent_id) where.parent_id = parent_id;

    const children = await Category.findAll({
      where,
      include: [{ model: Category, as: "parent", attributes: ["id", "name"] }],
      order: [
        ["sort_order", "ASC"],
        ["name", "ASC"],
      ],
    });

    res.status(200).json({ success: true, data: children });
  } catch (error) {
    console.error("Get child categories error:", error);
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

    const parsedParentId = parseParentId(parent_id);

    let imageUrl = null;
    if (req.file) {
      imageUrl = convertToRelativePath(req.file.path);
    }

    const { slug, error: slugError } = await assertSlugAvailable(Category, {
      name,
      parentId: parsedParentId,
    });
    if (slugError) return res.status(409).json({ success: false, message: slugError.message });

    const category = await Category.create({
      name,
      slug,
      description,
      parent_id: parsedParentId,
      image_url: imageUrl,
      sort_order: sort_order ? parseInt(sort_order, 10) : 0,
      is_active: parseBool(is_active, true),
    });

    await logCreate(req.user.id, "category", category.id, { name }, req);

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    return handleCategoryWriteError(res, error, {
      parentId: parseParentId(req.body.parent_id),
      logLabel: "Create category error:",
      fallbackMessage: "Error creating category",
    });
  }
};

const createParentCategory = async (req, res) => {
  try {
    const { name, description, sort_order, is_active } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Parent category name is required",
      });
    }

    let imageUrl = null;
    if (req.file) {
      imageUrl = convertToRelativePath(req.file.path);
    }

    const { slug, error: slugError } = await assertSlugAvailable(Category, {
      name,
      parentId: null,
    });
    if (slugError) return res.status(409).json({ success: false, message: slugError.message });

    const category = await Category.create({
      name,
      slug,
      description,
      parent_id: null,
      image_url: imageUrl,
      sort_order: sort_order ? parseInt(sort_order, 10) : 0,
      is_active: parseBool(is_active, true),
    });

    await logCreate(req.user.id, "category", category.id, { name, type: "parent" }, req);

    res.status(201).json({
      success: true,
      message: "Parent category created successfully",
      data: category,
    });
  } catch (error) {
    return handleCategoryWriteError(res, error, {
      parentId: null,
      logLabel: "Create parent category error:",
      fallbackMessage: "Error creating parent category",
    });
  }
};

const createChildCategory = async (req, res) => {
  try {
    const { name, description, parent_id, sort_order, is_active } = req.body;
    const parsedParentId = parseParentId(parent_id);

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    if (!parsedParentId) {
      return res.status(400).json({
        success: false,
        message: "Parent category is required",
      });
    }

    const parent = await Category.findByPk(parsedParentId);
    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent category not found",
      });
    }

    if (parent.parent_id !== null) {
      return res.status(400).json({
        success: false,
        message: "Categories must belong to a top-level parent category",
      });
    }

    let imageUrl = null;
    if (req.file) {
      imageUrl = convertToRelativePath(req.file.path);
    }

    const { slug, error: slugError } = await assertSlugAvailable(Category, {
      name,
      parentId: parsedParentId,
    });
    if (slugError) return res.status(409).json({ success: false, message: slugError.message });

    const category = await Category.create({
      name,
      slug,
      description,
      parent_id: parsedParentId,
      image_url: imageUrl,
      sort_order: sort_order ? parseInt(sort_order, 10) : 0,
      is_active: parseBool(is_active, true),
    });

    await logCreate(
      req.user.id,
      "category",
      category.id,
      { name, parent_id: parsedParentId, type: "child" },
      req
    );

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    return handleCategoryWriteError(res, error, {
      parentId: parseParentId(req.body.parent_id),
      logLabel: "Create child category error:",
      fallbackMessage: "Error creating category",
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
    const nextParentId =
      updates.parent_id !== undefined
        ? parseParentId(updates.parent_id)
        : category.parent_id;
    const nextName = updates.name ?? category.name;

    if (updates.name || updates.parent_id !== undefined) {
      const { slug, error: slugError } = await assertSlugAvailable(Category, {
        name: nextName,
        parentId: nextParentId,
        excludeId: category.id,
      });
      if (slugError) return res.status(409).json({ success: false, message: slugError.message });
      updates.slug = slug;
    }
    if (req.file) updates.image_url = convertToRelativePath(req.file.path);
    if (updates.parent_id !== undefined) {
      updates.parent_id = parseParentId(updates.parent_id);
      if (updates.parent_id) {
        const parent = await Category.findByPk(updates.parent_id);
        if (!parent) {
          return res.status(404).json({
            success: false,
            message: "Parent category not found",
          });
        }
        if (parent.parent_id !== null) {
          return res.status(400).json({
            success: false,
            message: "Categories must belong to a top-level parent category",
          });
        }
      }
    }

    if (category.parent_id === null && updates.parent_id) {
      const childCount = await Category.count({ where: { parent_id: category.id } });
      if (childCount > 0) {
        return res.status(400).json({
          success: false,
          message: "Cannot nest a parent category that already has subcategories",
        });
      }
    }
    if (updates.sort_order !== undefined) {
      updates.sort_order = parseInt(updates.sort_order, 10);
    }
    if (updates.is_active !== undefined) {
      updates.is_active = parseBool(updates.is_active, true);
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
    const parentId =
      req.body.parent_id !== undefined
        ? parseParentId(req.body.parent_id)
        : undefined;
    return handleCategoryWriteError(res, error, {
      parentId,
      logLabel: "Update category error:",
      fallbackMessage: "Error updating category",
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

    const childCount = await Category.count({ where: { parent_id: category.id } });
    if (childCount > 0) {
      return res.status(400).json({
        success: false,
        message: "Delete or reassign subcategories before deleting this parent category",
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
  getParentCategories,
  getChildCategories,
  createCategory,
  createParentCategory,
  createChildCategory,
  updateCategory,
  deleteCategory,
};

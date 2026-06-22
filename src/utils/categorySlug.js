const { Op } = require("sequelize");

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const buildSlugFromName = (name) => slugify(name);

const slugConflictMessage = (parentId) =>
  parentId
    ? "A category with this name already exists under the selected parent"
    : "A parent category with this name already exists";

const findSlugConflict = async (Category, { slug, parentId, excludeId }) => {
  const where = {
    slug,
    parent_id: parentId ?? null,
  };
  if (excludeId) where.id = { [Op.ne]: excludeId };
  return Category.findOne({ where });
};

const assertSlugAvailable = async (Category, { name, parentId, excludeId }) => {
  const slug = buildSlugFromName(name);
  const conflict = await findSlugConflict(Category, { slug, parentId, excludeId });
  if (conflict) {
    const error = new Error(slugConflictMessage(parentId));
    error.statusCode = 409;
    return { error, slug };
  }
  return { slug };
};

const handleCategoryWriteError = (res, error, context) => {
  if (error.statusCode === 409) {
    return res.status(409).json({ success: false, message: error.message });
  }
  if (error.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({
      success: false,
      message: slugConflictMessage(context?.parentId),
    });
  }
  console.error(context?.logLabel || "Category error:", error);
  return res.status(500).json({
    success: false,
    message: context?.fallbackMessage || "Error saving category",
    error: error.message,
  });
};

module.exports = {
  slugify,
  buildSlugFromName,
  assertSlugAvailable,
  handleCategoryWriteError,
};

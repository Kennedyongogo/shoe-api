const { Product, ProductVariant, Brand, Category } = require("../models");
const { Op } = require("sequelize");
const { logCreate, logUpdate, logDelete } = require("../utils/auditLogger");
const {
  parseImagesJson,
  buildProductImages,
  normalizeProductImages,
  filterImagesByColor,
} = require("../utils/productImages");
const { syncProductVariants, buildVariantData } = require("../utils/variantHelpers");

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const parseBool = (val, defaultVal = false) => {
  if (val === undefined || val === null || val === "") return defaultVal;
  if (typeof val === "boolean") return val;
  return val === "true" || val === "1";
};

const productIncludes = [
  { model: Brand, as: "brand", attributes: ["id", "name", "slug", "logo_url"] },
  {
    model: Category,
    as: "category",
    attributes: ["id", "name", "slug", "parent_id"],
    include: [{ model: Category, as: "parent", attributes: ["id", "name"] }],
  },
  { model: ProductVariant, as: "variants" },
];

const buildProductFilters = (query) => {
  const where = {};
  const { search, brand_id, category_id, is_featured, is_active } = query;

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
    ];
  }
  if (brand_id) where.brand_id = brand_id;
  if (category_id) where.category_id = category_id;
  if (is_featured !== undefined) where.is_featured = is_featured === "true";
  if (is_active !== undefined) where.is_active = is_active === "true";

  return where;
};

const resolveProductImages = (body, files) => {
  const metaList = parseImagesJson(body.images_meta);
  if (files?.length || body.existing_images !== undefined) {
    return buildProductImages({
      existingImages: body.existing_images,
      files,
      metaList,
    });
  }
  if (body.images !== undefined) {
    return normalizeProductImages(parseImagesJson(body.images));
  }
  return null;
};

const getPublicProducts = async (req, res) => {
  try {
    const { page = 1, limit = 12, sortBy = "createdAt", sortOrder = "DESC" } = req.query;
    const where = buildProductFilters({ ...req.query, is_active: "true" });
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: productIncludes,
      limit: parseInt(limit, 10),
      offset,
      order: [[sortBy, sortOrder]],
      distinct: true,
    });

    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(count / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error("Get public products error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching products",
      error: error.message,
    });
  }
};

const getPublicProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({
      where: { slug: req.params.slug, is_active: true },
      include: productIncludes,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const { color } = req.query;
    const data = product.toJSON();
    if (color) {
      data.display_images = filterImagesByColor(data.images, color);
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Get product by slug error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching product",
      error: error.message,
    });
  }
};

const getAllProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, sortBy = "createdAt", sortOrder = "DESC" } = req.query;
    const where = buildProductFilters(req.query);
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: productIncludes,
      limit: parseInt(limit, 10),
      offset,
      order: [[sortBy, sortOrder]],
      distinct: true,
    });

    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(count / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching products",
      error: error.message,
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: productIncludes,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error("Get product error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching product",
      error: error.message,
    });
  }
};

const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      brand_id,
      category_id,
      base_price,
      material,
      closure_type,
      is_featured,
      is_active,
      variants,
    } = req.body;

    if (!name || base_price === undefined || base_price === "") {
      return res.status(400).json({
        success: false,
        message: "Product name and base_price are required",
      });
    }

    const images = resolveProductImages(req.body, req.files) || [];

    const product = await Product.create({
      name,
      slug: slugify(name),
      description,
      brand_id: brand_id || null,
      category_id: category_id || null,
      base_price,
      material,
      closure_type,
      images,
      is_featured: parseBool(is_featured, false),
      is_active: parseBool(is_active, true),
      created_by: req.user.id,
    });

    if (variants) {
      await syncProductVariants(ProductVariant, Brand, product, variants);
    }

    await logCreate(req.user.id, "product", product.id, { name }, req);

    const fullProduct = await Product.findByPk(product.id, {
      include: productIncludes,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: fullProduct,
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating product",
      error: error.message,
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const updates = { ...req.body };
    delete updates.variants;
    delete updates.images_meta;
    delete updates.existing_images;

    if (updates.name) updates.slug = slugify(updates.name);
    if (updates.is_featured !== undefined) updates.is_featured = parseBool(updates.is_featured, false);
    if (updates.is_active !== undefined) updates.is_active = parseBool(updates.is_active, true);

    const resolvedImages = resolveProductImages(req.body, req.files);
    if (resolvedImages !== null) {
      updates.images = resolvedImages;
    } else {
      delete updates.images;
    }

    const variantsPayload = req.body.variants;

    const oldValues = product.toJSON();
    await product.update(updates);

    if (variantsPayload !== undefined) {
      await syncProductVariants(ProductVariant, Brand, product, variantsPayload);
    }
    await logUpdate(req.user.id, "product", product.id, oldValues, updates, req);

    const fullProduct = await Product.findByPk(product.id, {
      include: productIncludes,
    });

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: fullProduct,
    });
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating product",
      error: error.message,
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    await logDelete(req.user.id, "product", product.id, { name: product.name }, req);
    await product.destroy();

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting product",
      error: error.message,
    });
  }
};

const addVariant = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const { sku, size, color, color_hex, price, stock_quantity, barcode, is_active } =
      req.body;

    if (!size || !color) {
      return res.status(400).json({
        success: false,
        message: "size and color are required",
      });
    }

    const brand = product.brand_id ? await Brand.findByPk(product.brand_id) : null;
    const variantData = await buildVariantData(ProductVariant, {
      product,
      brand,
      payload: { sku, size, color, color_hex, price, stock_quantity, barcode, is_active },
    });

    const variant = await ProductVariant.create({
      ...variantData,
      product_id: product.id,
    });

    await logCreate(req.user.id, "product_variant", variant.id, { sku }, req);

    res.status(201).json({
      success: true,
      message: "Variant added successfully",
      data: variant,
    });
  } catch (error) {
    console.error("Add variant error:", error);
    res.status(500).json({
      success: false,
      message: "Error adding variant",
      error: error.message,
    });
  }
};

const updateVariant = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const variant = await ProductVariant.findOne({
      where: { id: req.params.variantId, product_id: req.params.id },
    });

    if (!variant) {
      return res.status(404).json({
        success: false,
        message: "Variant not found",
      });
    }

    const oldValues = variant.toJSON();
    const brand = product.brand_id ? await Brand.findByPk(product.brand_id) : null;
    const variantData = await buildVariantData(ProductVariant, {
      product,
      brand,
      payload: { ...req.body, id: variant.id, sku: req.body.sku || variant.sku },
    });
    await variant.update(variantData);
    await logUpdate(req.user.id, "product_variant", variant.id, oldValues, variantData, req);

    res.status(200).json({
      success: true,
      message: "Variant updated successfully",
      data: variant,
    });
  } catch (error) {
    console.error("Update variant error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating variant",
      error: error.message,
    });
  }
};

const deleteVariant = async (req, res) => {
  try {
    const variant = await ProductVariant.findOne({
      where: { id: req.params.variantId, product_id: req.params.id },
    });

    if (!variant) {
      return res.status(404).json({
        success: false,
        message: "Variant not found",
      });
    }

    await logDelete(req.user.id, "product_variant", variant.id, { sku: variant.sku }, req);
    await variant.destroy();

    res.status(200).json({
      success: true,
      message: "Variant deleted successfully",
    });
  } catch (error) {
    console.error("Delete variant error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting variant",
      error: error.message,
    });
  }
};

module.exports = {
  getPublicProducts,
  getPublicProductBySlug,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addVariant,
  updateVariant,
  deleteVariant,
};

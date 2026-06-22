const {
  Product,
  ProductVariant,
  ProductImage,
  Brand,
  Category,
} = require("../models");
const { Op } = require("sequelize");
const { convertToRelativePath } = require("../utils/filePath");
const { logCreate, logUpdate, logDelete } = require("../utils/auditLogger");

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const productIncludes = [
  { model: Brand, as: "brand", attributes: ["id", "name", "slug", "logo_url"] },
  { model: Category, as: "category", attributes: ["id", "name", "slug"] },
  { model: ProductVariant, as: "variants" },
  { model: ProductImage, as: "images", order: [["sort_order", "ASC"]] },
];

const buildProductFilters = (query) => {
  const where = {};
  const { search, brand_id, category_id, gender, is_featured, is_active } = query;

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
    ];
  }
  if (brand_id) where.brand_id = brand_id;
  if (category_id) where.category_id = category_id;
  if (gender) where.gender = gender;
  if (is_featured !== undefined) where.is_featured = is_featured === "true";
  if (is_active !== undefined) where.is_active = is_active === "true";

  return where;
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

    res.status(200).json({ success: true, data: product });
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
      gender,
      material,
      closure_type,
      is_featured,
      is_active,
      variants,
      images,
    } = req.body;

    if (!name || !base_price) {
      return res.status(400).json({
        success: false,
        message: "Product name and base_price are required",
      });
    }

    const product = await Product.create({
      name,
      slug: slugify(name),
      description,
      brand_id: brand_id || null,
      category_id: category_id || null,
      base_price,
      gender,
      material,
      closure_type,
      is_featured: is_featured || false,
      is_active: is_active !== undefined ? is_active : true,
      created_by: req.user.id,
    });

    if (variants) {
      const parsedVariants = typeof variants === "string" ? JSON.parse(variants) : variants;
      if (Array.isArray(parsedVariants)) {
        await Promise.all(
          parsedVariants.map((v) =>
            ProductVariant.create({ ...v, product_id: product.id })
          )
        );
      }
    }

    if (req.files?.length) {
      await Promise.all(
        req.files.map((file, index) =>
          ProductImage.create({
            product_id: product.id,
            url: convertToRelativePath(file.path),
            sort_order: index,
            is_primary: index === 0,
          })
        )
      );
    } else if (images) {
      const parsedImages = typeof images === "string" ? JSON.parse(images) : images;
      if (Array.isArray(parsedImages)) {
        await Promise.all(
          parsedImages.map((img, index) =>
            ProductImage.create({
              product_id: product.id,
              url: img.url,
              alt_text: img.alt_text,
              sort_order: img.sort_order ?? index,
              is_primary: img.is_primary ?? index === 0,
            })
          )
        );
      }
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
    delete updates.images;

    if (updates.name) updates.slug = slugify(updates.name);

    const oldValues = product.toJSON();
    await product.update(updates);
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

    if (!sku || !size || !color) {
      return res.status(400).json({
        success: false,
        message: "sku, size, and color are required",
      });
    }

    const variant = await ProductVariant.create({
      product_id: product.id,
      sku,
      size,
      color,
      color_hex,
      price,
      stock_quantity: stock_quantity ?? 0,
      barcode,
      is_active: is_active !== undefined ? is_active : true,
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
    await variant.update(req.body);
    await logUpdate(req.user.id, "product_variant", variant.id, oldValues, req.body, req);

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

const addProductImages = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (!req.files?.length) {
      return res.status(400).json({
        success: false,
        message: "No images uploaded",
      });
    }

    const images = await Promise.all(
      req.files.map((file, index) =>
        ProductImage.create({
          product_id: product.id,
          url: convertToRelativePath(file.path),
          sort_order: index,
          is_primary: false,
        })
      )
    );

    res.status(201).json({
      success: true,
      message: "Images added successfully",
      data: images,
    });
  } catch (error) {
    console.error("Add product images error:", error);
    res.status(500).json({
      success: false,
      message: "Error adding images",
      error: error.message,
    });
  }
};

const deleteProductImage = async (req, res) => {
  try {
    const image = await ProductImage.findOne({
      where: { id: req.params.imageId, product_id: req.params.id },
    });

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Image not found",
      });
    }

    await image.destroy();

    res.status(200).json({
      success: true,
      message: "Image deleted successfully",
    });
  } catch (error) {
    console.error("Delete product image error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting image",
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
  addProductImages,
  deleteProductImage,
};

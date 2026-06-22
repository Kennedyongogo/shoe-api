const { Wishlist, Product, ProductImage, Brand } = require("../models");

const wishlistIncludes = [
  {
    model: Product,
    as: "product",
    include: [
      { model: Brand, as: "brand", attributes: ["id", "name"] },
      {
        model: ProductImage,
        as: "images",
        where: { is_primary: true },
        required: false,
        limit: 1,
      },
    ],
  },
];

const getWishlist = async (req, res) => {
  try {
    const items = await Wishlist.findAll({
      where: { user_id: req.userId },
      include: wishlistIncludes,
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error("Get wishlist error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching wishlist",
      error: error.message,
    });
  }
};

const addToWishlist = async (req, res) => {
  try {
    const { product_id } = req.body;

    if (!product_id) {
      return res.status(400).json({
        success: false,
        message: "product_id is required",
      });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const [item, created] = await Wishlist.findOrCreate({
      where: { user_id: req.userId, product_id },
      defaults: { user_id: req.userId, product_id },
    });

    if (!created) {
      return res.status(200).json({
        success: true,
        message: "Product already in wishlist",
        data: item,
      });
    }

    res.status(201).json({
      success: true,
      message: "Added to wishlist",
      data: item,
    });
  } catch (error) {
    console.error("Add to wishlist error:", error);
    res.status(500).json({
      success: false,
      message: "Error adding to wishlist",
      error: error.message,
    });
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const item = await Wishlist.findOne({
      where: { id: req.params.id, user_id: req.userId },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Wishlist item not found",
      });
    }

    await item.destroy();

    res.status(200).json({
      success: true,
      message: "Removed from wishlist",
    });
  } catch (error) {
    console.error("Remove from wishlist error:", error);
    res.status(500).json({
      success: false,
      message: "Error removing from wishlist",
      error: error.message,
    });
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};

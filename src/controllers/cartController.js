const { Cart, CartItem, ProductVariant, Product, ProductImage } = require("../models");

const variantInclude = {
  model: ProductVariant,
  as: "variant",
  include: [
    {
      model: Product,
      as: "product",
      attributes: ["id", "name", "slug", "base_price"],
      include: [
        {
          model: ProductImage,
          as: "images",
          where: { is_primary: true },
          required: false,
          limit: 1,
        },
      ],
    },
  ],
};

const getOrCreateCart = async (userId, sessionId) => {
  if (userId) {
    let cart = await Cart.findOne({
      where: { user_id: userId },
      include: [{ model: CartItem, as: "items", include: [variantInclude] }],
    });

    if (!cart) {
      cart = await Cart.create({ user_id: userId });
      cart.items = [];
    }

    return cart;
  }

  if (sessionId) {
    let cart = await Cart.findOne({
      where: { session_id: sessionId },
      include: [{ model: CartItem, as: "items", include: [variantInclude] }],
    });

    if (!cart) {
      cart = await Cart.create({ session_id: sessionId });
      cart.items = [];
    }

    return cart;
  }

  return null;
};

const getCart = async (req, res) => {
  try {
    const sessionId = req.headers["x-session-id"];
    const cart = await getOrCreateCart(req.userId, sessionId);

    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Login or provide x-session-id header for guest cart",
      });
    }

    if (!cart.items) {
      const fullCart = await Cart.findByPk(cart.id, {
        include: [{ model: CartItem, as: "items", include: [variantInclude] }],
      });
      return res.status(200).json({ success: true, data: fullCart });
    }

    res.status(200).json({ success: true, data: cart });
  } catch (error) {
    console.error("Get cart error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching cart",
      error: error.message,
    });
  }
};

const addToCart = async (req, res) => {
  try {
    const { variant_id, quantity = 1 } = req.body;
    const sessionId = req.headers["x-session-id"];

    if (!variant_id) {
      return res.status(400).json({
        success: false,
        message: "variant_id is required",
      });
    }

    const variant = await ProductVariant.findByPk(variant_id, {
      include: [{ model: Product, as: "product" }],
    });

    if (!variant || !variant.is_active || !variant.product?.is_active) {
      return res.status(404).json({
        success: false,
        message: "Product variant not found or unavailable",
      });
    }

    if (variant.stock_quantity < quantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient stock",
      });
    }

    const cart = await getOrCreateCart(req.userId, sessionId);
    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Login or provide x-session-id header for guest cart",
      });
    }

    const existingItem = await CartItem.findOne({
      where: { cart_id: cart.id, variant_id },
    });

    if (existingItem) {
      const newQty = existingItem.quantity + parseInt(quantity, 10);
      if (variant.stock_quantity < newQty) {
        return res.status(400).json({
          success: false,
          message: "Insufficient stock",
        });
      }
      await existingItem.update({ quantity: newQty });
    } else {
      await CartItem.create({
        cart_id: cart.id,
        variant_id,
        quantity: parseInt(quantity, 10),
      });
    }

    const fullCart = await Cart.findByPk(cart.id, {
      include: [{ model: CartItem, as: "items", include: [variantInclude] }],
    });

    res.status(200).json({
      success: true,
      message: "Item added to cart",
      data: fullCart,
    });
  } catch (error) {
    console.error("Add to cart error:", error);
    res.status(500).json({
      success: false,
      message: "Error adding to cart",
      error: error.message,
    });
  }
};

const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    const sessionId = req.headers["x-session-id"];
    const cart = await getOrCreateCart(req.userId, sessionId);

    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Cart not found",
      });
    }

    const item = await CartItem.findOne({
      where: { id: req.params.itemId, cart_id: cart.id },
      include: [{ model: ProductVariant, as: "variant" }],
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    if (quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be at least 1",
      });
    }

    if (item.variant.stock_quantity < quantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient stock",
      });
    }

    await item.update({ quantity });

    const fullCart = await Cart.findByPk(cart.id, {
      include: [{ model: CartItem, as: "items", include: [variantInclude] }],
    });

    res.status(200).json({
      success: true,
      message: "Cart updated",
      data: fullCart,
    });
  } catch (error) {
    console.error("Update cart item error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating cart",
      error: error.message,
    });
  }
};

const removeCartItem = async (req, res) => {
  try {
    const sessionId = req.headers["x-session-id"];
    const cart = await getOrCreateCart(req.userId, sessionId);

    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Cart not found",
      });
    }

    const item = await CartItem.findOne({
      where: { id: req.params.itemId, cart_id: cart.id },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    await item.destroy();

    const fullCart = await Cart.findByPk(cart.id, {
      include: [{ model: CartItem, as: "items", include: [variantInclude] }],
    });

    res.status(200).json({
      success: true,
      message: "Item removed from cart",
      data: fullCart,
    });
  } catch (error) {
    console.error("Remove cart item error:", error);
    res.status(500).json({
      success: false,
      message: "Error removing cart item",
      error: error.message,
    });
  }
};

const clearCart = async (req, res) => {
  try {
    const sessionId = req.headers["x-session-id"];
    const cart = await getOrCreateCart(req.userId, sessionId);

    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Cart not found",
      });
    }

    await CartItem.destroy({ where: { cart_id: cart.id } });

    res.status(200).json({
      success: true,
      message: "Cart cleared",
      data: { id: cart.id, items: [] },
    });
  } catch (error) {
    console.error("Clear cart error:", error);
    res.status(500).json({
      success: false,
      message: "Error clearing cart",
      error: error.message,
    });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};

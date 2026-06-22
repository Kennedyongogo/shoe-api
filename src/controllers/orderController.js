const {
  Order,
  OrderItem,
  Payment,
  Shipment,
  Cart,
  CartItem,
  ProductVariant,
  Product,
  Coupon,
  sequelize,
} = require("../models");
const { Op } = require("sequelize");
const { logCreate, logStatusChange } = require("../utils/auditLogger");

const ADMIN_ROLES = ["super-admin", "admin"];

const generateOrderNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${timestamp}-${random}`;
};

const calculateCouponDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  if (coupon.min_order_amount && subtotal < parseFloat(coupon.min_order_amount)) {
    return 0;
  }
  if (coupon.discount_type === "percentage") {
    return (subtotal * parseFloat(coupon.discount_value)) / 100;
  }
  return parseFloat(coupon.discount_value);
};

const createOrder = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      shipping_address,
      billing_address,
      payment_method = "card",
      coupon_code,
      shipping_cost = 0,
      tax = 0,
      notes,
    } = req.body;

    if (!shipping_address) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "shipping_address is required",
      });
    }

    const cart = await Cart.findOne({
      where: { user_id: req.userId },
      include: [
        {
          model: CartItem,
          as: "items",
          include: [
            {
              model: ProductVariant,
              as: "variant",
              include: [{ model: Product, as: "product" }],
            },
          ],
        },
      ],
      transaction,
    });

    if (!cart?.items?.length) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    let subtotal = 0;
    const orderItemsData = [];

    for (const item of cart.items) {
      const variant = item.variant;
      const product = variant.product;
      const unitPrice = parseFloat(variant.price ?? product.base_price);

      if (variant.stock_quantity < item.quantity) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name} (${variant.size}, ${variant.color})`,
        });
      }

      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      orderItemsData.push({
        variant_id: variant.id,
        product_name: product.name,
        size: variant.size,
        color: variant.color,
        sku: variant.sku,
        quantity: item.quantity,
        unit_price: unitPrice,
        total_price: lineTotal,
      });
    }

    let coupon = null;
    if (coupon_code) {
      coupon = await Coupon.findOne({
        where: {
          code: coupon_code,
          is_active: true,
          [Op.or]: [
            { expires_at: null },
            { expires_at: { [Op.gt]: new Date() } },
          ],
        },
        transaction,
      });

      if (!coupon) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "Invalid or expired coupon",
        });
      }

      if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "Coupon usage limit reached",
        });
      }
    }

    const discount = calculateCouponDiscount(coupon, subtotal);
    const total =
      subtotal + parseFloat(shipping_cost) + parseFloat(tax) - discount;

    const order = await Order.create(
      {
        user_id: req.userId,
        order_number: generateOrderNumber(),
        status: "pending",
        subtotal,
        shipping_cost,
        tax,
        discount,
        total,
        coupon_code: coupon?.code || null,
        shipping_address,
        billing_address: billing_address || shipping_address,
        notes,
      },
      { transaction }
    );

    await Promise.all(
      orderItemsData.map((item) =>
        OrderItem.create({ ...item, order_id: order.id }, { transaction })
      )
    );

    await Payment.create(
      {
        order_id: order.id,
        method: payment_method,
        status: "pending",
        amount: total,
      },
      { transaction }
    );

    await Shipment.create(
      {
        order_id: order.id,
        status: "pending",
      },
      { transaction }
    );

    for (const item of cart.items) {
      await item.variant.decrement("stock_quantity", {
        by: item.quantity,
        transaction,
      });
    }

    if (coupon) {
      await coupon.increment("used_count", { transaction });
    }

    await CartItem.destroy({ where: { cart_id: cart.id }, transaction });

    await transaction.commit();
    await logCreate(req.userId, "order", order.id, { order_number: order.order_number }, req);

    const fullOrder = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: "items" },
        { model: Payment, as: "payment" },
        { model: Shipment, as: "shipment" },
      ],
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: fullOrder,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Create order error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating order",
      error: error.message,
    });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const where = { user_id: req.userId };
    if (status) where.status = status;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        { model: OrderItem, as: "items" },
        { model: Payment, as: "payment" },
        { model: Shipment, as: "shipment" },
      ],
      limit: parseInt(limit, 10),
      offset,
      order: [["createdAt", "DESC"]],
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
    console.error("Get my orders error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    const where = {};
    if (status) where.status = status;
    if (search) where.order_number = { [Op.iLike]: `%${search}%` };

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        { model: OrderItem, as: "items" },
        { model: Payment, as: "payment" },
        { model: Shipment, as: "shipment" },
      ],
      limit: parseInt(limit, 10),
      offset,
      order: [["createdAt", "DESC"]],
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
    console.error("Get all orders error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message,
    });
  }
};

const getOrderById = async (req, res) => {
  try {
    const where = { id: req.params.id };

    if (!ADMIN_ROLES.includes(req.userRole)) {
      where.user_id = req.userId;
    }

    const order = await Order.findOne({
      where,
      include: [
        { model: OrderItem, as: "items" },
        { model: Payment, as: "payment" },
        { model: Shipment, as: "shipment" },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    console.error("Get order error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching order",
      error: error.message,
    });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = [
      "pending",
      "paid",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findByPk(req.params.id, {
      include: [{ model: Payment, as: "payment" }],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const oldStatus = order.status;
    await order.update({ status });

    if (status === "paid" && order.payment) {
      await order.payment.update({
        status: "completed",
        paid_at: new Date(),
      });
    }

    await logStatusChange(req.user.id, "order", order.id, oldStatus, status, req);

    res.status(200).json({
      success: true,
      message: "Order status updated",
      data: order,
    });
  } catch (error) {
    console.error("Update order status error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating order status",
      error: error.message,
    });
  }
};

const updateShipment = async (req, res) => {
  try {
    const shipment = await Shipment.findOne({
      where: { order_id: req.params.id },
    });

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found",
      });
    }

    const updates = { ...req.body };
    if (updates.status === "shipped" && !shipment.shipped_at) {
      updates.shipped_at = new Date();
    }
    if (updates.status === "delivered" && !shipment.delivered_at) {
      updates.delivered_at = new Date();
    }

    await shipment.update(updates);

    if (updates.status === "shipped") {
      const order = await Order.findByPk(req.params.id);
      if (order && order.status === "processing") {
        await order.update({ status: "shipped" });
      }
    }

    res.status(200).json({
      success: true,
      message: "Shipment updated",
      data: shipment,
    });
  } catch (error) {
    console.error("Update shipment error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating shipment",
      error: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  updateShipment,
};

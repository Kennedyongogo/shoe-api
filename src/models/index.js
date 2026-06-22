const { sequelize } = require("../config/database");

// User & auth
const User = require("./user")(sequelize);
const Address = require("./address")(sequelize);

// Catalog
const Brand = require("./brand")(sequelize);
const Category = require("./category")(sequelize);
const Product = require("./product")(sequelize);
const ProductVariant = require("./productVariant")(sequelize);
const ProductImage = require("./productImage")(sequelize);

// Cart & checkout
const Cart = require("./cart")(sequelize);
const CartItem = require("./cartItem")(sequelize);
const Order = require("./order")(sequelize);
const OrderItem = require("./orderItem")(sequelize);
const Payment = require("./payment")(sequelize);
const Shipment = require("./shipment")(sequelize);
const Coupon = require("./coupon")(sequelize);

// Engagement
const Review = require("./review")(sequelize);
const Wishlist = require("./wishlist")(sequelize);
const NewsletterSubscriber = require("./newsletterSubscriber")(sequelize);

// Content
const Blog = require("./blog")(sequelize);
const FAQ = require("./faq")(sequelize);
const Contact = require("./contact")(sequelize);

// System
const AuditTrail = require("./auditTrail")(sequelize);

const models = {
  User,
  Address,
  Brand,
  Category,
  Product,
  ProductVariant,
  ProductImage,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Payment,
  Shipment,
  Coupon,
  Review,
  Wishlist,
  NewsletterSubscriber,
  Blog,
  FAQ,
  Contact,
  AuditTrail,
};

const initializeModels = async () => {
  try {
    console.log("🔄 Creating/updating tables...");

    console.log("📋 Syncing tables...");

    // Parent tables first
    await User.sync({ force: false, alter: true });
    await Brand.sync({ force: false, alter: true });
    await Category.sync({ force: false, alter: true });
    await Coupon.sync({ force: false, alter: true });
    await NewsletterSubscriber.sync({ force: false, alter: true });

    // Tables with user FK
    await Address.sync({ force: false, alter: true });
    await Product.sync({ force: false, alter: true });
    await Cart.sync({ force: false, alter: true });
    await Order.sync({ force: false, alter: true });
    await Review.sync({ force: false, alter: true });
    await Wishlist.sync({ force: false, alter: true });
    await Blog.sync({ force: false, alter: true });
    await FAQ.sync({ force: false, alter: true });
    await Contact.sync({ force: false, alter: true });
    await AuditTrail.sync({ force: false, alter: true });

    // Product children
    await ProductVariant.sync({ force: false, alter: true });
    await ProductImage.sync({ force: false, alter: true });

    // Cart & order children
    await CartItem.sync({ force: false, alter: true });
    await OrderItem.sync({ force: false, alter: true });
    await Payment.sync({ force: false, alter: true });
    await Shipment.sync({ force: false, alter: true });

    console.log("✅ All models synced successfully");
  } catch (error) {
    console.error("❌ Error syncing models:", error);
    console.error("❌ Error details:", {
      name: error.name,
      message: error.message,
      parent: error.parent?.message,
      original: error.original?.message,
      sql: error.sql,
    });
    throw error;
  }
};

const setupAssociations = () => {
  try {
    // User associations
    models.User.hasMany(models.Address, { foreignKey: "user_id", as: "addresses" });
    models.Address.belongsTo(models.User, { foreignKey: "user_id", as: "user" });

    models.User.hasMany(models.Cart, { foreignKey: "user_id", as: "carts" });
    models.Cart.belongsTo(models.User, { foreignKey: "user_id", as: "user" });

    models.User.hasMany(models.Order, { foreignKey: "user_id", as: "orders" });
    models.Order.belongsTo(models.User, { foreignKey: "user_id", as: "user" });

    models.User.hasMany(models.Review, { foreignKey: "user_id", as: "reviews" });
    models.Review.belongsTo(models.User, { foreignKey: "user_id", as: "user" });

    models.User.hasMany(models.Wishlist, { foreignKey: "user_id", as: "wishlist" });
    models.Wishlist.belongsTo(models.User, { foreignKey: "user_id", as: "user" });

    models.User.hasMany(models.Blog, { foreignKey: "created_by", as: "blogs" });
    models.Blog.belongsTo(models.User, { foreignKey: "created_by", as: "author" });

    models.User.hasMany(models.FAQ, { foreignKey: "created_by", as: "faqs" });
    models.FAQ.belongsTo(models.User, { foreignKey: "created_by", as: "creator" });

    models.User.hasMany(models.Contact, { foreignKey: "reviewed_by", as: "reviewedContacts" });
    models.Contact.belongsTo(models.User, { foreignKey: "reviewed_by", as: "reviewer" });

    models.User.hasMany(models.AuditTrail, { foreignKey: "user_id", as: "auditLogs" });
    models.AuditTrail.belongsTo(models.User, { foreignKey: "user_id", as: "user" });

    models.User.hasMany(models.Product, { foreignKey: "created_by", as: "createdProducts" });
    models.Product.belongsTo(models.User, { foreignKey: "created_by", as: "creator" });

    // Category self-reference
    models.Category.hasMany(models.Category, { foreignKey: "parent_id", as: "children" });
    models.Category.belongsTo(models.Category, { foreignKey: "parent_id", as: "parent" });

    // Brand & Category → Product
    models.Brand.hasMany(models.Product, { foreignKey: "brand_id", as: "products" });
    models.Product.belongsTo(models.Brand, { foreignKey: "brand_id", as: "brand" });

    models.Category.hasMany(models.Product, { foreignKey: "category_id", as: "products" });
    models.Product.belongsTo(models.Category, { foreignKey: "category_id", as: "category" });

    // Product children
    models.Product.hasMany(models.ProductVariant, {
      foreignKey: "product_id",
      as: "variants",
      onDelete: "CASCADE",
    });
    models.ProductVariant.belongsTo(models.Product, { foreignKey: "product_id", as: "product" });

    models.Product.hasMany(models.ProductImage, {
      foreignKey: "product_id",
      as: "images",
      onDelete: "CASCADE",
    });
    models.ProductImage.belongsTo(models.Product, { foreignKey: "product_id", as: "product" });

    models.Product.hasMany(models.Review, {
      foreignKey: "product_id",
      as: "reviews",
      onDelete: "CASCADE",
    });
    models.Review.belongsTo(models.Product, { foreignKey: "product_id", as: "product" });

    models.Product.hasMany(models.Wishlist, {
      foreignKey: "product_id",
      as: "wishlistedBy",
      onDelete: "CASCADE",
    });
    models.Wishlist.belongsTo(models.Product, { foreignKey: "product_id", as: "product" });

    // Cart
    models.Cart.hasMany(models.CartItem, {
      foreignKey: "cart_id",
      as: "items",
      onDelete: "CASCADE",
    });
    models.CartItem.belongsTo(models.Cart, { foreignKey: "cart_id", as: "cart" });

    models.ProductVariant.hasMany(models.CartItem, { foreignKey: "variant_id", as: "cartItems" });
    models.CartItem.belongsTo(models.ProductVariant, { foreignKey: "variant_id", as: "variant" });

    // Order
    models.Order.hasMany(models.OrderItem, {
      foreignKey: "order_id",
      as: "items",
      onDelete: "CASCADE",
    });
    models.OrderItem.belongsTo(models.Order, { foreignKey: "order_id", as: "order" });

    models.ProductVariant.hasMany(models.OrderItem, { foreignKey: "variant_id", as: "orderItems" });
    models.OrderItem.belongsTo(models.ProductVariant, { foreignKey: "variant_id", as: "variant" });

    models.Order.hasOne(models.Payment, { foreignKey: "order_id", as: "payment", onDelete: "CASCADE" });
    models.Payment.belongsTo(models.Order, { foreignKey: "order_id", as: "order" });

    models.Order.hasOne(models.Shipment, { foreignKey: "order_id", as: "shipment", onDelete: "CASCADE" });
    models.Shipment.belongsTo(models.Order, { foreignKey: "order_id", as: "order" });

    console.log("✅ All associations set up successfully");
  } catch (error) {
    console.error("❌ Error during setupAssociations:", error);
  }
};

module.exports = { ...models, initializeModels, setupAssociations, sequelize };

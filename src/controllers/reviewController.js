const { Review, Product, User } = require("../models");
const { Op } = require("sequelize");
const { logStatusChange } = require("../utils/auditLogger");

const getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.findAll({
      where: { product_id: req.params.productId, status: "approved" },
      include: [
        { model: User, as: "user", attributes: ["id", "full_name", "profile_image"] },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    console.error("Get product reviews error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching reviews",
      error: error.message,
    });
  }
};

const createReview = async (req, res) => {
  try {
    const { product_id, rating, title, comment } = req.body;

    if (!product_id || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: "product_id, rating, and comment are required",
      });
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const existing = await Review.findOne({
      where: { product_id, user_id: req.userId },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    const review = await Review.create({
      product_id,
      user_id: req.userId,
      rating,
      title,
      comment,
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Review submitted for approval",
      data: review,
    });
  } catch (error) {
    console.error("Create review error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating review",
      error: error.message,
    });
  }
};

const getAllReviews = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, product_id } = req.query;
    const where = {};
    if (status) where.status = status;
    if (product_id) where.product_id = product_id;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const { count, rows } = await Review.findAndCountAll({
      where,
      include: [
        { model: User, as: "user", attributes: ["id", "full_name", "email"] },
        { model: Product, as: "product", attributes: ["id", "name", "slug"] },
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
    console.error("Get all reviews error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching reviews",
      error: error.message,
    });
  }
};

const updateReviewStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review status",
      });
    }

    const review = await Review.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    const oldStatus = review.status;
    await review.update({ status });
    await logStatusChange(req.user.id, "review", review.id, oldStatus, status, req);

    res.status(200).json({
      success: true,
      message: "Review status updated",
      data: review,
    });
  } catch (error) {
    console.error("Update review status error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating review",
      error: error.message,
    });
  }
};

const deleteReview = async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    await review.destroy();

    res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Delete review error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting review",
      error: error.message,
    });
  }
};

module.exports = {
  getProductReviews,
  createReview,
  getAllReviews,
  updateReviewStatus,
  deleteReview,
};

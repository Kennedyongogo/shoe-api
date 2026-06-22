const { NewsletterSubscriber } = require("../models");
const { Op } = require("sequelize");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const subscribe = async (req, res) => {
  try {
    const { email, source } = req.body;
    const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    const existing = await NewsletterSubscriber.findOne({
      where: { email: trimmedEmail },
    });

    if (existing) {
      if (existing.status === "subscribed") {
        return res.status(200).json({
          success: true,
          message: "You're already subscribed to our newsletter.",
        });
      }
      await existing.update({ status: "subscribed", source: source || existing.source });
      return res.status(200).json({
        success: true,
        message: "You've been re-subscribed to our newsletter.",
        data: existing,
      });
    }

    const subscriber = await NewsletterSubscriber.create({
      email: trimmedEmail,
      status: "subscribed",
      source: source || "website",
    });

    res.status(201).json({
      success: true,
      message: "Thank you for subscribing!",
      data: subscriber,
    });
  } catch (error) {
    console.error("Newsletter subscribe error:", error);
    res.status(500).json({
      success: false,
      message: "Error subscribing to newsletter",
      error: error.message,
    });
  }
};

const getAllSubscribers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;
    const where = {};
    if (search) where.email = { [Op.iLike]: `%${search}%` };
    if (status) where.status = status;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const { count, rows } = await NewsletterSubscriber.findAndCountAll({
      where,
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
    console.error("Get subscribers error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching subscribers",
      error: error.message,
    });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["subscribed", "unsubscribed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be subscribed or unsubscribed",
      });
    }

    const subscriber = await NewsletterSubscriber.findByPk(req.params.id);
    if (!subscriber) {
      return res.status(404).json({
        success: false,
        message: "Subscriber not found",
      });
    }

    await subscriber.update({ status });

    res.status(200).json({
      success: true,
      message: "Status updated",
      data: subscriber,
    });
  } catch (error) {
    console.error("Update subscriber status error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating status",
      error: error.message,
    });
  }
};

const deleteSubscriber = async (req, res) => {
  try {
    const subscriber = await NewsletterSubscriber.findByPk(req.params.id);
    if (!subscriber) {
      return res.status(404).json({
        success: false,
        message: "Subscriber not found",
      });
    }

    await subscriber.destroy();

    res.status(200).json({
      success: true,
      message: "Subscriber removed",
    });
  } catch (error) {
    console.error("Delete subscriber error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting subscriber",
      error: error.message,
    });
  }
};

module.exports = {
  subscribe,
  getAllSubscribers,
  updateStatus,
  deleteSubscriber,
};

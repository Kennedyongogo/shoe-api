const { FAQ } = require("../models");
const { Op } = require("sequelize");
const { logCreate, logUpdate, logDelete } = require("../utils/auditLogger");

const getPublicFAQs = async (req, res) => {
  try {
    const { category } = req.query;
    const where = { is_active: true };
    if (category) where.category = category;

    const faqs = await FAQ.findAll({
      where,
      order: [
        ["sort_order", "ASC"],
        ["createdAt", "DESC"],
      ],
    });

    res.status(200).json({ success: true, data: faqs });
  } catch (error) {
    console.error("Get public FAQs error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching FAQs",
      error: error.message,
    });
  }
};

const getAllFAQs = async (req, res) => {
  try {
    const { search, category, is_active } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { question: { [Op.iLike]: `%${search}%` } },
        { answer: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (category) where.category = category;
    if (is_active !== undefined) where.is_active = is_active === "true";

    const faqs = await FAQ.findAll({
      where,
      order: [
        ["sort_order", "ASC"],
        ["createdAt", "DESC"],
      ],
    });

    res.status(200).json({ success: true, data: faqs });
  } catch (error) {
    console.error("Get FAQs error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching FAQs",
      error: error.message,
    });
  }
};

const createFAQ = async (req, res) => {
  try {
    const { question, answer, category, sort_order, is_active } = req.body;

    if (!question || !answer) {
      return res.status(400).json({
        success: false,
        message: "Question and answer are required",
      });
    }

    const faq = await FAQ.create({
      question,
      answer,
      category,
      sort_order: sort_order ? parseInt(sort_order, 10) : 0,
      is_active: is_active !== undefined ? is_active : true,
      created_by: req.user.id,
    });

    await logCreate(req.user.id, "faq", faq.id, { question: question.substring(0, 50) }, req);

    res.status(201).json({
      success: true,
      message: "FAQ created successfully",
      data: faq,
    });
  } catch (error) {
    console.error("Create FAQ error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating FAQ",
      error: error.message,
    });
  }
};

const updateFAQ = async (req, res) => {
  try {
    const faq = await FAQ.findByPk(req.params.id);
    if (!faq) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found",
      });
    }

    const updates = { ...req.body };
    if (updates.sort_order !== undefined) {
      updates.sort_order = parseInt(updates.sort_order, 10);
    }

    const oldValues = faq.toJSON();
    await faq.update(updates);
    await logUpdate(req.user.id, "faq", faq.id, oldValues, updates, req);

    res.status(200).json({
      success: true,
      message: "FAQ updated successfully",
      data: faq,
    });
  } catch (error) {
    console.error("Update FAQ error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating FAQ",
      error: error.message,
    });
  }
};

const deleteFAQ = async (req, res) => {
  try {
    const faq = await FAQ.findByPk(req.params.id);
    if (!faq) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found",
      });
    }

    await logDelete(req.user.id, "faq", faq.id, { question: faq.question.substring(0, 50) }, req);
    await faq.destroy();

    res.status(200).json({
      success: true,
      message: "FAQ deleted successfully",
    });
  } catch (error) {
    console.error("Delete FAQ error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting FAQ",
      error: error.message,
    });
  }
};

module.exports = {
  getPublicFAQs,
  getAllFAQs,
  createFAQ,
  updateFAQ,
  deleteFAQ,
};

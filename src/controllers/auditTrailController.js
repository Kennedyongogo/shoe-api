const { AuditTrail, User } = require("../models");
const { Op } = require("sequelize");

const getAuditTrails = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      action,
      resource_type,
      user_id,
      status,
      start_date,
      end_date,
    } = req.query;

    const where = {};
    if (action) where.action = action;
    if (resource_type) where.resource_type = resource_type;
    if (user_id) where.user_id = user_id;
    if (status) where.status = status;

    if (start_date || end_date) {
      where.createdAt = {};
      if (start_date) where.createdAt[Op.gte] = new Date(start_date);
      if (end_date) where.createdAt[Op.lte] = new Date(end_date);
    }

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const { count, rows } = await AuditTrail.findAndCountAll({
      where,
      include: [
        { model: User, as: "user", attributes: ["id", "full_name", "email", "role"] },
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
    console.error("Get audit trails error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching audit trails",
      error: error.message,
    });
  }
};

module.exports = { getAuditTrails };

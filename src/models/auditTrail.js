const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const AuditTrail = sequelize.define(
    "AuditTrail",
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "SET NULL",
      },
      action: {
        type: DataTypes.ENUM(
          "create",
          "update",
          "delete",
          "login",
          "logout",
          "login_failed",
          "password_change",
          "status_change",
          "role_change",
          "upload",
          "download",
          "export",
          "import",
          "other"
        ),
        allowNull: false,
      },
      resource_type: {
        type: DataTypes.ENUM(
          "user",
          "product",
          "product_variant",
          "category",
          "brand",
          "order",
          "payment",
          "coupon",
          "review",
          "blog",
          "faq",
          "contact",
          "system",
          "other"
        ),
        allowNull: false,
      },
      resource_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      old_values: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      new_values: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      ip_address: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      user_agent: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM("success", "failed", "pending"),
        defaultValue: "success",
      },
      error_message: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
      },
    },
    {
      tableName: "audit_trails",
      timestamps: true,
      updatedAt: false,
      indexes: [
        { fields: ["user_id"] },
        { fields: ["action"] },
        { fields: ["resource_type"] },
        { fields: ["resource_id"] },
        { fields: ["createdAt"] },
        { fields: ["status"] },
      ],
    }
  );

  return AuditTrail;
};

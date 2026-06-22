const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Shipment = sequelize.define(
    "Shipment",
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      order_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "orders",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      carrier: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "e.g. DHL, FedEx, local courier",
      },
      tracking_number: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM(
          "pending",
          "packed",
          "shipped",
          "in_transit",
          "delivered",
          "returned"
        ),
        allowNull: false,
        defaultValue: "pending",
      },
      shipped_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      delivered_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "shipments",
      timestamps: true,
      indexes: [
        { fields: ["order_id"] },
        { fields: ["tracking_number"] },
        { fields: ["status"] },
      ],
    }
  );

  return Shipment;
};

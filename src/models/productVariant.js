const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const ProductVariant = sequelize.define(
    "ProductVariant",
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      product_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "products",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      sku: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      size: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "e.g. 8, 9, 10, 10.5",
      },
      color: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      color_hex: {
        type: DataTypes.STRING(7),
        allowNull: true,
      },
      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: "Override product base_price when set",
      },
      stock_quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      barcode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "product_variants",
      timestamps: true,
      indexes: [
        { fields: ["product_id"] },
        { fields: ["sku"], unique: true },
        { fields: ["size"] },
        { fields: ["color"] },
        { fields: ["is_active"] },
      ],
    }
  );

  return ProductVariant;
};

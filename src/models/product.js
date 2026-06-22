const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Product = sequelize.define(
    "Product",
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      brand_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "brands",
          key: "id",
        },
        onDelete: "SET NULL",
      },
      category_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "categories",
          key: "id",
        },
        onDelete: "SET NULL",
      },
      created_by: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "SET NULL",
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      base_price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      material: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      closure_type: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "e.g. lace, slip-on, velcro",
      },
      images: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
        comment: "Array of { url, alt_text, color, sort_order, is_primary }",
      },
      is_featured: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "products",
      timestamps: true,
      indexes: [
        { fields: ["slug"], unique: true },
        { fields: ["brand_id"] },
        { fields: ["category_id"] },
        { fields: ["is_active"] },
        { fields: ["is_featured"] },
      ],
    }
  );

  return Product;
};

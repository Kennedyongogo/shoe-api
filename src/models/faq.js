const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const FAQ = sequelize.define(
    "FAQ",
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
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
      question: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      answer: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      category: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "e.g. shipping, returns, sizing",
      },
      sort_order: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "faqs",
      timestamps: true,
      indexes: [
        { fields: ["category"] },
        { fields: ["is_active"] },
      ],
    }
  );

  return FAQ;
};

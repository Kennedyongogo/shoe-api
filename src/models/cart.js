const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Cart = sequelize.define(
    "Cart",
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
        onDelete: "CASCADE",
        comment: "Null for guest carts",
      },
      session_id: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Guest session identifier",
      },
    },
    {
      tableName: "carts",
      timestamps: true,
      indexes: [
        { fields: ["user_id"] },
        { fields: ["session_id"] },
      ],
    }
  );

  return Cart;
};

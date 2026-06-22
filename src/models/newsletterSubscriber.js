const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const NewsletterSubscriber = sequelize.define(
    "NewsletterSubscriber",
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      status: {
        type: DataTypes.ENUM("subscribed", "unsubscribed"),
        allowNull: false,
        defaultValue: "subscribed",
      },
      source: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: "newsletter_subscribers",
      timestamps: true,
      indexes: [
        { fields: ["email"], unique: true },
        { fields: ["status"] },
      ],
    }
  );

  return NewsletterSubscriber;
};

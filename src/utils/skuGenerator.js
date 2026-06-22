const { Op } = require("sequelize");

const skuPart = (value, max = 8) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, max)
    .toUpperCase() || "ITEM";

const generateSkuBase = ({ brandName, productName, color, size }) =>
  [skuPart(brandName, 6), skuPart(productName, 10), skuPart(color, 5), skuPart(size, 4)]
    .filter(Boolean)
    .join("-");

const generateUniqueSku = async (
  ProductVariant,
  { brandName, productName, color, size, excludeId = null }
) => {
  const base = generateSkuBase({ brandName, productName, color, size });
  let candidate = base;
  let suffix = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const where = { sku: candidate };
    if (excludeId) where.id = { [Op.ne]: excludeId };

    const existing = await ProductVariant.findOne({ where });
    if (!existing) return candidate;

    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
};

module.exports = { generateSkuBase, generateUniqueSku };

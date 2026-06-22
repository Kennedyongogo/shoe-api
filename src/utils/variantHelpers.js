const { colorNameToHex } = require("./colorUtils");
const { generateUniqueSku } = require("./skuGenerator");

const parseVariantsJson = (value) => {
  if (!value) return null;
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
};

const buildVariantData = async (ProductVariant, { product, brand, payload }) => {
  const color = payload.color?.trim();
  const size = String(payload.size ?? "").trim();

  if (!color || !size) {
    throw new Error("Each variant needs a size and color");
  }

  const color_hex = payload.color_hex?.trim() || colorNameToHex(color);
  const sku =
    payload.sku?.trim() ||
    (await generateUniqueSku(ProductVariant, {
      brandName: brand?.name,
      productName: product.name,
      color,
      size,
      excludeId: payload.id || null,
    }));

  return {
    sku,
    size,
    color,
    color_hex,
    price: payload.price === "" || payload.price === undefined ? null : payload.price,
    stock_quantity: Number.isFinite(Number(payload.stock_quantity))
      ? Number(payload.stock_quantity)
      : 0,
    barcode: payload.barcode?.trim() || null,
    is_active: payload.is_active !== false && payload.is_active !== "false",
  };
};

const syncProductVariants = async (ProductVariant, Brand, product, variantsPayload) => {
  const items = parseVariantsJson(variantsPayload);
  if (!Array.isArray(items)) return;

  const brand = product.brand_id ? await Brand.findByPk(product.brand_id) : null;
  const existing = await ProductVariant.findAll({ where: { product_id: product.id } });
  const incomingIds = items.filter((item) => item.id).map((item) => item.id);

  for (const row of existing) {
    if (!incomingIds.includes(row.id)) {
      await row.destroy();
    }
  }

  for (const item of items) {
    const data = await buildVariantData(ProductVariant, { product, brand, payload: item });

    if (item.id) {
      const row = existing.find((variant) => variant.id === item.id);
      if (row) {
        await row.update(data);
        continue;
      }
    }

    await ProductVariant.create({ ...data, product_id: product.id });
  }
};

module.exports = {
  parseVariantsJson,
  buildVariantData,
  syncProductVariants,
};

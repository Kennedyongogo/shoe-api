/**
 * One-time migration: copy rows from product_images into products.images, then drop legacy table.
 */
const migrateLegacyProductImages = async (sequelize) => {
  const [tables] = await sequelize.query(
    `SELECT to_regclass('public.product_images') AS table_name`
  );

  if (tables[0]?.table_name) {
    const [legacyRows] = await sequelize.query(`
      SELECT product_id, url, alt_text, sort_order, is_primary
      FROM product_images
      ORDER BY product_id, sort_order ASC, "createdAt" ASC
    `);

    const byProduct = legacyRows.reduce((acc, row) => {
      if (!acc[row.product_id]) acc[row.product_id] = [];
      acc[row.product_id].push({
        url: row.url,
        alt_text: row.alt_text || "",
        sort_order: row.sort_order ?? acc[row.product_id].length,
        is_primary: Boolean(row.is_primary),
      });
      return acc;
    }, {});

    for (const [productId, images] of Object.entries(byProduct)) {
      await sequelize.query(
        `UPDATE products SET images = :images::jsonb WHERE id = :productId`,
        { replacements: { images: JSON.stringify(images), productId } }
      );
    }

    await sequelize.query(`DROP TABLE IF EXISTS product_images CASCADE`);
  }

  await sequelize.query(`ALTER TABLE products DROP COLUMN IF EXISTS gender`);
  await sequelize.query(`UPDATE products SET images = '[]'::jsonb WHERE images IS NULL`);
};

module.exports = { migrateLegacyProductImages };

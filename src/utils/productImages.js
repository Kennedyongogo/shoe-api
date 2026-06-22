const { convertToRelativePath } = require("./filePath");
const { colorsMatch } = require("./colorUtils");

const parseImagesJson = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const normalizeProductImages = (images = []) =>
  images
    .filter((img) => img?.url)
    .map((img, index) => ({
      url: img.url,
      alt_text: img.alt_text?.trim() || "",
      color: img.color?.trim() || "",
      sort_order: Number.isFinite(img.sort_order) ? img.sort_order : index,
      is_primary: Boolean(img.is_primary),
    }))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img, index) => ({ ...img, sort_order: index }));

const ensurePrimaryImage = (images) => {
  if (!images.length) return images;
  if (images.some((img) => img.is_primary)) return images;
  return images.map((img, index) => ({ ...img, is_primary: index === 0 }));
};

const buildProductImages = ({ existingImages = [], files = [], metaList = [] }) => {
  const kept = normalizeProductImages(parseImagesJson(existingImages));
  const uploaded = (files || []).map((file, index) => ({
    url: convertToRelativePath(file.path),
    alt_text: metaList[index]?.alt_text?.trim() || "",
    color: metaList[index]?.color?.trim() || "",
    sort_order: kept.length + index,
    is_primary: kept.length === 0 && index === 0,
  }));

  return ensurePrimaryImage(normalizeProductImages([...kept, ...uploaded]));
};

const getPrimaryProductImage = (product, color = null) => {
  const images = color
    ? filterImagesByColor(product?.images || [], color)
    : normalizeProductImages(product?.images || []);
  if (!images.length) return null;
  return images.find((img) => img.is_primary) || images[0];
};

const filterImagesByColor = (images = [], color) => {
  const normalized = normalizeProductImages(images);
  if (!color?.trim()) return normalized;

  const matched = normalized.filter(
    (img) => img.color && colorsMatch(img.color, color)
  );
  if (matched.length) return matched;

  const universal = normalized.filter((img) => !img.color);
  return universal.length ? universal : normalized;
};

module.exports = {
  parseImagesJson,
  normalizeProductImages,
  buildProductImages,
  getPrimaryProductImage,
  filterImagesByColor,
};

const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDirs = {
  profile_image: "profiles",
  product_image: "products",
  product_images: "products",
  brand_logo: "brands",
  category_image: "categories",
  blog_image: "blogs",
  image: "misc",
  images: "misc",
  file: "misc",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const subDir = uploadDirs[file.fieldname] || "misc";
    const uploadPath = path.join(__dirname, "..", "..", "uploads", subDir);

    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const extension = path.extname(file.originalname);
    const basename = path.basename(file.originalname, extension);
    const sanitizedBasename = basename.replace(/[^a-zA-Z0-9]/g, "_");
    cb(null, `${sanitizedBasename}-${uniqueSuffix}${extension}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type: ${file.mimetype}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

const uploadProfileImage = upload.single("profile_image");
const uploadProductImage = upload.single("product_image");
const uploadProductImages = upload.array("product_images", 10);
const uploadBrandLogo = upload.single("brand_logo");
const uploadCategoryImage = upload.single("category_image");
const uploadBlogImage = upload.single("blog_image");
const uploadFile = upload.single("file");
const uploadImages = upload.array("images", 10);

const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File too large. Maximum size is 10MB.",
      });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Too many files.",
      });
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        success: false,
        message: "Unexpected file field.",
      });
    }
  }

  if (error?.message?.includes("Invalid file type")) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  next(error);
};

const deleteFile = async (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error("Error deleting file:", error);
    return false;
  }
};

module.exports = {
  uploadProfileImage,
  uploadProductImage,
  uploadProductImages,
  uploadBrandLogo,
  uploadCategoryImage,
  uploadBlogImage,
  uploadFile,
  uploadImages,
  handleUploadError,
  deleteFile,
  upload,
};

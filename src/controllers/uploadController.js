const path = require("path");
const { convertToRelativePath } = require("../utils/filePath");

const uploadImages = async (req, res) => {
  try {
    const files = req.files || (req.file ? [req.file] : []);

    if (!files.length) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
      });
    }

    const urls = files.map((file) => {
      const relativePath = convertToRelativePath(file.path);
      return `/${relativePath}`;
    });

    res.status(200).json({
      success: true,
      message: `${files.length} file(s) uploaded successfully`,
      data: {
        urls,
        files: files.map((file) => ({
          filename: file.filename,
          originalname: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          path: convertToRelativePath(file.path),
        })),
      },
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      success: false,
      message: "Error uploading files",
      error: error.message,
    });
  }
};

module.exports = { uploadImages };

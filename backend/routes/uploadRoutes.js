
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const router = express.Router();

const uploadDir = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const allowedTypes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = allowedTypes[file.mimetype];

    if (!extension) {
      return cb(new Error("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP."));
    }

    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    if (!allowedTypes[file.mimetype]) {
      return cb(
        new Error("Ảnh phải có định dạng JPG, PNG hoặc WEBP.")
      );
    }

    cb(null, true);
  },
});

// POST /api/upload/mon-an
router.post("/mon-an", (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message:
          err.code === "LIMIT_FILE_SIZE"
            ? "Ảnh không được vượt quá 5 MB."
            : err.message || "Không thể tải ảnh lên.",
      });
    }

    next();
  });
}, (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Bạn chưa chọn ảnh.",
    });
  }

  res.status(201).json({
    success: true,
    message: "Tải ảnh thành công.",
    data: {
      hinh_anh: `/uploads/${req.file.filename}`,
    },
  });
});

module.exports = router;

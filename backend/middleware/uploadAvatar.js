// ======================================================
// 1. IMPORT THƯ VIỆN
// ======================================================

const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ======================================================
// 2. CẤU HÌNH THƯ MỤC LƯU TRỮ
// ======================================================

// 2.1. Xác định đường dẫn thư mục uploads/logo.
const uploadDir = path.join(
  __dirname,
  "..",
  "uploads",
  "logo"
);

// 2.2. Tự động tạo thư mục nếu chưa tồn tại.
fs.mkdirSync(uploadDir, { recursive: true });

// ======================================================
// 3. CẤU HÌNH LƯU TRỮ FILE
// ======================================================

const storage = multer.diskStorage({
  // 3.1. Xác định thư mục lưu file.
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  // 3.2. Tạo tên file duy nhất, giữ lại phần mở rộng.
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    cb(
      null,
      `logo-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`
    );
  },
});

// ======================================================
// 4. KIỂM TRA ĐỊNH DẠNG FILE
// ======================================================

const fileFilter = (req, file, cb) => {
  // 4.1. Các định dạng hình ảnh được phép tải lên.
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  // 4.2. Từ chối file không thuộc định dạng cho phép.
  if (!allowedTypes.includes(file.mimetype)) {
    return cb(
      new Error("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.")
    );
  }

  // 4.3. Chấp nhận file hợp lệ.
  cb(null, true);
};

// ======================================================
// 5. KHỞI TẠO VÀ EXPORT MULTER
// ======================================================

module.exports = multer({
  storage,
  fileFilter,

  // 5.1. Giới hạn dung lượng và số lượng file tải lên.
  limits: {
    fileSize: 3 * 1024 * 1024, // Tối đa 3 MB.
    files: 1,                  // Chỉ cho phép 1 file.
  },
});

const express = require("express");
const router = express.Router();

const controller = require("../controllers/caiDatController");
const uploadLogo = require("../middleware/uploadAvatar");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// API công khai: Footer và Header website sử dụng
router.get("/cong-khai", controller.getPublicSettings);

// Nhân viên đã đăng nhập: lấy thông tin nhà hàng và tài khoản ngân hàng
router.get(
  "/thu-ngan",
  authenticateToken,
  controller.getCashierSettings
);

// Các API bên dưới chỉ dành cho Admin
router.use(authenticateToken);
router.use(authorizeRoles("ADMIN"));

// Cài đặt hệ thống
router.get("/", controller.getSettings);
router.put("/", controller.updateSettings);

// Cấu hình VAT
router.put("/thue", controller.updateTax);

// Cấu hình thông báo
router.put("/thong-bao", controller.updateNotification);

// Upload logo
router.post(
  "/logo",
  uploadLogo.single("logo"),
  controller.uploadLogo
);

// Đổi mật khẩu
router.put("/doi-mat-khau", controller.changePassword);

// Nhật ký hoạt động
router.get("/nhat-ky", controller.getLogs);

// Sao lưu database
router.get("/sao-luu", controller.backupDatabase);

module.exports = router;

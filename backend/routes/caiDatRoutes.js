const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER VÀ MIDDLEWARE
// =====================================================

// Controller xử lý các chức năng cài đặt hệ thống.
const controller = require("../controllers/caiDatController");

// Middleware xử lý upload logo.
const uploadLogo = require("../middleware/uploadAvatar");

// Middleware xác thực và phân quyền người dùng.
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// =====================================================
// 2. API CÔNG KHAI
// =====================================================

// 2.1. Lấy thông tin cài đặt công khai cho Header và Footer website.
router.get("/cong-khai", controller.getPublicSettings);

// =====================================================
// 3. API DÀNH CHO NHÂN VIÊN ĐÃ ĐĂNG NHẬP
// =====================================================

// 3.1. Lấy thông tin nhà hàng và tài khoản ngân hàng phục vụ thu ngân.
router.get(
  "/thu-ngan",
  authenticateToken,
  controller.getCashierSettings
);

// =====================================================
// 4. XÁC THỰC VÀ PHÂN QUYỀN ADMIN
// =====================================================

// Các API được khai báo bên dưới yêu cầu đăng nhập và quyền ADMIN.
router.use(authenticateToken);
router.use(authorizeRoles("ADMIN"));

// =====================================================
// 5. API CÀI ĐẶT HỆ THỐNG
// =====================================================

// 5.1. Lấy thông tin cài đặt hệ thống.
router.get("/", controller.getSettings);

// 5.2. Cập nhật thông tin cài đặt hệ thống.
router.put("/", controller.updateSettings);

// =====================================================
// 6. API CẤU HÌNH THUẾ VÀ THÔNG BÁO
// =====================================================

// 6.1. Cập nhật cấu hình VAT.
router.put("/thue", controller.updateTax);

// 6.2. Cập nhật cấu hình thông báo.
router.put("/thong-bao", controller.updateNotification);

// =====================================================
// 7. API QUẢN LÝ LOGO
// =====================================================

// 7.1. Upload logo nhà hàng.
router.post(
  "/logo",
  uploadLogo.single("logo"),
  controller.uploadLogo
);

// =====================================================
// 8. API QUẢN LÝ TÀI KHOẢN
// =====================================================

// 8.1. Đổi mật khẩu tài khoản Admin.
router.put("/doi-mat-khau", controller.changePassword);

// =====================================================
// 9. API NHẬT KÝ VÀ SAO LƯU DỮ LIỆU
// =====================================================

// 9.1. Lấy danh sách nhật ký hoạt động.
router.get("/nhat-ky", controller.getLogs);

// 9.2. Sao lưu cơ sở dữ liệu.
router.get("/sao-luu", controller.backupDatabase);

// =====================================================
// 10. EXPORT ROUTER
// =====================================================

module.exports = router;
const express = require("express");
const { rateLimit } = require("express-rate-limit");

// ======================================================
// 1. IMPORT CONTROLLER VÀ MIDDLEWARE
// ======================================================

// Controller xử lý các chức năng khách hàng.
const controller = require("../controllers/khachHangController");

// Middleware xác thực khách hàng.
const khachHangAuth = require("../middleware/khachHangAuthMiddleware");

// Middleware xác thực nhân viên và phân quyền Admin.
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Khởi tạo router quản lý API khách hàng.
const router = express.Router();

// ======================================================
// 2. CẤU HÌNH GIỚI HẠN REQUEST
// ======================================================

// 2.1. Giới hạn số lần đăng ký và đăng nhập.
// Tối đa 10 request trong 15 phút.
const gioiHanDangNhap = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ 15 phút rồi thử lại.",
  },
});

// 2.2. Giới hạn số lần yêu cầu khôi phục mật khẩu.
// Tối đa 5 request trong 15 phút.
const gioiHanKhoiPhuc = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Bạn đã yêu cầu khôi phục mật khẩu quá 5 lần. Vui lòng chờ 15 phút rồi thử lại.",
  },
});

// ======================================================
// 3. API ĐĂNG KÝ VÀ ĐĂNG NHẬP KHÁCH HÀNG
// ======================================================

// 3.1. Đăng ký tài khoản khách hàng.
router.post("/dang-ky", gioiHanDangNhap, controller.dangKy);

// 3.2. Đăng nhập tài khoản khách hàng.
router.post("/dang-nhap", gioiHanDangNhap, controller.dangNhap);

// ======================================================
// 4. API QUẢN LÝ HỒ SƠ KHÁCH HÀNG
// ======================================================

// 4.1. Lấy thông tin hồ sơ khách hàng.
router.get("/ho-so", khachHangAuth, controller.layHoSo);

// 4.2. Cập nhật thông tin hồ sơ khách hàng.
router.put("/ho-so", khachHangAuth, controller.capNhatHoSo);

// 4.3. Đổi mật khẩu tài khoản khách hàng.
router.put("/doi-mat-khau", khachHangAuth, controller.doiMatKhau);

// ======================================================
// 5. API KHÔI PHỤC MẬT KHẨU
// ======================================================

// 5.1. Gửi yêu cầu khôi phục mật khẩu.
router.post(
  "/quen-mat-khau",
  (req, res, next) => {
    console.log(">>> ĐÃ VÀO ROUTE QUÊN MẬT KHẨU");
    console.log(">>> METHOD:", req.method);
    console.log(">>> URL:", req.originalUrl);
    next();
  },
  gioiHanKhoiPhuc,
  controller.yeuCauDatLaiMatKhau
);

// 5.2. Xác minh mã khôi phục mật khẩu.
router.post(
  "/xac-minh-ma",
  gioiHanKhoiPhuc,
  controller.xacMinhMa
);

// 5.3. Đặt lại mật khẩu mới.
router.post(
  "/dat-lai-mat-khau",
  gioiHanKhoiPhuc,
  controller.datLaiMatKhau
);

// ======================================================
// 6. API QUẢN LÝ KHÁCH HÀNG DÀNH CHO ADMIN
// ======================================================

// 6.1. Lấy danh sách khách hàng, hỗ trợ tìm kiếm và phân trang.
router.get(
  "/quan-ly",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.danhSach
);

// 6.2. Lấy thông tin chi tiết khách hàng và lịch sử hóa đơn.
router.get(
  "/quan-ly/:id",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.chiTiet
);

// ======================================================
// 7. EXPORT ROUTER
// ======================================================

module.exports = router;
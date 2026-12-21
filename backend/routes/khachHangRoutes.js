
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const controller = require("../controllers/khachHangController");
const khachHangAuth = require("../middleware/khachHangAuthMiddleware");

// Middleware xác thực nhân viên và phân quyền ADMIN
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// ======================================================
// GIỚI HẠN SỐ LẦN GỬI REQUEST
// ======================================================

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
// 1. ĐĂNG KÝ - ĐĂNG NHẬP KHÁCH HÀNG
// ======================================================

router.post("/dang-ky", gioiHanDangNhap, controller.dangKy);

router.post("/dang-nhap", gioiHanDangNhap, controller.dangNhap);

// ======================================================
// 2. HỒ SƠ KHÁCH HÀNG
// ======================================================

router.get("/ho-so", khachHangAuth, controller.layHoSo);

router.put("/ho-so", khachHangAuth, controller.capNhatHoSo);

router.put("/doi-mat-khau", khachHangAuth, controller.doiMatKhau);

// ======================================================
// 3. KHÔI PHỤC MẬT KHẨU
// ======================================================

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

router.post(
  "/xac-minh-ma",
  gioiHanKhoiPhuc,
  controller.xacMinhMa
);

router.post(
  "/dat-lai-mat-khau",
  gioiHanKhoiPhuc,
  controller.datLaiMatKhau
);

// ======================================================
// 4. QUẢN LÝ KHÁCH HÀNG - CHỈ ADMIN
// ======================================================

// Danh sách khách hàng, tìm kiếm, phân trang
router.get(
  "/quan-ly",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.danhSach
);

// Chi tiết khách hàng và lịch sử hóa đơn
router.get(
  "/quan-ly/:id",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.chiTiet
);

module.exports = router;

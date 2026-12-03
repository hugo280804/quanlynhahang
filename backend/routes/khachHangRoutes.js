const express = require("express");
const { rateLimit } = require("express-rate-limit");

const controller = require("../controllers/khachHangController");
const khachHangAuth = require("../middleware/khachHangAuthMiddleware");

const router = express.Router();

const gioiHanDangNhap = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ 15 phút rồi thử lại.",
  },
});

const gioiHanKhoiPhuc = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Bạn đã yêu cầu khôi phục mật khẩu quá 5 lần. Vui lòng chờ 15 phút rồi thử lại.",
  },
});

router.post("/dang-ky", gioiHanDangNhap, controller.dangKy);
router.post("/dang-nhap", gioiHanDangNhap, controller.dangNhap);

router.get("/ho-so", khachHangAuth, controller.layHoSo);
router.put("/ho-so", khachHangAuth, controller.capNhatHoSo);
router.put("/doi-mat-khau", khachHangAuth, controller.doiMatKhau);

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
router.post("/xac-minh-ma", gioiHanKhoiPhuc, controller.xacMinhMa);
router.post("/dat-lai-mat-khau", gioiHanKhoiPhuc, controller.datLaiMatKhau);

module.exports = router;
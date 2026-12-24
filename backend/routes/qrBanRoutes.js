const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER VÀ MIDDLEWARE
// =====================================================

// Controller xử lý các chức năng gọi món thông qua mã QR bàn ăn.
const controller = require("../controllers/qrBanController");

// Middleware xác thực đăng nhập và phân quyền.
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// =====================================================
// 2. API CÔNG KHAI - KHÁCH HÀNG QUÉT MÃ QR
// =====================================================

// Các API này không yêu cầu khách hàng đăng nhập.

// 2.1. Lấy thực đơn nhà hàng thông qua mã QR bàn.
router.get("/:token/thuc-don", controller.getMenu);

// 2.2. Lấy thông tin đơn hàng hiện tại của bàn.
router.get("/:token/don-hang", controller.getOrder);

// 2.3. Lấy thông tin bàn ăn từ mã QR.
router.get("/:token", controller.getQrInfo);

// 2.4. Gọi thêm món ăn thông qua mã QR.
router.post("/:token/goi-mon", controller.addItems);

// =====================================================
// 3. API QUẢN TRỊ MÃ QR BÀN ĂN
// =====================================================

// 3.1. Tạo mã QR và token cho bàn ăn.
// Chỉ quản trị viên (ADMIN) được phép thực hiện.
router.post(
  "/ban/:banId/tao-token",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.createToken
);

// =====================================================
// 4. EXPORT ROUTER
// =====================================================

module.exports = router;
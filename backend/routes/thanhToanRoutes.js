const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng hóa đơn và thanh toán.
const controller = require("../controllers/thanhToanController");

// =====================================================
// 2. API QUẢN LÝ HÓA ĐƠN
// =====================================================

// 2.1. Lấy danh sách hóa đơn đang chờ thanh toán.
router.get(
  "/cho-thanh-toan",
  controller.getPendingInvoices
);

// 2.2. Lấy lịch sử các hóa đơn đã thanh toán.
router.get(
  "/lich-su-thanh-toan",
  controller.getPaidInvoices
);

// 2.3. Lấy thông tin chi tiết hóa đơn theo ID.
router.get(
  "/:id",
  controller.getInvoiceById
);

// =====================================================
// 3. API THANH TOÁN HÓA ĐƠN
// =====================================================

// 3.1. Thực hiện thanh toán hóa đơn theo ID.
router.post(
  "/:id/thanh-toan",
  controller.pay
);

// =====================================================
// 4. API KIỂM TRA KHUYẾN MÃI KHÁCH HÀNG
// =====================================================

// 4.1. Kiểm tra và cập nhật khuyến mãi theo số điện thoại khách hàng.
router.post(
  "/:id/kiem-tra-khuyen-mai",
  controller.checkCustomerPromotion
);

// =====================================================
// 5. EXPORT ROUTER
// =====================================================

module.exports = router;
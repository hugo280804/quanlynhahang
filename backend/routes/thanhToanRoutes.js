const express = require("express");
const router = express.Router();
const controller = require("../controllers/thanhToanController");

// Hóa đơn chờ thanh toán
router.get(
  "/cho-thanh-toan",
  controller.getPendingInvoices
);

// Lịch sử thanh toán
router.get(
  "/lich-su-thanh-toan",
  controller.getPaidInvoices
);

// Chi tiết hóa đơn
router.get(
  "/:id",
  controller.getInvoiceById
);

// Thanh toán hóa đơn
router.post(
  "/:id/thanh-toan",
  controller.pay
);
// Kiểm tra và cập nhật khuyến mãi theo số điện thoại khách
router.post(
  "/:id/kiem-tra-khuyen-mai",
  controller.checkCustomerPromotion
);

module.exports = router;
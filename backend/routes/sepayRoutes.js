const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller tiếp nhận và xử lý webhook thanh toán từ SePay.
const sepayWebhookController = require("../controllers/sepayWebhookController");

// =====================================================
// 2. API TIẾP NHẬN WEBHOOK THANH TOÁN SEPAY
// =====================================================

// 2.1. Tiếp nhận thông báo giao dịch từ SePay.
// Route công khai để SePay có thể gọi từ bên ngoài,
// không sử dụng middleware xác thực đăng nhập.
// Việc bảo vệ API được thực hiện bằng API Key trong header Authorization.
router.post("/sepay", sepayWebhookController.nhanWebhookSepay);

// =====================================================
// 3. EXPORT ROUTER
// =====================================================

module.exports = router;
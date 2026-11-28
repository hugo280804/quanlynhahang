const express = require("express");
const sepayWebhookController = require("../controllers/sepayWebhookController");

const router = express.Router();

// Route CÔNG KHAI (SePay gọi từ bên ngoài), không dùng middleware đăng nhập.
// Được bảo vệ bằng API Key trong header Authorization.
router.post("/sepay", sepayWebhookController.nhanWebhookSepay);

module.exports = router;
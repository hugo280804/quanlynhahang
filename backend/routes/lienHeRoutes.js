const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý thông tin liên hệ từ khách hàng.
const lienHeController = require("../controllers/lienHeController");

// =====================================================
// 2. API TIẾP NHẬN LIÊN HỆ
// =====================================================

// 2.1. Gửi thông tin liên hệ đến nhà hàng.
router.post("/", lienHeController.guiLienHe);

// =====================================================
// 3. EXPORT ROUTER
// =====================================================

module.exports = router;
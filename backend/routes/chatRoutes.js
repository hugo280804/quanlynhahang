const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER VÀ MIDDLEWARE
// =====================================================

// Controller xử lý các chức năng trò chuyện.
const chatController = require("../controllers/chatController");

// Middleware xác thực tài khoản đăng nhập.
const {
  authenticateToken,
} = require("../middleware/authMiddleware");

// =====================================================
// 2. XÁC THỰC NGƯỜI DÙNG
// =====================================================

// Tất cả API chat đều yêu cầu người dùng đăng nhập.
router.use(authenticateToken);

// =====================================================
// 3. API QUẢN LÝ TIN NHẮN
// =====================================================

// 3.1. Lấy lịch sử tin nhắn.
router.get("/tin-nhan", chatController.getTinNhan);

// 3.2. Gửi tin nhắn mới.
router.post("/tin-nhan", chatController.guiTinNhan);

// =====================================================
// 4. API QUẢN LÝ TRẠNG THÁI ĐỌC
// =====================================================

// 4.1. Đếm số tin nhắn chưa đọc.
router.get("/chua-doc", chatController.demTinNhanChuaDoc);

// 4.2. Đánh dấu tin nhắn đã đọc.
router.post("/da-doc", chatController.danhDauDaDoc);

// =====================================================
// 5. EXPORT ROUTER
// =====================================================

module.exports = router;
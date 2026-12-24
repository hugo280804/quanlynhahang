const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

// ==========================================
// 1. IMPORT MIDDLEWARE XÁC THỰC VÀ PHÂN QUYỀN
// ==========================================
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// 2. IMPORT CONTROLLER
// ==========================================
const troLyAIController = require("../controllers/troLyAIController");

// ==========================================
// 3. CẤU HÌNH GIỚI HẠN SỐ LẦN GỌI AI
// ==========================================

// 3.1. Giới hạn tối đa 30 yêu cầu trong 15 phút
const gioiHanAI = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.",
  },
});

// ==========================================
// 4. KIỂM TRA XÁC THỰC VÀ PHÂN QUYỀN
// ==========================================

// 4.1. Yêu cầu người dùng đăng nhập
router.use(authenticateToken);

// 4.2. Chỉ cho phép ADMIN truy cập
router.use(authorizeRoles("ADMIN"));

// ==========================================
// 5. API TRỢ LÝ AI
// ==========================================

// 5.1. Gửi tin nhắn và nhận phản hồi từ trợ lý AI
router.post("/chat", gioiHanAI, troLyAIController.chat);

// ==========================================
// 6. EXPORT ROUTER
// ==========================================
module.exports = router;
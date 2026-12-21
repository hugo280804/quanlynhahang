
const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const troLyAIController = require("../controllers/troLyAIController");

// Giới hạn số lần gọi AI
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

// Chỉ ADMIN được truy cập
router.use(authenticateToken);
router.use(authorizeRoles("ADMIN"));

router.post("/chat", gioiHanAI, troLyAIController.chat);

module.exports = router;

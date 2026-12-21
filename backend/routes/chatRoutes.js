const express = require("express");
const router = express.Router();

const chatController = require("../controllers/chatController");
const {
  authenticateToken,
} = require("../middleware/authMiddleware");

// Tất cả API chat đều yêu cầu đăng nhập
router.use(authenticateToken);

// Lấy lịch sử tin nhắn
router.get("/tin-nhan", chatController.getTinNhan);

// Đếm số tin nhắn chưa đọc
router.get("/chua-doc", chatController.demTinNhanChuaDoc);

// Gửi tin nhắn
router.post("/tin-nhan", chatController.guiTinNhan);

// Đánh dấu đã đọc
router.post("/da-doc", chatController.danhDauDaDoc);

module.exports = router;
const express = require("express");
const router = express.Router();

// ==========================================
// 1. IMPORT CONTROLLER
// ==========================================
const thongKeController = require("../controllers/thongKeController");

// ==========================================
// 2. IMPORT MIDDLEWARE XÁC THỰC VÀ PHÂN QUYỀN
// ==========================================
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// 3. API THỐNG KÊ
// ==========================================

// 3.1. Lấy dữ liệu thống kê (Chỉ ADMIN)
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  thongKeController.getThongKe
);

// ==========================================
// 4. EXPORT ROUTER
// ==========================================
module.exports = router;
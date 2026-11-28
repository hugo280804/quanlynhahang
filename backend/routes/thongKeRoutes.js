
const express = require("express");
const router = express.Router();

const thongKeController = require("../controllers/thongKeController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Lấy dữ liệu thống kê
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  thongKeController.getThongKe
);

module.exports = router;

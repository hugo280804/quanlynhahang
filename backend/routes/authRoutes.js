const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

const {
  login,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

// =====================================================
// 2. API XÁC THỰC
// =====================================================

// Đăng nhập nhân viên.
router.post("/login", login);

// Gửi mã OTP khi nhân viên quên mật khẩu.
router.post("/forgot-password", forgotPassword);

// Xác thực OTP và đặt lại mật khẩu.
router.post("/reset-password", resetPassword);

// =====================================================
// 3. EXPORT ROUTER
// =====================================================

module.exports = router;
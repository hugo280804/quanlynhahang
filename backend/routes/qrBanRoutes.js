
const express = require("express");
const router = express.Router();

const controller = require("../controllers/qrBanController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// API công khai - khách quét QR không cần đăng nhập
router.get("/:token/thuc-don", controller.getMenu);
router.get("/:token/don-hang", controller.getOrder);
router.get("/:token", controller.getQrInfo);

router.post("/:token/goi-mon", controller.addItems);

// Chỉ quản trị viên mới được tạo QR
router.post(
  "/ban/:banId/tao-token",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.createToken
);

module.exports = router;

const express = require("express");
const router = express.Router();

const controller = require("../controllers/nhanVienController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Tất cả API bên dưới đều yêu cầu đăng nhập ADMIN
//router.use(authenticateToken);
//router.use(authorizeRoles("ADMIN"));

// Vai trò
router.get("/vai-tro", controller.getRoles);

// Nhân viên
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.post("/", controller.create);
router.put("/:id", controller.update);

// Đổi mật khẩu
router.put("/:id/mat-khau", controller.changePassword);

// Trạng thái
router.patch("/:id/trang-thai", controller.updateStatus);

// Xóa
router.delete("/:id", controller.remove);

module.exports = router;

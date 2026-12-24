const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER VÀ MIDDLEWARE
// =====================================================

// Controller xử lý các chức năng quản lý nhân viên.
const controller = require("../controllers/nhanVienController");

// Middleware xác thực đăng nhập và phân quyền nhân viên.
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// =====================================================
// 2. CẤU HÌNH XÁC THỰC VÀ PHÂN QUYỀN
// =====================================================

// Tất cả API bên dưới đều yêu cầu đăng nhập ADMIN.
// Hiện tại hai middleware đang được tạm thời vô hiệu hóa.

// router.use(authenticateToken);
// router.use(authorizeRoles("ADMIN"));

// =====================================================
// 3. API QUẢN LÝ VAI TRÒ
// =====================================================

// 3.1. Lấy danh sách vai trò nhân viên.
router.get("/vai-tro", controller.getRoles);

// =====================================================
// 4. API QUẢN LÝ NHÂN VIÊN
// =====================================================

// 4.1. Lấy danh sách nhân viên.
router.get("/", controller.getAll);

// 4.2. Lấy thông tin chi tiết nhân viên theo ID.
router.get("/:id", controller.getById);

// 4.3. Thêm nhân viên mới.
router.post("/", controller.create);

// 4.4. Cập nhật thông tin nhân viên.
router.put("/:id", controller.update);

// =====================================================
// 5. API ĐỔI MẬT KHẨU NHÂN VIÊN
// =====================================================

// 5.1. Thay đổi mật khẩu nhân viên theo ID.
router.put("/:id/mat-khau", controller.changePassword);

// =====================================================
// 6. API QUẢN LÝ TRẠNG THÁI NHÂN VIÊN
// =====================================================

// 6.1. Cập nhật trạng thái hoạt động của nhân viên.
router.patch("/:id/trang-thai", controller.updateStatus);

// =====================================================
// 7. API XÓA NHÂN VIÊN
// =====================================================

// 7.1. Xóa nhân viên theo ID.
router.delete("/:id", controller.remove);

// =====================================================
// 8. EXPORT ROUTER
// =====================================================

module.exports = router;
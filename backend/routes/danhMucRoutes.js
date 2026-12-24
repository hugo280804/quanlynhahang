const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng quản lý danh mục món ăn.
const controller = require("../controllers/danhMucController");

// =====================================================
// 2. API LẤY DANH SÁCH VÀ THÔNG TIN DANH MỤC
// =====================================================

// 2.1. Lấy danh sách tất cả danh mục.
router.get("/", controller.getAll);

// 2.2. Lấy thông tin chi tiết danh mục theo ID.
router.get("/:id", controller.getById);

// =====================================================
// 3. API QUẢN LÝ DANH MỤC
// =====================================================

// 3.1. Thêm danh mục mới.
router.post("/", controller.create);

// 3.2. Cập nhật thông tin danh mục.
router.put("/:id", controller.update);

// 3.3. Xóa danh mục.
router.delete("/:id", controller.delete);

// =====================================================
// 4. EXPORT ROUTER
// =====================================================

module.exports = router;
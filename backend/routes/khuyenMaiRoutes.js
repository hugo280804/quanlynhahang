const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng quản lý khuyến mãi.
const controller = require("../controllers/khuyenMaiController");

// =====================================================
// 2. API LẤY DANH SÁCH VÀ THÔNG TIN KHUYẾN MÃI
// =====================================================

// 2.1. Lấy danh sách chương trình khuyến mãi.
router.get("/", controller.getAll);

// 2.2. Lấy thông tin chi tiết chương trình khuyến mãi theo ID.
router.get("/:id", controller.getById);

// =====================================================
// 3. API QUẢN LÝ CHƯƠNG TRÌNH KHUYẾN MÃI
// =====================================================

// 3.1. Thêm chương trình khuyến mãi mới.
router.post("/", controller.create);

// 3.2. Cập nhật thông tin chương trình khuyến mãi.
router.put("/:id", controller.update);

// 3.3. Xóa chương trình khuyến mãi.
router.delete("/:id", controller.remove);

// =====================================================
// 4. EXPORT ROUTER
// =====================================================

module.exports = router;
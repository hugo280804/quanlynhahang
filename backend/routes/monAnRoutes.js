const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng quản lý món ăn.
const controller = require("../controllers/monAnController");

// =====================================================
// 2. API LẤY DANH SÁCH VÀ THÔNG TIN MÓN ĂN
// =====================================================

// 2.1. Lấy danh sách món ăn.
router.get("/", controller.getAll);

// 2.2. Lấy thông tin chi tiết món ăn theo ID.
router.get("/:id", controller.getById);

// =====================================================
// 3. API QUẢN LÝ MÓN ĂN
// =====================================================

// 3.1. Thêm món ăn mới.
router.post("/", controller.create);

// 3.2. Cập nhật thông tin món ăn.
router.put("/:id", controller.update);

// 3.3. Xóa món ăn.
router.delete("/:id", controller.delete);

// =====================================================
// 4. EXPORT ROUTER
// =====================================================

module.exports = router;
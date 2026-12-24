const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng quản lý combo.
const controller = require("../controllers/comboController");

// =====================================================
// 2. API LẤY DANH SÁCH VÀ THÔNG TIN COMBO
// =====================================================

// 2.1. Lấy danh sách tất cả combo.
router.get("/", controller.getAll);

// 2.2. Lấy danh sách món ăn đang bán để lựa chọn vào combo.
router.get("/mon-an", controller.getAvailableDishes);

// 2.3. Lấy thông tin chi tiết combo theo ID.
router.get("/:id", controller.getById);

// =====================================================
// 3. API QUẢN LÝ COMBO
// =====================================================

// 3.1. Thêm combo mới.
router.post("/", controller.create);

// 3.2. Cập nhật thông tin combo.
router.put("/:id", controller.update);

// 3.3. Xóa combo.
router.delete("/:id", controller.delete);

// =====================================================
// 4. EXPORT ROUTER
// =====================================================

module.exports = router;
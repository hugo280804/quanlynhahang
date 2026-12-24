const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng quản lý bàn ăn.
const banAnController = require("../controllers/banAnController");

// =====================================================
// 2. API QUẢN LÝ BÀN ĂN
// =====================================================

// 2.1. Lấy danh sách tất cả bàn ăn.
router.get("/", banAnController.getAll);

// 2.2. Lấy thông tin bàn ăn theo ID.
router.get("/:id", banAnController.getById);

// 2.3. Thêm bàn ăn mới.
router.post("/", banAnController.create);

// 2.4. Cập nhật thông tin bàn ăn.
router.put("/:id", banAnController.update);

// 2.5. Xóa bàn ăn.
router.delete("/:id", banAnController.delete);

// =====================================================
// 3. EXPORT ROUTER
// =====================================================

module.exports = router;
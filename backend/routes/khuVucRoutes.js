const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng quản lý khu vực nhà hàng.
const KhuVucController = require("../controllers/khuVucController");

// =====================================================
// 2. API LẤY DANH SÁCH VÀ THÔNG TIN KHU VỰC
// =====================================================

// 2.1. Lấy danh sách tất cả khu vực.
router.get("/", KhuVucController.getAll);

// 2.2. Lấy thông tin chi tiết khu vực theo ID.
router.get("/:id", KhuVucController.getById);

// =====================================================
// 3. API QUẢN LÝ KHU VỰC
// =====================================================

// 3.1. Thêm khu vực mới.
router.post("/", KhuVucController.create);

// 3.2. Cập nhật thông tin khu vực.
router.put("/:id", KhuVucController.update);

// 3.3. Xóa khu vực.
router.delete("/:id", KhuVucController.delete);

// =====================================================
// 4. EXPORT ROUTER
// =====================================================

module.exports = router;
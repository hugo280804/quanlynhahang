const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller xử lý các chức năng quản lý thông báo.
const controller = require("../controllers/thongBaoController");

// =====================================================
// 2. API LẤY DANH SÁCH THÔNG BÁO
// =====================================================

// 2.1. Lấy danh sách thông báo.
// Không yêu cầu đăng nhập khi xem thông báo.
router.get("/", controller.getAll);

// =====================================================
// 3. API QUẢN LÝ TRẠNG THÁI ĐỌC THÔNG BÁO
// =====================================================

// 3.1. Đánh dấu tất cả thông báo là đã đọc.
router.put("/doc-tat-ca", controller.markAllRead);

// 3.2. Đánh dấu một thông báo cụ thể là đã đọc theo ID.
router.put("/:id/da-doc", controller.markRead);

// =====================================================
// 4. EXPORT ROUTER
// =====================================================

module.exports = router;
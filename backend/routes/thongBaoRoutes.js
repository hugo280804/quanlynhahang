
const express = require("express");
const router = express.Router();

const controller = require("../controllers/thongBaoController");

// Không yêu cầu đăng nhập khi xem thông báo
router.get("/", controller.getAll);

// Đánh dấu tất cả đã đọc
router.put("/doc-tat-ca", controller.markAllRead);

// Đánh dấu một thông báo đã đọc
router.put("/:id/da-doc", controller.markRead);

module.exports = router;

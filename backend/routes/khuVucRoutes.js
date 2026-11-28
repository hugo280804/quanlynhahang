
const express = require("express");
const router = express.Router();

const KhuVucController = require("../controllers/khuVucController");

// Lấy danh sách khu vực
router.get("/", KhuVucController.getAll);

// Lấy chi tiết khu vực
router.get("/:id", KhuVucController.getById);

// Thêm khu vực
router.post("/", KhuVucController.create);

// Cập nhật khu vực
router.put("/:id", KhuVucController.update);

// Xóa khu vực
router.delete("/:id", KhuVucController.delete);

module.exports = router;

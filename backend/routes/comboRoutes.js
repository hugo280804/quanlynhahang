
const express = require("express");
const router = express.Router();
const controller = require("../controllers/comboController");

// Danh sách combo
router.get("/", controller.getAll);

// Danh sách món ăn đang bán để chọn vào combo
router.get("/mon-an", controller.getAvailableDishes);

// Chi tiết combo
router.get("/:id", controller.getById);

// Thêm combo
router.post("/", controller.create);

// Cập nhật combo
router.put("/:id", controller.update);

// Xóa combo
router.delete("/:id", controller.delete);

module.exports = router;

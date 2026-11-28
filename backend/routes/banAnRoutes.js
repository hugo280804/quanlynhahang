const express = require("express");
const router = express.Router();

const banAnController = require("../controllers/banAnController");

router.get("/", banAnController.getAll);
router.get("/:id", banAnController.getById);
router.post("/", banAnController.create);
router.put("/:id", banAnController.update);
router.delete("/:id", banAnController.delete);

module.exports = router;


const express = require("express");
const router = express.Router();

const lienHeController = require("../controllers/lienHeController");

router.post("/", lienHeController.guiLienHe);

module.exports = router;


const express = require("express");
const router = express.Router();
const controller = require("../controllers/thanhToanController");

router.get(
  "/cho-thanh-toan",
  controller.getPendingInvoices
);

router.get(
  "/:id",
  controller.getInvoiceById
);

router.post(
  "/:id/thanh-toan",
  controller.pay
);

module.exports = router;

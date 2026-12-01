
const model = require("../models/phieuNhapModel");
const {
  HttpError,
  asyncHandler,
  parseNhapItems,
} = require("../utils/helpers");

const nhanVienId = (req) =>
  Number(
    req.get("x-nhan-vien-id") ||
    req.body.nhan_vien_id ||
    process.env.DEFAULT_NHAN_VIEN_ID ||
    1
  );

// DANH SÁCH PHIẾU NHẬP
exports.list = asyncHandler(async (req, res) => {
  res.json(await model.list());
});

// CHI TIẾT PHIẾU NHẬP
exports.get = asyncHandler(async (req, res) => {
  const p = await model.get(req.params.id);

  if (!p) {
    throw new HttpError(404, "Không tìm thấy phiếu nhập");
  }

  res.json(p);
});

// TẠO PHIẾU NHẬP
exports.create = asyncHandler(async (req, res) => {
  console.log(
    "DỮ LIỆU NHẬP GỐC:",
    JSON.stringify(req.body.items, null, 2)
  );

  const items = parseNhapItems(req.body.items);

  console.log(
    "DỮ LIỆU SAU KHI KIỂM TRA:",
    JSON.stringify(items, null, 2)
  );

  if (!items.length) {
    throw new HttpError(400, "Phiếu nhập phải có nguyên liệu");
  }

  const p = await model.create({
    nhan_vien_id: nhanVienId(req),
    ghi_chu: req.body.ghi_chu || null,
    items,
  });

  res.status(201).json(p);
});
// LỊCH SỬ NHẬP THEO NGUYÊN LIỆU
exports.lichSuNhap = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "ID nguyên liệu không hợp lệ");
  }

  const data = await model.lichSuNhap(id);

  res.json({
    success: true,
    data
  });
});
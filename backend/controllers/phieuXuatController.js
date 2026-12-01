
const model = require("../models/phieuXuatModel");
const { HttpError, asyncHandler } = require("../utils/helpers");

const nhanVienId = (req) =>
  Number(
    req.get("x-nhan-vien-id") ||
      req.body.nhan_vien_id ||
      process.env.DEFAULT_NHAN_VIEN_ID ||
      1
  );

// Chuẩn hóa danh sách nguyên liệu xuất kho
const parseXuatItems = (raw) =>
  Array.isArray(raw)
    ? raw.map((i) => ({
        nguyen_lieu_id: Number(i.nguyen_lieu_id),
        so_luong: Number(i.so_luong),
      }))
    : [];

exports.list = asyncHandler(async (req, res) => {
  res.json(await model.list());
});

exports.get = asyncHandler(async (req, res) => {
  const p = await model.get(req.params.id);

  if (!p) {
    throw new HttpError(404, "Không tìm thấy phiếu xuất");
  }

  res.json(p);
});

exports.create = asyncHandler(async (req, res) => {
  const items = parseXuatItems(req.body.items);

  if (!items.length) {
    throw new HttpError(400, "Phiếu xuất phải có nguyên liệu");
  }

  for (const item of items) {
    if (
      !Number.isInteger(item.nguyen_lieu_id) ||
      item.nguyen_lieu_id <= 0 ||
      !Number.isFinite(item.so_luong) ||
      item.so_luong <= 0
    ) {
      throw new HttpError(400, "Thông tin nguyên liệu xuất không hợp lệ");
    }
  }

  const p = await model.create({
    nhan_vien_id: nhanVienId(req),
    ly_do: req.body.ly_do || "khac",
    ghi_chu: req.body.ghi_chu || null,
    items,
  });

  res.status(201).json(p);
});

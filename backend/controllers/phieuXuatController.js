const model = require("../models/phieuXuatModel");
const { HttpError, asyncHandler } = require("../utils/helpers");

const nhanVienId = (req) =>
  Number(
    req.get("x-nhan-vien-id") ||
      req.body.nhan_vien_id ||
      process.env.DEFAULT_NHAN_VIEN_ID ||
      1
  );

// Giữ lại lo_id (nếu có) để xuất đúng lô.
// parseQtyItems cũ chỉ giữ nguyen_lieu_id và so_luong nên sẽ làm mất lo_id.
const parseXuatItems = (raw) =>
  Array.isArray(raw)
    ? raw.map((i) => ({
        nguyen_lieu_id: Number(i.nguyen_lieu_id),
        so_luong: Number(i.so_luong),
        lo_id: i.lo_id ? Number(i.lo_id) : null,
      }))
    : [];

exports.list = asyncHandler(async (req, res) =>
  res.json(await model.list())
);

exports.get = asyncHandler(async (req, res) => {
  const p = await model.get(req.params.id);

  if (!p) throw new HttpError(404, "Không tìm thấy phiếu xuất");

  res.json(p);
});

exports.create = asyncHandler(async (req, res) => {
  const p = await model.create({
    nhan_vien_id: nhanVienId(req),
    ly_do: req.body.ly_do || "khac",
    ghi_chu: req.body.ghi_chu,
    items: parseXuatItems(req.body.items),
  });

  res.status(201).json(p);
});
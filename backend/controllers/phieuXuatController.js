
const model = require("../models/phieuXuatModel");
const { HttpError, asyncHandler } = require("../utils/helpers");
const ghiNhatKy = require("../utils/ghiNhatKy");

// ==========================================
// LẤY ID NHÂN VIÊN
// ==========================================
const nhanVienId = (req) =>
  Number(
    req.get("x-nhan-vien-id") ||
      req.body.nhan_vien_id ||
      process.env.DEFAULT_NHAN_VIEN_ID ||
      1
  );

// ==========================================
// CHUẨN HÓA DANH SÁCH NGUYÊN LIỆU XUẤT KHO
// ==========================================
const parseXuatItems = (raw) =>
  Array.isArray(raw)
    ? raw.map((i) => ({
        nguyen_lieu_id: Number(i.nguyen_lieu_id),
        so_luong: Number(i.so_luong),
      }))
    : [];

// ==========================================
// DANH SÁCH PHIẾU XUẤT
// ==========================================
exports.list = asyncHandler(async (req, res) => {
  res.json(await model.list());
});

// ==========================================
// CHI TIẾT PHIẾU XUẤT
// ==========================================
exports.get = asyncHandler(async (req, res) => {
  const p = await model.get(req.params.id);

  if (!p) {
    throw new HttpError(404, "Không tìm thấy phiếu xuất");
  }

  res.json(p);
});

// ==========================================
// TẠO PHIẾU XUẤT
// ==========================================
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

  // Lấy ID phiếu xuất từ kết quả model
  const phieuXuatId =
    p?.id ??
    p?.phieu_xuat_id ??
    p?.ma_phieu_xuat ??
    null;

  // Ghi nhật ký sau khi xuất kho thành công
  await ghiNhatKy(
    req,
    "THEM_MOI",
    "PHIEU_XUAT",
    phieuXuatId,
    `Tạo phiếu xuất kho gồm ${items.length} loại nguyên liệu. Lý do: ${
      req.body.ly_do || "khac"
    }`
  );

  res.status(201).json(p);
});

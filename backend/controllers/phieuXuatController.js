// ======================================================
// 1. IMPORT MODEL VÀ CÁC TIỆN ÍCH
// ======================================================

const model = require("../models/phieuXuatModel");

const {
  HttpError,
  asyncHandler,
} = require("../utils/helpers");

const ghiNhatKy = require("../utils/ghiNhatKy");

// ======================================================
// 2. LẤY ID NHÂN VIÊN THỰC HIỆN
// ======================================================

// ------------------------------------------------------
// 2.1. Xác định ID nhân viên từ request hoặc cấu hình hệ thống
// ------------------------------------------------------

const nhanVienId = (req) =>
  Number(
    req.get("x-nhan-vien-id") ||
      req.body.nhan_vien_id ||
      process.env.DEFAULT_NHAN_VIEN_ID ||
      1
  );

// ======================================================
// 3. CHUẨN HÓA DANH SÁCH NGUYÊN LIỆU XUẤT KHO
// ======================================================

// ------------------------------------------------------
// 3.1. Chuyển đổi dữ liệu số lượng và ID nguyên liệu
// ------------------------------------------------------

const parseXuatItems = (raw) =>
  Array.isArray(raw)
    ? raw.map((i) => ({
        nguyen_lieu_id: Number(i.nguyen_lieu_id),
        so_luong: Number(i.so_luong),
      }))
    : [];

// ======================================================
// 4. LẤY DANH SÁCH PHIẾU XUẤT
// ======================================================

exports.list = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 4.1. Lấy danh sách phiếu xuất từ model
  // --------------------------------------------------

  const data = await model.list();

  // --------------------------------------------------
  // 4.2. Trả về kết quả
  // --------------------------------------------------

  return res.json(data);
});

// ======================================================
// 5. LẤY CHI TIẾT PHIẾU XUẤT
// ======================================================

exports.get = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 5.1. Tìm phiếu xuất theo ID
  // --------------------------------------------------

  const p = await model.get(req.params.id);

  if (!p) {
    throw new HttpError(404, "Không tìm thấy phiếu xuất");
  }

  // --------------------------------------------------
  // 5.2. Trả về thông tin phiếu xuất
  // --------------------------------------------------

  return res.json(p);
});

// ======================================================
// 6. TẠO PHIẾU XUẤT KHO
// ======================================================

exports.create = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 6.1. CHUẨN HÓA DANH SÁCH NGUYÊN LIỆU
  // --------------------------------------------------

  const items = parseXuatItems(req.body.items);

  if (!items.length) {
    throw new HttpError(400, "Phiếu xuất phải có nguyên liệu");
  }

  // --------------------------------------------------
  // 6.2. KIỂM TRA THÔNG TIN TỪNG NGUYÊN LIỆU
  // --------------------------------------------------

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

  // --------------------------------------------------
  // 6.3. TẠO PHIẾU XUẤT TRONG DATABASE
  // --------------------------------------------------

  const p = await model.create({
    nhan_vien_id: nhanVienId(req),
    ly_do: req.body.ly_do || "khac",
    ghi_chu: req.body.ghi_chu || null,
    items,
  });

  // --------------------------------------------------
  // 6.4. LẤY ID HOẶC MÃ PHIẾU XUẤT VỪA TẠO
  // --------------------------------------------------

  const phieuXuatId =
    p?.id ??
    p?.phieu_xuat_id ??
    p?.ma_phieu_xuat ??
    null;

  // --------------------------------------------------
  // 6.5. GHI NHẬT KÝ TẠO PHIẾU XUẤT
  // --------------------------------------------------

  await ghiNhatKy(
    req,
    "THEM_MOI",
    "PHIEU_XUAT",
    phieuXuatId,
    `Tạo phiếu xuất kho gồm ${items.length} loại nguyên liệu. Lý do: ${
      req.body.ly_do || "khac"
    }`
  );

  // --------------------------------------------------
  // 6.6. TRẢ VỀ KẾT QUẢ
  // --------------------------------------------------

  return res.status(201).json(p);
});
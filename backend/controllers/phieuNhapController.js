// ======================================================
// 1. IMPORT MODEL VÀ CÁC TIỆN ÍCH
// ======================================================

const model = require("../models/phieuNhapModel");

const {
  HttpError,
  asyncHandler,
  parseNhapItems,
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
// 3. LẤY DANH SÁCH PHIẾU NHẬP
// ======================================================

exports.list = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 3.1. Lấy toàn bộ danh sách phiếu nhập
  // --------------------------------------------------

  const data = await model.list();

  // --------------------------------------------------
  // 3.2. Trả về kết quả
  // --------------------------------------------------

  return res.json(data);
});

// ======================================================
// 4. LẤY CHI TIẾT PHIẾU NHẬP
// ======================================================

exports.get = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 4.1. Tìm phiếu nhập theo ID
  // --------------------------------------------------

  const p = await model.get(req.params.id);

  if (!p) {
    throw new HttpError(404, "Không tìm thấy phiếu nhập");
  }

  // --------------------------------------------------
  // 4.2. Trả về thông tin phiếu nhập
  // --------------------------------------------------

  return res.json(p);
});

// ======================================================
// 5. TẠO PHIẾU NHẬP KHO
// ======================================================

exports.create = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 5.1. KIỂM TRA DỮ LIỆU NGUYÊN LIỆU BAN ĐẦU
  // --------------------------------------------------

  console.log(
    "DỮ LIỆU NHẬP GỐC:",
    JSON.stringify(req.body.items, null, 2)
  );

  // --------------------------------------------------
  // 5.2. PHÂN TÍCH VÀ KIỂM TRA DANH SÁCH NGUYÊN LIỆU
  // --------------------------------------------------

  const items = parseNhapItems(req.body.items);

  console.log(
    "DỮ LIỆU SAU KHI KIỂM TRA:",
    JSON.stringify(items, null, 2)
  );

  if (!items.length) {
    throw new HttpError(400, "Phiếu nhập phải có nguyên liệu");
  }

  // --------------------------------------------------
  // 5.3. TẠO PHIẾU NHẬP TRONG DATABASE
  // --------------------------------------------------

  const p = await model.create({
    nhan_vien_id: nhanVienId(req),
    ghi_chu: req.body.ghi_chu || null,
    items,
  });

  // --------------------------------------------------
  // 5.4. LẤY ID HOẶC MÃ PHIẾU NHẬP VỪA TẠO
  // --------------------------------------------------

  const phieuNhapId =
    p?.id ??
    p?.phieu_nhap_id ??
    p?.ma_phieu_nhap ??
    null;

  // --------------------------------------------------
  // 5.5. GHI NHẬT KÝ TẠO PHIẾU NHẬP
  // --------------------------------------------------

  await ghiNhatKy(
    req,
    "THEM_MOI",
    "PHIEU_NHAP",
    phieuNhapId,
    `Tạo phiếu nhập kho gồm ${items.length} loại nguyên liệu`
  );

  // --------------------------------------------------
  // 5.6. TRẢ VỀ KẾT QUẢ
  // --------------------------------------------------

  return res.status(201).json(p);
});

// ======================================================
// 6. LẤY LỊCH SỬ NHẬP THEO NGUYÊN LIỆU
// ======================================================

exports.lichSuNhap = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 6.1. KIỂM TRA ID NGUYÊN LIỆU
  // --------------------------------------------------

  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "ID nguyên liệu không hợp lệ");
  }

  // --------------------------------------------------
  // 6.2. LẤY LỊCH SỬ NHẬP KHO
  // --------------------------------------------------

  const data = await model.lichSuNhap(id);

  // --------------------------------------------------
  // 6.3. TRẢ VỀ KẾT QUẢ
  // --------------------------------------------------

  return res.json({
    success: true,
    data,
  });
});
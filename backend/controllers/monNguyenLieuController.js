
const model = require("../models/monNguyenLieuModel");
const {
  HttpError,
  asyncHandler,
  parseQtyItems,
} = require("../utils/helpers");
const ghiNhatKy = require("../utils/ghiNhatKy");

// ==========================================
// LẤY DANH SÁCH MÓN ĂN - KHÔNG GHI NHẬT KÝ
// ==========================================
exports.list = asyncHandler(async (req, res) => {
  res.json(await model.all());
});

// ==========================================
// LẤY CHI TIẾT MÓN ĂN - KHÔNG GHI NHẬT KÝ
// ==========================================
exports.get = asyncHandler(async (req, res) => {
  const m = await model.get(req.params.id);

  if (!m) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  res.json(m);
});

// ==========================================
// THIẾT LẬP ĐỊNH MỨC NGUYÊN LIỆU
// ==========================================
exports.setDinhMuc = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const items = parseQtyItems(req.body.items);

  // Kiểm tra món ăn tồn tại
  const monAn = await model.get(id);

  if (!monAn) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  // Lưu định mức
  const result = await model.setDinhMuc(id, items);

  // Ghi nhật ký sau khi lưu thành công
  await ghiNhatKy(
    req,
    "CAP_NHAT",
    "DINH_MUC_MON",
    id,
    `Cập nhật định mức nguyên liệu cho món ${monAn.ten || `ID ${id}`}`
  );

  res.json(result);
});

// ==========================================
// CHẾ BIẾN MÓN ĂN
// ==========================================
exports.cheBien = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const soPhan = Number(req.body.so_phan || 1);

  if (!Number.isInteger(soPhan) || soPhan < 1) {
    throw new HttpError(
      400,
      "Số phần phải là số nguyên dương"
    );
  }

  const nv = Number(
    req.get("x-nhan-vien-id") ||
    process.env.DEFAULT_NHAN_VIEN_ID ||
    1
  );

  // Kiểm tra món ăn tồn tại
  const monAn = await model.get(id);

  if (!monAn) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  // Thực hiện chế biến
  const result = await model.cheBien(id, soPhan, nv);

  // Ghi nhật ký sau khi chế biến thành công
  await ghiNhatKy(
    req,
    "CHE_BIEN",
    "MON_AN",
    id,
    `Chế biến ${soPhan} phần món ${monAn.ten || `ID ${id}`}`
  );

  res.status(201).json(result);
});

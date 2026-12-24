// ======================================================
// 1. IMPORT MODEL VÀ CÁC TIỆN ÍCH
// ======================================================

const model = require("../models/monNguyenLieuModel");

const {
  HttpError,
  asyncHandler,
  parseQtyItems,
} = require("../utils/helpers");

const ghiNhatKy = require("../utils/ghiNhatKy");

// ======================================================
// 2. LẤY DANH SÁCH MÓN ĂN
// ======================================================
// GET /api/mon-nguyen-lieu
// Không ghi nhật ký vì đây là thao tác xem dữ liệu.
// ======================================================

exports.list = asyncHandler(async (req, res) => {
  const data = await model.all();

  return res.json(data);
});

// ======================================================
// 3. LẤY CHI TIẾT MÓN ĂN
// ======================================================
// GET /api/mon-nguyen-lieu/:id
// Không ghi nhật ký vì đây là thao tác xem dữ liệu.
// ======================================================

exports.get = asyncHandler(async (req, res) => {
  // Lấy thông tin món ăn theo ID.
  const m = await model.get(req.params.id);

  // Kiểm tra món ăn có tồn tại không.
  if (!m) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  return res.json(m);
});

// ======================================================
// 4. THIẾT LẬP ĐỊNH MỨC NGUYÊN LIỆU
// ======================================================
// PUT /api/mon-nguyen-lieu/:id/dinh-muc
// Cập nhật danh sách nguyên liệu và số lượng cần thiết
// để chế biến một phần món ăn.
// ======================================================

exports.setDinhMuc = asyncHandler(async (req, res) => {
  const id = req.params.id;

  // Phân tích và kiểm tra danh sách nguyên liệu đầu vào.
  const items = parseQtyItems(req.body.items);

  // --------------------------------------------------
  // 4.1. KIỂM TRA MÓN ĂN TỒN TẠI
  // --------------------------------------------------

  const monAn = await model.get(id);

  if (!monAn) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  // --------------------------------------------------
  // 4.2. LƯU ĐỊNH MỨC NGUYÊN LIỆU
  // --------------------------------------------------

  const result = await model.setDinhMuc(id, items);

  // --------------------------------------------------
  // 4.3. GHI NHẬT KÝ THAO TÁC
  // --------------------------------------------------

  await ghiNhatKy(
    req,
    "CAP_NHAT",
    "DINH_MUC_MON",
    id,
    `Cập nhật định mức nguyên liệu cho món ${monAn.ten || `ID ${id}`}`
  );

  return res.json(result);
});

// ======================================================
// 5. CHẾ BIẾN MÓN ĂN
// ======================================================
// POST /api/mon-nguyen-lieu/:id/che-bien
// Thực hiện chế biến món ăn và xử lý nguyên liệu
// theo định mức đã thiết lập.
// ======================================================

exports.cheBien = asyncHandler(async (req, res) => {
  const id = req.params.id;

  // --------------------------------------------------
  // 5.1. KIỂM TRA SỐ PHẦN CHẾ BIẾN
  // --------------------------------------------------

  const soPhan = Number(req.body.so_phan || 1);

  if (!Number.isInteger(soPhan) || soPhan < 1) {
    throw new HttpError(
      400,
      "Số phần phải là số nguyên dương"
    );
  }

  // --------------------------------------------------
  // 5.2. XÁC ĐỊNH NHÂN VIÊN THỰC HIỆN
  // --------------------------------------------------

  const nv = Number(
    req.get("x-nhan-vien-id") ||
    process.env.DEFAULT_NHAN_VIEN_ID ||
    1
  );

  // --------------------------------------------------
  // 5.3. KIỂM TRA MÓN ĂN TỒN TẠI
  // --------------------------------------------------

  const monAn = await model.get(id);

  if (!monAn) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  // --------------------------------------------------
  // 5.4. THỰC HIỆN CHẾ BIẾN
  // --------------------------------------------------

  const result = await model.cheBien(id, soPhan, nv);

  // --------------------------------------------------
  // 5.5. GHI NHẬT KÝ CHẾ BIẾN
  // --------------------------------------------------

  await ghiNhatKy(
    req,
    "CHE_BIEN",
    "MON_AN",
    id,
    `Chế biến ${soPhan} phần món ${monAn.ten || `ID ${id}`}`
  );

  return res.status(201).json(result);
});
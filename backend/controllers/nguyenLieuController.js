// ======================================================
// 1. IMPORT MODEL VÀ CÁC TIỆN ÍCH
// ======================================================

const model = require("../models/nguyenLieuModel");

const {
  HttpError,
  asyncHandler,
} = require("../utils/helpers");

const ghiNhatKy = require("../utils/ghiNhatKy");

// ======================================================
// 2. KIỂM TRA VÀ CHUẨN HÓA DỮ LIỆU NGUYÊN LIỆU
// ======================================================

// ------------------------------------------------------
// 2.1. Kiểm tra dữ liệu trước khi thêm hoặc cập nhật
// ------------------------------------------------------

function validate(b) {
  // Kiểm tra tên và đơn vị nguyên liệu.
  if (!b.ten?.trim() || !b.don_vi?.trim()) {
    throw new HttpError(400, "Cần nhập tên và đơn vị");
  }

  // Kiểm tra số lượng tồn tối thiểu.
  const min = Number(b.ton_toi_thieu || 0);

  if (!Number.isFinite(min) || min < 0) {
    throw new HttpError(400, "Tồn tối thiểu không hợp lệ");
  }

  // Lấy hạn sử dụng, mặc định là null nếu không có.
  let han_su_dung = b.han_su_dung || null;

  // Kiểm tra định dạng và tính hợp lệ của ngày hết hạn.
  if (han_su_dung !== null) {
    if (
      typeof han_su_dung !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(han_su_dung)
    ) {
      throw new HttpError(400, "Hạn sử dụng không hợp lệ");
    }

    const date = new Date(`${han_su_dung}T00:00:00`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== han_su_dung
    ) {
      throw new HttpError(400, "Ngày hết hạn không hợp lệ");
    }
  }

  // Trả về dữ liệu đã được chuẩn hóa.
  return {
    ten: b.ten.trim(),
    don_vi: b.don_vi.trim(),
    ton_toi_thieu: min,
    han_su_dung,
  };
}

// ======================================================
// 3. LẤY DANH SÁCH NGUYÊN LIỆU
// ======================================================
// GET /api/nguyen-lieu
// Hỗ trợ lọc các nguyên liệu sắp hết.
// ======================================================

exports.list = asyncHandler(async (req, res) => {
  const data = await model.all({
    sapHet: req.query.sap_het === "1",
  });

  return res.json(data);
});

// ======================================================
// 4. THÊM NGUYÊN LIỆU
// ======================================================
// POST /api/nguyen-lieu
// ======================================================

exports.create = asyncHandler(async (req, res) => {
  // --------------------------------------------------
  // 4.1. KIỂM TRA VÀ CHUẨN HÓA DỮ LIỆU
  // --------------------------------------------------

  const data = validate(req.body);

  // --------------------------------------------------
  // 4.2. THÊM NGUYÊN LIỆU VÀO DATABASE
  // --------------------------------------------------

  const result = await model.create(data);

  // --------------------------------------------------
  // 4.3. LẤY ID NGUYÊN LIỆU VỪA TẠO
  // --------------------------------------------------

  const nguyenLieuId =
    result?.id ??
    result?.nguyen_lieu_id ??
    result?.insertId ??
    null;

  // --------------------------------------------------
  // 4.4. GHI NHẬT KÝ THAO TÁC
  // --------------------------------------------------

  await ghiNhatKy(
    req,
    "THEM_MOI",
    "NGUYEN_LIEU",
    nguyenLieuId,
    `Thêm nguyên liệu ${data.ten}`
  );

  return res.status(201).json(result);
});

// ======================================================
// 5. CẬP NHẬT NGUYÊN LIỆU
// ======================================================
// PUT /api/nguyen-lieu/:id
// ======================================================

exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;

  // --------------------------------------------------
  // 5.1. KIỂM TRA NGUYÊN LIỆU TỒN TẠI
  // --------------------------------------------------

  const current = await model.get(id);

  if (!current) {
    throw new HttpError(404, "Không tìm thấy nguyên liệu");
  }

  // --------------------------------------------------
  // 5.2. KIỂM TRA VÀ CHUẨN HÓA DỮ LIỆU CẬP NHẬT
  // --------------------------------------------------

  const data = validate(req.body);

  // --------------------------------------------------
  // 5.3. CẬP NHẬT THÔNG TIN NGUYÊN LIỆU
  // --------------------------------------------------

  const result = await model.update(id, data);

  // --------------------------------------------------
  // 5.4. GHI NHẬT KÝ THAO TÁC
  // --------------------------------------------------

  await ghiNhatKy(
    req,
    "CAP_NHAT",
    "NGUYEN_LIEU",
    id,
    `Cập nhật nguyên liệu ${current.ten} thành ${data.ten}`
  );

  return res.json(result);
});

// ======================================================
// 6. NGỪNG SỬ DỤNG NGUYÊN LIỆU
// ======================================================
// DELETE /api/nguyen-lieu/:id
// Thực hiện ngừng sử dụng thay vì xóa dữ liệu nguyên liệu.
// ======================================================

exports.remove = asyncHandler(async (req, res) => {
  const id = req.params.id;

  // --------------------------------------------------
  // 6.1. KIỂM TRA NGUYÊN LIỆU TỒN TẠI
  // --------------------------------------------------

  const current = await model.get(id);

  if (!current) {
    throw new HttpError(404, "Không tìm thấy nguyên liệu");
  }

  // --------------------------------------------------
  // 6.2. THỰC HIỆN NGỪNG SỬ DỤNG
  // --------------------------------------------------

  const deactivated = await model.deactivate(id);

  if (!deactivated) {
    throw new HttpError(404, "Không tìm thấy nguyên liệu");
  }

  // --------------------------------------------------
  // 6.3. GHI NHẬT KÝ THAO TÁC
  // --------------------------------------------------

  await ghiNhatKy(
    req,
    "NGUNG_SU_DUNG",
    "NGUYEN_LIEU",
    id,
    `Ngừng sử dụng nguyên liệu ${current.ten}`
  );

  // Trả về HTTP 204 khi xử lý thành công.
  return res.status(204).end();
});

const model = require('../models/nguyenLieuModel');
const { HttpError, asyncHandler } = require('../utils/helpers');

function validate(b) {
  if (!b.ten?.trim() || !b.don_vi?.trim()) {
    throw new HttpError(400, 'Cần nhập tên và đơn vị');
  }

  const min = Number(b.ton_toi_thieu || 0);

  if (!Number.isFinite(min) || min < 0) {
    throw new HttpError(400, 'Tồn tối thiểu không hợp lệ');
  }

  let han_su_dung = b.han_su_dung || null;

  if (han_su_dung !== null) {
    if (
      typeof han_su_dung !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(han_su_dung)
    ) {
      throw new HttpError(400, 'Hạn sử dụng không hợp lệ');
    }

    const date = new Date(`${han_su_dung}T00:00:00`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== han_su_dung
    ) {
      throw new HttpError(400, 'Ngày hết hạn không hợp lệ');
    }
  }

  return {
    ten: b.ten.trim(),
    don_vi: b.don_vi.trim(),
    ton_toi_thieu: min,
    han_su_dung
  };
}

// DANH SÁCH NGUYÊN LIỆU
exports.list = asyncHandler(async (req, res) => {
  res.json(
    await model.all({
      sapHet: req.query.sap_het === '1'
    })
  );
});

// THÊM NGUYÊN LIỆU
exports.create = asyncHandler(async (req, res) => {
  res.status(201).json(
    await model.create(validate(req.body))
  );
});

// CẬP NHẬT NGUYÊN LIỆU
exports.update = asyncHandler(async (req, res) => {
  if (!(await model.get(req.params.id))) {
    throw new HttpError(404, 'Không tìm thấy nguyên liệu');
  }

  res.json(
    await model.update(req.params.id, validate(req.body))
  );
});

// NGỪNG SỬ DỤNG NGUYÊN LIỆU
exports.remove = asyncHandler(async (req, res) => {
  if (!(await model.deactivate(req.params.id))) {
    throw new HttpError(404, 'Không tìm thấy nguyên liệu');
  }

  res.status(204).end();
});

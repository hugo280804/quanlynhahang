const model = require('../models/nguyenLieuModel');
const { HttpError, asyncHandler } = require('../utils/helpers');

function validate(b) {
  if (!b.ten?.trim() || !b.don_vi?.trim()) throw new HttpError(400, 'Cần nhập tên và đơn vị');
  const min = Number(b.ton_toi_thieu || 0);
  if (!(min >= 0)) throw new HttpError(400, 'Tồn tối thiểu không hợp lệ');
  return { ten: b.ten.trim(), don_vi: b.don_vi.trim(), ton_toi_thieu: min };
}

exports.list = asyncHandler(async (req, res) => res.json(await model.all({ sapHet: req.query.sap_het === '1' })));

exports.create = asyncHandler(async (req, res) => res.status(201).json(await model.create(validate(req.body))));

exports.update = asyncHandler(async (req, res) => {
  if (!(await model.get(req.params.id))) throw new HttpError(404, 'Không tìm thấy nguyên liệu');
  res.json(await model.update(req.params.id, validate(req.body)));
});

exports.remove = asyncHandler(async (req, res) => {
  if (!(await model.deactivate(req.params.id))) throw new HttpError(404, 'Không tìm thấy nguyên liệu');
  res.status(204).end();
});

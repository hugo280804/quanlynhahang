const model = require('../models/monNguyenLieuModel');
const { HttpError, asyncHandler, parseQtyItems } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => res.json(await model.all()));

exports.get = asyncHandler(async (req, res) => {
  const m = await model.get(req.params.id);
  if (!m) throw new HttpError(404, 'Không tìm thấy món');
  res.json(m);
});

exports.setDinhMuc = asyncHandler(async (req, res) => {
  res.json(await model.setDinhMuc(req.params.id, parseQtyItems(req.body.items)));
});

exports.cheBien = asyncHandler(async (req, res) => {
  const soPhan = Number(req.body.so_phan || 1);
  if (!Number.isInteger(soPhan) || soPhan < 1) throw new HttpError(400, 'Số phần phải là số nguyên dương');
  const nv = Number(req.get('x-nhan-vien-id') || process.env.DEFAULT_NHAN_VIEN_ID || 1);
  res.status(201).json(await model.cheBien(req.params.id, soPhan, nv));
});

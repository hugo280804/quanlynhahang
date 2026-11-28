const model = require('../models/nhaCungCapModel');
const { HttpError, asyncHandler } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => res.json(await model.all()));
exports.create = asyncHandler(async (req, res) => {
  if (!req.body.ten?.trim()) throw new HttpError(400, 'Cần nhập tên nhà cung cấp');
  res.status(201).json(await model.create({ ...req.body, ten: req.body.ten.trim() }));
});

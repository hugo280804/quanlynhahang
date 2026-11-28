exports.notFound = (req, res) => res.status(404).json({ message: 'Không tìm thấy API' });

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  const dup = err.code === 'ER_DUP_ENTRY';
  const status = dup ? 409 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: dup ? 'Dữ liệu bị trùng' : status === 500 ? 'Lỗi máy chủ' : err.message });
};

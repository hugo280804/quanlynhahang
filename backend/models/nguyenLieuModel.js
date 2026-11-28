const db = require('../config/database');

exports.all = async ({ sapHet } = {}) => {
  const [rows] = await db.query(
    `SELECT * FROM nguyen_lieu WHERE trang_thai='hoat_dong'
     ${sapHet ? 'AND so_luong_ton <= ton_toi_thieu' : ''} ORDER BY ten`
  );
  return rows;
};

exports.get = async (id) => {
  const [rows] = await db.query('SELECT * FROM nguyen_lieu WHERE id=?', [id]);
  return rows[0];
};

exports.create = async ({ ten, don_vi, ton_toi_thieu }) => {
  const [r] = await db.query(
    'INSERT INTO nguyen_lieu (ten, don_vi, ton_toi_thieu) VALUES (?,?,?)',
    [ten, don_vi, ton_toi_thieu || 0]
  );
  return exports.get(r.insertId);
};

// Không cho sửa so_luong_ton / gia_nhap trực tiếp: tồn kho chỉ đổi qua phiếu nhập/xuất (trigger)
exports.update = async (id, { ten, don_vi, ton_toi_thieu }) => {
  const [result] = await db.query(
    `UPDATE nguyen_lieu
     SET ten = ?, don_vi = ?, ton_toi_thieu = ?
     WHERE id = ?`,
    [ten, don_vi, Number(ton_toi_thieu), Number(id)]
  );

  if (result.affectedRows === 0) {
    const existing = await exports.get(id);

    if (!existing) {
      throw new Error("Không tìm thấy nguyên liệu để cập nhật");
    }
  }

  return exports.get(id);
};
exports.deactivate = async (id) => {
  const [r] = await db.query("UPDATE nguyen_lieu SET trang_thai='ngung_hoat_dong' WHERE id=?", [id]);
  return r.affectedRows > 0;
};

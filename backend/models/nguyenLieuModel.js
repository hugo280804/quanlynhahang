
const db = require('../config/database');

// Lấy danh sách nguyên liệu
exports.all = async ({ sapHet } = {}) => {
  const [rows] = await db.query(
    `SELECT *
     FROM nguyen_lieu
     WHERE trang_thai = 'hoat_dong'
     ${sapHet ? 'AND so_luong_ton <= ton_toi_thieu' : ''}
     ORDER BY ten`
  );

  return rows;
};

// Lấy nguyên liệu theo ID
exports.get = async (id) => {
  const [rows] = await db.query(
    `SELECT *
     FROM nguyen_lieu
     WHERE id = ?`,
    [id]
  );

  return rows[0];
};

// Thêm nguyên liệu
exports.create = async ({
  ten,
  don_vi,
  ton_toi_thieu,
  han_su_dung
}) => {
  const [result] = await db.query(
    `INSERT INTO nguyen_lieu
      (ten, don_vi, ton_toi_thieu, han_su_dung)
     VALUES (?, ?, ?, ?)`,
    [
      ten,
      don_vi,
      Number(ton_toi_thieu) || 0,
      han_su_dung || null
    ]
  );

  return exports.get(result.insertId);
};

// Cập nhật nguyên liệu
// Không cho sửa số lượng tồn và giá nhập trực tiếp.
exports.update = async (id, {
  ten,
  don_vi,
  ton_toi_thieu,
  han_su_dung
}) => {
  const [result] = await db.query(
    `UPDATE nguyen_lieu
     SET
       ten = ?,
       don_vi = ?,
       ton_toi_thieu = ?,
       han_su_dung = ?
     WHERE id = ?`,
    [
      ten,
      don_vi,
      Number(ton_toi_thieu),
      han_su_dung || null,
      Number(id)
    ]
  );

  if (result.affectedRows === 0) {
    const existing = await exports.get(id);

    if (!existing) {
      throw new Error(
        "Không tìm thấy nguyên liệu để cập nhật"
      );
    }
  }

  return exports.get(id);
};

// Ngừng sử dụng nguyên liệu
exports.deactivate = async (id) => {
  const [result] = await db.query(
    `UPDATE nguyen_lieu
     SET trang_thai = 'ngung_hoat_dong'
     WHERE id = ?`,
    [id]
  );

  return result.affectedRows > 0;
};

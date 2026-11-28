const db = require('../config/database');

exports.all = async () => {
  const [rows] = await db.query("SELECT * FROM nha_cung_cap WHERE trang_thai='hoat_dong' ORDER BY ten");
  return rows;
};

exports.create = async ({ ten, so_dien_thoai, email, dia_chi }) => {
  const [r] = await db.query(
    'INSERT INTO nha_cung_cap (ten, so_dien_thoai, email, dia_chi) VALUES (?,?,?,?)',
    [ten, so_dien_thoai || null, email || null, dia_chi || null]
  );
  const [rows] = await db.query('SELECT * FROM nha_cung_cap WHERE id=?', [r.insertId]);
  return rows[0];
};

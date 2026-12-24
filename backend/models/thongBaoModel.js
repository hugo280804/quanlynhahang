const db = require("../config/database");

// =====================================================
// 1. KIỂM TRA CẤU HÌNH THÔNG BÁO
// =====================================================

// Kiểm tra loại thông báo có đang được bật không.
async function isEnabled(loai) {
  const [rows] = await db.query(
    `SELECT kich_hoat
     FROM cai_dat_thong_bao
     WHERE ma_thong_bao = ?
     LIMIT 1`,
    [loai]
  );

  // Không có cấu hình hoặc đang tắt thì không tạo thông báo.
  return rows.length > 0 && Number(rows[0].kich_hoat) === 1;
}

// =====================================================
// 2. TẠO THÔNG BÁO
// =====================================================

// Tạo một thông báo mới trong hệ thống.
async function create({ tieu_de, noi_dung, loai, tham_chieu_id }) {
  const [result] = await db.query(
    `INSERT IGNORE INTO thong_bao
      (tieu_de, noi_dung, loai, tham_chieu_id)
     VALUES (?, ?, ?, ?)`,
    [tieu_de, noi_dung || "", loai, tham_chieu_id || null]
  );

  return result.insertId;
}

// Chỉ tạo thông báo khi loại thông báo tương ứng được bật.
async function createIfEnabled(data) {
  if (!data || !data.loai) {
    throw new Error("Thiếu loại thông báo");
  }

  const enabled = await isEnabled(data.loai);

  if (!enabled) {
    return null;
  }

  return create(data);
}

// =====================================================
// 3. LẤY DANH SÁCH THÔNG BÁO
// =====================================================

// Lấy tối đa 50 thông báo mới nhất.
async function getAll() {
  const [rows] = await db.query(`
    SELECT
      id,
      tieu_de,
      noi_dung,
      loai,
      tham_chieu_id,
      da_doc,
      ngay_tao
    FROM thong_bao
    ORDER BY ngay_tao DESC, id DESC
    LIMIT 50
  `);

  return rows;
}

// =====================================================
// 4. CẬP NHẬT TRẠNG THÁI ĐỌC
// =====================================================

// Đánh dấu một thông báo cụ thể đã đọc.
async function markRead(id) {
  const [result] = await db.query(
    `UPDATE thong_bao
     SET da_doc = 1
     WHERE id = ?`,
    [id]
  );

  return result.affectedRows > 0;
}

// Đánh dấu toàn bộ thông báo chưa đọc thành đã đọc.
async function markAllRead() {
  const [result] = await db.query(
    `UPDATE thong_bao
     SET da_doc = 1
     WHERE da_doc = 0`
  );

  return result.affectedRows;
}

// =====================================================
// 5. EXPORT
// =====================================================

module.exports = {
  create,
  createIfEnabled,
  isEnabled,
  getAll,
  markRead,
  markAllRead,
};
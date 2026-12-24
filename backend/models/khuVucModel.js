const db = require("../config/database");

// ==========================================
// 1. MODEL KHU VỰC
// ==========================================

const KhuVuc = {
  // ==========================================
  // 1.1. LẤY DANH SÁCH KHU VỰC
  // ==========================================

  async getAll() {
    const [rows] = await db.execute(`
      SELECT id, ten, mo_ta, trang_thai
      FROM khu_vuc
      ORDER BY id ASC
    `);

    return rows;
  },

  // ==========================================
  // 1.2. LẤY KHU VỰC THEO ID
  // ==========================================

  async getById(id) {
    const [rows] = await db.execute(
      `SELECT id, ten, mo_ta, trang_thai
       FROM khu_vuc
       WHERE id = ?`,
      [id]
    );

    return rows[0] || null;
  },

  // ==========================================
  // 1.3. THÊM KHU VỰC
  // ==========================================

  async create(data) {
    const { ten, mo_ta } = data;

    const [result] = await db.execute(
      `INSERT INTO khu_vuc (ten, mo_ta, trang_thai)
       VALUES (?, ?, ?)`,
      [ten, mo_ta || "", "hoat_dong"]
    );

    return result.insertId;
  },

  // ==========================================
  // 1.4. CẬP NHẬT KHU VỰC
  // ==========================================

  async update(id, data) {
    const { ten, mo_ta } = data;

    const [result] = await db.execute(
      `UPDATE khu_vuc
       SET ten = ?, mo_ta = ?
       WHERE id = ?`,
      [ten, mo_ta || "", id]
    );

    return result.affectedRows > 0;
  },

  // ==========================================
  // 1.5. XÓA KHU VỰC
  // ==========================================

  async delete(id) {
    const [result] = await db.execute(
      `DELETE FROM khu_vuc WHERE id = ?`,
      [id]
    );

    return result.affectedRows > 0;
  },
};

// ==========================================
// 2. XUẤT MODEL
// ==========================================

module.exports = KhuVuc;
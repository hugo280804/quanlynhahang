
const db = require("../config/database");

const KhuVuc = {
  // Lấy danh sách khu vực
  async getAll() {
    const [rows] = await db.execute(`
      SELECT id, ten, mo_ta, trang_thai
      FROM khu_vuc
      ORDER BY id ASC
    `);

    return rows;
  },

  // Lấy khu vực theo ID
  async getById(id) {
    const [rows] = await db.execute(
      `SELECT id, ten, mo_ta, trang_thai
       FROM khu_vuc
       WHERE id = ?`,
      [id]
    );

    return rows[0] || null;
  },

  // Thêm khu vực
  async create(data) {
    const { ten, mo_ta } = data;

    const [result] = await db.execute(
      `INSERT INTO khu_vuc (ten, mo_ta, trang_thai)
       VALUES (?, ?, ?)`,
      [ten, mo_ta || "", "hoat_dong"]
    );

    return result.insertId;
  },

  // Cập nhật khu vực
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

  // Xóa khu vực
  async delete(id) {
    const [result] = await db.execute(
      `DELETE FROM khu_vuc WHERE id = ?`,
      [id]
    );

    return result.affectedRows > 0;
  },
};

module.exports = KhuVuc;

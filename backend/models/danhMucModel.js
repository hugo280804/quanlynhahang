const db = require("../config/database");

const DanhMucModel = {
  async getAll() {
    const [rows] = await db.execute(
      `SELECT
         d.id,
         d.ten,
         d.mo_ta,
         d.thu_tu,
         d.trang_thai,
         COUNT(m.id) AS so_mon
       FROM danh_muc d
       LEFT JOIN mon_an m ON m.danh_muc_id = d.id
       GROUP BY
         d.id, d.ten, d.mo_ta, d.thu_tu, d.trang_thai
       ORDER BY d.thu_tu ASC, d.id ASC`
    );

    return rows;
  },

  async getById(id) {
    const [rows] = await db.execute(
      "SELECT * FROM danh_muc WHERE id = ?",
      [id]
    );

    return rows[0] || null;
  },

  async create(data) {
    const [result] = await db.execute(
      `INSERT INTO danh_muc (ten, mo_ta, thu_tu, trang_thai)
       VALUES (?, ?, ?, ?)`,
      [
        data.ten.trim(),
        data.mo_ta || null,
        Number(data.thu_tu || 0),
        data.trang_thai || "hoat_dong",
      ]
    );

    return this.getById(result.insertId);
  },

  async update(id, data) {
    await db.execute(
      `UPDATE danh_muc
       SET ten = ?, mo_ta = ?, thu_tu = ?, trang_thai = ?
       WHERE id = ?`,
      [
        data.ten.trim(),
        data.mo_ta || null,
        Number(data.thu_tu || 0),
        data.trang_thai,
        id,
      ]
    );

    return this.getById(id);
  },

  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM danh_muc WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },

  async countDishes(id) {
    const [rows] = await db.execute(
      "SELECT COUNT(*) AS total FROM mon_an WHERE danh_muc_id = ?",
      [id]
    );

    return Number(rows[0].total);
  },
};

module.exports = DanhMucModel;

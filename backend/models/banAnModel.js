
const db = require("../config/database");

const BanAn = {
  // Lấy toàn bộ bàn ăn
  async getAll({ search = "", status = "" } = {}) {
    let sql = `
      SELECT
        id,
        khu_vuc_id,
        ma_ban,
        suc_chua,
        trang_thai,
        ghi_chu
      FROM ban_an
      WHERE 1 = 1
    `;

    const params = [];

    if (search.trim()) {
      sql += " AND ma_ban LIKE ?";
      params.push(`%${search.trim()}%`);
    }

    if (status) {
      sql += " AND trang_thai = ?";
      params.push(status);
    }

    sql += " ORDER BY id DESC";

    const [rows] = await db.execute(sql, params);
    return rows;
  },

  // Lấy bàn theo ID
  async getById(id) {
    const [rows] = await db.execute(
      `SELECT id, khu_vuc_id, ma_ban, suc_chua, trang_thai, ghi_chu
       FROM ban_an WHERE id = ?`,
      [id]
    );

    return rows[0] || null;
  },

  // Thêm bàn
  async create(data) {
    const { khu_vuc_id, ma_ban, suc_chua, trang_thai, ghi_chu } = data;

    const [result] = await db.execute(
      `INSERT INTO ban_an
       (khu_vuc_id, ma_ban, suc_chua, trang_thai, ghi_chu)
       VALUES (?, ?, ?, ?, ?)`,
      [
        khu_vuc_id,
        ma_ban,
        suc_chua,
        trang_thai,
        ghi_chu || null,
      ]
    );

    return this.getById(result.insertId);
  },

  // Cập nhật bàn
async update(id, data) {
  const existing = await this.getById(id);

  if (!existing) {
    return null;
  }

  const {
    khu_vuc_id,
    ma_ban,
    suc_chua,
    trang_thai,
    ghi_chu,
  } = data;

  await db.execute(
    `UPDATE ban_an
     SET khu_vuc_id = ?,
         ma_ban = ?,
         suc_chua = ?,
         trang_thai = ?,
         ghi_chu = ?
     WHERE id = ?`,
    [
      khu_vuc_id,
      ma_ban,
      suc_chua,
      trang_thai,
      ghi_chu || null,
      id,
    ]
  );

  return this.getById(id);
},
  // Xóa bàn
  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM ban_an WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },
};

module.exports = BanAn;

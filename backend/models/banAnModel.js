// ======================================================
// 1. IMPORT DATABASE
// ======================================================

const db = require("../config/database");

// ======================================================
// 2. MODEL QUẢN LÝ BÀN ĂN
// ======================================================

const BanAn = {
  // ====================================================
  // 2.1. LẤY DANH SÁCH BÀN ĂN
  // ====================================================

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

    // Lọc theo mã bàn.
    if (search.trim()) {
      sql += " AND ma_ban LIKE ?";
      params.push(`%${search.trim()}%`);
    }

    // Lọc theo trạng thái bàn.
    if (status) {
      sql += " AND trang_thai = ?";
      params.push(status);
    }

    // Sắp xếp bàn mới nhất lên trước.
    sql += " ORDER BY id DESC";

    const [rows] = await db.execute(sql, params);

    return rows;
  },

  // ====================================================
  // 2.2. LẤY THÔNG TIN BÀN THEO ID
  // ====================================================

  async getById(id) {
    const [rows] = await db.execute(
      `SELECT
        id,
        khu_vuc_id,
        ma_ban,
        suc_chua,
        trang_thai,
        ghi_chu
      FROM ban_an
      WHERE id = ?`,
      [id]
    );

    return rows[0] || null;
  },

  // ====================================================
  // 2.3. THÊM BÀN ĂN
  // ====================================================

  async create(data) {
    const {
      khu_vuc_id,
      ma_ban,
      suc_chua,
      trang_thai,
      ghi_chu,
    } = data;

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

    // Trả về thông tin bàn vừa được tạo.
    return this.getById(result.insertId);
  },

  // ====================================================
  // 2.4. CẬP NHẬT THÔNG TIN BÀN
  // ====================================================

  async update(id, data) {
    // Kiểm tra bàn có tồn tại hay không.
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

    // Trả về thông tin bàn sau khi cập nhật.
    return this.getById(id);
  },

  // ====================================================
  // 2.5. XÓA BÀN ĂN
  // ====================================================

  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM ban_an WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },
};

// ======================================================
// 3. EXPORT MODEL
// ======================================================

module.exports = BanAn;

const db = require("../config/database");

const ComboModel = {
  async getAll({ search = "", trang_thai = "" } = {}) {
    const conditions = [];
    const params = [];

    if (search.trim()) {
      conditions.push("(c.ten LIKE ? OR c.ma_combo LIKE ?)");
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    if (trang_thai) {
      conditions.push("c.trang_thai = ?");
      params.push(trang_thai);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const [combos] = await db.execute(
      `SELECT c.*,
              COUNT(DISTINCT ct.id) AS so_loai_mon,
              COALESCE(SUM(ct.so_luong), 0) AS tong_so_mon
       FROM combo c
       LEFT JOIN chi_tiet_combo ct ON ct.combo_id = c.id
       ${where}
       GROUP BY c.id
       ORDER BY c.id DESC`,
      params
    );

    if (!combos.length) return [];

    const ids = combos.map((c) => c.id);
    const placeholders = ids.map(() => "?").join(", ");

    const [details] = await db.execute(
      `SELECT ct.combo_id, ct.mon_an_id, ct.so_luong,
              m.ten AS ten_mon,
              m.gia AS gia_mon,
              m.hinh_anh AS hinh_anh_mon,
              m.don_vi_tinh,
              m.trang_thai AS trang_thai_mon
       FROM chi_tiet_combo ct
       INNER JOIN mon_an m ON m.id = ct.mon_an_id
       WHERE ct.combo_id IN (${placeholders})
       ORDER BY ct.id ASC`,
      ids
    );

    const detailMap = new Map();

    for (const item of details) {
      if (!detailMap.has(item.combo_id)) {
        detailMap.set(item.combo_id, []);
      }

      detailMap.get(item.combo_id).push(item);
    }

    return combos.map((combo) => ({
      ...combo,
      mon_an: detailMap.get(combo.id) || [],
    }));
  },

  async getById(id) {
    const [rows] = await db.execute(
      "SELECT * FROM combo WHERE id = ?",
      [id]
    );

    if (!rows.length) return null;

    const [details] = await db.execute(
      `SELECT ct.id, ct.combo_id, ct.mon_an_id, ct.so_luong,
              m.ten AS ten_mon,
              m.gia AS gia_mon,
              m.hinh_anh AS hinh_anh_mon,
              m.don_vi_tinh,
              m.trang_thai AS trang_thai_mon
       FROM chi_tiet_combo ct
       INNER JOIN mon_an m ON m.id = ct.mon_an_id
       WHERE ct.combo_id = ?
       ORDER BY ct.id ASC`,
      [id]
    );

    return {
      ...rows[0],
      mon_an: details,
    };
  },

  async getAvailableDishes() {
    const [rows] = await db.execute(
      `SELECT id, ten, gia, hinh_anh, don_vi_tinh, trang_thai
       FROM mon_an
       WHERE trang_thai = 'dang_ban'
       ORDER BY ten ASC`
    );

    return rows;
  },

  async create(data) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const [result] = await connection.execute(
        `INSERT INTO combo
         (ma_combo, ten, mo_ta, gia, hinh_anh, trang_thai)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          data.ma_combo,
          data.ten,
          data.mo_ta || null,
          data.gia,
          data.hinh_anh || null,
          data.trang_thai || "dang_ban",
        ]
      );

      const comboId = result.insertId;

      for (const item of data.mon_an) {
        await connection.execute(
          `INSERT INTO chi_tiet_combo
           (combo_id, mon_an_id, so_luong)
           VALUES (?, ?, ?)`,
          [comboId, item.mon_an_id, item.so_luong]
        );
      }

      await connection.commit();
      return await this.getById(comboId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async update(id, data) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const [result] = await connection.execute(
        `UPDATE combo
         SET ma_combo = ?,
             ten = ?,
             mo_ta = ?,
             gia = ?,
             hinh_anh = ?,
             trang_thai = ?
         WHERE id = ?`,
        [
          data.ma_combo,
          data.ten,
          data.mo_ta || null,
          data.gia,
          data.hinh_anh || null,
          data.trang_thai,
          id,
        ]
      );

      if (!result.affectedRows) {
        const error = new Error("Không tìm thấy combo.");
        error.status = 404;
        throw error;
      }

      await connection.execute(
        "DELETE FROM chi_tiet_combo WHERE combo_id = ?",
        [id]
      );

      for (const item of data.mon_an) {
        await connection.execute(
          `INSERT INTO chi_tiet_combo
           (combo_id, mon_an_id, so_luong)
           VALUES (?, ?, ?)`,
          [id, item.mon_an_id, item.so_luong]
        );
      }

      await connection.commit();
      return await this.getById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM combo WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },
};

module.exports = ComboModel;

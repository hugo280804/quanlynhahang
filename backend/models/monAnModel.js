
const db = require("../config/database");
const MonAnModel = {
  async getAll({ search = "", danh_muc_id = "", trang_thai = "" } = {}) {
    const conditions = [];
    const params = [];

    if (search.trim()) {
      conditions.push("m.ten LIKE ?");
      params.push(`%${search.trim()}%`);
    }

    if (danh_muc_id !== "") {
      conditions.push("m.danh_muc_id = ?");
      params.push(Number(danh_muc_id));
    }

    if (trang_thai !== "") {
      conditions.push("m.trang_thai = ?");
      params.push(trang_thai);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const [rows] = await db.execute(
      `SELECT
         m.id,
         m.danh_muc_id,
         d.ten AS ten_danh_muc,
         m.ten,
         m.mo_ta,
         m.gia,
         m.don_vi_tinh,
         m.hinh_anh,
         m.trang_thai,
         m.ngay_tao,
         m.ngay_cap_nhat
       FROM mon_an m
       INNER JOIN danh_muc d ON d.id = m.danh_muc_id
       ${where}
       ORDER BY d.thu_tu ASC, m.id DESC`,
      params
    );

    return rows;
  },

  async getById(id) {
    const [rows] = await db.execute(
      `SELECT m.*, d.ten AS ten_danh_muc
       FROM mon_an m
       INNER JOIN danh_muc d ON d.id = m.danh_muc_id
       WHERE m.id = ?`,
      [id]
    );

    return rows[0] || null;
  },

  async categoryExists(id) {
    const [rows] = await db.execute(
      `SELECT id
       FROM danh_muc
       WHERE id = ? AND trang_thai = 'hoat_dong'`,
      [id]
    );

    return rows.length > 0;
  },

  async create(data) {
    const {
      danh_muc_id,
      ten,
      mo_ta,
      gia,
      don_vi_tinh,
      hinh_anh,
      trang_thai,
    } = data;

    const [result] = await db.execute(
      `INSERT INTO mon_an
       (danh_muc_id, ten, mo_ta, gia, don_vi_tinh, hinh_anh, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        danh_muc_id,
        ten,
        mo_ta || null,
        gia,
        don_vi_tinh || "phan",
        hinh_anh || null,
        trang_thai || "dang_ban",
      ]
    );

    return this.getById(result.insertId);
  },

  async update(id, data) {
    const {
      danh_muc_id,
      ten,
      mo_ta,
      gia,
      don_vi_tinh,
      hinh_anh,
      trang_thai,
    } = data;

    await db.execute(
      `UPDATE mon_an
       SET danh_muc_id = ?,
           ten = ?,
           mo_ta = ?,
           gia = ?,
           don_vi_tinh = ?,
           hinh_anh = ?,
           trang_thai = ?
       WHERE id = ?`,
      [
        danh_muc_id,
        ten,
        mo_ta || null,
        gia,
        don_vi_tinh || "phan",
        hinh_anh || null,
        trang_thai,
        id,
      ]
    );

    return this.getById(id);
  },

  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM mon_an WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },
};

module.exports = MonAnModel;

const db = require("../config/database");

// ==========================================
// 1. TRUY VẤN DANH SÁCH COMBO
// ==========================================
const ComboModel = {
  // 1.1. Lấy danh sách combo kèm thông tin món ăn
  async getAll({ search = "", trang_thai = "" } = {}) {
    const conditions = [];
    const params = [];

    // Lọc theo tên combo hoặc mã combo
    if (search.trim()) {
      conditions.push("(c.ten LIKE ? OR c.ma_combo LIKE ?)");
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    // Lọc theo trạng thái combo
    if (trang_thai) {
      conditions.push("c.trang_thai = ?");
      params.push(trang_thai);
    }

    // Tạo điều kiện WHERE nếu có bộ lọc
    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // Lấy danh sách combo và thống kê số lượng món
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

    // Lấy danh sách ID combo để truy vấn chi tiết
    const ids = combos.map((c) => c.id);
    const placeholders = ids.map(() => "?").join(", ");

    // Lấy các món ăn thuộc những combo tìm được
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

    // Gom danh sách món ăn theo từng combo
    const detailMap = new Map();

    for (const item of details) {
      if (!detailMap.has(item.combo_id)) {
        detailMap.set(item.combo_id, []);
      }

      detailMap.get(item.combo_id).push(item);
    }

    // Ghép thông tin món ăn vào từng combo
    return combos.map((combo) => ({
      ...combo,
      mon_an: detailMap.get(combo.id) || [],
    }));
  },

  // ==========================================
  // 2. TRUY VẤN CHI TIẾT COMBO
  // ==========================================

  // 2.1. Lấy thông tin combo theo ID
  async getById(id) {
    const [rows] = await db.execute(
      "SELECT * FROM combo WHERE id = ?",
      [id]
    );

    if (!rows.length) return null;

    // Lấy danh sách món ăn thuộc combo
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

  // ==========================================
  // 3. TRUY VẤN MÓN ĂN CÓ THỂ THÊM VÀO COMBO
  // ==========================================

  // 3.1. Lấy danh sách món ăn đang kinh doanh
  async getAvailableDishes() {
    const [rows] = await db.execute(
      `SELECT id, ten, gia, hinh_anh, don_vi_tinh, trang_thai
       FROM mon_an
       WHERE trang_thai = 'dang_ban'
       ORDER BY ten ASC`
    );

    return rows;
  },

  // ==========================================
  // 4. THÊM COMBO MỚI
  // ==========================================

  // 4.1. Tạo combo và thêm danh sách món ăn đi kèm
  async create(data) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      // Thêm thông tin combo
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

      // Thêm các món ăn thuộc combo
      for (const item of data.mon_an) {
        await connection.execute(
          `INSERT INTO chi_tiet_combo
           (combo_id, mon_an_id, so_luong)
           VALUES (?, ?, ?)`,
          [comboId, item.mon_an_id, item.so_luong]
        );
      }

      await connection.commit();

      // Trả về combo vừa tạo kèm danh sách món ăn
      return await this.getById(comboId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // ==========================================
  // 5. CẬP NHẬT COMBO
  // ==========================================

  // 5.1. Cập nhật thông tin và danh sách món ăn của combo
  async update(id, data) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      // Cập nhật thông tin combo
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

      // Kiểm tra combo có tồn tại hay không
      if (!result.affectedRows) {
        const error = new Error("Không tìm thấy combo.");
        error.status = 404;
        throw error;
      }

      // Xóa danh sách món ăn cũ của combo
      await connection.execute(
        "DELETE FROM chi_tiet_combo WHERE combo_id = ?",
        [id]
      );

      // Thêm lại danh sách món ăn mới
      for (const item of data.mon_an) {
        await connection.execute(
          `INSERT INTO chi_tiet_combo
           (combo_id, mon_an_id, so_luong)
           VALUES (?, ?, ?)`,
          [id, item.mon_an_id, item.so_luong]
        );
      }

      await connection.commit();

      // Trả về combo sau khi cập nhật
      return await this.getById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // ==========================================
  // 6. XÓA COMBO
  // ==========================================

  // 6.1. Xóa combo theo ID
  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM combo WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },
};

// ==========================================
// 7. XUẤT MODULE
// ==========================================
module.exports = ComboModel;
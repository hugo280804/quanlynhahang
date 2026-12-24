const db = require("../config/database");

// ==========================================
// 1. TRUY VẤN DANH SÁCH DANH MỤC
// ==========================================
const DanhMucModel = {
  // 1.1. Lấy danh sách danh mục kèm số lượng món ăn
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

  // ==========================================
  // 2. TRUY VẤN CHI TIẾT DANH MỤC
  // ==========================================

  // 2.1. Lấy thông tin danh mục theo ID
  async getById(id) {
    const [rows] = await db.execute(
      "SELECT * FROM danh_muc WHERE id = ?",
      [id]
    );

    return rows[0] || null;
  },

  // ==========================================
  // 3. THÊM DANH MỤC
  // ==========================================

  // 3.1. Tạo danh mục mới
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

    // Trả về thông tin danh mục vừa tạo
    return this.getById(result.insertId);
  },

  // ==========================================
  // 4. CẬP NHẬT DANH MỤC
  // ==========================================

  // 4.1. Cập nhật thông tin danh mục theo ID
  // 4.1. Cập nhật thông tin danh mục theo ID
async update(id, data) {
  const current = await this.getById(id);
  if (!current) return null;

  const thuTu =
    data.thu_tu !== undefined
      ? Number(data.thu_tu)
      : current.thu_tu;

  // Xác định trạng thái danh mục sau cập nhật
  const trangThai = data.trang_thai ?? current.trang_thai;

  await db.execute(
    `UPDATE danh_muc
     SET ten = ?, mo_ta = ?, thu_tu = ?, trang_thai = ?
     WHERE id = ?`,
    [
      data.ten.trim(),
      data.mo_ta ?? current.mo_ta,
      thuTu,
      trangThai,
      id,
    ]
  );

  // Nếu danh mục ngừng hoạt động,
  // tự động ngừng kinh doanh tất cả món thuộc danh mục.
  if (trangThai === "ngung_hoat_dong") {
    await db.execute(
      `UPDATE mon_an
       SET trang_thai = 'ngung_kinh_doanh'
       WHERE danh_muc_id = ?
         AND trang_thai <> 'ngung_kinh_doanh'`,
      [id]
    );
  }

  return this.getById(id);
},

  // ==========================================
  // 5. XÓA DANH MỤC
  // ==========================================

  // 5.1. Xóa danh mục theo ID
  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM danh_muc WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },

  // ==========================================
  // 6. THỐNG KÊ SỐ LƯỢNG MÓN ĂN
  // ==========================================

  // 6.1. Đếm số món ăn thuộc một danh mục
  async countDishes(id) {
    const [rows] = await db.execute(
      "SELECT COUNT(*) AS total FROM mon_an WHERE danh_muc_id = ?",
      [id]
    );

    return Number(rows[0].total);
  },
};

// ==========================================
// 7. XUẤT MODULE
// ==========================================
module.exports = DanhMucModel;
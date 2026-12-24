const db = require("../config/database");

// ==========================================
// 1. DANH SÁCH KHÁCH HÀNG
// ==========================================

exports.danhSach = async ({ tuKhoa = "", limit = 10, offset = 0 } = {}) => {
  const keyword = `%${String(tuKhoa).trim()}%`;

  const sql = `
    SELECT
      kh.id,
      kh.ho_ten,
      kh.so_dien_thoai,
      kh.email,
      kh.ngay_tao,
      COALESCE(hd.tong_tien, 0) AS tong_tien
    FROM khach_hang kh
    LEFT JOIN (
      SELECT
        COALESCE(h.khach_hang_id, d.khach_hang_id) AS khach_hang_id,
        SUM(h.tong_tien) AS tong_tien
      FROM hoa_don h
      LEFT JOIN don_goi_mon d
        ON d.id = h.don_goi_mon_id
      WHERE h.trang_thai = 'da_thanh_toan'
      GROUP BY COALESCE(h.khach_hang_id, d.khach_hang_id)
    ) hd ON hd.khach_hang_id = kh.id
    WHERE
      kh.ho_ten LIKE ?
      OR kh.so_dien_thoai LIKE ?
      OR kh.email LIKE ?
    ORDER BY tong_tien DESC, kh.id DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await db.execute(sql, [
    keyword,
    keyword,
    keyword,
    Number(limit),
    Number(offset),
  ]);

  return rows;
};

// ==========================================
// 2. ĐẾM TỔNG SỐ KHÁCH HÀNG
// ==========================================

exports.demKhachHang = async (tuKhoa = "") => {
  const keyword = `%${String(tuKhoa).trim()}%`;

  const [rows] = await db.execute(
    `SELECT COUNT(*) AS tong
     FROM khach_hang
     WHERE ho_ten LIKE ?
        OR so_dien_thoai LIKE ?
        OR email LIKE ?`,
    [keyword, keyword, keyword]
  );

  return Number(rows[0]?.tong || 0);
};

// ==========================================
// 3. THỐNG KÊ TỔNG DOANH THU KHÁCH HÀNG
// ==========================================

exports.tongDoanhThuKhachHang = async () => {
  const [rows] = await db.execute(
    `SELECT COALESCE(SUM(tong_tien), 0) AS tong_tien
     FROM hoa_don
     WHERE trang_thai = 'da_thanh_toan'`
  );

  return Number(rows[0]?.tong_tien || 0);
};

// ==========================================
// 4. CHI TIẾT KHÁCH HÀNG
// ==========================================

exports.chiTiet = async (id) => {
  const [rows] = await db.execute(
    `SELECT
       kh.id,
       kh.ho_ten,
       kh.so_dien_thoai,
       kh.email,
       kh.ngay_tao,
       COALESCE(hd.tong_tien, 0) AS tong_tien,
       COALESCE(hd.so_hoa_don, 0) AS so_hoa_don
     FROM khach_hang kh
     LEFT JOIN (
       SELECT
         COALESCE(h.khach_hang_id, d.khach_hang_id) AS khach_hang_id,
         SUM(h.tong_tien) AS tong_tien,
         COUNT(h.id) AS so_hoa_don
       FROM hoa_don h
       LEFT JOIN don_goi_mon d
         ON d.id = h.don_goi_mon_id
       WHERE h.trang_thai = 'da_thanh_toan'
       GROUP BY COALESCE(h.khach_hang_id, d.khach_hang_id)
     ) hd ON hd.khach_hang_id = kh.id
     WHERE kh.id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

// ==========================================
// 5. LỊCH SỬ HÓA ĐƠN KHÁCH HÀNG
// ==========================================

exports.layHoaDonKhachHang = async (id) => {
  const [rows] = await db.execute(
    `SELECT
       h.id,
       h.ma_hoa_don,
       h.tam_tinh,
       h.tien_giam,
       h.tien_phu_thu,
       h.tien_thue,
       h.tong_tien,
       h.tien_coc_da_tru,
       h.trang_thai,
       h.ngay_lap
     FROM hoa_don h
     LEFT JOIN don_goi_mon d
       ON d.id = h.don_goi_mon_id
     WHERE COALESCE(h.khach_hang_id, d.khach_hang_id) = ?
       AND h.trang_thai = 'da_thanh_toan'
     ORDER BY h.ngay_lap DESC, h.id DESC`,
    [id]
  );

  return rows;
};
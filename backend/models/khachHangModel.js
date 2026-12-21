
const db = require("../config/database");

// ==========================================
// DANH SÁCH KHÁCH HÀNG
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
// ĐẾM TỔNG KHÁCH HÀNG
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
// THỐNG KÊ TỔNG TIỀN ĐÃ THANH TOÁN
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
// CHI TIẾT KHÁCH HÀNG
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
// LỊCH SỬ HÓA ĐƠN KHÁCH HÀNG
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
// =====================================================
// LẤY DANH SÁCH HÓA ĐƠN ĐÃ THANH TOÁN
// =====================================================

async function getPaid() {
  const [rows] = await db.query(
    `SELECT
       hd.id,
       hd.ma_hoa_don,
       hd.don_goi_mon_id,
       hd.khuyen_mai_id,

       km.ma AS ma_khuyen_mai,
       km.ten AS ten_khuyen_mai,
       km.mo_ta AS mo_ta_khuyen_mai,
       km.loai_giam AS loai_giam_khuyen_mai,
       km.gia_tri_giam AS gia_tri_khuyen_mai,
       km.giam_toi_da AS giam_toi_da_khuyen_mai,
       km.don_toi_thieu AS don_toi_thieu_khuyen_mai,

       hd.tam_tinh,
       hd.tien_giam,
       hd.tien_phu_thu,
       hd.ty_le_phu_thu,
       hd.loai_phu_thu,
       hd.ty_le_thue,
       hd.tien_thue,
       hd.tong_tien,

       hd.trang_thai,
       hd.nguoi_lap_id,
       hd.ngay_lap,

       d.ma_don,
       d.ban_id,
       d.dat_ban_id,
       b.ma_ban,
       kv.ten AS ten_khu_vuc

     FROM hoa_don hd

     LEFT JOIN khuyen_mai km
       ON km.id = hd.khuyen_mai_id

     LEFT JOIN don_goi_mon d
       ON d.id = hd.don_goi_mon_id

     LEFT JOIN ban_an b
       ON b.id = d.ban_id

     LEFT JOIN khu_vuc kv
       ON kv.id = b.khu_vuc_id

     WHERE hd.trang_thai = ?

     ORDER BY
       hd.ngay_lap DESC,
       hd.id DESC`,
    [HD_DA_THANH_TOAN]
  );

  return Promise.all(
    rows.map(async (invoice) => {
      const items = await getInvoiceItems(invoice.id);

      return {
        ...invoice,
        chi_tiet: items,
      };
    })
  );
}
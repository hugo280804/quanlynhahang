
const db = require("../config/database");

// ==============================
// 1. DOANH THU THEO NGÀY
// VIEW: v_doanh_thu_ngay
// ==============================
exports.getDoanhThuNgay = async (tuNgay, denNgay) => {
  const [rows] = await db.query(
    `
      SELECT
        ngay,
        so_hoa_don,
        tong_tien_hang,
        tong_giam_gia,
        tong_thue,
        doanh_thu
      FROM v_doanh_thu_ngay
      WHERE ngay BETWEEN ? AND ?
      ORDER BY ngay ASC
    `,
    [tuNgay, denNgay]
  );

  return rows;
};

// ==============================
// 2. DOANH THU THEO THÁNG
// VIEW: v_doanh_thu_thang
// ==============================
exports.getDoanhThuThang = async (tuThang, denThang) => {
  const [rows] = await db.query(
    `
      SELECT
        thang,
        so_hoa_don,
        doanh_thu
      FROM v_doanh_thu_thang
      WHERE CAST(thang AS CHAR) >= ?
        AND CAST(thang AS CHAR) < ?
      ORDER BY thang ASC
    `,
    [tuThang, denThang]
  );

  return rows;
};

// ==============================
// 3. TOP 10 MÓN BÁN CHẠY
// VIEW: v_mon_ban_chay
// ==============================
exports.getMonBanChay = async () => {
  const [rows] = await db.query(
    `
      SELECT
        id,
        ten_mon,
        danh_muc,
        so_luong_ban,
        doanh_thu
      FROM v_mon_ban_chay
      ORDER BY so_luong_ban DESC
      LIMIT 10
    `
  );

  return rows;
};

// ==============================
// 4. DANH SÁCH ĐƠN HÀNG
// VIEW: v_tong_tien_don
// ==============================
exports.getDanhSachDonHang = async () => {
  const [rows] = await db.query(
    `
      SELECT
        don_goi_mon_id,
        ma_don,
        ban_id,
        tam_tinh
      FROM v_tong_tien_don
      ORDER BY don_goi_mon_id DESC
      LIMIT 20
    `
  );

  return rows;
};

// ==============================
// 5. GIÁ VỐN THEO MÓN ĂN
// Tính từ định mức nguyên liệu
// ==============================
const SQL_GIA_VON_MON = `
  SELECT
    dm.mon_an_id,
    SUM(dm.so_luong * nl.gia_nhap) AS gia_von
  FROM dinh_muc_mon dm
  JOIN nguyen_lieu nl
    ON nl.id = dm.nguyen_lieu_id
  GROUP BY dm.mon_an_id
`;

// ==============================
// 6. GIÁ VỐN THEO COMBO
// Tổng giá vốn các món thành phần
// ==============================
const SQL_GIA_VON_COMBO = `
  SELECT
    ct.combo_id,
    SUM(
      ct.so_luong * COALESCE(gvm.gia_von, 0)
    ) AS gia_von
  FROM chi_tiet_combo ct
  LEFT JOIN (${SQL_GIA_VON_MON}) gvm
    ON gvm.mon_an_id = ct.mon_an_id
  GROUP BY ct.combo_id
`;

// ==============================

// ==============================
// ==============================
// 7. GIÁ VỐN THEO NGÀY THANH TOÁN
// Không tính doanh thu tại đây.
// Doanh thu sẽ lấy thống nhất từ VIEW.
// ==============================
exports.getLoiNhuanTheoNgay = async (tuNgay, denNgay) => {
  const [rows] = await db.query(
    `
      SELECT
        kq.ngay,
        SUM(kq.gia_von) AS gia_von
      FROM (
        SELECT
          hd.id AS hoa_don_id,

          DATE_FORMAT(
            tt.ngay_thanh_toan,
            '%Y-%m-%d'
          ) AS ngay,

          COALESCE(
            SUM(
              ctdh.so_luong *
              CASE
                WHEN ctgm.combo_id IS NOT NULL
                  THEN COALESCE(gvc.gia_von, 0)
                ELSE COALESCE(gvm.gia_von, 0)
              END
            ),
            0
          ) AS gia_von

        FROM (
          SELECT
            hoa_don_id,
            MAX(ngay_thanh_toan) AS ngay_thanh_toan
          FROM thanh_toan
          GROUP BY hoa_don_id
        ) tt

        INNER JOIN hoa_don hd
          ON hd.id = tt.hoa_don_id

        LEFT JOIN hoa_don_chi_tiet ctdh
          ON ctdh.hoa_don_id = hd.id

        LEFT JOIN chi_tiet_goi_mon ctgm
          ON ctgm.id = ctdh.chi_tiet_goi_mon_id

        LEFT JOIN (${SQL_GIA_VON_MON}) gvm
          ON gvm.mon_an_id = ctgm.mon_an_id

        LEFT JOIN (${SQL_GIA_VON_COMBO}) gvc
          ON gvc.combo_id = ctgm.combo_id

        WHERE hd.trang_thai = 'da_thanh_toan'
          AND DATE(tt.ngay_thanh_toan) BETWEEN ? AND ?

        GROUP BY
          hd.id,
          DATE_FORMAT(tt.ngay_thanh_toan, '%Y-%m-%d')

      ) kq

      GROUP BY kq.ngay
      ORDER BY kq.ngay ASC
    `,
    [tuNgay, denNgay]
  );

  return rows;
};


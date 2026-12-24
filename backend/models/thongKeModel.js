const db = require("../config/database");

// =====================================================
// 1. THỐNG KÊ DOANH THU THEO NGÀY
// VIEW: v_doanh_thu_ngay
// =====================================================

exports.getDoanhThuNgay = async (tuNgay, denNgay) => {
  const [rows] = await db.query(
    `
      SELECT
        ngay,
        so_hoa_don,
        tong_tien_hang,
        tong_giam_gia,
        tong_thue,
        tong_phu_thu,
        doanh_thu
      FROM v_doanh_thu_ngay
      WHERE ngay BETWEEN ? AND ?
      ORDER BY ngay ASC
    `,
    [tuNgay, denNgay]
  );

  return rows;
};

// =====================================================
// 2. THỐNG KÊ DOANH THU THEO THÁNG
// VIEW: v_doanh_thu_thang
// =====================================================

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

// =====================================================
// 3. THỐNG KÊ TOP 10 MÓN ĂN BÁN CHẠY
// VIEW: v_mon_ban_chay
// =====================================================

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

// =====================================================
// 4. THỐNG KÊ DANH SÁCH ĐƠN HÀNG
// Lọc theo khoảng ngày mở đơn
// =====================================================

exports.getDanhSachDonHang = async (tuNgay, denNgay = tuNgay) => {
  if (!tuNgay || !denNgay) {
    throw new Error("Thiếu khoảng ngày thống kê đơn hàng.");
  }

  const [rows] = await db.query(
    `
      SELECT
        v.don_goi_mon_id,
        v.ma_don,
        v.ban_id,
        v.tam_tinh,
        d.gio_mo
      FROM v_tong_tien_don v
      INNER JOIN don_goi_mon d
        ON d.id = v.don_goi_mon_id
      WHERE d.gio_mo >= ?
        AND d.gio_mo < DATE_ADD(?, INTERVAL 1 DAY)
      ORDER BY d.gio_mo DESC
      LIMIT 5
    `,
    [tuNgay, denNgay]
  );

  return rows;
};

// =====================================================
// 5. TRUY VẤN GIÁ VỐN MÓN ĂN
// Tính từ định mức nguyên liệu
// =====================================================

const SQL_GIA_VON_MON = `
  SELECT
    dm.mon_an_id,
    SUM(dm.so_luong * nl.gia_nhap) AS gia_von
  FROM dinh_muc_mon dm
  JOIN nguyen_lieu nl
    ON nl.id = dm.nguyen_lieu_id
  GROUP BY dm.mon_an_id
`;

// =====================================================
// 6. TRUY VẤN GIÁ VỐN COMBO
// Tổng giá vốn các món ăn thành phần
// =====================================================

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

// =====================================================
// 7. THỐNG KÊ GIÁ VỐN THEO NGÀY THANH TOÁN
// Không tính doanh thu tại đây.
// Doanh thu được lấy thống nhất từ VIEW.
// =====================================================

exports.getLoiNhuanTheoNgay = async (tuNgay, denNgay) => {
  const [rows] = await db.query(
    `
      WITH
      -- 7.1. Tính giá vốn từng món ăn từ định mức nguyên liệu
      gia_von_mon AS (
        SELECT
          dm.mon_an_id,
          SUM(dm.so_luong * nl.gia_nhap) AS gia_von
        FROM dinh_muc_mon dm
        JOIN nguyen_lieu nl
          ON nl.id = dm.nguyen_lieu_id
        GROUP BY dm.mon_an_id
      ),

      -- 7.2. Tính giá vốn combo từ các món thành phần
      gia_von_combo AS (
        SELECT
          ct.combo_id,
          SUM(
            ct.so_luong * COALESCE(gvm.gia_von, 0)
          ) AS gia_von
        FROM chi_tiet_combo ct
        LEFT JOIN gia_von_mon gvm
          ON gvm.mon_an_id = ct.mon_an_id
        GROUP BY ct.combo_id
      ),

      -- 7.3. Xác định thứ tự chi tiết món ăn thuộc combo
      chi_tiet_co_thu_tu AS (
        SELECT
          hdct.id AS chi_tiet_id,
          hdct.hoa_don_id,
          hdct.so_luong,
          ctgm.don_goi_mon_id,
          ctgm.mon_an_id,
          ctgm.combo_id,

          ROW_NUMBER() OVER (
            PARTITION BY
              hdct.hoa_don_id,
              ctgm.don_goi_mon_id,
              ctgm.combo_id
            ORDER BY
              CASE
                WHEN ctgm.mon_an_id = (
                  SELECT MIN(ct2.mon_an_id)
                  FROM chi_tiet_combo ct2
                  WHERE ct2.combo_id = ctgm.combo_id
                )
                THEN 0
                ELSE 1
              END,
              hdct.id
          ) AS thu_tu_combo

        FROM hoa_don_chi_tiet hdct
        LEFT JOIN chi_tiet_goi_mon ctgm
          ON ctgm.id = hdct.chi_tiet_goi_mon_id
      ),

      -- 7.4. Tổng hợp giá vốn và chi tiết chưa có giá vốn theo hóa đơn
      gia_von_hoa_don AS (
        SELECT
          ct.hoa_don_id,

          SUM(
            CASE
              WHEN ct.combo_id IS NOT NULL THEN
                CASE
                  WHEN ct.thu_tu_combo = 1
                  THEN ct.so_luong * COALESCE(gvc.gia_von, 0)
                  ELSE 0
                END

              ELSE
                ct.so_luong * COALESCE(gvm.gia_von, 0)
            END
          ) AS gia_von,

          SUM(
            CASE
              WHEN ct.combo_id IS NOT NULL
                AND gvc.combo_id IS NULL
                THEN 1

              WHEN ct.combo_id IS NULL
                AND ct.mon_an_id IS NOT NULL
                AND gvm.mon_an_id IS NULL
                THEN 1

              WHEN ct.combo_id IS NULL
                AND ct.mon_an_id IS NULL
                THEN 1

              ELSE 0
            END
          ) AS so_chi_tiet_chua_co_gia_von

        FROM chi_tiet_co_thu_tu ct

        LEFT JOIN gia_von_mon gvm
          ON gvm.mon_an_id = ct.mon_an_id

        LEFT JOIN gia_von_combo gvc
          ON gvc.combo_id = ct.combo_id

        GROUP BY ct.hoa_don_id
      ),

      -- 7.5. Xác định lần thanh toán cuối cùng của mỗi hóa đơn
      thanh_toan_cuoi AS (
        SELECT
          hoa_don_id,
          MAX(ngay_thanh_toan) AS ngay_thanh_toan
        FROM thanh_toan
        GROUP BY hoa_don_id
      )

      -- 7.6. Tổng hợp giá vốn theo ngày thanh toán
      SELECT
        DATE_FORMAT(
          tt.ngay_thanh_toan,
          '%Y-%m-%d'
        ) AS ngay,

        SUM(COALESCE(gv.gia_von, 0)) AS gia_von,

        SUM(
          COALESCE(
            gv.so_chi_tiet_chua_co_gia_von,
            0
          )
        ) AS so_chi_tiet_chua_co_gia_von

      FROM thanh_toan_cuoi tt

      JOIN hoa_don hd
        ON hd.id = tt.hoa_don_id

      LEFT JOIN gia_von_hoa_don gv
        ON gv.hoa_don_id = hd.id

      WHERE hd.trang_thai = 'da_thanh_toan'
        AND DATE(tt.ngay_thanh_toan)
            BETWEEN ? AND ?

      GROUP BY DATE(tt.ngay_thanh_toan)

      ORDER BY DATE(tt.ngay_thanh_toan) ASC
    `,
    [tuNgay, denNgay]
  );

  return rows;
};

// =====================================================
// 8. THỐNG KÊ ĐẶT BÀN
// Phân biệt ngày tạo yêu cầu và ngày khách đến
// =====================================================

// -----------------------------------------------------
// 8.1. Lấy danh sách đặt bàn theo ngày tạo
// -----------------------------------------------------

exports.getDanhSachDatBanTheoNgayTao = async (
  tuNgay,
  denNgay = tuNgay
) => {
  if (!tuNgay || !denNgay) {
    throw new Error("Thiếu khoảng ngày thống kê đặt bàn.");
  }

  const [rows] = await db.query(
    `
      SELECT
        d.id,
        d.ma_dat_ban,
        d.ten_khach,
        d.so_dien_thoai,
        d.thoi_gian_dat,
        d.ngay_tao,
        d.so_nguoi,
        d.trang_thai,
        d.tong_tien_mon,
        d.phan_tram_coc,
        d.tien_coc,
        d.trang_thai_coc,
        d.thoi_gian_thanh_toan_coc,
        k.ten AS ten_khu_vuc,
        b.ma_ban
      FROM dat_ban d
      LEFT JOIN khu_vuc k
        ON k.id = d.khu_vuc_id
      LEFT JOIN ban_an b
        ON b.id = d.ban_id
      WHERE d.ngay_tao >= ?
        AND d.ngay_tao < DATE_ADD(?, INTERVAL 1 DAY)
      ORDER BY d.ngay_tao DESC
    `,
    [tuNgay, denNgay]
  );

  return rows;
};

// -----------------------------------------------------
// 8.2. Lấy danh sách đặt bàn theo ngày khách đến
// -----------------------------------------------------

exports.getDanhSachDatBanTheoNgayDen = async (
  tuNgay,
  denNgay = tuNgay
) => {
  if (!tuNgay || !denNgay) {
    throw new Error("Thiếu khoảng ngày thống kê đặt bàn.");
  }

  const [rows] = await db.query(
    `
      SELECT
        d.id,
        d.ma_dat_ban,
        d.ten_khach,
        d.so_dien_thoai,
        d.thoi_gian_dat,
        d.ngay_tao,
        d.so_nguoi,
        d.trang_thai,
        d.tong_tien_mon,
        d.phan_tram_coc,
        d.tien_coc,
        d.trang_thai_coc,
        d.thoi_gian_thanh_toan_coc,
        k.ten AS ten_khu_vuc,
        b.ma_ban
      FROM dat_ban d
      LEFT JOIN khu_vuc k
        ON k.id = d.khu_vuc_id
      LEFT JOIN ban_an b
        ON b.id = d.ban_id
      WHERE d.thoi_gian_dat >= ?
        AND d.thoi_gian_dat < DATE_ADD(?, INTERVAL 1 DAY)
      ORDER BY d.thoi_gian_dat ASC
    `,
    [tuNgay, denNgay]
  );

  return rows;
};
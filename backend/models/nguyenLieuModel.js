const db = require("../config/database");

// ==========================================
// 1. LẤY DANH SÁCH NGUYÊN LIỆU
// ==========================================

// Lấy danh sách nguyên liệu đang hoạt động, có thể lọc nguyên liệu sắp hết.
exports.all = async ({ sapHet } = {}) => {
  const [rows] = await db.query(
    `SELECT *
     FROM nguyen_lieu
     WHERE trang_thai = 'hoat_dong'
     ${sapHet ? "AND so_luong_ton <= ton_toi_thieu" : ""}
     ORDER BY ten`
  );

  return rows;
};

// ==========================================
// 2. LẤY CHI TIẾT NGUYÊN LIỆU
// ==========================================

// Lấy thông tin nguyên liệu theo ID.
exports.get = async (id) => {
  const [rows] = await db.query(
    `SELECT *
     FROM nguyen_lieu
     WHERE id = ?`,
    [id]
  );

  return rows[0];
};

// ==========================================
// 3. THÊM NGUYÊN LIỆU
// ==========================================

// Tạo nguyên liệu mới với thông tin cơ bản và mức tồn tối thiểu.
exports.create = async ({
  ten,
  don_vi,
  ton_toi_thieu,
  han_su_dung
}) => {
  const [result] = await db.query(
    `INSERT INTO nguyen_lieu
      (ten, don_vi, ton_toi_thieu, han_su_dung)
     VALUES (?, ?, ?, ?)`,
    [
      ten,
      don_vi,
      Number(ton_toi_thieu) || 0,
      han_su_dung || null
    ]
  );

  return exports.get(result.insertId);
};

// ==========================================
// 4. CẬP NHẬT NGUYÊN LIỆU
// Không cho sửa số lượng tồn và giá nhập trực tiếp.
// ==========================================

// Cập nhật thông tin cơ bản của nguyên liệu.
exports.update = async (id, {
  ten,
  don_vi,
  ton_toi_thieu,
  han_su_dung
}) => {
  const [result] = await db.query(
    `UPDATE nguyen_lieu
     SET
       ten = ?,
       don_vi = ?,
       ton_toi_thieu = ?,
       han_su_dung = ?
     WHERE id = ?`,
    [
      ten,
      don_vi,
      Number(ton_toi_thieu),
      han_su_dung || null,
      Number(id)
    ]
  );

  // Kiểm tra nguyên liệu có tồn tại nếu không có bản ghi nào được cập nhật.
  if (result.affectedRows === 0) {
    const existing = await exports.get(id);

    if (!existing) {
      throw new Error(
        "Không tìm thấy nguyên liệu để cập nhật"
      );
    }
  }

  return exports.get(id);
};

// ==========================================
// 5. NGỪNG SỬ DỤNG NGUYÊN LIỆU
// ==========================================

// Chuyển trạng thái nguyên liệu sang ngừng hoạt động.
exports.deactivate = async (id) => {
  const [result] = await db.query(
    `UPDATE nguyen_lieu
     SET trang_thai = 'ngung_hoat_dong'
     WHERE id = ?`,
    [id]
  );

  return result.affectedRows > 0;
};

// ==========================================
// 6. THEO DÕI HẠN SỬ DỤNG NGUYÊN LIỆU
// Theo dõi số lượng còn lại theo từng lô nhập kho.
// ==========================================

exports.getTinhTrangHanSuDung = async () => {
  const [rows] = await db.query(`
    SELECT
      ct.id AS chi_tiet_id,
      ct.phieu_nhap_id,
      ct.nguyen_lieu_id,
      nl.ten,
      nl.don_vi,
      ct.so_luong,
      ct.so_luong_con,
      ct.don_gia,
      ct.han_su_dung,
      pn.ngay_nhap,
      pn.ma_phieu
    FROM chi_tiet_phieu_nhap ct
    INNER JOIN nguyen_lieu nl
      ON nl.id = ct.nguyen_lieu_id
    INNER JOIN phieu_nhap_kho pn
      ON pn.id = ct.phieu_nhap_id
    WHERE
      ct.so_luong_con > 0
      AND nl.trang_thai = 'hoat_dong'
    ORDER BY
      ct.han_su_dung ASC,
      nl.ten ASC
  `);

  return rows;
};

// ==========================================
// 7. THỐNG KÊ TIÊU THỤ NGUYÊN LIỆU
// Thống kê lượng xuất chế biến trong 7 và 30 ngày.
// ==========================================

/**
 * Thống kê lượng nguyên liệu xuất chế biến trong 7 và 30 ngày.
 *
 * @param {Object} params
 * @param {string} params.tuNgay7 - Ngày bắt đầu thống kê 7 ngày
 * @param {string} params.tuNgay30 - Ngày bắt đầu thống kê 30 ngày
 * @param {string} params.denNgay - Ngày kết thúc thống kê
 */
exports.getTieuThuNguyenLieu = async ({
  tuNgay7,
  tuNgay30,
  denNgay,
}) => {
  // Kiểm tra các mốc thời gian thống kê.
  if (!tuNgay7 || !tuNgay30 || !denNgay) {
    throw new Error("Thiếu khoảng ngày thống kê tiêu thụ nguyên liệu.");
  }

  const [rows] = await db.query(
    `
      SELECT
        nl.id,
        nl.ten,
        nl.don_vi,
        nl.so_luong_ton,
        nl.ton_toi_thieu,

        -- Tổng lượng xuất chế biến trong 7 ngày.
        COALESCE(
          SUM(
            CASE
              WHEN px.ngay_xuat >= ?
              THEN ctx.so_luong
              ELSE 0
            END
          ),
          0
        ) AS xuat_7_ngay,

        -- Tổng lượng xuất chế biến trong 30 ngày.
        COALESCE(
          SUM(ctx.so_luong),
          0
        ) AS xuat_30_ngay,

        -- Số ngày có phát sinh xuất kho chế biến.
        COUNT(
          DISTINCT DATE(px.ngay_xuat)
        ) AS so_ngay_co_xuat

      FROM nguyen_lieu nl

      LEFT JOIN chi_tiet_phieu_xuat ctx
        ON ctx.nguyen_lieu_id = nl.id

      LEFT JOIN phieu_xuat_kho px
        ON px.id = ctx.phieu_xuat_id
        AND px.ly_do = 'che_bien'
        AND px.ngay_xuat >= ?
        AND px.ngay_xuat < DATE_ADD(?, INTERVAL 1 DAY)

      WHERE nl.trang_thai = 'hoat_dong'

      GROUP BY
        nl.id,
        nl.ten,
        nl.don_vi,
        nl.so_luong_ton,
        nl.ton_toi_thieu

      ORDER BY nl.ten ASC
    `,
    [tuNgay7, tuNgay30, denNgay]
  );

  return rows;
};
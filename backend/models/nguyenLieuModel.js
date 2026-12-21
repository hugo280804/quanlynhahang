
const db = require('../config/database');

// Lấy danh sách nguyên liệu
exports.all = async ({ sapHet } = {}) => {
  const [rows] = await db.query(
    `SELECT *
     FROM nguyen_lieu
     WHERE trang_thai = 'hoat_dong'
     ${sapHet ? 'AND so_luong_ton <= ton_toi_thieu' : ''}
     ORDER BY ten`
  );

  return rows;
};

// Lấy nguyên liệu theo ID
exports.get = async (id) => {
  const [rows] = await db.query(
    `SELECT *
     FROM nguyen_lieu
     WHERE id = ?`,
    [id]
  );

  return rows[0];
};

// Thêm nguyên liệu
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

// Cập nhật nguyên liệu
// Không cho sửa số lượng tồn và giá nhập trực tiếp.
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

// Ngừng sử dụng nguyên liệu
exports.deactivate = async (id) => {
  const [result] = await db.query(
    `UPDATE nguyen_lieu
     SET trang_thai = 'ngung_hoat_dong'
     WHERE id = ?`,
    [id]
  );

  return result.affectedRows > 0;
};

// Lấy tình trạng hạn sử dụng theo từng lô nhập kho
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

        COALESCE(
          SUM(ctx.so_luong),
          0
        ) AS xuat_30_ngay,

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

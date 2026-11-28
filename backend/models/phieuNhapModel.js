const db = require("../config/database");
const { HttpError, genCode } = require("../utils/helpers");

async function attachItems(headers) {
  if (!headers.length) return headers;

  const [items] = await db.query(
    `SELECT
        c.*,
        n.ten AS nguyen_lieu_ten,
        n.don_vi,
        l.id AS lo_id,
        l.so_lo,
        l.ngay_san_xuat,
        l.han_su_dung,
        l.so_luong_nhap,
        l.so_luong_con
     FROM chi_tiet_phieu_nhap c
     JOIN nguyen_lieu n
       ON n.id = c.nguyen_lieu_id
     LEFT JOIN lo_nguyen_lieu l
       ON l.chi_tiet_phieu_nhap_id = c.id
     WHERE c.phieu_nhap_id IN (?)`,
    [headers.map((h) => h.id)]
  );

  return headers.map((h) => ({
    ...h,
    items: items.filter(
      (i) => Number(i.phieu_nhap_id) === Number(h.id)
    ),
  }));
}

// Danh sách phiếu nhập
exports.list = async () => {
  const [rows] = await db.query(
    `SELECT
        p.*,
        ncc.ten AS nha_cung_cap_ten
     FROM phieu_nhap_kho p
     LEFT JOIN nha_cung_cap ncc
       ON ncc.id = p.nha_cung_cap_id
     ORDER BY p.id DESC
     LIMIT 100`
  );

  return attachItems(rows);
};

// Chi tiết phiếu nhập
exports.get = async (id) => {
  const [rows] = await db.query(
    `SELECT
        p.*,
        ncc.ten AS nha_cung_cap_ten
     FROM phieu_nhap_kho p
     LEFT JOIN nha_cung_cap ncc
       ON ncc.id = p.nha_cung_cap_id
     WHERE p.id = ?`,
    [id]
  );

  return rows.length
    ? (await attachItems(rows))[0]
    : null;
};

// Tạo phiếu nhập và lô nguyên liệu
exports.create = async ({
  nha_cung_cap_id,
  nhan_vien_id,
  ghi_chu,
  items,
}) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    if (!Array.isArray(items) || !items.length) {
      throw new HttpError(400, "Phiếu nhập chưa có nguyên liệu");
    }

    // Kiểm tra nguyên liệu tồn tại
    const ids = [
      ...new Set(items.map((i) => Number(i.nguyen_lieu_id))),
    ];

    const [found] = await conn.query(
      "SELECT id FROM nguyen_lieu WHERE id IN (?)",
      [ids]
    );

    if (found.length !== ids.length) {
      throw new HttpError(400, "Có nguyên liệu không tồn tại");
    }

    // Tạo phiếu nhập
    const [h] = await conn.query(
      `INSERT INTO phieu_nhap_kho
        (ma_phieu, nha_cung_cap_id, nhan_vien_id, ghi_chu)
       VALUES (?, ?, ?, ?)`,
      [
        genCode("PN"),
        nha_cung_cap_id || null,
        nhan_vien_id,
        ghi_chu || null,
      ]
    );

    // Thêm từng chi tiết và lô tương ứng
    for (const item of items) {
      const soLuong = Number(item.so_luong);
      const donGia = Number(item.don_gia || 0);

      if (!Number.isFinite(soLuong) || soLuong <= 0) {
        throw new HttpError(400, "Số lượng nhập không hợp lệ");
      }

      if (!Number.isFinite(donGia) || donGia < 0) {
        throw new HttpError(400, "Đơn giá không hợp lệ");
      }

      if (!item.han_su_dung) {
        throw new HttpError(
          400,
          "Vui lòng nhập hạn sử dụng"
        );
      }

      if (
        item.ngay_san_xuat &&
        item.han_su_dung <= item.ngay_san_xuat
      ) {
        throw new HttpError(
          400,
          "Hạn sử dụng phải sau ngày sản xuất"
        );
      }

      // Thêm chi tiết phiếu nhập
      const [detail] = await conn.query(
        `INSERT INTO chi_tiet_phieu_nhap
          (phieu_nhap_id, nguyen_lieu_id, so_luong, don_gia)
         VALUES (?, ?, ?, ?)`,
        [
          h.insertId,
          item.nguyen_lieu_id,
          soLuong,
          donGia,
        ]
      );

      // Tạo lô nguyên liệu tương ứng
      await conn.query(
        `INSERT INTO lo_nguyen_lieu (
          chi_tiet_phieu_nhap_id,
          so_lo,
          ngay_san_xuat,
          han_su_dung,
          so_luong_nhap,
          so_luong_con
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          detail.insertId,
          item.so_lo || null,
          item.ngay_san_xuat || null,
          item.han_su_dung,
          soLuong,
          soLuong,
        ]
      );
    }

    await conn.commit();

    return exports.get(h.insertId);
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

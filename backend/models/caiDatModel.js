
const db = require("../config/database");

// Lấy toàn bộ cấu hình

// Lấy toàn bộ cấu hình và phân nhóm theo database
exports.getSettings = async () => {
  const [rows] = await db.query(`
    SELECT ma_cai_dat, gia_tri, nhom_cai_dat
    FROM cai_dat_he_thong
    ORDER BY id
  `);

  const settings = {
    nha_hang: {},
    thanh_toan: {},
    dat_ban: {},
  };

  rows.forEach((item) => {
    const nhom = item.nhom_cai_dat;

    if (!settings[nhom]) {
      settings[nhom] = {};
    }

    settings[nhom][item.ma_cai_dat] = item.gia_tri;
  });

  return settings;
};


// Lấy cấu hình thuế
exports.getTaxes = async () => {
  const [rows] = await db.query(`
    SELECT id, ten, ty_le, dang_ap_dung, ngay_cap_nhat
    FROM cau_hinh_thue
    ORDER BY id DESC
  `);

  return rows;
};

// Lấy cấu hình thông báo
exports.getNotifications = async () => {
  const [rows] = await db.query(`
    SELECT *
    FROM cai_dat_thong_bao
    ORDER BY id
  `);

  return rows;
};

// Cập nhật nhiều cấu hình
exports.updateSettings = async (nhom, duLieu) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    for (const [key, value] of Object.entries(duLieu)) {
      await connection.query(
        `INSERT INTO cai_dat_he_thong
          (ma_cai_dat, gia_tri, nhom_cai_dat)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
          gia_tri = VALUES(gia_tri),
          nhom_cai_dat = VALUES(nhom_cai_dat)`,
        [key, String(value ?? ""), nhom]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Cập nhật thuế VAT
exports.updateTax = async (data) => {
  const { id, ten, ty_le, dang_ap_dung } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    if (Number(dang_ap_dung) === 1) {
      await connection.query(`
        UPDATE cau_hinh_thue
        SET dang_ap_dung = 0
      `);
    }

    if (id) {
      const [result] = await connection.query(
        `UPDATE cau_hinh_thue
         SET ten = ?, ty_le = ?, dang_ap_dung = ?
         WHERE id = ?`,
        [ten, ty_le, dang_ap_dung, id]
      );

      if (!result.affectedRows) {
        throw new Error("Không tìm thấy cấu hình thuế");
      }
    } else {
      await connection.query(
        `INSERT INTO cau_hinh_thue
         (ten, ty_le, dang_ap_dung)
         VALUES (?, ?, ?)`,
        [ten, ty_le, dang_ap_dung]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Cập nhật thông báo
exports.updateNotification = async (id, kich_hoat) => {
  const [result] = await db.query(
    `UPDATE cai_dat_thong_bao
     SET kich_hoat = ?
     WHERE id = ?`,
    [kich_hoat, id]
  );

  return result.affectedRows;
};

// Cập nhật logo
exports.updateLogo = async (logo) => {
  await db.query(
    `INSERT INTO cai_dat_he_thong
      (ma_cai_dat, gia_tri, nhom_cai_dat)
     VALUES ('logo', ?, 'nha_hang')
     ON DUPLICATE KEY UPDATE
      gia_tri = VALUES(gia_tri)`,
    [logo]
  );
};

// Lấy nhân viên theo ID
exports.getEmployeeById = async (id) => {
  const [rows] = await db.query(
    `SELECT id, mat_khau
     FROM nhan_vien
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

// Cập nhật mật khẩu
exports.updatePassword = async (id, hash) => {
  const [result] = await db.query(
    `UPDATE nhan_vien
     SET mat_khau = ?
     WHERE id = ?`,
    [hash, id]
  );

  return result.affectedRows;
};

// Ghi nhật ký hoạt động
exports.createLog = async (data) => {
  const {
    nhan_vien_id,
    hanh_dong,
    doi_tuong,
    doi_tuong_id,
    chi_tiet,
    dia_chi_ip,
  } = data;

  await db.query(
    `INSERT INTO nhat_ky_he_thong
      (nhan_vien_id, hanh_dong, doi_tuong,
       doi_tuong_id, chi_tiet, dia_chi_ip)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      nhan_vien_id,
      hanh_dong,
      doi_tuong,
      doi_tuong_id,
      chi_tiet,
      dia_chi_ip,
    ]
  );
};

// Lấy nhật ký hoạt động có phân trang
exports.getLogs = async ({
  page,
  limit,
  search,
  hanh_dong,
}) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`
      (
        n.chi_tiet LIKE ?
        OR n.doi_tuong LIKE ?
        OR n.hanh_dong LIKE ?
        OR nv.ho_ten LIKE ?
      )
    `);

    const keyword = `%${search}%`;

    params.push(
      keyword,
      keyword,
      keyword,
      keyword
    );
  }

  if (hanh_dong) {
    conditions.push("n.hanh_dong = ?");
    params.push(hanh_dong);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const [countRows] = await db.query(
    `SELECT COUNT(*) AS total
     FROM nhat_ky_he_thong n
     LEFT JOIN nhan_vien nv
       ON nv.id = n.nhan_vien_id
     ${where}`,
    params
  );

  const offset = (page - 1) * limit;

  const [rows] = await db.query(
    `SELECT n.*, nv.ho_ten
     FROM nhat_ky_he_thong n
     LEFT JOIN nhan_vien nv
       ON nv.id = n.nhan_vien_id
     ${where}
     ORDER BY n.ngay_tao DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    data: rows,
    total: Number(countRows[0].total),
  };
};
// Lấy cài đặt công khai cho Header và Footer
// Lấy cài đặt công khai cho Header, Footer và chức năng đặt bàn
exports.getPublicSettings = async () => {
  const [rows] = await db.query(`
    SELECT ma_cai_dat, gia_tri, nhom_cai_dat
    FROM cai_dat_he_thong
    WHERE nhom_cai_dat IN ('nha_hang', 'dat_ban')
  `);

  const nhaHang = {};
  const datBan = {};

  rows.forEach((item) => {
    if (item.nhom_cai_dat === "nha_hang") {
      nhaHang[item.ma_cai_dat] = item.gia_tri;
    }

    if (item.nhom_cai_dat === "dat_ban") {
      datBan[item.ma_cai_dat] = item.gia_tri;
    }
  });

  return {
    nha_hang: {
      ten_nha_hang: nhaHang.ten_nha_hang || "Cơm Việt",
      dia_chi: nhaHang.dia_chi || "",
      so_dien_thoai: nhaHang.so_dien_thoai || "",
      email: nhaHang.email || "",
      gio_mo_cua: nhaHang.gio_mo_cua || "09:00",
      gio_dong_cua: nhaHang.gio_dong_cua || "22:00",
      logo: nhaHang.logo || "",
    },

    dat_ban: {
      thoi_gian_dat_truoc:
        datBan.thoi_gian_dat_truoc !== undefined
          ? Number(datBan.thoi_gian_dat_truoc)
          : null,
    },
  };
};
// Lấy cấu hình thanh toán gồm VAT và phụ thu
exports.getPaymentSettings = async () => {
  const [settings, taxes] = await Promise.all([
    exports.getSettings(),
    exports.getTaxes(),
  ]);

  const thanhToan = settings.thanh_toan || {};

  const activeTax = taxes.find(
    (item) => Number(item.dang_ap_dung) === 1
  );

  return {
    ty_le_thue: Number(activeTax?.ty_le || 0),
    ten_thue: activeTax?.ten || "VAT",

    phu_thu: Number(thanhToan.phu_thu || 0),

    loai_phu_thu:
      thanhToan.loai_phu_thu || "phan_tram",
  };
};
exports.getCashierSettings = async () => {
  const keys = [
    "ten_nha_hang",
    "dia_chi",
    "so_dien_thoai",
    "email",
    "ma_ngan_hang",
    "so_tai_khoan",
    "ten_tai_khoan",
  ];

  const [rows] = await db.query(
    `SELECT ma_cai_dat, gia_tri
     FROM cai_dat_he_thong
     WHERE ma_cai_dat IN (?)`,
    [keys]
  );

  const v = Object.fromEntries(
    rows.map((r) => [r.ma_cai_dat, r.gia_tri])
  );

  return {
    nha_hang: {
      ten_nha_hang: v.ten_nha_hang || "",
      dia_chi: v.dia_chi || "",
      so_dien_thoai: v.so_dien_thoai || "",
      email: v.email || "",
    },
    ngan_hang: {
      ma_ngan_hang: v.ma_ngan_hang || "",
      so_tai_khoan: v.so_tai_khoan || "",
      ten_tai_khoan: v.ten_tai_khoan || "",
    },
  };
};
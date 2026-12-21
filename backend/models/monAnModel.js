const db = require("../config/database");

const MonAnModel = {
  // Lấy danh sách món ăn
  async getAll({ search = "", danh_muc_id = "", trang_thai = "" } = {}) {
    // Đồng bộ trạng thái món theo tồn kho trước khi lấy danh sách
    await this.capNhatTrangThaiTheoKho();

    const conditions = [];
    const params = [];

    if (search.trim()) {
      conditions.push("m.ten LIKE ?");
      params.push(`%${search.trim()}%`);
    }

    if (danh_muc_id !== "") {
      conditions.push("m.danh_muc_id = ?");
      params.push(Number(danh_muc_id));
    }

    if (trang_thai !== "") {
      conditions.push("m.trang_thai = ?");
      params.push(trang_thai);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const [rows] = await db.execute(
      `SELECT
         m.id,
         m.danh_muc_id,
         d.ten AS ten_danh_muc,
         m.ten,
         m.mo_ta,
         m.gia,
         m.don_vi_tinh,
         m.hinh_anh,
         m.trang_thai,
         m.ngay_tao,
         m.ngay_cap_nhat
       FROM mon_an m
       INNER JOIN danh_muc d ON d.id = m.danh_muc_id
       ${where}
       ORDER BY d.thu_tu ASC, m.id DESC`,
      params
    );

    return rows;
  },

  // Lấy chi tiết món ăn
// Lấy chi tiết món ăn kèm định mức nguyên liệu
async getById(id) {
  await this.capNhatTrangThaiTheoKho(id);

  const [rows] = await db.execute(
    `SELECT
       m.*,
       d.ten AS ten_danh_muc
     FROM mon_an m
     INNER JOIN danh_muc d ON d.id = m.danh_muc_id
     WHERE m.id = ?`,
    [id]
  );

  if (!rows.length) {
    return null;
  }

  const monAn = rows[0];

  // Lấy danh sách nguyên liệu và định mức của món ăn
  const [dinhMuc] = await db.execute(
    `SELECT
       dm.mon_an_id,
       dm.nguyen_lieu_id,
       dm.so_luong,
       nl.ten AS nguyen_lieu_ten,
       nl.don_vi,
       nl.so_luong_ton,
       nl.gia_nhap
     FROM dinh_muc_mon dm
     INNER JOIN nguyen_lieu nl
       ON nl.id = dm.nguyen_lieu_id
     WHERE dm.mon_an_id = ?
     ORDER BY nl.ten ASC`,
    [id]
  );

  return {
    ...monAn,
    dinh_muc: dinhMuc,
  };
},

  // Kiểm tra danh mục
  async categoryExists(id) {
    const [rows] = await db.execute(
      `SELECT id
       FROM danh_muc
       WHERE id = ? AND trang_thai = 'hoat_dong'`,
      [id]
    );

    return rows.length > 0;
  },

  // Tạo món ăn
  async create(data) {
    const {
      danh_muc_id,
      ten,
      mo_ta,
      gia,
      don_vi_tinh,
      hinh_anh,
      trang_thai,
    } = data;

    const [result] = await db.execute(
      `INSERT INTO mon_an
       (danh_muc_id, ten, mo_ta, gia, don_vi_tinh, hinh_anh, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        danh_muc_id,
        ten,
        mo_ta || null,
        gia,
        don_vi_tinh || "phan",
        hinh_anh || null,
        trang_thai || "dang_ban",
      ]
    );

    await this.capNhatTrangThaiTheoKho(result.insertId);

    return this.getById(result.insertId);
  },

  // Cập nhật món ăn
  async update(id, data) {
    const {
      danh_muc_id,
      ten,
      mo_ta,
      gia,
      don_vi_tinh,
      hinh_anh,
      trang_thai,
    } = data;

    await db.execute(
      `UPDATE mon_an
       SET danh_muc_id = ?,
           ten = ?,
           mo_ta = ?,
           gia = ?,
           don_vi_tinh = ?,
           hinh_anh = ?,
           trang_thai = ?
       WHERE id = ?`,
      [
        danh_muc_id,
        ten,
        mo_ta || null,
        gia,
        don_vi_tinh || "phan",
        hinh_anh || null,
        trang_thai,
        id,
      ]
    );

    await this.capNhatTrangThaiTheoKho(id);

    return this.getById(id);
  },

  // Xóa món ăn
  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM mon_an WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },

  // Đồng bộ trạng thái món ăn theo số lượng nguyên liệu tồn kho
async capNhatTrangThaiTheoKho(id = null) {
  const params = [];
  let where = "";

  if (id !== null) {
    where = "WHERE m.id = ?";
    params.push(id);
  }

  await db.execute(
    `
    UPDATE mon_an m
    SET m.trang_thai = CASE

      -- Không có định mức
      WHEN NOT EXISTS (
        SELECT 1
        FROM dinh_muc_mon d
        WHERE d.mon_an_id = m.id
      ) THEN 'het_mon'

      -- Có nguyên liệu không đủ số lượng còn hạn
      WHEN EXISTS (
        SELECT 1
        FROM dinh_muc_mon d
        INNER JOIN nguyen_lieu n
          ON n.id = d.nguyen_lieu_id
        WHERE d.mon_an_id = m.id
          AND d.so_luong > COALESCE((
            SELECT SUM(cn.so_luong_con)
            FROM chi_tiet_phieu_nhap cn
            WHERE cn.nguyen_lieu_id = n.id
              AND cn.so_luong_con > 0
              AND (
                cn.han_su_dung IS NULL
                OR cn.han_su_dung >= CURDATE()
              )
          ), 0)
      ) THEN 'het_mon'

      ELSE 'dang_ban'

    END
    ${where}
    `,
    params
  );
},
};

module.exports = MonAnModel;

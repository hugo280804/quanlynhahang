const db = require("../config/database");

// ==========================================
// 1. MODEL MÓN ĂN
// ==========================================

const MonAnModel = {
  // ==========================================
  // 1.1. LẤY DANH SÁCH MÓN ĂN
  // ==========================================

  async getAll({ search = "", danh_muc_id = "", trang_thai = "" } = {}) {
    // Đồng bộ trạng thái món ăn theo số lượng nguyên liệu tồn kho.
    await this.capNhatTrangThaiTheoKho();

    const conditions = [];
    const params = [];

    // Tìm kiếm món ăn theo tên.
    if (search.trim()) {
      conditions.push("m.ten LIKE ?");
      params.push(`%${search.trim()}%`);
    }

    // Lọc món ăn theo danh mục.
    if (danh_muc_id !== "") {
      conditions.push("m.danh_muc_id = ?");
      params.push(Number(danh_muc_id));
    }

    // Lọc món ăn theo trạng thái.
    if (trang_thai !== "") {
      conditions.push("m.trang_thai = ?");
      params.push(trang_thai);
    }

    // Tạo điều kiện WHERE theo các bộ lọc được cung cấp.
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

  // ==========================================
  // 1.2. LẤY CHI TIẾT MÓN ĂN
  // Kèm danh sách định mức nguyên liệu.
  // ==========================================

  async getById(id) {
    // Đồng bộ trạng thái món ăn trước khi lấy thông tin.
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

    // Lấy danh sách nguyên liệu và định mức của món ăn.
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

  // ==========================================
  // 1.3. KIỂM TRA DANH MỤC MÓN ĂN
  // ==========================================

  async categoryExists(id) {
    const [rows] = await db.execute(
      `SELECT id
       FROM danh_muc
       WHERE id = ? AND trang_thai = 'hoat_dong'`,
      [id]
    );

    return rows.length > 0;
  },

  // ==========================================
  // 1.4. THÊM MÓN ĂN
  // ==========================================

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

    // Đồng bộ trạng thái món ăn sau khi thêm.
    await this.capNhatTrangThaiTheoKho(result.insertId);

    return this.getById(result.insertId);
  },

  // ==========================================
  // 1.5. CẬP NHẬT MÓN ĂN
  // ==========================================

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

    // Đồng bộ trạng thái món ăn sau khi cập nhật.
    await this.capNhatTrangThaiTheoKho(id);

    return this.getById(id);
  },

  // ==========================================
  // 1.6. XÓA MÓN ĂN
  // ==========================================

  async delete(id) {
    const [result] = await db.execute(
      "DELETE FROM mon_an WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },

// ==========================================
// 1.7. ĐỒNG BỘ TRẠNG THÁI MÓN ĂN THEO KHO
// Kiểm tra định mức và số lượng nguyên liệu còn hạn.
// Không tự động mở bán món thuộc danh mục ngừng hoạt động.
// ==========================================

async capNhatTrangThaiTheoKho(id = null) {
  const params = [];
  let where = "";

  // Nếu có ID thì chỉ cập nhật trạng thái món ăn tương ứng.
  if (id !== null) {
    where = "WHERE m.id = ?";
    params.push(id);
  }

  await db.execute(
    `
    UPDATE mon_an m
    INNER JOIN danh_muc dm
      ON dm.id = m.danh_muc_id

    SET m.trang_thai = CASE

      -- Danh mục ngừng hoạt động.
      WHEN dm.trang_thai = 'ngung_hoat_dong'
        THEN 'ngung_kinh_doanh'

      -- Không có định mức nguyên liệu.
      WHEN NOT EXISTS (
        SELECT 1
        FROM dinh_muc_mon d
        WHERE d.mon_an_id = m.id
      ) THEN 'het_mon'

      -- Có nguyên liệu không đủ số lượng còn hạn.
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

      -- Đủ điều kiện nguyên liệu để phục vụ món ăn.
      ELSE 'dang_ban'

    END

    ${where}
    `,
    params
  );
},
};

// ==========================================
// 2. XUẤT MODEL
// ==========================================

module.exports = MonAnModel;
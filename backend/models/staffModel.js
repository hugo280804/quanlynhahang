const db = require("../config/database");

// ==========================================
// 1. QUẢN LÝ BÀN ĂN
// ==========================================

// Lấy danh sách bàn ăn kèm khu vực và đơn gọi món đang mở.
async function getTables() {
  const [rows] = await db.query(`
    SELECT
      b.id,
      b.khu_vuc_id,
      b.ma_ban,
      b.suc_chua,
      b.trang_thai,
      b.ghi_chu,
      kv.ten AS ten_khu_vuc,
      d.id AS don_id,
      d.ma_don,
      d.so_khach,
      d.gio_mo
    FROM ban_an b
    LEFT JOIN khu_vuc kv ON kv.id = b.khu_vuc_id
    LEFT JOIN don_goi_mon d
      ON d.ban_id = b.id
      AND d.trang_thai = 'dang_mo'
    ORDER BY kv.id, b.ma_ban
  `);

  return rows;
}

// ==========================================
// 2. QUẢN LÝ THỰC ĐƠN
// ==========================================

// Lấy danh sách món ăn đang kinh doanh kèm thông tin danh mục.
async function getDishes() {
  const [rows] = await db.query(`
    SELECT
      m.id,
      m.danh_muc_id,
      m.ten,
      m.mo_ta,
      m.gia,
      m.don_vi_tinh,
      m.hinh_anh,
      m.trang_thai,
      dm.ten AS ten_danh_muc
    FROM mon_an m
    LEFT JOIN danh_muc dm ON dm.id = m.danh_muc_id
    WHERE m.trang_thai = 'dang_ban'
    ORDER BY dm.thu_tu, m.ten
  `);

  return rows;
}

// ==========================================
// 3. QUẢN LÝ KHU VỰC
// ==========================================

// Lấy danh sách khu vực nhà hàng.
async function getAreas() {
  const [rows] = await db.query(`
    SELECT id, ten, mo_ta, trang_thai
    FROM khu_vuc
    ORDER BY id
  `);

  return rows;
}

// ==========================================
// 4. QUẢN LÝ HỒ SƠ NHÂN VIÊN
// ==========================================

// 4.1. Lấy hồ sơ nhân viên theo ID từ JWT.
async function getProfile(id) {
  const [rows] = await db.execute(
    `SELECT
       nv.id,
       nv.ho_ten,
       nv.anh_dai_dien,
       nv.ten_dang_nhap,
       nv.vai_tro_id,
       vt.ma AS vai_tro,
       vt.ten AS ten_vai_tro,
       nv.so_dien_thoai,
       nv.email,
       nv.dia_chi,
       nv.gioi_tinh,
       nv.ngay_sinh,
       nv.ngay_vao_lam,
       nv.trang_thai,
       nv.lan_dang_nhap_cuoi,
       nv.ngay_tao
     FROM nhan_vien nv
     LEFT JOIN vai_tro vt ON vt.id = nv.vai_tro_id
     WHERE nv.id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

// 4.2. Cập nhật các thông tin cá nhân được phép chỉnh sửa.
async function updateProfile(id, data) {
  const {
    ho_ten,
    so_dien_thoai,
    email,
    dia_chi,
    gioi_tinh,
    ngay_sinh,
  } = data;

  const [result] = await db.execute(
    `UPDATE nhan_vien
     SET ho_ten = ?,
         so_dien_thoai = ?,
         email = ?,
         dia_chi = ?,
         gioi_tinh = ?,
         ngay_sinh = ?
     WHERE id = ?`,
    [
      ho_ten,
      so_dien_thoai || null,
      email || null,
      dia_chi || null,
      gioi_tinh || null,
      ngay_sinh || null,
      id,
    ]
  );

  return result.affectedRows > 0;
}

// ==========================================
// 5. QUẢN LÝ MẬT KHẨU NHÂN VIÊN
// ==========================================

// 5.1. Lấy hash mật khẩu hiện tại để xác minh khi đổi mật khẩu.
async function getPasswordHash(id) {
  const [rows] = await db.execute(
    `SELECT mat_khau_hash
     FROM nhan_vien
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

// 5.2. Cập nhật mật khẩu mới đã được hash.
async function updatePassword(id, passwordHash) {
  const [result] = await db.execute(
    `UPDATE nhan_vien
     SET mat_khau_hash = ?,
         ngay_cap_nhat = NOW()
     WHERE id = ?`,
    [passwordHash, id]
  );

  return result.affectedRows > 0;
}

// ==========================================
// 6. QUẢN LÝ ẢNH ĐẠI DIỆN
// ==========================================

// 6.1. Cập nhật ảnh đại diện của nhân viên.
async function updateAvatar(id, avatarPath) {
  const [result] = await db.execute(
    `UPDATE nhan_vien
     SET anh_dai_dien = ?,
         ngay_cap_nhat = NOW()
     WHERE id = ?`,
    [avatarPath, id]
  );

  return result.affectedRows > 0;
}

// 6.2. Lấy đường dẫn ảnh đại diện hiện tại.
async function getAvatar(id) {
  const [rows] = await db.execute(
    `SELECT anh_dai_dien
     FROM nhan_vien
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

// ==========================================
// 7. XUẤT CÁC HÀM MODEL
// ==========================================

module.exports = {
  getTables,
  getDishes,
  getAreas,
  getProfile,
  updateProfile,
  getPasswordHash,
  updatePassword,
  updateAvatar,
  getAvatar,
};
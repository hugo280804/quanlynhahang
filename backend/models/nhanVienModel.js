const db = require("../config/database");

// ==========================================
// 1. LẤY DANH SÁCH NHÂN VIÊN
// Hỗ trợ tìm kiếm, lọc và phân trang.
// ==========================================

const getAll = async ({
  search = "",
  vai_tro_id = "",
  trang_thai = "",
  page = 1,
  limit = 10,
}) => {
  // Tính vị trí bắt đầu lấy dữ liệu.
  const offset = (page - 1) * limit;

  // Xây dựng điều kiện truy vấn động.
  let where = " WHERE 1=1 ";
  const params = [];

  // 1.1. Tìm kiếm theo họ tên, tên đăng nhập, số điện thoại hoặc email.
  if (search) {
    where += ` AND (
      nv.ho_ten LIKE ?
      OR nv.ten_dang_nhap LIKE ?
      OR nv.so_dien_thoai LIKE ?
      OR nv.email LIKE ?
    )`;

    const keyword = `%${search}%`;
    params.push(keyword, keyword, keyword, keyword);
  }

  // 1.2. Lọc theo vai trò nhân viên.
  if (vai_tro_id) {
    where += " AND nv.vai_tro_id = ?";
    params.push(vai_tro_id);
  }

  // 1.3. Lọc theo trạng thái hoạt động.
  if (trang_thai) {
    where += " AND nv.trang_thai = ?";
    params.push(trang_thai);
  }

  // 1.4. Đếm tổng số nhân viên phù hợp với điều kiện lọc.
  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM nhan_vien nv
     ${where}`,
    params
  );

  // 1.5. Lấy danh sách nhân viên kèm thông tin vai trò.
  const [rows] = await db.execute(
    `SELECT
       nv.id,
       nv.vai_tro_id,
       nv.ho_ten,
       nv.ten_dang_nhap,
       nv.so_dien_thoai,
       nv.email,
       nv.dia_chi,
       nv.gioi_tinh,
       nv.ngay_sinh,
       nv.ngay_vao_lam,
       nv.trang_thai,
       nv.anh_dai_dien,
       vt.ma AS vai_tro,
       vt.ten AS ten_vai_tro
     FROM nhan_vien nv
     INNER JOIN vai_tro vt ON vt.id = nv.vai_tro_id
     ${where}
     ORDER BY nv.id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    total: countRows[0].total,
  };
};

// ==========================================
// 2. LẤY THÔNG TIN NHÂN VIÊN
// ==========================================

// Lấy chi tiết nhân viên theo ID, kèm thông tin vai trò.
const getById = async (id) => {
  const [rows] = await db.execute(
    `SELECT
       nv.id,
       nv.vai_tro_id,
       nv.ho_ten,
       nv.ten_dang_nhap,
       nv.so_dien_thoai,
       nv.email,
       nv.dia_chi,
       nv.gioi_tinh,
       nv.ngay_sinh,
       nv.ngay_vao_lam,
       nv.trang_thai,
       nv.anh_dai_dien,
       vt.ma AS vai_tro,
       vt.ten AS ten_vai_tro
     FROM nhan_vien nv
     INNER JOIN vai_tro vt ON vt.id = nv.vai_tro_id
     WHERE nv.id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

// ==========================================
// 3. KIỂM TRA THÔNG TIN NHÂN VIÊN
// ==========================================

// 3.1. Kiểm tra tên đăng nhập đã tồn tại hay chưa.
const getByUsername = async (username) => {
  const [rows] = await db.execute(
    `SELECT id
     FROM nhan_vien
     WHERE ten_dang_nhap = ?
     LIMIT 1`,
    [username]
  );

  return rows[0] || null;
};

// 3.2. Kiểm tra email đã được sử dụng hay chưa.
// Có thể loại trừ ID nhân viên hiện tại khi cập nhật.
const getByEmail = async (email, excludeId = null) => {
  if (!email) return null;

  const [rows] = await db.execute(
    `SELECT id
     FROM nhan_vien
     WHERE email = ?
       AND (? IS NULL OR id <> ?)
     LIMIT 1`,
    [email, excludeId, excludeId]
  );

  return rows[0] || null;
};

// ==========================================
// 4. LẤY DANH SÁCH VAI TRÒ
// ==========================================

// Lấy toàn bộ vai trò để phục vụ phân quyền nhân viên.
const getRoles = async () => {
  const [rows] = await db.execute(
    `SELECT id, ma, ten, mo_ta
     FROM vai_tro
     ORDER BY id ASC`
  );

  return rows;
};

// ==========================================
// 5. THÊM NHÂN VIÊN
// ==========================================

// Tạo tài khoản nhân viên mới và lưu thông tin vào cơ sở dữ liệu.
const create = async (data) => {
  const {
    vai_tro_id,
    ho_ten,
    ten_dang_nhap,
    mat_khau_hash,
    so_dien_thoai,
    email,
    dia_chi,
    gioi_tinh,
    ngay_sinh,
    ngay_vao_lam,
    trang_thai,
  } = data;

  const [result] = await db.execute(
    `INSERT INTO nhan_vien (
       vai_tro_id,
       ho_ten,
       ten_dang_nhap,
       mat_khau_hash,
       so_dien_thoai,
       email,
       dia_chi,
       gioi_tinh,
       ngay_sinh,
       ngay_vao_lam,
       trang_thai
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      vai_tro_id,
      ho_ten,
      ten_dang_nhap,
      mat_khau_hash,
      so_dien_thoai,
      email,
      dia_chi,
      gioi_tinh,
      ngay_sinh,
      ngay_vao_lam,
      trang_thai,
    ]
  );

  return result.insertId;
};

// ==========================================
// 6. CẬP NHẬT THÔNG TIN NHÂN VIÊN
// ==========================================

// Cập nhật thông tin cá nhân, vai trò và trạng thái nhân viên.
const update = async (id, data) => {
  const {
    vai_tro_id,
    ho_ten,
    ten_dang_nhap,
    so_dien_thoai,
    email,
    dia_chi,
    gioi_tinh,
    ngay_sinh,
    ngay_vao_lam,
    trang_thai,
  } = data;

  const [result] = await db.execute(
    `UPDATE nhan_vien
     SET vai_tro_id = ?,
         ho_ten = ?,
         ten_dang_nhap = ?,
         so_dien_thoai = ?,
         email = ?,
         dia_chi = ?,
         gioi_tinh = ?,
         ngay_sinh = ?,
         ngay_vao_lam = ?,
         trang_thai = ?
     WHERE id = ?`,
    [
      vai_tro_id,
      ho_ten,
      ten_dang_nhap,
      so_dien_thoai,
      email,
      dia_chi,
      gioi_tinh,
      ngay_sinh,
      ngay_vao_lam,
      trang_thai,
      id,
    ]
  );

  return result.affectedRows;
};

// ==========================================
// 7. CẬP NHẬT MẬT KHẨU
// ==========================================

// Cập nhật mật khẩu đã mã hóa và đặt lại số lần đăng nhập sai.
const updatePassword = async (id, passwordHash) => {
  const [result] = await db.execute(
    `UPDATE nhan_vien
     SET mat_khau_hash = ?,
         so_lan_dang_nhap_sai = 0
     WHERE id = ?`,
    [passwordHash, id]
  );

  return result.affectedRows;
};

// ==========================================
// 8. CẬP NHẬT TRẠNG THÁI NHÂN VIÊN
// ==========================================

// Thay đổi trạng thái hoạt động của nhân viên.
const updateStatus = async (id, status) => {
  const [result] = await db.execute(
    `UPDATE nhan_vien
     SET trang_thai = ?
     WHERE id = ?`,
    [status, id]
  );

  return result.affectedRows;
};

// ==========================================
// 9. XÓA NHÂN VIÊN
// ==========================================

// Xóa nhân viên khỏi cơ sở dữ liệu theo ID.
const remove = async (id) => {
  const [result] = await db.execute(
    `DELETE FROM nhan_vien WHERE id = ?`,
    [id]
  );

  return result.affectedRows;
};

// ==========================================
// 10. XUẤT CÁC HÀM MODEL
// ==========================================

module.exports = {
  getAll,
  getById,
  getByUsername,
  getByEmail,
  getRoles,
  create,
  update,
  updatePassword,
  updateStatus,
  remove,
};
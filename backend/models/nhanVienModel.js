
const db = require("../config/database");

const getAll = async ({
  search = "",
  vai_tro_id = "",
  trang_thai = "",
  page = 1,
  limit = 10,
}) => {
  const offset = (page - 1) * limit;

  let where = " WHERE 1=1 ";
  const params = [];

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

  if (vai_tro_id) {
    where += " AND nv.vai_tro_id = ?";
    params.push(vai_tro_id);
  }

  if (trang_thai) {
    where += " AND nv.trang_thai = ?";
    params.push(trang_thai);
  }

  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM nhan_vien nv
     ${where}`,
    params
  );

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

const getRoles = async () => {
  const [rows] = await db.execute(
    `SELECT id, ma, ten, mo_ta
     FROM vai_tro
     ORDER BY id ASC`
  );

  return rows;
};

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

const updateStatus = async (id, status) => {
  const [result] = await db.execute(
    `UPDATE nhan_vien
     SET trang_thai = ?
     WHERE id = ?`,
    [status, id]
  );

  return result.affectedRows;
};

const remove = async (id) => {
  const [result] = await db.execute(
    `DELETE FROM nhan_vien WHERE id = ?`,
    [id]
  );

  return result.affectedRows;
};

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

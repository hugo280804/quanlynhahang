const db = require("../config/database");

const query = async (sql, params = []) => {
  const connection =
    typeof db.promise === "function" ? db.promise() : db;

  const [result] = await connection.query(sql, params);
  return result;
};

const getAll = async ({ search = "", trang_thai = "" } = {}) => {
  let sql = `
    SELECT
      id, ma, ten, mo_ta, loai_giam, gia_tri_giam,
      giam_toi_da, don_toi_thieu, bat_dau, ket_thuc,
      gioi_han_su_dung, da_su_dung, trang_thai,
      nguoi_tao_id, ngay_tao
    FROM khuyen_mai
    WHERE 1 = 1
  `;

  const params = [];

  if (search.trim()) {
    sql += " AND (ma LIKE ? OR ten LIKE ?)";
    const keyword = `%${search.trim()}%`;
    params.push(keyword, keyword);
  }

  if (trang_thai) {
    sql += " AND trang_thai = ?";
    params.push(trang_thai);
  }

  sql += " ORDER BY ngay_tao DESC, id DESC";

  return query(sql, params);
};

const getById = async (id) => {
  const rows = await query(
    "SELECT * FROM khuyen_mai WHERE id = ? LIMIT 1",
    [id]
  );

  return rows[0] || null;
};

const create = async (data) => {
  const sql = `
    INSERT INTO khuyen_mai (
      ma, ten, mo_ta, loai_giam, gia_tri_giam,
      giam_toi_da, don_toi_thieu, bat_dau, ket_thuc,
      gioi_han_su_dung, trang_thai, nguoi_tao_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const result = await query(sql, [
    data.ma,
    data.ten,
    data.mo_ta || null,
    data.loai_giam,
    Number(data.gia_tri_giam),
    data.giam_toi_da === "" || data.giam_toi_da == null
      ? null
      : Number(data.giam_toi_da),
    Number(data.don_toi_thieu || 0),
    data.bat_dau,
    data.ket_thuc,
    data.gioi_han_su_dung === "" ||
    data.gioi_han_su_dung == null
      ? null
      : Number(data.gioi_han_su_dung),
    data.trang_thai || "nhap",
    data.nguoi_tao_id || null,
  ]);

  return getById(result.insertId);
};

const update = async (id, data) => {
  const sql = `
    UPDATE khuyen_mai
    SET
      ma = ?,
      ten = ?,
      mo_ta = ?,
      loai_giam = ?,
      gia_tri_giam = ?,
      giam_toi_da = ?,
      don_toi_thieu = ?,
      bat_dau = ?,
      ket_thuc = ?,
      gioi_han_su_dung = ?,
      trang_thai = ?
    WHERE id = ?
  `;

  await query(sql, [
    data.ma,
    data.ten,
    data.mo_ta || null,
    data.loai_giam,
    Number(data.gia_tri_giam),
    data.giam_toi_da === "" || data.giam_toi_da == null
      ? null
      : Number(data.giam_toi_da),
    Number(data.don_toi_thieu || 0),
    data.bat_dau,
    data.ket_thuc,
    data.gioi_han_su_dung === "" ||
    data.gioi_han_su_dung == null
      ? null
      : Number(data.gioi_han_su_dung),
    data.trang_thai || "nhap",
    id,
  ]);

  return getById(id);
};

const remove = async (id) => {
  return query("DELETE FROM khuyen_mai WHERE id = ?", [id]);
};

// Tính tiền giảm (dùng chung cho lập hóa đơn ở backend)
const tinhTienGiam = (km, tamTinh) => {
  let giam =
    km.loai_giam === "phan_tram"
      ? (Number(tamTinh) * Number(km.gia_tri_giam)) / 100
      : Number(km.gia_tri_giam);

  if (km.loai_giam === "phan_tram" && Number(km.giam_toi_da) > 0) {
    giam = Math.min(giam, Number(km.giam_toi_da));
  }

  return Math.min(Math.round(giam), Math.round(Number(tamTinh)));
};

/**
 * Tìm khuyến mãi đang áp dụng được cho đơn `tamTinh` và có mức giảm cao nhất.
 * Trả về bản ghi khuyến mãi hoặc null.
 */
const timTotNhat = async (tamTinh, conn = null) => {
  const c = conn || (typeof db.promise === "function" ? db.promise() : db);

  const [rows] = await c.query(
    `SELECT * FROM khuyen_mai
      WHERE trang_thai = 'dang_ap_dung'
        AND NOW() BETWEEN bat_dau AND ket_thuc
        AND don_toi_thieu <= ?
        AND (gioi_han_su_dung IS NULL OR gioi_han_su_dung = 0
             OR da_su_dung < gioi_han_su_dung)`,
    [Number(tamTinh)]
  );

  let best = null;
  let bestGiam = 0;

  for (const km of rows) {
    const giam = tinhTienGiam(km, tamTinh);
    if (giam > bestGiam) {
      best = km;
      bestGiam = giam;
    }
  }

  return best;
};

/**
 * Dùng 1 lượt khuyến mãi một cách nguyên tử khi lập hóa đơn.
 * Truyền `conn` (kết nối đang trong transaction của hóa đơn) để lượt dùng
 * được rollback cùng hóa đơn nếu có lỗi.
 * Trả về { id, ma, tien_giam } hoặc ném Error có .status = 400.
 */
const consume = async (id, tamTinh, conn = null) => {
  const run = async (sql, params) => {
    const c = conn || (typeof db.promise === "function" ? db.promise() : db);
    const [result] = await c.query(sql, params);
    return result;
  };

  const rows = await run("SELECT * FROM khuyen_mai WHERE id = ? LIMIT 1", [id]);
  const km = rows[0];

  const fail = (message) => {
    const err = new Error(message);
    err.status = 400;
    throw err;
  };

  if (!km) fail("Khuyến mãi không tồn tại.");
  if (Number(tamTinh) < Number(km.don_toi_thieu || 0)) {
    fail("Đơn chưa đạt giá trị tối thiểu của khuyến mãi.");
  }

  // Điều kiện nằm trong WHERE nên 2 thu ngân bấm cùng lúc cũng không vượt giới hạn
  const result = await run(
    `UPDATE khuyen_mai
        SET da_su_dung = da_su_dung + 1
      WHERE id = ?
        AND trang_thai = 'dang_ap_dung'
        AND NOW() BETWEEN bat_dau AND ket_thuc
        AND (gioi_han_su_dung IS NULL OR gioi_han_su_dung = 0
             OR da_su_dung < gioi_han_su_dung)`,
    [id]
  );

  if (!result.affectedRows) {
    fail("Khuyến mãi đã hết hạn, hết lượt hoặc không còn áp dụng.");
  }

  return { id: km.id, ma: km.ma, tien_giam: tinhTienGiam(km, tamTinh) };
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: remove,
  tinhTienGiam,
  timTotNhat,
  consume,
};
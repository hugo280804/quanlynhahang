
const db = require("../config/database");

const query = async (sql, params = []) => {
  const connection =
    typeof db.promise === "function" ? db.promise() : db;

  const [result] = await connection.query(sql, params);
  return result;
};

const getConnection = () =>
  typeof db.promise === "function" ? db.promise() : db;

// ======================================================
// DANH SÁCH / CHI TIẾT
// ======================================================

const getAll = async ({ search = "", trang_thai = "" } = {}) => {
  let sql = `
    SELECT
      id, ma, ten, mo_ta,
      loai_giam, gia_tri_giam,
      giam_toi_da, don_toi_thieu,
      loai_dieu_kien,
      chi_tieu_tich_luy_toi_thieu,
      bat_dau, ket_thuc,
      gioi_han_su_dung, da_su_dung,
      trang_thai, nguoi_tao_id, ngay_tao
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

// ======================================================
// THÊM / SỬA / XÓA
// ======================================================

const create = async (data) => {
  const sql = `
    INSERT INTO khuyen_mai (
      ma, ten, mo_ta,
      loai_giam, gia_tri_giam,
      giam_toi_da, don_toi_thieu,
      loai_dieu_kien, chi_tieu_tich_luy_toi_thieu,
      bat_dau, ket_thuc,
      gioi_han_su_dung, trang_thai, nguoi_tao_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
    data.loai_dieu_kien || "don_hang",
    data.loai_dieu_kien === "chi_tieu_tich_luy"
      ? Number(data.chi_tieu_tich_luy_toi_thieu || 0)
      : null,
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
      loai_dieu_kien = ?,
      chi_tieu_tich_luy_toi_thieu = ?,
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
    data.loai_dieu_kien || "don_hang",
    data.loai_dieu_kien === "chi_tieu_tich_luy"
      ? Number(data.chi_tieu_tich_luy_toi_thieu || 0)
      : null,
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

// ======================================================
// TÍNH TIỀN GIẢM
// ======================================================

const tinhTienGiam = (km, tamTinh) => {
  let giam =
    km.loai_giam === "phan_tram"
      ? (Number(tamTinh) * Number(km.gia_tri_giam)) / 100
      : Number(km.gia_tri_giam);

  if (km.loai_giam === "phan_tram" && Number(km.giam_toi_da) > 0) {
    giam = Math.min(giam, Number(km.giam_toi_da));
  }

  return Math.min(
    Math.round(giam),
    Math.round(Number(tamTinh))
  );
};

// ======================================================
// TỔNG CHI TIÊU TÍCH LŨY
// Chỉ tính hóa đơn đã thanh toán.
// ======================================================

const getTongChiTieuTichLuy = async (
  khachHangId,
  conn = null
) => {
  const id = Number(khachHangId);

  if (!Number.isInteger(id) || id <= 0) {
    return 0;
  }

  const connection = conn || getConnection();

  const [rows] = await connection.query(
    `SELECT COALESCE(SUM(hd.tong_tien), 0) AS tong_chi_tieu
     FROM hoa_don hd
     WHERE hd.khach_hang_id = ?
       AND hd.trang_thai = 'da_thanh_toan'`,
    [id]
  );

  return Number(rows[0]?.tong_chi_tieu || 0);
};

// ======================================================
// KIỂM TRA ĐIỀU KIỆN TÍCH LŨY
// ======================================================

const duDieuKienTichLuy = async (
  km,
  khachHangId,
  conn = null
) => {
  if (km.loai_dieu_kien !== "chi_tieu_tich_luy") {
    return true;
  }

  if (!khachHangId) {
    return false;
  }

  const mucYeuCau = Number(
    km.chi_tieu_tich_luy_toi_thieu || 0
  );

  const tongChiTieu = await getTongChiTieuTichLuy(
    khachHangId,
    conn
  );

  return tongChiTieu >= mucYeuCau;
};

// ======================================================
// TÌM KHÁCH HÀNG THEO SỐ ĐIỆN THOẠI
// ======================================================

const timKhachHangTheoSoDienThoai = async (
  soDienThoai,
  conn = null
) => {
  const phone = String(soDienThoai || "").trim();

  if (!phone) return null;

  const connection = conn || getConnection();

  const [rows] = await connection.query(
    `SELECT id, ho_ten, so_dien_thoai
     FROM khach_hang
     WHERE so_dien_thoai = ?
     LIMIT 1`,
    [phone]
  );

  return rows[0] || null;
};

// ======================================================
// KIỂM TRA VIP THEO SỐ ĐIỆN THOẠI
// ======================================================

const kiemTraKhuyenMaiVIP = async (
  soDienThoai,
  mucChiTieuYeuCau = 500000,
  conn = null
) => {
  const khachHang = await timKhachHangTheoSoDienThoai(
    soDienThoai,
    conn
  );

  const mucYeuCau = Number(mucChiTieuYeuCau);

  if (!khachHang) {
    return {
      du_dieu_kien: false,
      khach_hang_id: null,
      ten_khach: "",
      so_dien_thoai: String(soDienThoai || "").trim(),
      tong_chi_tieu: 0,
      muc_yeu_cau: mucYeuCau,
      con_thieu: mucYeuCau,
      message: "Chưa tìm thấy hồ sơ khách hàng theo số điện thoại.",
    };
  }

  const tongChiTieu = await getTongChiTieuTichLuy(
    khachHang.id,
    conn
  );

  return {
    du_dieu_kien: tongChiTieu >= mucYeuCau,
    khach_hang_id: khachHang.id,
    ten_khach: khachHang.ho_ten,
    so_dien_thoai: khachHang.so_dien_thoai,
    tong_chi_tieu: tongChiTieu,
    muc_yeu_cau: mucYeuCau,
    con_thieu: Math.max(0, mucYeuCau - tongChiTieu),
    message:
      tongChiTieu >= mucYeuCau
        ? "Khách hàng đủ điều kiện VIP."
        : "Khách hàng chưa đủ điều kiện VIP.",
  };
};

// ======================================================
// TÌM KHUYẾN MÃI TỐT NHẤT
// ======================================================

const timTotNhat = async (
  tamTinh,
  conn = null,
  khachHangId = null
) => {
  const connection = conn || getConnection();

  const [rows] = await connection.query(
    `SELECT *
     FROM khuyen_mai
     WHERE trang_thai = 'dang_ap_dung'
       AND NOW() BETWEEN bat_dau AND ket_thuc
       AND don_toi_thieu <= ?
       AND (
         gioi_han_su_dung IS NULL
         OR gioi_han_su_dung = 0
         OR da_su_dung < gioi_han_su_dung
       )`,
    [Number(tamTinh)]
  );

  let best = null;
  let bestGiam = 0;

  for (const km of rows) {
    const hopLe = await duDieuKienTichLuy(
      km,
      khachHangId,
      connection
    );

    if (!hopLe) continue;

    const giam = tinhTienGiam(km, tamTinh);

    if (giam > bestGiam) {
      best = km;
      bestGiam = giam;
    }
  }

  return best;
};

// ======================================================
// KIỂM TRA VÀ TÍNH KHUYẾN MÃI
// KHÔNG TĂNG LƯỢT SỬ DỤNG
// ======================================================

const kiemTraVaTinh = async (
  id,
  tamTinh,
  conn = null,
  khachHangId = null
) => {
  const connection = conn || getConnection();

  const fail = (message) => {
    const err = new Error(message);
    err.status = 400;
    throw err;
  };

  const [rows] = await connection.query(
    `SELECT *
     FROM khuyen_mai
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [id]
  );

  const km = rows[0];

  if (!km) {
    fail("Khuyến mãi không tồn tại.");
  }

  if (km.trang_thai !== "dang_ap_dung") {
    fail("Khuyến mãi hiện không được áp dụng.");
  }

  const [timeRows] = await connection.query(
    `SELECT NOW() BETWEEN ? AND ? AS con_han`,
    [km.bat_dau, km.ket_thuc]
  );

  if (!Number(timeRows[0]?.con_han)) {
    fail("Khuyến mãi chưa bắt đầu hoặc đã hết hạn.");
  }

  if (Number(tamTinh) < Number(km.don_toi_thieu || 0)) {
    fail("Đơn chưa đạt giá trị tối thiểu của khuyến mãi.");
  }

  const gioiHan = km.gioi_han_su_dung;

  if (
    gioiHan !== null &&
    Number(gioiHan) > 0 &&
    Number(km.da_su_dung) >= Number(gioiHan)
  ) {
    fail("Khuyến mãi đã hết lượt sử dụng.");
  }

  const duDieuKien = await duDieuKienTichLuy(
    km,
    khachHangId,
    connection
  );

  if (!duDieuKien) {
    fail(
      "Khách hàng chưa đạt mức chi tiêu tích lũy để sử dụng khuyến mãi này."
    );
  }

  return {
    id: km.id,
    ma: km.ma,
    ten: km.ten,
    loai_dieu_kien: km.loai_dieu_kien,
    chi_tieu_tich_luy_toi_thieu:
      Number(km.chi_tieu_tich_luy_toi_thieu || 0),
    tien_giam: tinhTienGiam(km, tamTinh),
  };
};

// ======================================================
// GHI NHẬN LƯỢT SỬ DỤNG
// CHỈ GỌI SAU KHI THANH TOÁN THÀNH CÔNG
// ======================================================

const ghiNhanSuDung = async (
  connection,
  hoaDonId
) => {
  const id = Number(hoaDonId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Mã hóa đơn không hợp lệ khi ghi nhận khuyến mãi.");
  }

  const [invoiceRows] = await connection.query(
    `SELECT
       id,
       khuyen_mai_id,
       khuyen_mai_da_tinh,
       trang_thai
     FROM hoa_don
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [id]
  );

  if (!invoiceRows.length) {
    throw new Error("Không tìm thấy hóa đơn khi ghi nhận khuyến mãi.");
  }

  const invoice = invoiceRows[0];

  if (invoice.trang_thai !== "da_thanh_toan") {
    throw new Error(
      "Chỉ được ghi nhận khuyến mãi sau khi hóa đơn đã thanh toán."
    );
  }

  if (
    !invoice.khuyen_mai_id ||
    Number(invoice.khuyen_mai_da_tinh) === 1
  ) {
    return false;
  }

  const [promoRows] = await connection.query(
    `SELECT id
     FROM khuyen_mai
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [invoice.khuyen_mai_id]
  );

  if (!promoRows.length) {
    throw new Error("Không tìm thấy khuyến mãi của hóa đơn.");
  }

  const [flagResult] = await connection.query(
    `UPDATE hoa_don
     SET khuyen_mai_da_tinh = 1
     WHERE id = ?
       AND khuyen_mai_da_tinh = 0`,
    [id]
  );

  if (flagResult.affectedRows !== 1) {
    return false;
  }

  await connection.query(
    `UPDATE khuyen_mai
     SET da_su_dung = da_su_dung + 1
     WHERE id = ?`,
    [invoice.khuyen_mai_id]
  );

  return true;
};

// ======================================================
// TƯƠNG THÍCH CODE CŨ
// Không tăng lượt sử dụng.
// ======================================================

const consume = async (
  id,
  tamTinh,
  conn = null,
  khachHangId = null
) => {
  return kiemTraVaTinh(
    id,
    tamTinh,
    conn,
    khachHangId
  );
};

// ======================================================
// EXPORT
// ======================================================

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: remove,

  tinhTienGiam,

  getTongChiTieuTichLuy,
  duDieuKienTichLuy,

  timTotNhat,
  kiemTraVaTinh,
  ghiNhanSuDung,
  consume,

  timKhachHangTheoSoDienThoai,
  kiemTraKhuyenMaiVIP,
};

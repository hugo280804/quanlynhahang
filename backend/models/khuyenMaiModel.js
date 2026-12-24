const db = require("../config/database");

// ==========================================
// 1. HÀM HỖ TRỢ KẾT NỐI DATABASE
// ==========================================

// Thực thi câu lệnh SQL và trả về kết quả truy vấn.
const query = async (sql, params = []) => {
  const connection =
    typeof db.promise === "function" ? db.promise() : db;

  const [result] = await connection.query(sql, params);
  return result;
};

// Lấy kết nối database dạng Promise.
const getConnection = () =>
  typeof db.promise === "function" ? db.promise() : db;

// ==========================================
// 2. DANH SÁCH VÀ CHI TIẾT KHUYẾN MÃI
// ==========================================

// Lấy danh sách khuyến mãi theo từ khóa và trạng thái.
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

// Lấy thông tin khuyến mãi theo ID.
const getById = async (id) => {
  const rows = await query(
    "SELECT * FROM khuyen_mai WHERE id = ? LIMIT 1",
    [id]
  );

  return rows[0] || null;
};

// ==========================================
// 3. THÊM, CẬP NHẬT VÀ XÓA KHUYẾN MÃI
// ==========================================

// Thêm khuyến mãi mới.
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

// Cập nhật thông tin khuyến mãi.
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

// Xóa khuyến mãi theo ID.
const remove = async (id) => {
  return query("DELETE FROM khuyen_mai WHERE id = ?", [id]);
};

// ==========================================
// 4. TÍNH TOÁN TIỀN GIẢM
// ==========================================

// Tính số tiền được giảm theo phần trăm hoặc số tiền cố định.
const tinhTienGiam = (km, tamTinh) => {
  let giam =
    km.loai_giam === "phan_tram"
      ? (Number(tamTinh) * Number(km.gia_tri_giam)) / 100
      : Number(km.gia_tri_giam);

  // Giới hạn số tiền giảm tối đa đối với khuyến mãi phần trăm.
  if (km.loai_giam === "phan_tram" && Number(km.giam_toi_da) > 0) {
    giam = Math.min(giam, Number(km.giam_toi_da));
  }

  // Không cho số tiền giảm vượt quá giá trị đơn hàng.
  return Math.min(
    Math.round(giam),
    Math.round(Number(tamTinh))
  );
};

// ==========================================
// 5. THỐNG KÊ CHI TIÊU TÍCH LŨY
// ==========================================

// Tính tổng tiền từ các hóa đơn đã thanh toán của khách hàng.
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

// Kiểm tra khách hàng có đạt mức chi tiêu tích lũy yêu cầu hay không.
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

// ==========================================
// 6. TRA CỨU KHÁCH HÀNG
// ==========================================

// Tìm hồ sơ khách hàng theo số điện thoại.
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

// Kiểm tra điều kiện khách hàng VIP theo số điện thoại.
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

  // Trả về kết quả nếu chưa tìm thấy hồ sơ khách hàng.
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

  // Lấy tổng chi tiêu và xác định điều kiện VIP.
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

// ==========================================
// 7. TÌM KHUYẾN MÃI TỐT NHẤT
// ==========================================

// Tìm khuyến mãi hợp lệ có số tiền giảm cao nhất.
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

  // Kiểm tra điều kiện và so sánh số tiền giảm của từng khuyến mãi.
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

// ==========================================
// 8. KIỂM TRA VÀ TÍNH KHUYẾN MÃI
// Không tăng lượt sử dụng tại bước này.
// ==========================================

const kiemTraVaTinh = async (
  id,
  tamTinh,
  conn = null,
  khachHangId = null
) => {
  const connection = conn || getConnection();

  // Tạo lỗi kiểm tra điều kiện khuyến mãi.
  const fail = (message) => {
    const err = new Error(message);
    err.status = 400;
    throw err;
  };

  // Lấy thông tin và khóa bản ghi khuyến mãi.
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

  // Kiểm tra trạng thái áp dụng.
  if (km.trang_thai !== "dang_ap_dung") {
    fail("Khuyến mãi hiện không được áp dụng.");
  }

  // Kiểm tra thời gian hiệu lực.
  const [timeRows] = await connection.query(
    `SELECT NOW() BETWEEN ? AND ? AS con_han`,
    [km.bat_dau, km.ket_thuc]
  );

  if (!Number(timeRows[0]?.con_han)) {
    fail("Khuyến mãi chưa bắt đầu hoặc đã hết hạn.");
  }

  // Kiểm tra giá trị đơn hàng tối thiểu.
  if (Number(tamTinh) < Number(km.don_toi_thieu || 0)) {
    fail("Đơn chưa đạt giá trị tối thiểu của khuyến mãi.");
  }

  // Kiểm tra giới hạn lượt sử dụng.
  const gioiHan = km.gioi_han_su_dung;

  if (
    gioiHan !== null &&
    Number(gioiHan) > 0 &&
    Number(km.da_su_dung) >= Number(gioiHan)
  ) {
    fail("Khuyến mãi đã hết lượt sử dụng.");
  }

  // Kiểm tra điều kiện chi tiêu tích lũy của khách hàng.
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

  // Trả về thông tin khuyến mãi và số tiền được giảm.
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

// ==========================================
// 9. GHI NHẬN LƯỢT SỬ DỤNG KHUYẾN MÃI
// Chỉ ghi nhận sau khi thanh toán thành công.
// ==========================================

const ghiNhanSuDung = async (
  connection,
  hoaDonId
) => {
  const id = Number(hoaDonId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Mã hóa đơn không hợp lệ khi ghi nhận khuyến mãi.");
  }

  // Khóa và lấy thông tin hóa đơn.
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

  // Chỉ ghi nhận khuyến mãi cho hóa đơn đã thanh toán.
  if (invoice.trang_thai !== "da_thanh_toan") {
    throw new Error(
      "Chỉ được ghi nhận khuyến mãi sau khi hóa đơn đã thanh toán."
    );
  }

  // Bỏ qua nếu hóa đơn không có khuyến mãi hoặc đã ghi nhận.
  if (
    !invoice.khuyen_mai_id ||
    Number(invoice.khuyen_mai_da_tinh) === 1
  ) {
    return false;
  }

  // Khóa và kiểm tra khuyến mãi được áp dụng.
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

  // Đánh dấu hóa đơn đã ghi nhận lượt sử dụng.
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

  // Tăng số lượt sử dụng của khuyến mãi.
  await connection.query(
    `UPDATE khuyen_mai
     SET da_su_dung = da_su_dung + 1
     WHERE id = ?`,
    [invoice.khuyen_mai_id]
  );

  return true;
};

// ==========================================
// 10. HÀM TƯƠNG THÍCH VỚI CODE CŨ
// Không trực tiếp tăng lượt sử dụng.
// ==========================================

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

// ==========================================
// 11. EXPORT CÁC HÀM MODEL
// ==========================================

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

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/database");

const khachHangModel = require("../models/khachHangModel");

// ======================================================
// 1. HÀM DÙNG CHUNG
// ======================================================

const emailChuanHoa = (value) =>
  String(value || "").trim().toLowerCase();

const sdtChuanHoa = (value) =>
  String(value || "").trim().replace(/[()\s.-]/g, "");

const emailHopLe = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
  email.length <= 150;

const sdtHopLe = (sdt) =>
  /^\+?[0-9]{9,15}$/.test(sdt);

const matKhauHopLe = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  password.length <= 72 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

const layKhachHangCongKhai = (row) => ({
  id: row.id,
  ho_ten: row.ho_ten,
  so_dien_thoai: row.so_dien_thoai,
  email: row.email,
  ngay_tao: row.ngay_tao,
});

// ======================================================
// 2. JWT KHÁCH HÀNG
// ======================================================

function taoTokenKhachHang(khachHang) {
  const secret = process.env.CUSTOMER_JWT_SECRET;

  if (!secret) {
    throw new Error("Thiếu CUSTOMER_JWT_SECRET");
  }

  return jwt.sign(
    {
      id: Number(khachHang.id),
      email: khachHang.email,
      loai_tai_khoan: "khach_hang",
    },
    secret,
    {
      expiresIn: process.env.CUSTOMER_TOKEN_EXPIRES || "2h",
    }
  );
}

// ======================================================
// 3. MÃ HÓA VÀ SO SÁNH MÃ XÁC MINH
// ======================================================

function bamMaXacMinh(value) {
  const secret = process.env.CUSTOMER_RESET_SECRET;

  if (!secret) {
    throw new Error("Thiếu CUSTOMER_RESET_SECRET");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(String(value))
    .digest("hex");
}

function soSanhAnToan(a, b) {
  if (
    typeof a !== "string" ||
    typeof b !== "string" ||
    !/^[a-f0-9]{64}$/i.test(a) ||
    !/^[a-f0-9]{64}$/i.test(b)
  ) {
    return false;
  }

  const bufferA = Buffer.from(a, "hex");
  const bufferB = Buffer.from(b, "hex");

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufferA, bufferB);
}

// ======================================================
// 4. GỬI EMAIL OTP QUA GOOGLE APPS SCRIPT
// ======================================================

async function guiEmailMaXacMinh(email, ma) {
  if (
    !process.env.APPS_SCRIPT_URL ||
    !process.env.MAIL_SECRET
  ) {
    throw new Error(
      "Chưa cấu hình APPS_SCRIPT_URL hoặc MAIL_SECRET"
    );
  }

  const res = await fetch(process.env.APPS_SCRIPT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      secret: process.env.MAIL_SECRET,
      to: email,
      subject: "Mã xác minh mật khẩu - Cơm Việt",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#3f3028">
          <div style="background:#5c4033;color:#fffaf3;padding:22px;border-radius:12px 12px 0 0">
            <h2 style="margin:0">Cơm Việt</h2>
            <p>Khôi phục tài khoản khách hàng</p>
          </div>

          <div style="padding:24px;border:1px solid #eadfce;border-radius:0 0 12px 12px">
            <p>Mã xác minh của bạn:</p>

            <div style="font-size:30px;letter-spacing:8px;font-weight:bold;background:#f5f1ea;padding:16px;text-align:center;border-radius:8px">
              ${ma}
            </div>

            <p>Mã hết hạn sau <b>10 phút</b>.</p>

            <p>
              Nếu bạn không yêu cầu khôi phục mật khẩu,
              hãy bỏ qua email này.
            </p>
          </div>
        </div>
      `,
    }),
  });

  const text = await res.text();

  if (!res.ok || text.trim() !== "ok") {
    throw new Error(
      "Apps Script trả về: " + text.slice(0, 200)
    );
  }
}

// ======================================================
// 5. ĐĂNG KÝ KHÁCH HÀNG
// POST /api/khach-hang/dang-ky
// ======================================================

exports.dangKy = async (req, res) => {
  try {
    const hoTen = String(req.body.ho_ten || "").trim();
    const sdt = sdtChuanHoa(req.body.so_dien_thoai);
    const email = emailChuanHoa(req.body.email);
    const matKhau = req.body.mat_khau;

    if (hoTen.length < 2 || hoTen.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Họ tên phải từ 2 đến 100 ký tự.",
      });
    }

    if (!sdtHopLe(sdt) || !emailHopLe(email)) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại hoặc email không hợp lệ.",
      });
    }

    if (!matKhauHopLe(matKhau)) {
      return res.status(400).json({
        success: false,
        message:
          "Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.",
      });
    }

    if (req.body.xac_nhan_mat_khau !== matKhau) {
      return res.status(400).json({
        success: false,
        message: "Xác nhận mật khẩu chưa khớp.",
      });
    }

    const [trung] = await db.execute(
      `SELECT id
       FROM khach_hang
       WHERE LOWER(email) = ? OR so_dien_thoai = ?
       LIMIT 1`,
      [email, sdt]
    );

    if (trung.length) {
      return res.status(409).json({
        success: false,
        message: "Email hoặc số điện thoại đã được đăng ký.",
      });
    }

    const matKhauHash = await bcrypt.hash(matKhau, 12);

    const [result] = await db.execute(
      `INSERT INTO khach_hang
        (ho_ten, so_dien_thoai, email, mat_khau, ngay_tao)
       VALUES (?, ?, ?, ?, NOW())`,
      [hoTen, sdt, email, matKhauHash]
    );

    const khachHang = {
      id: result.insertId,
      ho_ten: hoTen,
      so_dien_thoai: sdt,
      email,
    };

    return res.status(201).json({
      success: true,
      message: "Đăng ký thành công.",
      token: taoTokenKhachHang(khachHang),
      khach_hang: khachHang,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email hoặc số điện thoại đã được đăng ký.",
      });
    }

    console.error("Đăng ký khách hàng:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể đăng ký lúc này.",
    });
  }
};

// ======================================================
// 6. ĐĂNG NHẬP KHÁCH HÀNG
// POST /api/khach-hang/dang-nhap
// ======================================================

exports.dangNhap = async (req, res) => {
  try {
    const taiKhoan = String(req.body.tai_khoan || "").trim();
    const matKhau = req.body.mat_khau;

    if (!taiKhoan || typeof matKhau !== "string" || !matKhau) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập email/số điện thoại và mật khẩu.",
      });
    }

    const email = emailChuanHoa(taiKhoan);
    const sdt = sdtChuanHoa(taiKhoan);

    const [rows] = await db.execute(
      `SELECT
         id,
         ho_ten,
         so_dien_thoai,
         email,
         mat_khau,
         ngay_tao
       FROM khach_hang
       WHERE LOWER(email) = ? OR so_dien_thoai = ?
       LIMIT 1`,
      [email, sdt]
    );

    if (
      !rows.length ||
      !rows[0].mat_khau ||
      !(await bcrypt.compare(matKhau, rows[0].mat_khau))
    ) {
      return res.status(401).json({
        success: false,
        message: "Thông tin đăng nhập không chính xác.",
      });
    }

    const khachHang = rows[0];

    return res.json({
      success: true,
      message: "Đăng nhập thành công.",
      token: taoTokenKhachHang(khachHang),
      khach_hang: layKhachHangCongKhai(khachHang),
    });
  } catch (error) {
    console.error("Đăng nhập khách hàng:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể đăng nhập lúc này.",
    });
  }
};

// ======================================================
// 7. LẤY HỒ SƠ KHÁCH HÀNG
// GET /api/khach-hang/ho-so
// ======================================================

exports.layHoSo = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT
         id,
         ho_ten,
         so_dien_thoai,
         email,
         ngay_tao
       FROM khach_hang
       WHERE id = ?
       LIMIT 1`,
      [req.khachHang.id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản.",
      });
    }

    return res.json({
      success: true,
      khach_hang: layKhachHangCongKhai(rows[0]),
    });
  } catch (error) {
    console.error("Lấy hồ sơ:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể tải hồ sơ.",
    });
  }
};

// ======================================================
// 8. CẬP NHẬT HỒ SƠ KHÁCH HÀNG
// PUT /api/khach-hang/ho-so
// ======================================================

exports.capNhatHoSo = async (req, res) => {
  try {
    const hoTen = String(req.body.ho_ten || "").trim();
    const sdt = sdtChuanHoa(req.body.so_dien_thoai);
    const email = emailChuanHoa(req.body.email);

    if (
      hoTen.length < 2 ||
      hoTen.length > 100 ||
      !sdtHopLe(sdt) ||
      !emailHopLe(email)
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng kiểm tra họ tên, số điện thoại và email.",
      });
    }

    const [trung] = await db.execute(
      `SELECT id
       FROM khach_hang
       WHERE (LOWER(email) = ? OR so_dien_thoai = ?)
         AND id <> ?
       LIMIT 1`,
      [email, sdt, req.khachHang.id]
    );

    if (trung.length) {
      return res.status(409).json({
        success: false,
        message: "Email hoặc số điện thoại đã được tài khoản khác sử dụng.",
      });
    }

    await db.execute(
      `UPDATE khach_hang
       SET ho_ten = ?,
           so_dien_thoai = ?,
           email = ?
       WHERE id = ?`,
      [hoTen, sdt, email, req.khachHang.id]
    );

    const [rows] = await db.execute(
      `SELECT
         id,
         ho_ten,
         so_dien_thoai,
         email,
         ngay_tao
       FROM khach_hang
       WHERE id = ?`,
      [req.khachHang.id]
    );

    return res.json({
      success: true,
      message: "Đã cập nhật hồ sơ.",
      khach_hang: layKhachHangCongKhai(rows[0]),
    });
  } catch (error) {
    console.error("Cập nhật hồ sơ:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật hồ sơ.",
    });
  }
};

// ======================================================
// 9. ĐỔI MẬT KHẨU
// PUT /api/khach-hang/doi-mat-khau
// ======================================================

exports.doiMatKhau = async (req, res) => {
  try {
    const { mat_khau_cu, mat_khau_moi } = req.body;

    if (!matKhauHopLe(mat_khau_moi)) {
      return res.status(400).json({
        success: false,
        message:
          "Mật khẩu mới cần 8 ký tự trở lên, có chữ hoa, chữ thường, số và ký tự đặc biệt.",
      });
    }

    const [rows] = await db.execute(
      `SELECT mat_khau
       FROM khach_hang
       WHERE id = ?
       LIMIT 1`,
      [req.khachHang.id]
    );

    if (
      !rows.length ||
      !rows[0].mat_khau ||
      !(await bcrypt.compare(mat_khau_cu || "", rows[0].mat_khau))
    ) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không chính xác.",
      });
    }

    const hash = await bcrypt.hash(mat_khau_moi, 12);

    await db.execute(
      `UPDATE khach_hang
       SET mat_khau = ?,
           reset_otp_hash = NULL,
           reset_otp_expires_at = NULL,
           reset_otp_attempts = 0,
           reset_token_hash = NULL,
           reset_token_expires_at = NULL
       WHERE id = ?`,
      [hash, req.khachHang.id]
    );

    return res.json({
      success: true,
      message: "Đổi mật khẩu thành công. Hãy đăng nhập lại nếu cần.",
    });
  } catch (error) {
    console.error("Đổi mật khẩu:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể đổi mật khẩu lúc này.",
    });
  }
};

// ======================================================
// 10. YÊU CẦU ĐẶT LẠI MẬT KHẨU
// POST /api/khach-hang/quen-mat-khau
// ======================================================

exports.yeuCauDatLaiMatKhau = async (req, res) => {
  const message =
    "Nếu email thuộc tài khoản hợp lệ, mã xác minh sẽ được gửi đến email đó.";

  try {
    const email = emailChuanHoa(req.body.email);

    if (!emailHopLe(email)) {
      return res.json({
        success: true,
        message,
      });
    }

    const [rows] = await db.execute(
      `SELECT id, email
       FROM khach_hang
       WHERE LOWER(email) = ?
       LIMIT 1`,
      [email]
    );

    if (!rows.length) {
      return res.json({
        success: true,
        message,
      });
    }

    const customer = rows[0];

    const otp = String(
      crypto.randomInt(0, 1000000)
    ).padStart(6, "0");

    const otpHash = bamMaXacMinh(
      `${customer.id}:${email}:${otp}`
    );

    const hetHan = new Date(Date.now() + 10 * 60 * 1000);

    await db.execute(
      `UPDATE khach_hang
       SET reset_otp_hash = ?,
           reset_otp_expires_at = ?,
           reset_otp_attempts = 0,
           reset_token_hash = NULL,
           reset_token_expires_at = NULL
       WHERE id = ?`,
      [otpHash, hetHan, customer.id]
    );

    try {
      await guiEmailMaXacMinh(email, otp);
    } catch (mailError) {
      console.error("Lỗi gửi email OTP:", mailError.message);

      await db.execute(
        `UPDATE khach_hang
         SET reset_otp_hash = NULL,
             reset_otp_expires_at = NULL,
             reset_otp_attempts = 0
         WHERE id = ?`,
        [customer.id]
      );

      return res.status(502).json({
        success: false,
        message: "Không thể gửi email xác minh. Vui lòng thử lại sau.",
      });
    }

    return res.json({
      success: true,
      message:
        "Mã xác minh đã được gửi. Vui lòng kiểm tra email và thư mục Spam.",
    });
  } catch (error) {
    console.error("Yêu cầu đặt lại mật khẩu:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể xử lý yêu cầu lúc này.",
    });
  }
};

// ======================================================
// 11. XÁC MINH MÃ OTP
// POST /api/khach-hang/xac-minh-ma
// ======================================================

exports.xacMinhMa = async (req, res) => {
  try {
    const email = emailChuanHoa(req.body.email);
    const otp = String(req.body.ma_xac_minh || "").trim();

    if (!emailHopLe(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mã xác minh không hợp lệ.",
      });
    }

    const [rows] = await db.execute(
      `SELECT
         id,
         email,
         reset_otp_hash,
         reset_otp_expires_at,
         reset_otp_attempts
       FROM khach_hang
       WHERE LOWER(email) = ?
       LIMIT 1`,
      [email]
    );

    if (!rows.length || !rows[0].reset_otp_hash) {
      return res.status(400).json({
        success: false,
        message: "Mã không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.",
      });
    }

    const customer = rows[0];

    if (Number(customer.reset_otp_attempts) >= 5) {
      return res.status(429).json({
        success: false,
        message: "Bạn đã nhập sai quá số lần cho phép. Hãy yêu cầu mã mới.",
      });
    }

    if (
      !customer.reset_otp_expires_at ||
      new Date(customer.reset_otp_expires_at).getTime() < Date.now()
    ) {
      await db.execute(
        `UPDATE khach_hang
         SET reset_otp_hash = NULL,
             reset_otp_expires_at = NULL
         WHERE id = ?`,
        [customer.id]
      );

      return res.status(400).json({
        success: false,
        message: "Mã đã hết hạn. Hãy yêu cầu mã mới.",
      });
    }

    const expected = bamMaXacMinh(
      `${customer.id}:${email}:${otp}`
    );

    if (!soSanhAnToan(expected, customer.reset_otp_hash)) {
      await db.execute(
        `UPDATE khach_hang
         SET reset_otp_attempts = reset_otp_attempts + 1
         WHERE id = ?`,
        [customer.id]
      );

      return res.status(400).json({
        success: false,
        message: "Mã xác minh không chính xác.",
      });
    }

    const tokenDatLai = crypto.randomBytes(32).toString("hex");

    const tokenHash = bamMaXacMinh(
      `reset:${customer.id}:${tokenDatLai}`
    );

    const hetHan = new Date(Date.now() + 10 * 60 * 1000);

    await db.execute(
      `UPDATE khach_hang
       SET reset_otp_hash = NULL,
           reset_otp_expires_at = NULL,
           reset_otp_attempts = 0,
           reset_token_hash = ?,
           reset_token_expires_at = ?
       WHERE id = ?`,
      [tokenHash, hetHan, customer.id]
    );

    return res.json({
      success: true,
      message: "Xác minh thành công.",
      token_dat_lai: tokenDatLai,
    });
  } catch (error) {
    console.error("Xác minh mã:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể xác minh mã lúc này.",
    });
  }
};

// ======================================================
// 12. ĐẶT LẠI MẬT KHẨU
// POST /api/khach-hang/dat-lai-mat-khau
// ======================================================

exports.datLaiMatKhau = async (req, res) => {
  try {
    const email = emailChuanHoa(req.body.email);
    const token = String(req.body.token_dat_lai || "");
    const matKhauMoi = req.body.mat_khau_moi;

    if (
      !emailHopLe(email) ||
      token.length < 32 ||
      !matKhauHopLe(matKhauMoi)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Thông tin chưa hợp lệ. Mật khẩu cần chữ hoa, chữ thường, số, ký tự đặc biệt và ít nhất 8 ký tự.",
      });
    }

    const [rows] = await db.execute(
      `SELECT
         id,
         reset_token_hash,
         reset_token_expires_at
       FROM khach_hang
       WHERE LOWER(email) = ?
       LIMIT 1`,
      [email]
    );

    if (!rows.length || !rows[0].reset_token_hash) {
      return res.status(400).json({
        success: false,
        message: "Phiên đặt lại mật khẩu không hợp lệ. Hãy thực hiện lại.",
      });
    }

    const customer = rows[0];

    if (
      !customer.reset_token_expires_at ||
      new Date(customer.reset_token_expires_at).getTime() < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Phiên đặt lại mật khẩu đã hết hạn. Hãy thực hiện lại.",
      });
    }

    const tokenHash = bamMaXacMinh(
      `reset:${customer.id}:${token}`
    );

    if (!soSanhAnToan(tokenHash, customer.reset_token_hash)) {
      return res.status(400).json({
        success: false,
        message: "Phiên đặt lại mật khẩu không hợp lệ.",
      });
    }

    const matKhauHash = await bcrypt.hash(matKhauMoi, 12);

    await db.execute(
      `UPDATE khach_hang
       SET mat_khau = ?,
           reset_otp_hash = NULL,
           reset_otp_expires_at = NULL,
           reset_otp_attempts = 0,
           reset_token_hash = NULL,
           reset_token_expires_at = NULL
       WHERE id = ?`,
      [matKhauHash, customer.id]
    );

    return res.json({
      success: true,
      message: "Đặt lại mật khẩu thành công. Hãy đăng nhập lại.",
    });
  } catch (error) {
    console.error("Đặt lại mật khẩu:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể đặt lại mật khẩu lúc này.",
    });
  }
};

// ======================================================
// 13. ADMIN - DANH SÁCH KHÁCH HÀNG
// GET /api/khach-hang/quan-ly
// ======================================================

exports.danhSach = async (req, res) => {
  try {
    const tuKhoa = String(req.query.tu_khoa || "").trim();

    const trang = Math.max(
      1,
      Number.parseInt(req.query.trang, 10) || 1
    );

    const gioiHan = Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(req.query.gioi_han, 10) || 10
      )
    );

    const offset = (trang - 1) * gioiHan;

    const [
      danhSachKhachHang,
      tongKhachHang,
      tongDoanhThu,
    ] = await Promise.all([
      khachHangModel.danhSach({
        tuKhoa,
        limit: gioiHan,
        offset,
      }),

      khachHangModel.demKhachHang(tuKhoa),

      khachHangModel.tongDoanhThuKhachHang(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách khách hàng thành công.",
      data: danhSachKhachHang,
      pagination: {
        trang,
        gioi_han: gioiHan,
        tong_khach_hang: tongKhachHang,
        tong_trang: Math.ceil(tongKhachHang / gioiHan),
      },
      thong_ke: {
        tong_doanh_thu: tongDoanhThu,
      },
    });
  } catch (error) {
    console.error("Danh sách khách hàng:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách khách hàng.",
    });
  }
};

// ======================================================
// 14. ADMIN - CHI TIẾT KHÁCH HÀNG
// GET /api/khach-hang/quan-ly/:id
// ======================================================

exports.chiTiet = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Mã khách hàng không hợp lệ.",
      });
    }

    const khachHang = await khachHangModel.chiTiet(id);

    if (!khachHang) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khách hàng.",
      });
    }

    const danhSachHoaDon =
      await khachHangModel.layHoaDonKhachHang(id);

    return res.status(200).json({
      success: true,
      message: "Lấy chi tiết khách hàng thành công.",
      data: {
        khach_hang: khachHang,
        hoa_don: danhSachHoaDon,
      },
    });
  } catch (error) {
    console.error("Chi tiết khách hàng:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải chi tiết khách hàng.",
    });
  }
};

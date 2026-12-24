// ======================================================
// 1. IMPORT CÁC MODULE
// ======================================================

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/database");

const khachHangModel = require("../models/khachHangModel");

// ======================================================
// 2. CÁC HÀM DÙNG CHUNG
// ======================================================

// ------------------------------------------------------
// 2.1. Chuẩn hóa email
// ------------------------------------------------------

const emailChuanHoa = (value) =>
  String(value || "").trim().toLowerCase();

// ------------------------------------------------------
// 2.2. Chuẩn hóa số điện thoại
// ------------------------------------------------------

const sdtChuanHoa = (value) =>
  String(value || "").trim().replace(/[()\s.-]/g, "");

// ------------------------------------------------------
// 2.3. Kiểm tra định dạng email
// ------------------------------------------------------

const emailHopLe = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
  email.length <= 150;

// ------------------------------------------------------
// 2.4. Kiểm tra định dạng số điện thoại
// ------------------------------------------------------

const sdtHopLe = (sdt) =>
  /^\+?[0-9]{9,15}$/.test(sdt);

// ------------------------------------------------------
// 2.5. Kiểm tra độ mạnh mật khẩu
// ------------------------------------------------------

const matKhauHopLe = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  password.length <= 72 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

// ------------------------------------------------------
// 2.6. Lọc thông tin khách hàng được phép công khai
// ------------------------------------------------------

const layKhachHangCongKhai = (row) => ({
  id: row.id,
  ho_ten: row.ho_ten,
  so_dien_thoai: row.so_dien_thoai,
  email: row.email,
  ngay_tao: row.ngay_tao,
});

// ======================================================
// 3. QUẢN LÝ TOKEN JWT KHÁCH HÀNG
// ======================================================

// ------------------------------------------------------
// 3.1. Tạo token đăng nhập khách hàng
// ------------------------------------------------------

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
// 4. MÃ HÓA VÀ KIỂM TRA MÃ XÁC MINH
// ======================================================

// ------------------------------------------------------
// 4.1. Băm mã xác minh bằng HMAC SHA-256
// ------------------------------------------------------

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

// ------------------------------------------------------
// 4.2. So sánh mã xác minh an toàn
// ------------------------------------------------------

function soSanhAnToan(a, b) {
  // Kiểm tra định dạng chuỗi hash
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

  // So sánh có thời gian thực thi ổn định hơn
  return crypto.timingSafeEqual(bufferA, bufferB);
}

// ======================================================
// 5. GỬI EMAIL XÁC MINH QUA GOOGLE APPS SCRIPT
// ======================================================

// ------------------------------------------------------
// 5.1. Gửi mã OTP đến email khách hàng
// ------------------------------------------------------

async function guiEmailMaXacMinh(email, ma) {
  // Kiểm tra cấu hình gửi email
  if (
    !process.env.APPS_SCRIPT_URL ||
    !process.env.MAIL_SECRET
  ) {
    throw new Error(
      "Chưa cấu hình APPS_SCRIPT_URL hoặc MAIL_SECRET"
    );
  }

  // Gửi yêu cầu đến Google Apps Script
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

  // Kiểm tra kết quả trả về từ Apps Script
  if (!res.ok || text.trim() !== "ok") {
    throw new Error(
      "Apps Script trả về: " + text.slice(0, 200)
    );
  }
}

// ======================================================
// 6. ĐĂNG KÝ VÀ ĐĂNG NHẬP KHÁCH HÀNG
// ======================================================

// ------------------------------------------------------
// 6.1. Đăng ký tài khoản khách hàng
// POST /api/khach-hang/dang-ky
// ------------------------------------------------------

exports.dangKy = async (req, res) => {
  try {
    // Lấy và chuẩn hóa thông tin đăng ký
    const hoTen = String(req.body.ho_ten || "").trim();
    const sdt = sdtChuanHoa(req.body.so_dien_thoai);
    const email = emailChuanHoa(req.body.email);
    const matKhau = req.body.mat_khau;

    // Kiểm tra họ tên
    if (hoTen.length < 2 || hoTen.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Họ tên phải từ 2 đến 100 ký tự.",
      });
    }

    // Kiểm tra email và số điện thoại
    if (!sdtHopLe(sdt) || !emailHopLe(email)) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại hoặc email không hợp lệ.",
      });
    }

    // Kiểm tra mật khẩu
    if (!matKhauHopLe(matKhau)) {
      return res.status(400).json({
        success: false,
        message:
          "Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.",
      });
    }

    // Kiểm tra xác nhận mật khẩu
    if (req.body.xac_nhan_mat_khau !== matKhau) {
      return res.status(400).json({
        success: false,
        message: "Xác nhận mật khẩu chưa khớp.",
      });
    }

    // Kiểm tra email hoặc số điện thoại đã được đăng ký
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

    // Mã hóa mật khẩu trước khi lưu
    const matKhauHash = await bcrypt.hash(matKhau, 12);

    // Thêm tài khoản khách hàng vào database
    const [result] = await db.execute(
      `INSERT INTO khach_hang
        (ho_ten, so_dien_thoai, email, mat_khau, ngay_tao)
       VALUES (?, ?, ?, ?, NOW())`,
      [hoTen, sdt, email, matKhauHash]
    );

    // Chuẩn bị thông tin khách hàng sau đăng ký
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
    // Xử lý lỗi trùng dữ liệu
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

// ------------------------------------------------------
// 6.2. Đăng nhập khách hàng
// POST /api/khach-hang/dang-nhap
// ------------------------------------------------------

exports.dangNhap = async (req, res) => {
  try {
    // Lấy thông tin đăng nhập
    const taiKhoan = String(req.body.tai_khoan || "").trim();
    const matKhau = req.body.mat_khau;

    // Kiểm tra thông tin bắt buộc
    if (!taiKhoan || typeof matKhau !== "string" || !matKhau) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập email/số điện thoại và mật khẩu.",
      });
    }

    // Chuẩn hóa tài khoản đăng nhập
    const email = emailChuanHoa(taiKhoan);
    const sdt = sdtChuanHoa(taiKhoan);

    // Tìm tài khoản khách hàng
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

    // Kiểm tra tài khoản và mật khẩu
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
// 7. QUẢN LÝ HỒ SƠ KHÁCH HÀNG
// ======================================================

// ------------------------------------------------------
// 7.1. Lấy thông tin hồ sơ khách hàng
// GET /api/khach-hang/ho-so
// ------------------------------------------------------

exports.layHoSo = async (req, res) => {
  try {
    // Truy vấn hồ sơ theo ID khách hàng đã xác thực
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

    // Kiểm tra tài khoản có tồn tại hay không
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

// ------------------------------------------------------
// 7.2. Cập nhật hồ sơ khách hàng
// PUT /api/khach-hang/ho-so
// ------------------------------------------------------

exports.capNhatHoSo = async (req, res) => {
  try {
    // Lấy và chuẩn hóa thông tin cập nhật
    const hoTen = String(req.body.ho_ten || "").trim();
    const sdt = sdtChuanHoa(req.body.so_dien_thoai);
    const email = emailChuanHoa(req.body.email);

    // Kiểm tra dữ liệu đầu vào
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

    // Kiểm tra email hoặc số điện thoại thuộc tài khoản khác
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

    // Cập nhật thông tin khách hàng
    await db.execute(
      `UPDATE khach_hang
       SET ho_ten = ?,
           so_dien_thoai = ?,
           email = ?
       WHERE id = ?`,
      [hoTen, sdt, email, req.khachHang.id]
    );

    // Lấy lại hồ sơ sau khi cập nhật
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
// 8. QUẢN LÝ MẬT KHẨU KHÁCH HÀNG
// ======================================================

// ------------------------------------------------------
// 8.1. Đổi mật khẩu
// PUT /api/khach-hang/doi-mat-khau
// ------------------------------------------------------

exports.doiMatKhau = async (req, res) => {
  try {
    const { mat_khau_cu, mat_khau_moi } = req.body;

    // Kiểm tra mật khẩu mới
    if (!matKhauHopLe(mat_khau_moi)) {
      return res.status(400).json({
        success: false,
        message:
          "Mật khẩu mới cần 8 ký tự trở lên, có chữ hoa, chữ thường, số và ký tự đặc biệt.",
      });
    }

    // Lấy mật khẩu hiện tại trong database
    const [rows] = await db.execute(
      `SELECT mat_khau
       FROM khach_hang
       WHERE id = ?
       LIMIT 1`,
      [req.khachHang.id]
    );

    // Kiểm tra mật khẩu cũ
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

    // Mã hóa mật khẩu mới
    const hash = await bcrypt.hash(mat_khau_moi, 12);

    // Cập nhật mật khẩu và xóa các thông tin khôi phục cũ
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

// ------------------------------------------------------
// 8.2. Yêu cầu đặt lại mật khẩu
// POST /api/khach-hang/quen-mat-khau
// ------------------------------------------------------

exports.yeuCauDatLaiMatKhau = async (req, res) => {
  // Sử dụng thông báo chung để tránh tiết lộ email có tài khoản hay không
  const message =
    "Nếu email thuộc tài khoản hợp lệ, mã xác minh sẽ được gửi đến email đó.";

  try {
    const email = emailChuanHoa(req.body.email);

    // Kiểm tra định dạng email
    if (!emailHopLe(email)) {
      return res.json({
        success: true,
        message,
      });
    }

    // Tìm tài khoản theo email
    const [rows] = await db.execute(
      `SELECT id, email
       FROM khach_hang
       WHERE LOWER(email) = ?
       LIMIT 1`,
      [email]
    );

    // Không tiết lộ tài khoản có tồn tại hay không
    if (!rows.length) {
      return res.json({
        success: true,
        message,
      });
    }

    const customer = rows[0];

    // Tạo mã OTP gồm 6 chữ số
    const otp = String(
      crypto.randomInt(0, 1000000)
    ).padStart(6, "0");

    // Băm OTP trước khi lưu vào database
    const otpHash = bamMaXacMinh(
      `${customer.id}:${email}:${otp}`
    );

    // Thiết lập thời hạn OTP là 10 phút
    const hetHan = new Date(Date.now() + 10 * 60 * 1000);

    // Lưu mã OTP và xóa phiên đặt lại mật khẩu cũ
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

    // Gửi OTP qua email
    try {
      await guiEmailMaXacMinh(email, otp);
    } catch (mailError) {
      console.error("Lỗi gửi email OTP:", mailError.message);

      // Xóa OTP nếu gửi email thất bại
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

// ------------------------------------------------------
// 8.3. Xác minh mã OTP
// POST /api/khach-hang/xac-minh-ma
// ------------------------------------------------------

exports.xacMinhMa = async (req, res) => {
  try {
    const email = emailChuanHoa(req.body.email);
    const otp = String(req.body.ma_xac_minh || "").trim();

    // Kiểm tra email và định dạng OTP
    if (!emailHopLe(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mã xác minh không hợp lệ.",
      });
    }

    // Lấy thông tin OTP của khách hàng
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

    // Kiểm tra OTP có tồn tại hay không
    if (!rows.length || !rows[0].reset_otp_hash) {
      return res.status(400).json({
        success: false,
        message: "Mã không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.",
      });
    }

    const customer = rows[0];

    // Giới hạn số lần nhập OTP
    if (Number(customer.reset_otp_attempts) >= 5) {
      return res.status(429).json({
        success: false,
        message: "Bạn đã nhập sai quá số lần cho phép. Hãy yêu cầu mã mới.",
      });
    }

    // Kiểm tra thời hạn OTP
    if (
      !customer.reset_otp_expires_at ||
      new Date(customer.reset_otp_expires_at).getTime() < Date.now()
    ) {
      // Xóa OTP đã hết hạn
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

    // Tạo hash từ OTP người dùng nhập để đối chiếu
    const expected = bamMaXacMinh(
      `${customer.id}:${email}:${otp}`
    );

    // Kiểm tra OTP
    if (!soSanhAnToan(expected, customer.reset_otp_hash)) {
      // Tăng số lần nhập sai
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

    // Tạo token đặt lại mật khẩu ngẫu nhiên
    const tokenDatLai = crypto.randomBytes(32).toString("hex");

    // Băm token trước khi lưu
    const tokenHash = bamMaXacMinh(
      `reset:${customer.id}:${tokenDatLai}`
    );

    // Thiết lập thời hạn token là 10 phút
    const hetHan = new Date(Date.now() + 10 * 60 * 1000);

    // Xóa OTP và lưu token đặt lại mật khẩu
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

// ------------------------------------------------------
// 8.4. Đặt lại mật khẩu bằng token xác minh
// POST /api/khach-hang/dat-lai-mat-khau
// ------------------------------------------------------

exports.datLaiMatKhau = async (req, res) => {
  try {
    const email = emailChuanHoa(req.body.email);
    const token = String(req.body.token_dat_lai || "");
    const matKhauMoi = req.body.mat_khau_moi;

    // Kiểm tra dữ liệu đầu vào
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

    // Tìm thông tin phiên đặt lại mật khẩu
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

    // Kiểm tra token có tồn tại hay không
    if (!rows.length || !rows[0].reset_token_hash) {
      return res.status(400).json({
        success: false,
        message: "Phiên đặt lại mật khẩu không hợp lệ. Hãy thực hiện lại.",
      });
    }

    const customer = rows[0];

    // Kiểm tra thời hạn token
    if (
      !customer.reset_token_expires_at ||
      new Date(customer.reset_token_expires_at).getTime() < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Phiên đặt lại mật khẩu đã hết hạn. Hãy thực hiện lại.",
      });
    }

    // Tạo hash token để đối chiếu với database
    const tokenHash = bamMaXacMinh(
      `reset:${customer.id}:${token}`
    );

    // Kiểm tra token đặt lại mật khẩu
    if (!soSanhAnToan(tokenHash, customer.reset_token_hash)) {
      return res.status(400).json({
        success: false,
        message: "Phiên đặt lại mật khẩu không hợp lệ.",
      });
    }

    // Mã hóa mật khẩu mới
    const matKhauHash = await bcrypt.hash(matKhauMoi, 12);

    // Cập nhật mật khẩu và xóa toàn bộ thông tin xác minh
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
// 9. QUẢN LÝ KHÁCH HÀNG DÀNH CHO ADMIN
// ======================================================

// ------------------------------------------------------
// 9.1. Lấy danh sách khách hàng
// GET /api/khach-hang/quan-ly
// ------------------------------------------------------

exports.danhSach = async (req, res) => {
  try {
    // Lấy từ khóa tìm kiếm
    const tuKhoa = String(req.query.tu_khoa || "").trim();

    // Xác định trang hiện tại
    const trang = Math.max(
      1,
      Number.parseInt(req.query.trang, 10) || 1
    );

    // Giới hạn số khách hàng trên mỗi trang
    const gioiHan = Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(req.query.gioi_han, 10) || 10
      )
    );

    // Tính vị trí bắt đầu truy vấn
    const offset = (trang - 1) * gioiHan;

    // Lấy danh sách, tổng số khách hàng và doanh thu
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

// ------------------------------------------------------
// 9.2. Lấy chi tiết khách hàng
// GET /api/khach-hang/quan-ly/:id
// ------------------------------------------------------

exports.chiTiet = async (req, res) => {
  try {
    // Lấy và kiểm tra ID khách hàng
    const id = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Mã khách hàng không hợp lệ.",
      });
    }

    // Lấy thông tin khách hàng
    const khachHang = await khachHangModel.chiTiet(id);

    if (!khachHang) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khách hàng.",
      });
    }

    // Lấy danh sách hóa đơn của khách hàng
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
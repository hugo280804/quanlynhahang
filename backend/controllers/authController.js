
// ======================================================
// 1. IMPORT THƯ VIỆN VÀ KẾT NỐI DATABASE
// ======================================================

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/database");

// ======================================================
// 2. CẤU HÌNH QUÊN MẬT KHẨU
// ======================================================

// Thời hạn OTP: 5 phút.
const OTP_EXPIRE_TIME = 5 * 60 * 1000;

// Thời gian chờ gửi lại OTP: 60 giây.
const OTP_RESEND_TIME = 60 * 1000;

// Số lần nhập OTP sai tối đa.
const OTP_MAX_ATTEMPTS = 5;

// Lưu OTP tạm thời trong bộ nhớ.
const otpStore = new Map();

// ======================================================
// 3. HÀM GỬI EMAIL OTP QUA GOOGLE APPS SCRIPT
// ======================================================

const sendOtpEmail = async (email, otp) => {
  // Hỗ trợ hai tên biến môi trường.
  const scriptUrl =
    process.env.MAIL_SCRIPT_URL ||
    process.env.APPS_SCRIPT_URL;

  const secret = process.env.MAIL_SECRET;

  if (!scriptUrl || !secret) {
    throw new Error(
      "Thiếu MAIL_SCRIPT_URL/APPS_SCRIPT_URL hoặc MAIL_SECRET trong .env."
    );
  }

  if (typeof fetch !== "function") {
    throw new Error(
      "Node.js chưa hỗ trợ fetch. Vui lòng sử dụng Node.js 18 trở lên."
    );
  }

  const html = `
    <div style="
      max-width: 520px;
      margin: auto;
      padding: 28px;
      font-family: Arial, sans-serif;
      color: #5c4033;
      background: #fffaf3;
      border: 1px solid #e8d8c2;
      border-radius: 12px;
    ">
      <h2 style="text-align: center; color: #8c6443;">
        CƠM VIỆT
      </h2>

      <h3>Yêu cầu đặt lại mật khẩu</h3>

      <p>
        Bạn vừa yêu cầu đặt lại mật khẩu tài khoản nhân viên.
        Vui lòng sử dụng mã xác nhận bên dưới:
      </p>

      <div style="
        margin: 24px 0;
        padding: 18px;
        text-align: center;
        background: #f3ede3;
        border-radius: 8px;
      ">
        <span style="
          font-size: 30px;
          font-weight: bold;
          letter-spacing: 8px;
          color: #8c6443;
        ">
          ${otp}
        </span>
      </div>

      <p>Mã xác nhận có hiệu lực trong <b>5 phút</b>.</p>

      <p>
        Nếu bạn không thực hiện yêu cầu này,
        vui lòng bỏ qua email.
      </p>

      <hr style="border: 0; border-top: 1px solid #e8d8c2;">

      <p style="font-size: 12px; color: #999;">
        Email tự động từ hệ thống quản lý nhà hàng Cơm Việt.
      </p>
    </div>
  `;

  const response = await fetch(scriptUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: email,
      subject: "Mã xác nhận đặt lại mật khẩu - Cơm Việt",
      html,
      secret,
    }),
    signal: AbortSignal.timeout(15000),
  });

  const result = (await response.text()).trim();

  if (!response.ok || result !== "ok") {
    console.error("Google Apps Script phản hồi:", result);

    throw new Error(
      `Gửi email thất bại: HTTP ${response.status}.`
    );
  }

  return true;
};

// ======================================================
// 4. XỬ LÝ ĐĂNG NHẬP NHÂN VIÊN
// ======================================================

const login = async (req, res) => {
  try {
    const { ten_dang_nhap, mat_khau } = req.body || {};

    // Kiểm tra dữ liệu đầu vào.
    if (
      typeof ten_dang_nhap !== "string" ||
      typeof mat_khau !== "string" ||
      !ten_dang_nhap.trim() ||
      !mat_khau
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập tên đăng nhập và mật khẩu.",
      });
    }

    // Kiểm tra JWT_SECRET.
    if (!process.env.JWT_SECRET) {
      console.error("Thiếu JWT_SECRET.");

      return res.status(500).json({
        success: false,
        message: "Máy chủ chưa được cấu hình xác thực.",
      });
    }

    // Tìm nhân viên theo tên đăng nhập.
    const [rows] = await db.execute(
      `SELECT
          nv.id,
          nv.ho_ten,
          nv.ten_dang_nhap,
          nv.mat_khau_hash,
          nv.vai_tro_id,
          nv.trang_thai,
          vt.ma AS vai_tro,
          vt.ten AS ten_vai_tro
       FROM nhan_vien nv
       INNER JOIN vai_tro vt ON vt.id = nv.vai_tro_id
       WHERE nv.ten_dang_nhap = ?
       LIMIT 1`,
      [ten_dang_nhap.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Tên đăng nhập hoặc mật khẩu không chính xác.",
      });
    }

    const nhanVien = rows[0];

    // Kiểm tra trạng thái tài khoản.
    if (nhanVien.trang_thai !== "hoat_dong") {
      return res.status(403).json({
        success: false,
        message: "Tài khoản đã ngừng hoạt động hoặc bị khóa.",
      });
    }

    // Kiểm tra mật khẩu đã được mã hóa.
    if (
      typeof nhanVien.mat_khau_hash !== "string" ||
      !nhanVien.mat_khau_hash.trim()
    ) {
      return res.status(500).json({
        success: false,
        message: "Tài khoản chưa có mật khẩu hợp lệ.",
      });
    }

    // So sánh mật khẩu.
    const hopLe = await bcrypt.compare(
      mat_khau,
      nhanVien.mat_khau_hash
    );

    if (!hopLe) {
      await db.execute(
        `UPDATE nhan_vien
         SET so_lan_dang_nhap_sai =
             LEAST(COALESCE(so_lan_dang_nhap_sai, 0) + 1, 255)
         WHERE id = ?`,
        [nhanVien.id]
      );

      return res.status(401).json({
        success: false,
        message: "Tên đăng nhập hoặc mật khẩu không chính xác.",
      });
    }

    // Cập nhật thông tin đăng nhập thành công.
    await db.execute(
      `UPDATE nhan_vien
       SET so_lan_dang_nhap_sai = 0,
           lan_dang_nhap_cuoi = NOW()
       WHERE id = ?`,
      [nhanVien.id]
    );

    // Tạo JWT.
    const token = jwt.sign(
      {
        nhan_vien_id: nhanVien.id,
        vai_tro_id: nhanVien.vai_tro_id,
        vai_tro: nhanVien.vai_tro,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      success: true,
      message: "Đăng nhập thành công.",
      data: {
        token,
        nhan_vien: {
          id: nhanVien.id,
          ho_ten: nhanVien.ho_ten,
          ten_dang_nhap: nhanVien.ten_dang_nhap,
          vai_tro_id: nhanVien.vai_tro_id,
          vai_tro: nhanVien.vai_tro,
          ten_vai_tro: nhanVien.ten_vai_tro,
        },
      },
    });
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);
    console.error("Mã lỗi MySQL:", error.code);
    console.error("Chi tiết SQL:", error.sqlMessage);

    return res.status(500).json({
      success: false,
      message: "Đã xảy ra lỗi khi đăng nhập.",
    });
  }
};

// ======================================================
// 5. XỬ LÝ QUÊN MẬT KHẨU
// ======================================================

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};

    // Kiểm tra email.
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Email không hợp lệ.",
      });
    }

    const emailChuanHoa = email.trim().toLowerCase();
    const now = Date.now();

    // Kiểm tra thời gian gửi lại OTP.
    const otpCu = otpStore.get(emailChuanHoa);

    if (otpCu && now < otpCu.resendAt) {
      return res.status(429).json({
        success: false,
        message: "Vui lòng chờ trước khi gửi lại OTP.",
      });
    }

    // Kiểm tra email trong database.
    const [rows] = await db.execute(
      `SELECT id, email, trang_thai
       FROM nhan_vien
       WHERE LOWER(TRIM(email)) = ?
       LIMIT 1`,
      [emailChuanHoa]
    );

    const thongBaoChung =
      "Nếu email thuộc tài khoản nhân viên đang hoạt động, mã xác nhận sẽ được gửi đến email của bạn.";

    // Không tiết lộ email có tồn tại hay không.
    if (
      rows.length === 0 ||
      rows[0].trang_thai !== "hoat_dong"
    ) {
      return res.json({
        success: true,
        message: thongBaoChung,
      });
    }

    // Tạo OTP gồm 6 chữ số.
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Mã hóa OTP trước khi lưu.
    const otpHash = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    // Lưu OTP tạm thời.
    otpStore.set(emailChuanHoa, {
      employeeId: rows[0].id,
      otpHash,
      expiresAt: now + OTP_EXPIRE_TIME,
      resendAt: now + OTP_RESEND_TIME,
      attempts: 0,
    });

    // Gửi email.
    try {
      await sendOtpEmail(emailChuanHoa, otp);
    } catch (mailError) {
      otpStore.delete(emailChuanHoa);

      console.error("Lỗi gửi OTP:", mailError);

      return res.status(500).json({
        success: false,
        message: "Không thể gửi email xác nhận. Vui lòng thử lại.",
      });
    }

    return res.json({
      success: true,
      message: thongBaoChung,
    });
  } catch (error) {
    console.error("Lỗi quên mật khẩu:", error);
    console.error("Mã lỗi MySQL:", error.code);
    console.error("Chi tiết SQL:", error.sqlMessage);

    return res.status(500).json({
      success: false,
      message: "Đã xảy ra lỗi khi xử lý yêu cầu.",
    });
  }
};

// ======================================================
// 6. XỬ LÝ ĐẶT LẠI MẬT KHẨU
// ======================================================

const resetPassword = async (req, res) => {
  try {
    const { email, otp, mat_khau_moi } = req.body || {};

    // Kiểm tra dữ liệu.
    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      typeof mat_khau_moi !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin.",
      });
    }

    const emailChuanHoa = email.trim().toLowerCase();

    // Kiểm tra định dạng.
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailChuanHoa) ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mã OTP không hợp lệ.",
      });
    }

    if (mat_khau_moi.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 8 ký tự.",
      });
    }

    // Lấy OTP.
    const otpData = otpStore.get(emailChuanHoa);

    if (!otpData) {
      return res.status(400).json({
        success: false,
        message: "Mã OTP không tồn tại hoặc đã hết hạn.",
      });
    }

    // Kiểm tra thời hạn.
    if (Date.now() > otpData.expiresAt) {
      otpStore.delete(emailChuanHoa);

      return res.status(400).json({
        success: false,
        message: "Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.",
      });
    }

    // Kiểm tra số lần nhập sai.
    if (otpData.attempts >= OTP_MAX_ATTEMPTS) {
      otpStore.delete(emailChuanHoa);

      return res.status(429).json({
        success: false,
        message: "Bạn đã nhập sai OTP quá số lần cho phép.",
      });
    }

    // Tạo hash OTP nhập vào.
    const otpHash = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    const hashCu = Buffer.from(otpData.otpHash, "hex");
    const hashMoi = Buffer.from(otpHash, "hex");

    // So sánh an toàn.
    const otpHopLe =
      hashCu.length === hashMoi.length &&
      crypto.timingSafeEqual(hashCu, hashMoi);

    if (!otpHopLe) {
      otpData.attempts += 1;

      if (otpData.attempts >= OTP_MAX_ATTEMPTS) {
        otpStore.delete(emailChuanHoa);
      }

      return res.status(400).json({
        success: false,
        message: "Mã OTP không chính xác.",
      });
    }

    // Kiểm tra lại tài khoản.
    const [rows] = await db.execute(
      `SELECT id, trang_thai
       FROM nhan_vien
       WHERE id = ?
         AND LOWER(TRIM(email)) = ?
       LIMIT 1`,
      [otpData.employeeId, emailChuanHoa]
    );

    if (
      rows.length === 0 ||
      rows[0].trang_thai !== "hoat_dong"
    ) {
      otpStore.delete(emailChuanHoa);

      return res.status(400).json({
        success: false,
        message: "Không thể đặt lại mật khẩu cho tài khoản này.",
      });
    }

    // Mã hóa mật khẩu mới.
    const passwordHash = await bcrypt.hash(
      mat_khau_moi,
      10
    );

    // Cập nhật database.
    const [result] = await db.execute(
      `UPDATE nhan_vien
       SET mat_khau_hash = ?,
           so_lan_dang_nhap_sai = 0,
           ngay_cap_nhat = NOW()
       WHERE id = ?`,
      [passwordHash, otpData.employeeId]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({
        success: false,
        message: "Không thể cập nhật mật khẩu.",
      });
    }

    // Xóa OTP sau khi sử dụng.
    otpStore.delete(emailChuanHoa);

    return res.json({
      success: true,
      message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.",
    });
  } catch (error) {
    console.error("Lỗi đặt lại mật khẩu:", error);
    console.error("Mã lỗi MySQL:", error.code);
    console.error("Chi tiết SQL:", error.sqlMessage);

    return res.status(500).json({
      success: false,
      message: "Đã xảy ra lỗi khi đặt lại mật khẩu.",
    });
  }
};

// ======================================================
// 7. EXPORT CONTROLLER
// ======================================================

module.exports = {
  login,
  forgotPassword,
  resetPassword,
};

// ======================================================
// 1. IMPORT THƯ VIỆN VÀ CẤU HÌNH
// ======================================================

const db = require("../config/database");
const nodemailer = require("nodemailer");

// ======================================================
// 2. HÀM HỖ TRỢ XỬ LÝ DỮ LIỆU
// ======================================================

// ------------------------------------------------------
// 2.1. Chuyển đổi ký tự HTML đặc biệt
// Ngăn nội dung khách hàng chèn mã HTML vào email.
// ------------------------------------------------------

const escapeHtml = (value = "") => {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
};

// ======================================================
// 3. KHỞI TẠO CẤU HÌNH SMTP
// ======================================================

// Sử dụng Gmail SMTP để gửi email liên hệ đến nhà hàng.
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ======================================================
// 4. GỬI LIÊN HỆ TỪ KHÁCH HÀNG ĐẾN NHÀ HÀNG
// ======================================================

// POST /api/lien-he
exports.guiLienHe = async (req, res) => {
  try {
    // --------------------------------------------------
    // 4.1. LẤY VÀ KIỂM TRA DỮ LIỆU ĐẦU VÀO
    // --------------------------------------------------

    const { hoTen, email, noiDung } = req.body || {};

    // Kiểm tra kiểu dữ liệu và các trường bắt buộc.
    if (
      typeof hoTen !== "string" ||
      typeof email !== "string" ||
      typeof noiDung !== "string" ||
      !hoTen.trim() ||
      !email.trim() ||
      !noiDung.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ họ tên, email và nội dung.",
      });
    }

    // Loại bỏ khoảng trắng thừa ở đầu và cuối dữ liệu.
    const ten = hoTen.trim();
    const emailKhach = email.trim();
    const noiDungLienHe = noiDung.trim();

    // --------------------------------------------------
    // 4.2. KIỂM TRA GIỚI HẠN ĐỘ DÀI DỮ LIỆU
    // --------------------------------------------------

    if (
      ten.length > 100 ||
      emailKhach.length > 150 ||
      noiDungLienHe.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Thông tin nhập vào vượt quá giới hạn cho phép.",
      });
    }

    // --------------------------------------------------
    // 4.3. KIỂM TRA ĐỊNH DẠNG EMAIL
    // --------------------------------------------------

    const emailHopLe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailHopLe.test(emailKhach)) {
      return res.status(400).json({
        success: false,
        message: "Email khách hàng không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 4.4. KIỂM TRA CẤU HÌNH SMTP
    // --------------------------------------------------

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(500).json({
        success: false,
        message: "Chưa cấu hình tài khoản SMTP Gmail.",
      });
    }

    // --------------------------------------------------
    // 4.5. LẤY EMAIL NHÀ HÀNG TỪ DATABASE
    // --------------------------------------------------

    const [rows] = await db.query(
      `SELECT gia_tri
       FROM cai_dat_he_thong
       WHERE nhom_cai_dat = 'nha_hang'
         AND ma_cai_dat = 'email'
       LIMIT 1`
    );

    const emailNhaHang = rows[0]?.gia_tri?.trim();

    // Kiểm tra email nhận liên hệ đã được cấu hình chưa.
    if (!emailNhaHang) {
      return res.status(400).json({
        success: false,
        message: "Nhà hàng chưa cập nhật email nhận liên hệ trong cài đặt.",
      });
    }

    // --------------------------------------------------
    // 4.6. GỬI EMAIL LIÊN HỆ
    // --------------------------------------------------

    await transporter.sendMail({
      // Email người gửi.
      from:
        process.env.SMTP_FROM ||
        `"Cơm Việt" <${process.env.SMTP_USER}>`,

      // Email nhận liên hệ của nhà hàng.
      to: emailNhaHang,

      // Khi nhà hàng trả lời sẽ gửi về email khách hàng.
      replyTo: emailKhach,

      // Tiêu đề email.
      subject: `Liên hệ mới từ khách hàng: ${ten}`,

      // Nội dung email dạng văn bản thuần.
      text: `
NHÀ HÀNG CƠM VIỆT - LIÊN HỆ KHÁCH HÀNG

Họ tên: ${ten}
Email: ${emailKhach}

Nội dung:
${noiDungLienHe}
      `,

      // Nội dung email dạng HTML.
      html: `
        <div style="font-family:Arial,sans-serif;color:#3f3028;line-height:1.7">
          <h2 style="color:#5c4033">
            Có liên hệ mới từ website Cơm Việt
          </h2>

          <p><b>Họ tên:</b> ${escapeHtml(ten)}</p>
          <p><b>Email:</b> ${escapeHtml(emailKhach)}</p>

          <p><b>Nội dung liên hệ:</b></p>

          <div style="padding:15px;background:#fffaf3;border:1px solid #eadfce;border-radius:10px">
            ${escapeHtml(noiDungLienHe).replace(/\n/g, "<br>")}
          </div>

          <p style="color:#806b59;font-size:13px">
            Email được gửi tự động từ website nhà hàng Cơm Việt.
          </p>
        </div>
      `,
    });

    // --------------------------------------------------
    // 4.7. TRẢ KẾT QUẢ GỬI EMAIL THÀNH CÔNG
    // --------------------------------------------------

    return res.status(200).json({
      success: true,
      message: "Gửi liên hệ thành công! Nhà hàng sẽ sớm phản hồi bạn.",
    });
  } catch (error) {
    // --------------------------------------------------
    // 4.8. XỬ LÝ LỖI GỬI LIÊN HỆ
    // --------------------------------------------------

    console.error("LỖI GỬI LIÊN HỆ:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể gửi email lúc này. Vui lòng thử lại sau.",
    });
  }
};

const db = require("../config/database");
const nodemailer = require("nodemailer");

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

// Khởi tạo SMTP Gmail
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Gửi liên hệ từ khách hàng đến email nhà hàng
exports.guiLienHe = async (req, res) => {
  try {
    const { hoTen, email, noiDung } = req.body || {};

    // Kiểm tra dữ liệu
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

    const ten = hoTen.trim();
    const emailKhach = email.trim();
    const noiDungLienHe = noiDung.trim();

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

    const emailHopLe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailHopLe.test(emailKhach)) {
      return res.status(400).json({
        success: false,
        message: "Email khách hàng không hợp lệ.",
      });
    }

    // Kiểm tra cấu hình SMTP
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(500).json({
        success: false,
        message: "Chưa cấu hình tài khoản SMTP Gmail.",
      });
    }

    // Lấy email nhà hàng từ database
    const [rows] = await db.query(
      `SELECT gia_tri
       FROM cai_dat_he_thong
       WHERE nhom_cai_dat = 'nha_hang'
         AND ma_cai_dat = 'email'
       LIMIT 1`
    );

    const emailNhaHang = rows[0]?.gia_tri?.trim();

    if (!emailNhaHang) {
      return res.status(400).json({
        success: false,
        message: "Nhà hàng chưa cập nhật email nhận liên hệ trong cài đặt.",
      });
    }

    // Gửi email
    await transporter.sendMail({
      from:
        process.env.SMTP_FROM ||
        `"Cơm Việt" <${process.env.SMTP_USER}>`,

      to: emailNhaHang,
      replyTo: emailKhach,

      subject: `Liên hệ mới từ khách hàng: ${ten}`,

      text: `
NHÀ HÀNG CƠM VIỆT - LIÊN HỆ KHÁCH HÀNG

Họ tên: ${ten}
Email: ${emailKhach}

Nội dung:
${noiDungLienHe}
      `,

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

    return res.status(200).json({
      success: true,
      message: "Gửi liên hệ thành công! Nhà hàng sẽ sớm phản hồi bạn.",
    });
  } catch (error) {
    console.error("LỖI GỬI LIÊN HỆ:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể gửi email lúc này. Vui lòng thử lại sau.",
    });
  }
};

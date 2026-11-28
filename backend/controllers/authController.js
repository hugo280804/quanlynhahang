
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/database");

const login = async (req, res) => {
  try {
    const { ten_dang_nhap, mat_khau } = req.body || {};

    // 1. Kiểm tra dữ liệu đầu vào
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

    // 2. Kiểm tra JWT_SECRET
    if (!process.env.JWT_SECRET) {
      console.error("Thiếu JWT_SECRET trong file .env");

      return res.status(500).json({
        success: false,
        message: "Máy chủ chưa được cấu hình xác thực.",
      });
    }

    // 3. Tìm nhân viên và vai trò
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

    // 4. Kiểm tra trạng thái tài khoản
    if (nhanVien.trang_thai !== "hoat_dong") {
      return res.status(403).json({
        success: false,
        message: "Tài khoản đã ngừng hoạt động hoặc bị khóa.",
      });
    }

    // 5. Kiểm tra hash mật khẩu
    if (
      typeof nhanVien.mat_khau_hash !== "string" ||
      !nhanVien.mat_khau_hash.trim()
    ) {
      console.error(
        `Tài khoản ${nhanVien.ten_dang_nhap} chưa có hash mật khẩu hợp lệ.`
      );

      return res.status(500).json({
        success: false,
        message: "Tài khoản chưa được cấu hình mật khẩu hợp lệ.",
      });
    }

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

    // 6. Cập nhật thông tin đăng nhập
    await db.execute(
      `UPDATE nhan_vien
       SET so_lan_dang_nhap_sai = 0,
           lan_dang_nhap_cuoi = NOW()
       WHERE id = ?`,
      [nhanVien.id]
    );

    // 7. Tạo token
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
    // Chỉ ghi chi tiết lỗi ở terminal backend
    console.error("Lỗi đăng nhập:", error.message);
    console.error("Mã lỗi MySQL:", error.code || "Không có");
    console.error("Chi tiết SQL:", error.sqlMessage || "Không có");

    return res.status(500).json({
      success: false,
      message: "Đã xảy ra lỗi khi đăng nhập.",
    });
  }
};

module.exports = { login };

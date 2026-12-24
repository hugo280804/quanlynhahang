// ======================================================
// 1. IMPORT THƯ VIỆN
// ======================================================

const jwt = require("jsonwebtoken");

// ======================================================
// 2. MIDDLEWARE XÁC THỰC TÀI KHOẢN KHÁCH HÀNG
// ======================================================

module.exports = function khachHangAuthMiddleware(req, res, next) {
  // ==================================================
  // 2.1. KIỂM TRA CẤU HÌNH JWT SECRET
  // ==================================================

  const secret = process.env.CUSTOMER_JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa cấu hình xác thực khách hàng.",
    });
  }

  // ==================================================
  // 2.2. LẤY TOKEN TỪ HEADER AUTHORIZATION
  // ==================================================

  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");

  // Kiểm tra định dạng Bearer Token.
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập tài khoản khách hàng.",
    });
  }

  try {
    // ==================================================
    // 2.3. XÁC MINH VÀ GIẢI MÃ TOKEN
    // ==================================================

    const payload = jwt.verify(token, secret);

    // ==================================================
    // 2.4. KIỂM TRA LOẠI TÀI KHOẢN VÀ ID KHÁCH HÀNG
    // ==================================================

    if (
      payload.loai_tai_khoan !== "khach_hang" ||
      !Number.isInteger(Number(payload.id))
    ) {
      return res.status(403).json({
        success: false,
        message: "Token không thuộc tài khoản khách hàng.",
      });
    }

    // ==================================================
    // 2.5. LƯU THÔNG TIN KHÁCH HÀNG VÀO REQUEST
    // ==================================================

    req.khachHang = {
      id: Number(payload.id),
      email: payload.email || null,
    };

    // ==================================================
    // 2.6. CHUYỂN SANG MIDDLEWARE HOẶC CONTROLLER TIẾP THEO
    // ==================================================

    next();
  } catch {
    // ==================================================
    // 3. XỬ LÝ LỖI XÁC THỰC TOKEN
    // ==================================================

    return res.status(401).json({
      success: false,
      message: "Phiên đăng nhập hết hạn hoặc không hợp lệ.",
    });
  }
};
const jwt = require("jsonwebtoken");

module.exports = function khachHangAuthMiddleware(req, res, next) {
  const secret = process.env.CUSTOMER_JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa cấu hình xác thực khách hàng.",
    });
  }

  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập tài khoản khách hàng.",
    });
  }

  try {
    const payload = jwt.verify(token, secret);

    if (
      payload.loai_tai_khoan !== "khach_hang" ||
      !Number.isInteger(Number(payload.id))
    ) {
      return res.status(403).json({
        success: false,
        message: "Token không thuộc tài khoản khách hàng.",
      });
    }

    req.khachHang = {
      id: Number(payload.id),
      email: payload.email || null,
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Phiên đăng nhập hết hạn hoặc không hợp lệ.",
    });
  }
};
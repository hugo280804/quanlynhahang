// ======================================================
// 1. IMPORT THƯ VIỆN
// ======================================================

const jwt = require("jsonwebtoken");

// ======================================================
// 2. MIDDLEWARE XÁC THỰC TOKEN
// ======================================================

function authenticateToken(req, res, next) {
  // 2.1. Ghi nhận thông tin yêu cầu xác thực để debug.
  console.log(">>> AUTH:", req.method, req.originalUrl);
  console.log(">>> HEADER:", req.headers.authorization?.slice(0, 40));

  // 2.2. Lấy Bearer Token từ Header Authorization.
  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.trim().split(/\s+/);

  // 2.3. Kiểm tra định dạng Authorization.
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập để tiếp tục.",
    });
  }

  // 2.4. Kiểm tra cấu hình JWT_SECRET.
  if (!process.env.JWT_SECRET) {
    console.error("AUTH ERROR: JWT_SECRET chưa được cấu hình.");

    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa cấu hình xác thực.",
    });
  }

  try {
    // 2.5. Giải mã và xác minh tính hợp lệ của Token.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 2.6. Lưu thông tin người dùng vào Request.
    req.user = decoded;

    // 2.7. Chuyển sang middleware hoặc Controller tiếp theo.
    return next();
  } catch (error) {
    // 2.8. Ghi nhận thông tin lỗi xác thực JWT.
    console.error("JWT VERIFY ERROR:", error.name);
    console.error("JWT VERIFY MESSAGE:", error.message);

    // 2.9. Trả về thông báo tương ứng với loại lỗi.
    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
          : "Token không hợp lệ. Vui lòng đăng nhập lại.",
    });
  }
}

// ======================================================
// 3. MIDDLEWARE PHÂN QUYỀN THEO VAI TRÒ
// ======================================================

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    // 3.1. Kiểm tra thông tin người dùng và vai trò được phép.
    if (
      !req.user ||
      !allowedRoles.includes(req.user.vai_tro)
    ) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền thực hiện chức năng này.",
      });
    }

    // 3.2. Cho phép tiếp tục nếu người dùng có quyền.
    return next();
  };
}

// ======================================================
// 4. EXPORT MIDDLEWARE
// ======================================================

module.exports = {
  authenticateToken,
  authorizeRoles,
};
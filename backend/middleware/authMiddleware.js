
const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
  console.log(">>> AUTH:", req.method, req.originalUrl);
  console.log(">>> HEADER:", req.headers.authorization?.slice(0, 40));
  // ... phần còn lại giữ nguyên
  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.trim().split(/\s+/);

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập để tiếp tục.",
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error("AUTH ERROR: JWT_SECRET chưa được cấu hình.");

    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa cấu hình xác thực.",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    return next();
  } catch (error) {
    console.error("JWT VERIFY ERROR:", error.name);
    console.error("JWT VERIFY MESSAGE:", error.message);

    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
          : "Token không hợp lệ. Vui lòng đăng nhập lại.",
    });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (
      !req.user ||
      !allowedRoles.includes(req.user.vai_tro)
    ) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền thực hiện chức năng này.",
      });
    }

    return next();
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles,
};

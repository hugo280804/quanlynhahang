
const jwt = require("jsonwebtoken");
const chatModel = require("../models/chatModel");

async function chatSocketAuth(socket, next) {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(
        /^Bearer\s+/i,
        ""
      );

    if (!token) {
      return next(new Error("Vui lòng đăng nhập để sử dụng chat."));
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("Máy chủ chưa cấu hình xác thực."));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.nhan_vien_id) {
      return next(new Error("Token không chứa thông tin nhân viên."));
    }

    const nhanVienId = Number(decoded.nhan_vien_id);
    const nhanVien = await chatModel.getNhanVien(nhanVienId);

    if (!nhanVien) {
      return next(new Error("Tài khoản đã ngừng hoạt động."));
    }

    socket.user = {
      nhan_vien_id: nhanVien.id,
      ho_ten: nhanVien.ho_ten,
    };

    return next();
  } catch (error) {
    console.error("CHAT SOCKET AUTH:", error.message);

    return next(
      new Error(
        error.name === "TokenExpiredError"
          ? "Phiên đăng nhập đã hết hạn."
          : "Token không hợp lệ."
      )
    );
  }
}

module.exports = chatSocketAuth;


const chatModel = require("../models/chatModel");
const chatSocketAuth = require("../middleware/chatSocketAuth");

const PHONG_CHAT = "phong-chat-noi-bo";

function setupChatSocket(io) {
  io.use(chatSocketAuth);

  io.on("connection", (socket) => {
    console.log(
      `Nhân viên ${socket.user.ho_ten} đã kết nối chat.`
    );

    socket.join(PHONG_CHAT);

    // Nhận tin nhắn từ nhân viên
    socket.on("chat:send", async (data, callback) => {
      try {
        const nhanVienId = socket.user.nhan_vien_id;

        const tinNhan = await chatModel.guiTinNhan(
          nhanVienId,
          data?.noi_dung
        );

        // Phát tin nhắn cho tất cả người trong phòng
        io.to(PHONG_CHAT).emit("chat:new-message", tinNhan);

        if (typeof callback === "function") {
          callback({
            success: true,
            data: tinNhan,
          });
        }
      } catch (error) {
        console.error("Lỗi Socket gửi chat:", error);

        if (typeof callback === "function") {
          callback({
            success: false,
            message: error.message || "Không thể gửi tin nhắn.",
          });
        }
      }
    });

    socket.on("disconnect", () => {
      console.log(
        `Nhân viên ${socket.user.ho_ten} đã ngắt kết nối chat.`
      );
    });
  });
}

module.exports = setupChatSocket;

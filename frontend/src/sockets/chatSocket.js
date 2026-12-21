
import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Bỏ phần /api để kết nối đến Socket.IO server
const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

let chatSocket = null;

export function ketNoiChat() {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Bạn chưa đăng nhập.");
  }

  // Dùng lại socket hiện có, kể cả khi đang trong quá trình kết nối
    if (chatSocket) return chatSocket;

  chatSocket = io(SOCKET_URL, {
    auth: {
      token,
    },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  return chatSocket;
}

export function ngatKetNoiChat() {
  if (chatSocket) {
    chatSocket.disconnect();
    chatSocket = null;
  }
}

export function layChatSocket() {
  return chatSocket;
}

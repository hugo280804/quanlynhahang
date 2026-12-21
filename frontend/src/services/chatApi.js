
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const chatApi = axios.create({
  baseURL: `${API_URL}/chat`,
  headers: {
    "Content-Type": "application/json",
  },
});

chatApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Lấy lịch sử chat
export const getTinNhan = (params = {}) =>
  chatApi.get("/tin-nhan", { params });

// Gửi tin nhắn qua API nếu cần
export const guiTinNhan = (noiDung) =>
  chatApi.post("/tin-nhan", {
    noi_dung: noiDung,
  });

// Đánh dấu đã đọc
export const danhDauDaDoc = () =>
  chatApi.post("/da-doc");
export const getSoTinNhanChuaDoc = () =>
  chatApi.get("/chua-doc");
export default chatApi;

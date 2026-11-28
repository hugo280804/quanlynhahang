
import axios from "axios";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? SERVER_URL
  : `${SERVER_URL}/api`;

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Tự động gửi token nhân viên
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

const bepApi = {
  // Lấy danh sách món gọi tại bàn
  layDonBep: async () => {
    const response = await api.get("/staff/bep/mon");

    const data = response.data?.data;

    return Array.isArray(data) ? data : [];
  },

  // Cập nhật trạng thái món gọi tại bàn
  capNhatTrangThaiMon: async (id, trang_thai) => {
    if (!id) {
      throw new Error("Không tìm thấy ID chi tiết món ăn.");
    }

    const response = await api.put(
      `/staff/chi-tiet/${id}/trang-thai`,
      { trang_thai }
    );

    return response.data;
  },

  // Lấy danh sách món đặt trước
  layDonDatBanBep: async () => {
    const response = await api.get("/staff/bep/dat-ban-mon");

    const data = response.data?.data;

    return Array.isArray(data) ? data : [];
  },

  // Cập nhật trạng thái món đặt trước
  capNhatTrangThaiMonDatTruoc: async (id, trang_thai) => {
    if (!id) {
      throw new Error("Không tìm thấy ID món đặt trước.");
    }

    const response = await api.put(
      `/staff/dat-ban-chi-tiet/${id}/trang-thai`,
      { trang_thai }
    );

    return response.data;
  },
};

export default bepApi;

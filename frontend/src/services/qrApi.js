
import axios from "axios";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const qrApi = axios.create({
  baseURL: API,
  headers: {
    "Content-Type": "application/json",
  },
});

const qrService = {
  // Lấy thông tin bàn và trạng thái đơn đang mở
  getQrInfo: (token) =>
    qrApi.get(`/qr-ban/${token}`),

  // Lấy thực đơn và combo
  getMenu: (token) =>
    qrApi.get(`/qr-ban/${token}/thuc-don`),

  // Lấy toàn bộ món đã gọi và tổng tiền hóa đơn
  getOrder: (token) =>
    qrApi.get(`/qr-ban/${token}/don-hang`),

  // Gửi món khách chọn đến đơn đang mở
  addItems: (token, data) =>
    qrApi.post(`/qr-ban/${token}/goi-mon`, data),
};

export default qrService;

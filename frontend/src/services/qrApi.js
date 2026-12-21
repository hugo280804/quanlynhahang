
import axios from "axios";

const API = (
  import.meta.env.VITE_API_URL?.trim() ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`
).replace(/\/+$/, "");

console.log("QR API Backend:", API);

const qrApi = axios.create({
  baseURL: API,
  headers: {
    "Content-Type": "application/json",
  },
});

const qrService = {
  // Lấy thông tin bàn
  getQrInfo: (token) =>
    qrApi.get(`/qr-ban/${token}`),

  // Lấy thực đơn và combo
  getMenu: (token) =>
    qrApi.get(`/qr-ban/${token}/thuc-don`),

  // Lấy đơn hàng đang mở
  getOrder: (token) =>
    qrApi.get(`/qr-ban/${token}/don-hang`),

  // Gửi món đến bếp
  addItems: (token, data) =>
    qrApi.post(`/qr-ban/${token}/goi-mon`, data),
};

export default qrService;

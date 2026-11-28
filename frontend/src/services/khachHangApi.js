import axios from "axios";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${API_BASE}/khach-hang`,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token_khach_hang");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const dangKyKhachHang = async (data) =>
  (await api.post("/dang-ky", data)).data;

export const dangNhapKhachHang = async (data) =>
  (await api.post("/dang-nhap", data)).data;

export const layHoSoKhachHang = async () =>
  (await api.get("/ho-so")).data;

export const capNhatHoSoKhachHang = async (data) =>
  (await api.put("/ho-so", data)).data;

export const doiMatKhauKhachHang = async (data) =>
  (await api.put("/doi-mat-khau", data)).data;

export const yeuCauDatLaiMatKhau = async (email) =>
  (await api.post("/quen-mat-khau", { email })).data;

export const xacMinhMaDatLai = async (email, ma_xac_minh) =>
  (await api.post("/xac-minh-ma", { email, ma_xac_minh })).data;

export const datLaiMatKhauKhachHang = async (data) =>
  (await api.post("/dat-lai-mat-khau", data)).data;

export const luuPhienKhachHang = (data) => {
  sessionStorage.setItem("token_khach_hang", data.token);
  sessionStorage.setItem(
    "khach_hang",
    JSON.stringify(data.khach_hang)
  );
};

export const dangXuatKhachHang = () => {
  sessionStorage.removeItem("token_khach_hang");
  sessionStorage.removeItem("khach_hang");
};

export const layThongBaoLoi = (error) =>
  error?.response?.data?.message ||
  "Đã có lỗi xảy ra. Vui lòng thử lại.";

export default api;

import axios from "axios";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

/* ================= Axios dành cho nhân viên ================= */

const api = axios.create({
  baseURL: API,
  headers: {
    "Content-Type": "application/json",
  },
});

/* ================= Tự động gửi token nhân viên ================= */

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");
    const nhanVienId = sessionStorage.getItem("nhan_vien_id");

    config.headers = config.headers || {};

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (nhanVienId) {
      config.headers["x-nhan-vien-id"] = nhanVienId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/* ================= Staff API ================= */

const staffApi = {
  // =========================
  // BÀN ĂN, KHU VỰC, THỰC ĐƠN
  // =========================

  getTables: () =>
    api.get("/staff/ban-an"),

  getAreas: () =>
    api.get("/staff/khu-vuc"),

  getDishes: () =>
    api.get("/staff/mon-an"),

  getCombos: () =>
    api.get("/staff/combo"),

  // =========================
  // ĐƠN GỌI MÓN
  // =========================

  getOrders: () =>
    api.get("/staff/don-hang"),

  getOrder: (id) =>
    api.get(`/staff/don-hang/${id}`),

  createOrder: (data) =>
    api.post("/staff/don-hang", data),

  updateOrderNote: (id, data) =>
    api.put(`/staff/don-goi-mon/${id}/ghi-chu`, data),

  // =========================
  // MÓN GỌI THÊM
  // =========================

  addItem: (id, data) =>
    api.post(`/staff/don-hang/${id}/mon`, data),

  updateItem: (id, data) =>
    api.put(`/staff/chi-tiet/${id}`, data),

  deleteItem: (id) =>
    api.delete(`/staff/chi-tiet/${id}`),

  // =========================
  // COMBO GỌI THÊM
  // =========================

  addCombo: (id, data) =>
    api.post(`/staff/don-hang/${id}/combo`, data),

  // =========================
  // GỬI BẾP
  // =========================

  sendToKitchen: (id) =>
    api.post(`/staff/don-hang/${id}/gui-bep`),

  // =========================
  // CẬP NHẬT TRẠNG THÁI MÓN
  // =========================

  updateKitchenStatus: (id, trang_thai) =>
    api.put(`/staff/chi-tiet/${id}/trang-thai`, {
      trang_thai,
    }),
updateBookingKitchenStatus: (id, trang_thai) =>
  api.put(`/staff/dat-ban-chi-tiet/${id}/trang-thai`, {
    trang_thai,
  }),
  // =========================
  // CHUYỂN BÀN, GỘP BÀN
  // =========================

  transferTable: (id, ban_id_moi) =>
    api.put(`/staff/don-hang/${id}/chuyen-ban`, {
      ban_id_moi,
    }),

  mergeOrders: (don_nguon_id, don_dich_id) =>
    api.post("/staff/don-hang/gop-ban", {
      don_nguon_id,
      don_dich_id,
    }),
// =========================
// HÓA ĐƠN
// =========================

createInvoice: (id, data) =>
  api.post(`/staff/don-hang/${id}/hoa-don`, data),

getPendingInvoices: () =>
  api.get("/thanh-toan/cho-thanh-toan"),

getPaidInvoices: () =>
  api.get("/thanh-toan/lich-su-thanh-toan"),

getInvoiceById: (id) =>
  api.get(`/thanh-toan/${id}`),

pay: (id, data) =>
  api.post(`/thanh-toan/${id}/thanh-toan`, data),
// Kiểm tra khuyến mãi VIP và cập nhật hóa đơn
checkCustomerPromotion: (id, data) =>
  api.post(`/thanh-toan/${id}/kiem-tra-khuyen-mai`, data),
};

export default staffApi;

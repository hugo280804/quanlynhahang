
import axios from "axios";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const staffApi = {
  // =========================
  // BÀN ĂN, KHU VỰC, THỰC ĐƠN
  // =========================
  getTables: () => axios.get(`${API}/staff/ban-an`),

  getAreas: () => axios.get(`${API}/staff/khu-vuc`),

  getDishes: () => axios.get(`${API}/staff/mon-an`),

  getCombos: () => axios.get(`${API}/staff/combo`),

  // =========================
  // ĐƠN GỌI MÓN
  // =========================
  getOrders: () => axios.get(`${API}/staff/don-hang`),

  getOrder: (id) =>
    axios.get(`${API}/staff/don-hang/${id}`),

  // data có thể chứa dat_ban_id
  createOrder: (data) =>
    axios.post(`${API}/staff/don-hang`, data),

  updateOrderNote: (id, data) =>
    axios.put(`${API}/staff/don-goi-mon/${id}/ghi-chu`, data),

  // =========================
  // MÓN GỌI THÊM
  // =========================
  addItem: (id, data) =>
    axios.post(`${API}/staff/don-hang/${id}/mon`, data),

  updateItem: (id, data) =>
    axios.put(`${API}/staff/chi-tiet/${id}`, data),

  deleteItem: (id) =>
    axios.delete(`${API}/staff/chi-tiet/${id}`),

  // =========================
  // COMBO GỌI THÊM
  // =========================
  addCombo: (id, data) =>
    axios.post(`${API}/staff/don-hang/${id}/combo`, data),

  // =========================
  // GỬI BẾP
  // =========================
  sendToKitchen: (id) =>
    axios.post(`${API}/staff/don-hang/${id}/gui-bep`),

  updateKitchenStatus: (id, trang_thai) =>
    axios.put(`${API}/staff/chi-tiet/${id}/trang-thai`, {
      trang_thai,
    }),

  // =========================
  // CHUYỂN BÀN, GỘP BÀN
  // =========================
  transferTable: (id, ban_id_moi) =>
    axios.put(`${API}/staff/don-hang/${id}/chuyen-ban`, {
      ban_id_moi,
    }),

  mergeOrders: (don_nguon_id, don_dich_id) =>
    axios.post(`${API}/staff/don-hang/gop-ban`, {
      don_nguon_id,
      don_dich_id,
    }),

  // =========================
  // HÓA ĐƠN
  // =========================
  createInvoice: (id, data) =>
    axios.post(`${API}/staff/don-hang/${id}/hoa-don`, data),

  getPendingInvoices: () =>
    axios.get(`${API}/staff/hoa-don/cho-thanh-toan`),

  pay: (id, data) =>
    axios.post(`${API}/thanh-toan/${id}/thanh-toan`, data),
};

export default staffApi;

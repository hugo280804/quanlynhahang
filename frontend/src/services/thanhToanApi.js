import api from "./api"; // sửa đường dẫn cho đúng với vị trí file api.js của bạn

const API = "/thanh-toan"; // baseURL đã có sẵn .../api

const thanhToanApi = {
  getPending: () => api.get(`${API}/cho-thanh-toan`),

  getById: (id) => api.get(`${API}/${id}`),

  // Gửi đầy đủ thông tin thanh toán lên backend
  pay: (id, data) =>
    api.post(`${API}/${id}/thanh-toan`, {
      so_tien: Number(data.so_tien),
      phuong_thuc: data.phuong_thuc,
      nguoi_thu_id: data.nguoi_thu_id,
      ma_giao_dich: data.ma_giao_dich || null,
    }),
};

export default thanhToanApi;
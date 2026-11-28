
import axios from "axios";

const API = "http://localhost:5000/api/thanh-toan";

const thanhToanApi = {
  getPending: () => axios.get(`${API}/cho-thanh-toan`),

  getById: (id) => axios.get(`${API}/${id}`),

  // Gửi đầy đủ thông tin thanh toán lên backend
  pay: (id, data) =>
    axios.post(`${API}/${id}/thanh-toan`, {
      so_tien: Number(data.so_tien),
      phuong_thuc: data.phuong_thuc,
      nguoi_thu_id: data.nguoi_thu_id,
      ma_giao_dich: data.ma_giao_dich || null,
    }),
};

export default thanhToanApi;

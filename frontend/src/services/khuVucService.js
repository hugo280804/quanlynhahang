
import axios from "axios";

const API_URL = "http://localhost:5000/api/khu-vuc";

// Lấy danh sách khu vực
export const getKhuVuc = async () => {
  const response = await axios.get(API_URL);
  return response.data.data;
};

// Thêm khu vực
export const createKhuVuc = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

// Cập nhật khu vực
export const updateKhuVuc = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}`, data);
  return response.data;
};

// Xóa khu vực
export const deleteKhuVuc = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`);
  return response.data;
};

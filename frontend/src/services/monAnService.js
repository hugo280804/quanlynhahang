
import axios from "axios";

// Tự động lấy URL theo môi trường Local hoặc Hosting
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/mon-an`;
const CATEGORY_API_URL = `${API_BASE_URL}/danh-muc`;
const UPLOAD_API_URL = `${API_BASE_URL}/upload/mon-an`;

// Lấy danh sách món ăn
export const getMonAn = async () => {
  const response = await axios.get(API_URL);
  return response.data.data;
};

// Thêm món ăn
export const createMonAn = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

// Cập nhật món ăn
export const updateMonAn = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}`, data);
  return response.data;
};

// Xóa món ăn
export const deleteMonAn = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`);
  return response.data;
};

// Lấy danh sách danh mục
export const getDanhMuc = async () => {
  const response = await axios.get(CATEGORY_API_URL);
  return response.data.data;
};

// Tải ảnh món ăn
export const uploadAnhMonAn = async (formData) => {
  const response = await axios.post(UPLOAD_API_URL, formData);
  return response.data;
};

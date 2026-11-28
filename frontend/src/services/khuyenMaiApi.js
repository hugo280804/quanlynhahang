import axios from "axios";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// URL cuối cùng: http://localhost:5000/api/khuyen-mai
const api = axios.create({
  baseURL: `${SERVER_URL.replace(/\/api$/, "")}/api/khuyen-mai`,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

const khuyenMaiApi = {
  getAll: () => api.get("/"),
  getById: (id) => api.get(`/${id}`),
  create: (data) => api.post("/", data),
  update: (id, data) => api.put(`/${id}`, data),
  delete: (id) => api.delete(`/${id}`),
};

export default khuyenMaiApi;

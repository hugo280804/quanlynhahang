
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL.replace(/\/+$/, ""),
  headers: {
    "Content-Type": "application/json",
  },
});

const comboService = {
  getCombos: () => api.get("/combo"),

  getComboById: (id) => api.get(`/combo/${id}`),
};

export default comboService;

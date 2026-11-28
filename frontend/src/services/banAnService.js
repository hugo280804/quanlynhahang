import axios from "axios";

const API_URL = "http://localhost:5000/api/ban-an";

export const getBanAn = async () => {
  const response = await axios.get(API_URL);
  return response.data.data;
};

export const createBanAn = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

export const updateBanAn = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}`, data);
  return response.data;
};

export const deleteBanAn = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`);
  return response.data;
};
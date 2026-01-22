import axios from "axios";

export const API_BASE = "http://127.0.0.1:8000/api";

export const api = axios.create({
  baseURL: API_BASE,
});

// ✅ Always attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

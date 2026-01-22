import { api } from "../api";

export const sendOtp = async (phone, purpose) => {
  const res = await api.post("/auth/send-otp/", {
    phone,
    purpose, // "login" or "signup"
  });
  return res.data;
};

export const verifyOtp = async (phone, otp, purpose) => {
  const res = await api.post("/auth/verify-otp/", {
    phone,
    otp,
    purpose,
  });
  return res.data;
};

export const loginUser = async (phone) => {
  const res = await api.post("/auth/login/", { phone });
  return res.data;
};

export const signupUser = async (payload) => {
  const res = await api.post("/auth/signup/", payload);
  return res.data;
};

import api from "./api";

// ✅ Parent dashboard data
export const getParentDashboard = async () => {
  const res = await api.get("/parent/dashboard/");
  return res.data;
};

// ✅ Child dashboard data
export const getChildDashboard = async () => {
  const res = await api.get("/child/dashboard/");
  return res.data;
};

// ✅ Transactions
export const getTransactions = async () => {
  const res = await api.get("/transactions/");
  return res.data;
};

// ✅ Deposit
export const depositMoney = async (payload) => {
  const res = await api.post("/deposit/", payload);
  return res.data;
};

// ✅ Withdraw
export const withdrawMoney = async (payload) => {
  const res = await api.post("/withdraw/", payload);
  return res.data;
};

// ✅ Scan Pay
export const scanPay = async (payload) => {
  const res = await api.post("/scan-pay/", payload);
  return res.data;
};

// ✅ Mock Create Order
export const mockCreateOrder = async (payload) => {
  const res = await api.post("/mock/create/order/", payload);
  return res.data;
};

// ✅ Mock Verify Payment
export const mockVerifyPayment = async (payload) => {
  const res = await api.post("/mock/verify/payment/", payload);
  return res.data;
};

// ✅ Parent adds money to their wallet
export const parentAddMoney = async (amount) => {
  const res = await api.post("/parent/add-money/", { amount });
  return res.data;
};

// ✅ Parent transfers money to child
export const parentTransferToChild = async (child_id, amount) => {
  const res = await api.post("/parent/transfer/", { child_id, amount });
  return res.data;
};

// ✅ Child requests money from parent
export const childRequestMoney = async (amount, note = "") => {
  const res = await api.post("/child/request-money/", { amount, note });
  return res.data;
};

// ✅ Parent fetches all requests
export const parentGetRequests = async () => {
  const res = await api.get("/parent/requests/");
  return res.data;
};

// ✅ Parent approves request
export const parentApproveRequest = async (request_id) => {
  const res = await api.post(`/parent/requests/${request_id}/approve/`);
  return res.data;
};

// ✅ Parent rejects request
export const parentRejectRequest = async (request_id) => {
  const res = await api.post(`/parent/requests/${request_id}/reject/`);
  return res.data;
};
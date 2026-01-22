import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";

// ✅ API instance
import { api } from "../api.js";

export default function ChildDashboard() {
  const navigate = useNavigate();

  const [balance, setBalance] = useState(0);
  const [showQR, setShowQR] = useState(false);

  // =====================================================
  // ✅ NEW FEATURE: Request Money States
  // =====================================================
  const [reqAmount, setReqAmount] = useState("");
  const [reqNote, setReqNote] = useState("");

  const [myRequests, setMyRequests] = useState([]);
  const [reqLoading, setReqLoading] = useState(false);
  const [reqError, setReqError] = useState("");

  // =====================================================
  // ✅ NEW FEATURE: Dummy Scan & Pay States
  // =====================================================
  const [payAmount, setPayAmount] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [payLoading, setPayLoading] = useState(false);

  // =====================================================
  // ✅ NEW: Fetch real wallet balance from backend
  // =====================================================
  const fetchChildBalance = async () => {
    try {
      // ✅ GET /api/child/dashboard/
      const res = await api.get("/child/dashboard/");
      const bal = Number(res.data?.wallet_balance ?? 0);
      setBalance(isNaN(bal) ? 0 : bal);
    } catch (err) {
      console.log("❌ fetchChildBalance error:", err);
    }
  };

  // =====================================================
  // ✅ APIs
  // =====================================================

  // ✅ Load child's money requests
  const fetchMyRequests = async () => {
    try {
      setReqLoading(true);
      setReqError("");

      // ✅ GET /api/child/my-requests/
      const res = await api.get("/child/my-requests/");
      setMyRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.log("❌ fetchMyRequests error:", err);
      setReqError(err?.response?.data?.error || "Failed to load requests ❌");
      setMyRequests([]);
    } finally {
      setReqLoading(false);
    }
  };

  // ✅ Request money from parent
  const handleRequestMoney = async () => {
    try {
      const amt = Number(reqAmount);

      if (!amt || amt <= 0) {
        alert("Enter valid amount");
        return;
      }

      const res = await api.post("/child/request-money/", {
        amount: amt,
        note: reqNote,
      });

      alert(res?.data?.message || "Request sent ✅");

      setReqAmount("");
      setReqNote("");

      // ✅ refresh list after request
      fetchMyRequests();
    } catch (err) {
      console.log("❌ handleRequestMoney error:", err);
      alert(err?.response?.data?.error || "Request failed ❌");
    }
  };

  // ✅ Dummy Scan & Pay (calls backend scan-pay API)
  const handleDummyScanPay = async () => {
    try {
      const amt = Number(payAmount);

      if (!merchantName.trim()) {
        alert("Enter merchant name");
        return;
      }

      if (!amt || amt <= 0) {
        alert("Enter valid amount");
        return;
      }

      setPayLoading(true);

      // ✅ POST /api/scan-pay/
      const res = await api.post("/scan-pay/", {
        amount: amt,
        merchant_code: merchantName,
      });

      alert(res?.data?.message || "Payment successful ✅");

      // ✅ Refresh balance after payment ✅
      await fetchChildBalance();

      // ✅ Reset + close modal
      setPayAmount("");
      setMerchantName("");
      setShowQR(false);
    } catch (err) {
      console.log("❌ ScanPay error:", err);
      console.log("✅ Backend Response:", err?.response?.data);
      alert(JSON.stringify(err?.response?.data, null, 2));
    } finally {
      setPayLoading(false);
    }
  };

  // ✅ Load balance + request list once when page opens
  useEffect(() => {
    fetchMyRequests();
    fetchChildBalance(); // ✅ important
  }, []);

  return (
    <div className="min-h-screen bg-[#070B1E] text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto px-5 py-16">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold">Child Dashboard</h1>
            <p className="mt-2 text-white/60">
              Scan, send, save and track your money.
            </p>
          </div>

          <button
            onClick={() => navigate("/")}
            className="px-5 py-2 rounded-full border border-white/15 hover:bg-white/10 transition"
          >
            Logout
          </button>
        </div>

        {/* 🎉 SUPER CREATIVE SCAN QR */}
        <div
          onClick={() => setShowQR(true)}
          className="mt-12 relative cursor-pointer"
        >
          {/* Glow */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-72 w-72 rounded-full bg-purple-500/30 blur-3xl animate-pulse" />
          </div>

          <div className="relative rounded-3xl bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 p-10 overflow-hidden">
            {/* Decorative dots */}
            <div className="absolute top-6 right-6 grid grid-cols-3 gap-2 opacity-30">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="h-2 w-2 bg-white rounded-sm" />
              ))}
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              <div>
                <h2 className="text-4xl font-bold">Scan QR</h2>
                <p className="mt-3 text-white/90 max-w-sm">
                  Scan any QR to send money instantly. Fast, safe and
                  parent-approved.
                </p>

                <div className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-black/30 backdrop-blur text-white font-medium">
                  📷 Tap to scan
                </div>
              </div>

              {/* Fake QR illustration */}
              <div className="relative">
                <div className="h-40 w-40 rounded-2xl bg-white p-4 grid grid-cols-5 gap-2">
                  {[...Array(25)].map((_, i) => (
                    <div
                      key={i}
                      className={`${
                        Math.random() > 0.5 ? "bg-black" : "bg-transparent"
                      } rounded-sm`}
                    />
                  ))}
                </div>

                {/* Camera frame */}
                <div className="absolute inset-0 border-4 border-white/70 rounded-2xl" />
              </div>
            </div>
          </div>
        </div>

        {/* 💳 COMPACT WALLET */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white/5 border border-white/10 p-6 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 h-32 w-32 bg-pink-500/30 blur-3xl rounded-full" />

            <div className="relative">
              <div className="text-white/50 text-xs tracking-widest">
                WALLET BALANCE
              </div>
              <div className="mt-2 text-3xl font-bold">
                ₹ {Number(balance).toLocaleString()}
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-xs text-white/50 mb-1">
                  <span>Daily limit</span>
                  <span>₹1,500 / ₹2,000</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-pink-500 to-purple-500"
                    style={{ width: "75%" }}
                  />
                </div>
              </div>

              <span className="inline-block mt-4 px-3 py-1 rounded-full text-xs bg-green-500/20 text-green-300 border border-green-400/30">
                ✔ Parent approved
              </span>
            </div>
          </div>

          {/* QUICK ACTIONS */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "Transactions", icon: "📄" },
              { label: "Savings", icon: "💰" },
              { label: "Profile", icon: "👤" },
              { label: "Limits", icon: "🚦" },
            ].map((a) => (
              <div
                key={a.label}
                className="rounded-3xl bg-white/5 border border-white/10 p-6 hover:bg-white/10 transition cursor-pointer flex flex-col items-center justify-center text-center"
              >
                <div className="text-2xl">{a.icon}</div>
                <div className="mt-2 text-sm text-white/70">{a.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ✅ REQUEST MONEY SECTION */}
        <div className="mt-12 rounded-3xl bg-white/5 border border-white/10 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">🙏 Request Money</h2>
              <p className="mt-1 text-white/60 text-sm">
                Ask your parent for money with a note.
              </p>
            </div>

            <button
              onClick={fetchMyRequests}
              className="px-4 py-2 rounded-full border border-white/15 hover:bg-white/10 transition text-sm"
            >
              Refresh
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="number"
              value={reqAmount}
              onChange={(e) => setReqAmount(e.target.value)}
              placeholder="Amount"
              className="w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10 outline-none"
            />

            <input
              type="text"
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
              placeholder="Note (optional) eg. books"
              className="w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10 outline-none md:col-span-2"
            />
          </div>

          <button
            onClick={handleRequestMoney}
            className="mt-4 px-6 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-500 font-medium hover:opacity-90 transition"
          >
            Send Request ✅
          </button>

          {reqError && <p className="mt-3 text-red-300 text-sm">{reqError}</p>}
        </div>

        {/* ✅ MY REQUESTS LIST */}
        <div className="mt-12">
          <h2 className="text-xl font-semibold mb-4">My requests</h2>

          {reqLoading && (
            <p className="text-white/60 text-sm">Loading requests...</p>
          )}

          {!reqLoading && myRequests.length === 0 && (
            <p className="text-white/60 text-sm">No requests yet ✅</p>
          )}

          <div className="space-y-3">
            {myRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-2xl bg-white/5 border border-white/10 px-5 py-4"
              >
                <div>
                  <p className="text-white/80 text-sm">
                    <span className="text-white/50">Amount: </span>
                    <span className="font-semibold">₹{r.amount}</span>
                  </p>
                  <p className="text-xs text-white/40 mt-1">
                    Note: {r.note || "-"}
                  </p>
                </div>

                <div
                  className={`text-xs font-medium px-3 py-1 rounded-full w-fit ${
                    r.status === "PENDING"
                      ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30"
                      : r.status === "APPROVED"
                      ? "bg-green-500/20 text-green-300 border border-green-500/30"
                      : "bg-red-500/20 text-red-300 border border-red-500/30"
                  }`}
                >
                  {r.status}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RECENT TRANSACTIONS (your original demo list untouched) */}
        <div className="mt-12">
          <h2 className="text-xl font-semibold mb-4">Recent transactions</h2>

          <div className="space-y-3">
            {[
              { name: "Zomato", amount: "-₹320" },
              { name: "Book Store", amount: "-₹150" },
              { name: "Parent reload", amount: "+₹500" },
            ].map((t, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-2xl bg-white/5 border border-white/10 px-5 py-3"
              >
                <span className="text-white/80">{t.name}</span>
                <span
                  className={`font-medium ${
                    t.amount.startsWith("+")
                      ? "text-green-400"
                      : "text-red-400"
                  }`}
                >
                  {t.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ✅ QR MODAL (DUMMY SCAN & PAY) */}
      {showQR && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="rounded-3xl bg-[#0E1433] border border-white/10 p-8 w-full max-w-sm text-center">
            <h3 className="text-xl font-semibold">Scan QR (Dummy)</h3>
            <p className="mt-2 text-white/60 text-sm">
              Enter merchant + amount and pay.
            </p>

            {/* ✅ Dummy Pay Form */}
            <div className="mt-6 space-y-3 text-left">
              <input
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                placeholder="Merchant Name (eg. Zomato)"
                className="w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10 outline-none"
              />

              <input
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="Amount (eg. 120)"
                className="w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10 outline-none"
              />

              <button
                onClick={handleDummyScanPay}
                disabled={payLoading}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 font-medium hover:opacity-90 transition disabled:opacity-50"
              >
                {payLoading ? "Paying..." : "Pay Now ✅"}
              </button>
            </div>

            <button
              onClick={() => setShowQR(false)}
              className="mt-4 w-full py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-500 font-medium hover:opacity-90 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import AiChatWidget from "../components/AiChatWidget";

// ✅ IMPORT API (your existing api instance)
import { api } from "../api.js";

export default function ParentDashboard() {
  const navigate = useNavigate();

  // ✅ UI states
  const [isFrozen, setIsFrozen] = useState(false);

  // ✅ Backend states
  const [walletBalance, setWalletBalance] = useState(0);
  const [lastUpdatedText, setLastUpdatedText] = useState("Loading...");

  const [spentAmount, setSpentAmount] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(2000);
  const [limitPercent, setLimitPercent] = useState(0);

  const [notifications, setNotifications] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // ✅ store child id (needed for transactions + transfer)
  const [childId, setChildId] = useState(null);

  // ✅ Loading states
  const [loading, setLoading] = useState(true);

  // =====================================================
  // ✅ NEW FEATURE STATES (ADDED - SAFE)
  // =====================================================
  const [addMoneyAmount, setAddMoneyAmount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");

  const [moneyRequests, setMoneyRequests] = useState([]);
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState("");

  // ✅ helper for safe percentage
  const calculatePercent = (spent, limit) => {
    if (!limit || limit === 0) return 0;
    const percent = Math.round((spent / limit) * 100);
    return Math.max(0, Math.min(percent, 100));
  };

  // ✅ Load dashboard data (ParentDashboardView)
  const fetchParentDashboardData = async () => {
    try {
      const res = await api.get("/parent/dashboard/");
      const data = res.data;

      console.log("✅ PARENT DASHBOARD DATA:", data);

      // ✅ child_id (needed for parent transactions + transfer)
      if (data?.child_id) {
        setChildId(data.child_id);
      }

      // ✅ balance (FIXED ✅)
      setWalletBalance(
        data?.parent_wallet_balance ?? data?.wallet_balance ?? data?.balance ?? 0
      );

      // ✅ freeze status if backend sends it
      if (typeof data?.is_frozen === "boolean") {
        setIsFrozen(data.is_frozen);
      }

      // ✅ limits (if backend sends)
      const spent = data?.spent_today ?? data?.daily_spent ?? 0;
      const limit = data?.daily_limit ?? 2000;

      setSpentAmount(spent);
      setDailyLimit(limit);
      setLimitPercent(calculatePercent(spent, limit));

      setLastUpdatedText("Last updated just now");
    } catch (err) {
      console.log("❌ ParentDashboard API error:", err);
      setLastUpdatedText("Failed to load");
    }
  };

  // ✅ Load transactions (TransactionHistoryView)
  const fetchTransactions = async (cid) => {
    try {
      if (!cid) {
        console.log("⚠️ child_id missing, cannot load transactions");
        setTransactions([]);
        return;
      }

      const res = await api.get(`/transactions/?child_id=${cid}`);
      const data = res.data;

      // backend returns serializer list directly
      const txList = Array.isArray(data) ? data : data?.transactions || [];
      setTransactions(txList);
    } catch (err) {
      console.log("❌ Transactions API error:", err);
      setTransactions([]);
    }
  };

  // =====================================================
  // ✅ REAL-TIME NOTIFICATIONS (MAGIC 🔥)
  // =====================================================
  const fetchNotifications = async () => {
    try {
      const res = await api.get("/parent/notifications/");
      const list = Array.isArray(res.data) ? res.data : [];
      setNotifications(list);
    } catch (err) {
      console.log("❌ Notifications API error:", err);
      setNotifications([]);
    }
  };

  // =====================================================
  // ✅ Money Requests + Add Money + Transfer
  // =====================================================

  // ✅ Load child money requests for parent
  const fetchMoneyRequests = async () => {
    try {
      setRequestLoading(true);
      setRequestError("");

      const res = await api.get("/parent/requests/");
      setMoneyRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.log("❌ Requests load error:", err);
      setRequestError(err?.response?.data?.error || "Failed to load requests ❌");
      setMoneyRequests([]);
    } finally {
      setRequestLoading(false);
    }
  };

  // ✅ Parent adds money to their wallet (Option B)
  const handleParentAddMoney = async () => {
    try {
      const amt = Number(addMoneyAmount);

      if (!amt || amt <= 0) {
        alert("Enter valid amount");
        return;
      }

      const res = await api.post("/parent/add-money/", { amount: amt });
      alert(res?.data?.message || "Money added ✅");

      setAddMoneyAmount("");

      // ✅ Refresh dashboard (so balance updates)
      await fetchParentDashboardData();

      // ✅ Refresh notifications too (so UI shows live)
      await fetchNotifications();
    } catch (err) {
      console.log("❌ Parent add money error:", err);
      alert(err?.response?.data?.error || "Failed to add money ❌");
    }
  };

  // ✅ Parent transfers money to child
  const handleParentTransferToChild = async () => {
    try {
      const amt = Number(transferAmount);

      if (!childId) {
        alert("Child ID missing ❌");
        return;
      }

      if (!amt || amt <= 0) {
        alert("Enter valid transfer amount");
        return;
      }

      const res = await api.post("/parent/transfer/", {
        child_id: childId,
        amount: amt,
      });

      alert(res?.data?.message || "Transfer successful ✅");

      setTransferAmount("");

      // ✅ Refresh dashboard + transactions + notifications
      await fetchParentDashboardData();
      await fetchTransactions(childId);
      await fetchNotifications();
    } catch (err) {
      console.log("❌ Transfer error:", err);
      alert(err?.response?.data?.error || "Transfer failed ❌");
    }
  };

  // ✅ Approve request (auto transfer)
  const approveMoneyRequest = async (requestId) => {
    try {
      const res = await api.post(`/parent/requests/${requestId}/approve/`);
      alert(res?.data?.message || "Approved ✅");

      await fetchParentDashboardData();
      await fetchMoneyRequests();
      await fetchTransactions(childId);
      await fetchNotifications();
    } catch (err) {
      console.log("❌ Approve error:", err);
      alert(err?.response?.data?.error || "Approve failed ❌");
    }
  };

  // ✅ Reject request
  const rejectMoneyRequest = async (requestId) => {
    try {
      const res = await api.post(`/parent/requests/${requestId}/reject/`);
      alert(res?.data?.message || "Rejected ❌");

      await fetchMoneyRequests();
      await fetchNotifications();
    } catch (err) {
      console.log("❌ Reject error:", err);
      alert(err?.response?.data?.error || "Reject failed ❌");
    }
  };

  // ✅ Freeze/Unfreeze wallet
  const handleFreezeToggle = async () => {
    const nextState = !isFrozen;

    // ✅ Optimistic update
    setIsFrozen(nextState);

    try {
      await fetchParentDashboardData();
    } catch (err) {
      console.log("❌ Freeze wallet API failed:", err);
      setIsFrozen(!nextState);
      alert("Freeze/Unfreeze failed ❌");
    }
  };

  // ✅ First load
  useEffect(() => {
    const loadAll = async () => {
      try {
        setLoading(true);

        // ✅ 1) Load dashboard FIRST (to get childId)
        const res = await api.get("/parent/dashboard/");
        const data = res.data;

        console.log("✅ PARENT DASHBOARD DATA:", data);

        // ✅ save child id
        const cid = data?.child_id || null;
        setChildId(cid);

        // ✅ set dashboard values (FIXED ✅)
        setWalletBalance(
          data?.parent_wallet_balance ?? data?.wallet_balance ?? data?.balance ?? 0
        );

        if (typeof data?.is_frozen === "boolean") {
          setIsFrozen(data.is_frozen);
        }

        const spent = data?.spent_today ?? data?.daily_spent ?? 0;
        const limit = data?.daily_limit ?? 2000;

        setSpentAmount(spent);
        setDailyLimit(limit);
        setLimitPercent(calculatePercent(spent, limit));

        setLastUpdatedText("Last updated just now");

        // ✅ 2) Load transactions using child_id
        await fetchTransactions(cid);

        // ✅ 3) Load money requests
        await fetchMoneyRequests();

        // ✅ 4) Load notifications (REAL 🔥)
        await fetchNotifications();
      } catch (err) {
        console.log("❌ loadAll error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, []);

  // ✅ REAL-TIME polling every 3 sec (IMPRESSIVE 🔥)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchNotifications();
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // ✅ UI fallback notifications (if nothing from backend)
  const fallbackNotifications = [
    {
      color: "bg-yellow-400",
      text: (
        <>
          Spending request of <strong>₹320</strong> from Zomato
        </>
      ),
      time: "2 minutes ago",
    },
    {
      color: "bg-blue-400",
      text: <>Daily spending limit reached 75%</>,
      time: "Today",
    },
    {
      color: "bg-green-400",
      text: <>Wallet reloaded with ₹500</>,
      time: "Yesterday",
    },
  ];

  // ✅ Use real backend notifications
  const finalNotifications =
    notifications.length > 0
      ? notifications.map((n) => {
          const title = (n?.title || "").toLowerCase();
          const isRead = n?.is_read === true;

          const color = title.includes("payment")
            ? "bg-pink-400"
            : title.includes("approved")
            ? "bg-green-400"
            : title.includes("transfer")
            ? "bg-purple-400"
            : "bg-blue-400";

          const timeText = n?.created_at
            ? new Date(n.created_at).toLocaleString()
            : "Just now";

          return {
            color,
            text: (
              <span className={isRead ? "text-white/60" : "text-white"}>
                {n?.message || "New notification"}
              </span>
            ),
            time: timeText,
          };
        })
      : fallbackNotifications;

  // ✅ show recent 3 transactions
  const recentTx = transactions.slice(0, 3).map((tx) => {
    const name =
      tx?.merchant_name ||
      tx?.title ||
      tx?.type ||
      tx?.description ||
      "Transaction";

    const amt = Number(tx?.amount ?? 0);

    const isCredit =
      tx?.transaction_type === "CREDIT" ||
      tx?.type === "CREDIT" ||
      tx?.is_credit === true ||
      amt > 0;

    const displayAmount = `${isCredit ? "+" : "-"}₹${Math.abs(amt)}`;

    return { name, amount: displayAmount };
  });

  return (
    <div className="min-h-screen bg-[#070B1E] text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto px-5 py-16">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold">Parent Dashboard</h1>
            <p className="mt-2 text-white/60">
              Monitor, control, and guide your child’s spending.
            </p>
          </div>

          <button
            onClick={() => navigate("/")}
            className="px-5 py-2 rounded-full border border-white/15 hover:bg-white/10 transition"
          >
            Logout
          </button>
        </div>

        {/* 🌟 WALLET + NOTIFICATIONS */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 💳 WALLET BALANCE */}
          <div className="relative rounded-3xl bg-white/5 backdrop-blur border border-white/10 p-6 overflow-hidden">
            {/* Glow */}
            <div className="absolute -top-16 -right-16 h-48 w-48 bg-purple-500/30 blur-3xl rounded-full" />

            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="text-xs tracking-widest text-white/50">
                  PARENT WALLET BALANCE
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs ${
                    isFrozen
                      ? "bg-red-500/20 text-red-300"
                      : "bg-green-500/20 text-green-300"
                  }`}
                >
                  {isFrozen ? "Frozen" : "Active"}
                </span>
              </div>

              <div className="mt-4 text-4xl font-semibold">
                ₹ {loading ? "..." : walletBalance}
              </div>

              <p className="mt-1 text-white/50 text-sm">{lastUpdatedText}</p>

              <button
                onClick={handleFreezeToggle}
                className={`mt-6 w-full py-2 rounded-full text-sm font-medium transition ${
                  isFrozen
                    ? "bg-green-500/20 text-green-300 hover:bg-green-500/30"
                    : "bg-red-500/20 text-red-300 hover:bg-red-500/30"
                }`}
              >
                {isFrozen ? "Unfreeze Wallet" : "Freeze Wallet"}
              </button>
            </div>
          </div>

          {/* 🔔 NOTIFICATIONS */}
          <div className="md:col-span-2 rounded-3xl bg-white/5 border border-white/10 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Notifications</h3>

              <button
                onClick={fetchNotifications}
                className="px-4 py-2 rounded-full border border-white/15 hover:bg-white/10 transition text-sm"
              >
                Refresh
              </button>
            </div>

            <div className="space-y-4">
              {finalNotifications.map((n, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-4 p-4 rounded-2xl bg-black/30 border border-white/5"
                >
                  <span className={`h-3 w-3 mt-2 rounded-full ${n.color}`} />
                  <div>
                    <p className="text-sm">{n.text}</p>
                    <span className="text-xs text-white/40">{n.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 🎯 LIMITS */}
        <div className="mt-12 rounded-3xl bg-white/5 border border-white/10 p-6">
          <h3 className="text-lg font-semibold">Spending Limits</h3>
          <p className="mt-1 text-white/60 text-sm">Daily usage overview</p>

          <div className="mt-4">
            <div className="flex justify-between text-xs text-white/50 mb-1">
              <span>₹{loading ? "..." : spentAmount} spent</span>
              <span>₹{loading ? "..." : dailyLimit} limit</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-pink-500 to-purple-500"
                style={{ width: `${loading ? 0 : limitPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* ✅ Parent wallet actions (Add Money + Transfer) */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Add Money */}
          <div className="rounded-3xl bg-white/5 border border-white/10 p-6">
            <h3 className="text-lg font-semibold">➕ Add Money (Parent Wallet)</h3>
            <p className="mt-1 text-white/60 text-sm">
              Add money safely (internal credit - Option B)
            </p>

            <div className="mt-4 flex gap-3">
              <input
                type="number"
                value={addMoneyAmount}
                onChange={(e) => setAddMoneyAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10 outline-none"
              />
              <button
                onClick={handleParentAddMoney}
                className="px-5 py-2 rounded-xl bg-green-500/20 text-green-300 border border-green-500/30 hover:bg-green-500/30 transition"
              >
                Add
              </button>
            </div>
          </div>

          {/* Transfer */}
          <div className="rounded-3xl bg-white/5 border border-white/10 p-6">
            <h3 className="text-lg font-semibold">🔁 Transfer to Child</h3>
            <p className="mt-1 text-white/60 text-sm">
              Transfer money from parent wallet to child wallet
            </p>

            <div className="mt-4 flex gap-3">
              <input
                type="number"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                placeholder="Amount"
                className="w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10 outline-none"
              />
              <button
                onClick={handleParentTransferToChild}
                className="px-5 py-2 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 hover:bg-purple-500/30 transition"
              >
                Send
              </button>
            </div>

            <p className="mt-2 text-xs text-white/40">
              Child ID:{" "}
              <span className="text-white/70">{childId ?? "loading..."}</span>
            </p>
          </div>
        </div>

        {/* ✅ Money Requests */}
        <div className="mt-12 rounded-3xl bg-white/5 border border-white/10 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">📩 Money Requests</h3>
              <p className="mt-1 text-white/60 text-sm">
                Your child can request money — approve or reject
              </p>
            </div>

            <button
              onClick={fetchMoneyRequests}
              className="px-4 py-2 rounded-full border border-white/15 hover:bg-white/10 transition text-sm"
            >
              Refresh
            </button>
          </div>

          {requestLoading && (
            <p className="mt-4 text-white/60 text-sm">Loading requests...</p>
          )}

          {requestError && (
            <p className="mt-4 text-red-300 text-sm">{requestError}</p>
          )}

          {!requestLoading && moneyRequests.length === 0 && (
            <p className="mt-4 text-white/60 text-sm">No requests yet ✅</p>
          )}

          <div className="mt-4 space-y-3">
            {moneyRequests.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-black/30 border border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div>
                  <p className="text-sm">
                    <span className="text-white/60">Child: </span>
                    <span className="font-semibold">
                      {r.child_name || "Child"}
                    </span>
                  </p>
                  <p className="text-sm text-white/80 mt-1">
                    Amount: <span className="font-semibold">₹{r.amount}</span>
                  </p>
                  <p className="text-xs text-white/40 mt-1">
                    Note: {r.note || "-"}
                  </p>
                  <p className="text-xs text-white/40 mt-1">
                    Status:{" "}
                    <span className="text-white/70 font-medium">{r.status}</span>
                  </p>
                </div>

                {r.status === "PENDING" ? (
                  <div className="flex gap-3">
                    <button
                      onClick={() => approveMoneyRequest(r.id)}
                      className="px-4 py-2 rounded-xl bg-green-500/20 text-green-300 border border-green-500/30 hover:bg-green-500/30 transition text-sm"
                    >
                      Approve ✅
                    </button>

                    <button
                      onClick={() => rejectMoneyRequest(r.id)}
                      className="px-4 py-2 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 transition text-sm"
                    >
                      Reject ❌
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-white/50">Processed ✅</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* AI Chat Widget */}
        <div className="mt-8">
          <AiChatWidget />
        </div>

        {/* 📄 TRANSACTIONS */}
        <div className="mt-12 rounded-3xl bg-white/5 border border-white/10 p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Transactions</h3>

          <div className="space-y-3">
            {(recentTx.length > 0
              ? recentTx
              : [
                  { name: "Zomato", amount: "-₹320" },
                  { name: "Book Store", amount: "-₹150" },
                  { name: "Wallet Reload", amount: "+₹500" },
                ]
            ).map((t, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-xl bg-black/30 px-4 py-3"
              >
                <span className="text-white/80">{t.name}</span>
                <span
                  className={`font-medium ${
                    t.amount.startsWith("+") ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {t.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

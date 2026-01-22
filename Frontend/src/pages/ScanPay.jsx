import { useState } from "react";
import { mockCreateOrder, mockVerifyPayment, scanPay } from "../services/walletService";
import { useNavigate } from "react-router-dom";

export default function ScanPay() {
  const navigate = useNavigate();

  const [merchantId, setMerchantId] = useState("ZOMATO001");
  const [amount, setAmount] = useState(50);
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    try {
      setLoading(true);

      // ✅ Step 1: Create Order
      const orderRes = await mockCreateOrder({
        merchant_id: merchantId,
        amount: Number(amount),
      });

      // ✅ Step 2: Verify Payment
      const verifyRes = await mockVerifyPayment({
        order_id: orderRes.order_id,
      });

      if (verifyRes.status !== "success") {
        alert("Payment Failed ❌");
        return;
      }

      // ✅ Step 3: Save Scan Pay Transaction
      const scanPayRes = await scanPay({
        merchant_id: merchantId,
        amount: Number(amount),
        order_id: orderRes.order_id,
        payment_id: verifyRes.payment_id,
      });

      alert("Payment Success ✅");
      navigate("/child-dashboard"); // return to dashboard
    } catch (err) {
      console.log("ScanPay error:", err);
      alert("Something went wrong ❌");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 text-white">
      <h1 className="text-2xl font-bold mb-4">Scan & Pay (Dummy)</h1>

      <div className="space-y-3 max-w-sm">
        <label className="block">
          Merchant:
          <select
            value={merchantId}
            onChange={(e) => setMerchantId(e.target.value)}
            className="w-full mt-1 p-2 text-black rounded"
          >
            <option value="ZOMATO001">Zomato</option>
            <option value="BOOK001">Book Store</option>
            <option value="CAFE001">Cafe</option>
          </select>
        </label>

        <label className="block">
          Amount:
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full mt-1 p-2 text-black rounded"
          />
        </label>

        <button
          disabled={loading}
          onClick={handlePay}
          className="w-full bg-gradient-to-r from-pink-500 to-purple-500 py-2 rounded-lg"
        >
          {loading ? "Processing..." : "Pay Now"}
        </button>
      </div>
    </div>
  );
}

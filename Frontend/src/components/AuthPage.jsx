import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8000/api"; // ✅ change if needed

export default function AuthPage() {
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const sendOtp = async () => {
    setError("");
    setMsg("");

    if (phone.length !== 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }

    try {
      setLoading(true);

      await axios.post(`${API_BASE}/auth/send-otp/`, {
        phone,
        purpose: "login",
      });

      setOtpSent(true);
      setOtpVerified(false);
      setMsg("OTP sent ✅ (check backend terminal for now)");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    setError("");
    setMsg("");

    if (otp.length !== 6) {
      setError("OTP must be 6 digits");
      return;
    }

    try {
      setLoading(true);

      await axios.post(`${API_BASE}/auth/verify-otp/`, {
        phone,
        otp,
        purpose: "login",
      });

      setOtpVerified(true);
      setMsg("OTP verified ✅ Now you can login");
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const login = async () => {
    setError("");
    setMsg("");

    if (!otpVerified) {
      setError("Please verify OTP first");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(`${API_BASE}/auth/login/`, { phone });
      const data = res.data;

      // ✅ store token + role
      localStorage.setItem("access", data.tokens.access);
      localStorage.setItem("refresh", data.tokens.refresh);
      localStorage.setItem("access_token", data.tokens.access);
      localStorage.setItem("role", data.role);
    

      setMsg("Login successful ✅ Redirecting...");

      // ✅ Redirect based on backend
      if (data.redirect_to) {
        navigate(data.redirect_to);
      } else {
        // fallback
        if (data.role === "PARENT") navigate("/parent-dashboard");
        else navigate("/child-dashboard");
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B1E] text-white relative overflow-hidden">
      {/* Background blur shapes */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -left-36 -top-36 h-96 w-96 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="absolute right-20 top-10 h-72 w-72 rounded-full bg-blue-600/15 blur-3xl" />
        <div className="absolute right-[-140px] bottom-[-140px] h-[460px] w-[460px] rounded-full bg-blue-700/20 blur-3xl" />
      </div>

      {/* Top back bar */}
      <div className="relative z-10 bg-black/30 border-b border-white/10 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center gap-4">
          <Link to="/" className="text-white/80 hover:text-white text-2xl">
            ←
          </Link>
          <span className="text-white/70 font-medium">login</span>
        </div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-5 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 rounded-3xl overflow-hidden border border-white/10 bg-white/5 shadow-2xl">
          {/* Left */}
          <div className="p-10 bg-white/3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500" />
              <span className="text-xl font-semibold tracking-wide">
                BuddyPay
              </span>
            </div>

            <h2 className="mt-10 text-4xl font-bold leading-tight">
              Pay like a{" "}
              <span className="bg-gradient-to-r from-pink-500 to-purple-400 bg-clip-text text-transparent">
                pro
              </span>
              <br />
              even before 18.
            </h2>

            <p className="mt-4 text-white/60 max-w-md leading-relaxed">
              A smart payment wallet built for teens. Spend online & offline
              with parent-approved limits and live tracking.
            </p>
          </div>

          {/* Right */}
          <div className="p-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white/70 text-sm">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              Real-money payments, teen-first safety.
            </div>

            {/* Login tab */}
            <div className="mt-6 bg-black/20 border border-white/10 rounded-full p-1 w-full max-w-sm">
              <div className="px-5 py-2 rounded-full text-sm text-center bg-gradient-to-r from-pink-500 to-purple-500 text-white">
                Log in
              </div>
            </div>

            <h3 className="mt-8 text-3xl font-semibold">Welcome back</h3>

            <p className="mt-2 text-white/60 max-w-md">
              Log in with your phone. We'll send a one-time code (OTP) to verify
              it's you.
            </p>

            {/* Messages */}
            {msg && (
              <div className="mt-5 max-w-md p-3 rounded-2xl bg-green-500/15 border border-green-500/30 text-green-200 text-sm">
                {msg}
              </div>
            )}

            {error && (
              <div className="mt-5 max-w-md p-3 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-200 text-sm">
                {error}
              </div>
            )}

            {/* OTP form */}
            <div className="mt-8 space-y-4 max-w-md">
              {/* Phone */}
              <div>
                <label className="text-white/70 text-sm">Phone number</label>
                <input
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="10-digit mobile number"
                  className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
                />
                <p className="mt-2 text-xs text-white/40">
                  Use the same number for verification.
                </p>
              </div>

              {/* Send OTP */}
              <button
                onClick={sendOtp}
                disabled={loading}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-blue-500 font-medium hover:opacity-90 transition disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send OTP"}
              </button>

              {/* OTP input only after send */}
              {otpSent && (
                <>
                  <div>
                    <label className="text-white/70 text-sm">Enter OTP</label>
                    <input
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="6-digit OTP"
                      className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition text-center tracking-widest text-lg"
                    />
                  </div>

                  <button
                    onClick={verifyOtp}
                    disabled={loading}
                    className="w-full py-3 rounded-2xl border border-white/15 text-white/90 hover:bg-white/10 transition disabled:opacity-60"
                  >
                    {loading ? "Verifying..." : "Verify OTP"}
                  </button>

                  <button
                    onClick={login}
                    disabled={loading || !otpVerified}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-500 font-medium hover:opacity-90 transition disabled:opacity-60"
                  >
                    {loading ? "Logging in..." : "Login"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

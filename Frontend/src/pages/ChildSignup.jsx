import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ChildSignup() {
  const navigate = useNavigate();

  const [teenName, setTeenName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [parentPhone, setParentPhone] = useState("");

  const [aadhaar, setAadhaar] = useState("");
  const [consent, setConsent] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const verifyAadhaar = async () => {
    if (aadhaar.length !== 12) {
      setError("Enter a valid 12-digit Aadhaar number");
      return false;
    }

    try {
      await axios.post(`${API_BASE}/kyc/verify-aadhaar/`, { aadhaar });
      return true;
    } catch (err) {
      setError(err?.response?.data?.message || "Aadhaar verification failed");
      return false;
    }
  };

  const sendOtp = async () => {
    setError("");
    setMsg("");

    if (!teenName.trim()) return setError("Your name is required");
    if (phone.length !== 10) return setError("Enter valid 10-digit phone number");
    if (!age) return setError("Select age");
    if (parentPhone.length !== 10) return setError("Enter valid parent phone number");
    if (!consent) return setError("Please accept Aadhaar consent");

    const aadhaarOk = await verifyAadhaar();
    if (!aadhaarOk) return;

    try {
      setLoading(true);

      await axios.post(`${API_BASE}/auth/send-otp/`, {
        phone,
        purpose: "signup",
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

    if (otp.length !== 6) return setError("OTP must be 6 digits");

    try {
      setLoading(true);

      await axios.post(`${API_BASE}/auth/verify-otp/`, {
        phone,
        otp,
        purpose: "signup",
      });

      setOtpVerified(true);
      setMsg("OTP verified ✅ Now you can create your account");
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const signupChild = async () => {
    setError("");
    setMsg("");

    if (!otpVerified) return setError("Please verify OTP first");

    try {
      setLoading(true);

      // ✅ Must match how parent username is created in ParentSignup
      const parent_username = `parent_${parentPhone}`;

      // ✅ child username (simple unique)
      const username = `child_${phone}`;

      const res = await axios.post(`${API_BASE}/auth/signup/`, {
        role: "CHILD",
        username,
        phone,
        aadhaar,
        parent_username,
      });

      const data = res.data;

      localStorage.setItem("access", data.tokens.access);
      localStorage.setItem("refresh", data.tokens.refresh);
      localStorage.setItem("role", data.role);

      setMsg("Signup successful ✅ Redirecting...");

      navigate(data.redirect_to || "/child-dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || "Child signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B1E] text-white flex items-center justify-center px-5">
      <div className="w-full max-w-md rounded-3xl bg-white/5 border border-white/10 p-8 shadow-2xl">
        {/* Header */}
        <div className="mb-6">
          <Link to="/signup-role" className="text-white/60 hover:text-white">
            ← Back
          </Link>
          <h2 className="mt-4 text-3xl font-semibold">Teen signup</h2>
          <p className="mt-2 text-white/60">
            Create your BuddyPay account. Your parent will approve and manage it.
          </p>

          {/* Messages */}
          {msg && (
            <div className="mt-4 p-3 rounded-2xl bg-green-500/15 border border-green-500/30 text-green-200 text-sm">
              {msg}
            </div>
          )}
          {error && (
            <div className="mt-4 p-3 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-200 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Form */}
        <div className="space-y-4">
          {/* Teen name */}
          <div>
            <label className="text-sm text-white/70">Your name</label>
            <input
              type="text"
              placeholder="Your full name"
              value={teenName}
              onChange={(e) => setTeenName(e.target.value)}
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="text-sm text-white/70">Your phone number</label>
            <input
              type="tel"
              placeholder="10-digit mobile number"
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            />
          </div>

          {/* Age */}
          <div>
            <label className="text-sm text-white/70">Age</label>
            <select
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            >
              <option value="">Select age</option>
              {[10, 11, 12, 13, 14, 15, 16, 17, 18].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Parent phone */}
          <div>
            <label className="text-sm text-white/70">
              Parent’s phone number
            </label>
            <input
              type="tel"
              placeholder="Parent mobile number"
              value={parentPhone}
              onChange={(e) =>
                setParentPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            />
            <p className="mt-1 text-xs text-white/40">
              Your parent will receive an approval request.
            </p>
          </div>

          {/* Aadhaar */}
          <div>
            <label className="text-sm text-white/70">Aadhaar number</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={12}
              placeholder="12-digit Aadhaar number"
              value={aadhaar}
              onChange={(e) =>
                setAadhaar(e.target.value.replace(/\D/g, "").slice(0, 12))
              }
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            />
            <p className="mt-1 text-xs text-white/40">
              Used only for identity verification.
            </p>
          </div>

          {/* Consent */}
          <div className="flex items-start gap-3 mt-2">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 accent-pink-500"
            />
            <p className="text-xs text-white/60 leading-relaxed">
              I consent to the use of my Aadhaar number for identity verification.
            </p>
          </div>

          {/* CTA */}
          {!otpSent ? (
            <button
              onClick={sendOtp}
              disabled={loading}
              className="w-full mt-6 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-500 font-medium hover:opacity-90 transition disabled:opacity-60"
            >
              {loading ? "Sending..." : "Send OTP & request approval"}
            </button>
          ) : (
            <>
              <div>
                <label className="text-sm text-white/70">Enter OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition text-center tracking-widest text-lg"
                />
              </div>

              {!otpVerified ? (
                <button
                  onClick={verifyOtp}
                  disabled={loading}
                  className="w-full mt-2 py-3 rounded-2xl border border-white/15 hover:bg-white/10 transition disabled:opacity-60"
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>
              ) : (
                <button
                  onClick={signupChild}
                  disabled={loading}
                  className="w-full mt-2 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-blue-500 font-medium hover:opacity-90 transition disabled:opacity-60"
                >
                  {loading ? "Creating..." : "Create Teen Account"}
                </button>
              )}
            </>
          )}

          {/* Footer */}
          <p className="text-center text-white/50 text-sm mt-4">
            You can start using BuddyPay once your parent approves your account.
          </p>
        </div>
      </div>
    </div>
  );
}

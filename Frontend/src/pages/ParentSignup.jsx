import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ParentSignup() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [relationship, setRelationship] = useState("");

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

    if (!fullName.trim()) return setError("Full name is required");
    if (phone.length !== 10) return setError("Enter valid 10-digit phone number");
    if (!relationship) return setError("Select relationship");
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

  const signupParent = async () => {
    setError("");
    setMsg("");

    if (!otpVerified) return setError("Please verify OTP first");

    try {
      setLoading(true);

      // ✅ IMPORTANT:
      // Your backend SignupView expects: username, phone, role, aadhaar
      // We'll generate username from phone or name (simple)
      const username = `parent_${phone}`;

      const res = await axios.post(`${API_BASE}/auth/signup/`, {
        role: "PARENT",
        username,
        phone,
        aadhaar,
      });

      const data = res.data;

      // ✅ save tokens
      localStorage.setItem("access", data.tokens.access);
      localStorage.setItem("refresh", data.tokens.refresh);
      localStorage.setItem("role", data.role);

      setMsg("Signup successful ✅ Redirecting...");

      navigate(data.redirect_to || "/parent-dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || "Signup failed");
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
          <h2 className="mt-4 text-3xl font-semibold">Parent signup</h2>
          <p className="mt-2 text-white/60">
            Create a parent account to manage and approve your child’s payments.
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
          {/* Full name */}
          <div>
            <label className="text-sm text-white/70">Full name</label>
            <input
              type="text"
              placeholder="Parent full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="text-sm text-white/70">Phone number</label>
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

          {/* Email (frontend only for now) */}
          <div>
            <label className="text-sm text-white/70">Email address</label>
            <input
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            />
          </div>

          {/* Relationship */}
          <div>
            <label className="text-sm text-white/70">Relationship</label>
            <select
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="mt-2 w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/10 outline-none focus:border-pink-400/60 transition"
            >
              <option value="">Select relationship</option>
              <option>Father</option>
              <option>Mother</option>
              <option>Guardian</option>
            </select>
          </div>

          {/* Aadhaar number */}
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

          {/* Aadhaar consent */}
          <div className="flex items-start gap-3 mt-2">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 accent-pink-500"
            />
            <p className="text-xs text-white/60 leading-relaxed">
              I consent to the use of my Aadhaar number for identity verification as
              per applicable regulations.
            </p>
          </div>

          {/* OTP section */}
          {!otpSent ? (
            <button
              onClick={sendOtp}
              disabled={loading}
              className="w-full mt-6 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-500 font-medium hover:opacity-90 transition disabled:opacity-60"
            >
              {loading ? "Sending..." : "Send OTP & continue"}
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
                  onClick={signupParent}
                  disabled={loading}
                  className="w-full mt-2 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-blue-500 font-medium hover:opacity-90 transition disabled:opacity-60"
                >
                  {loading ? "Creating..." : "Create Parent Account"}
                </button>
              )}
            </>
          )}

          {/* Footer */}
          <p className="text-center text-white/50 text-sm mt-4">
            This account will be used to approve and monitor your child’s spending.
          </p>
        </div>
      </div>
    </div>
  );
}

// =============================================================
//  frontend/src/Login.jsx
//  Page 1 — user enters email to receive an OTP
//
//  Hooks used:
//    useState      → email value, loading state, alert message
//    useNavigate   → redirect to /verify after successful send
//
//  API:
//    POST /send-otp  { email }
//    Success  → navigate("/verify", { state: { email } })
//    Failure  → show error alert
// =============================================================

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Login.css";

// Backend base URL — Vite proxy handles this in dev (see vite.config.js)
// In production set VITE_API_URL in .env.local
const API = import.meta.env.VITE_API_URL || "";

export default function Login() {
  // ── Local state ────────────────────────────────────────────
  const [email,   setEmail]   = useState("");
  const [loading, setLoading] = useState(false);
  const [alert,   setAlert]   = useState(null); // { type: "success"|"error", text: string }

  const navigate = useNavigate();

  // ── Client-side email validation ───────────────────────────
  function validateEmail(value) {
    if (!value.trim())
      return "Email address is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
      return "Please enter a valid email address.";
    return null; // null → valid
  }

  // ── Handle "Send OTP" submit ───────────────────────────────
  async function handleSend(e) {
    e.preventDefault();
    setAlert(null);

    // Validate before making the network call
    const error = validateEmail(email);
    if (error) return setAlert({ type: "error", text: error });

    setLoading(true);

    try {
      const { data } = await axios.post(`${API}/send-otp`, {
        email: email.trim().toLowerCase(),
      });

      if (data.success) {
        setAlert({ type: "success", text: data.message });
        // Small delay so the user sees the success message before navigating
        setTimeout(() => {
          // Pass email to OTP page via router state
          navigate("/verify", {
            state: { email: email.trim().toLowerCase() },
          });
        }, 700);
      } else {
        setAlert({ type: "error", text: data.message });
      }
    } catch (err) {
      // Use server error message if available, else generic fallback
      const msg =
        err?.response?.data?.message ||
        "Unable to reach the server. Is the backend running?";
      setAlert({ type: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="login-page">
      {/* Background decorations */}
      <div className="bg-orb-1" />
      <div className="bg-orb-2" />
      <div className="bg-grid"  />

      <div className="login-card">

        {/* Brand */}
        <div className="brand">
          <div className="brand-icon">🔐</div>
          <span className="brand-name">Verify</span>
        </div>

        {/* Step 1 of 2 progress */}
        <div className="progress">
          <div className="progress-bar active" />
          <div className="progress-bar" />
        </div>

        <h1 className="card-title">Sign in with email</h1>
        <p className="card-sub">
          Enter your email address and we'll send you a one-time
          verification code.
        </p>

        {/* Form */}
        <form onSubmit={handleSend} noValidate>
          <label className="field-label" htmlFor="email-input">
            Email Address
          </label>

          <input
            id="email-input"
            className="field-input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (alert) setAlert(null); // clear alert on edit
            }}
            disabled={loading}
            autoFocus
            autoComplete="email"
          />

          <button
            type="submit"
            className={`btn-primary${loading ? " loading" : ""}`}
            disabled={loading}
          >
            {loading ? (
              <span className="btn-inner">
                <span className="spinner" />
                Sending OTP…
              </span>
            ) : (
              "Send OTP →"
            )}
          </button>
        </form>

        {/* Alert message */}
        {alert && (
          <div key={alert.text} className={`alert ${alert.type}`}>
            <span className="alert-icon">
              {alert.type === "success" ? "✓" : "✕"}
            </span>
            {alert.text}
          </div>
        )}

      </div>
    </div>
  );
}

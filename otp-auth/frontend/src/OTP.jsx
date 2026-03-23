// =============================================================
//  frontend/src/OTP.jsx
//  Page 2 — user enters the 6-digit OTP from their inbox
//
//  Hooks used:
//    useState      → digits array, loading, alert, verified, shake, timer
//    useEffect     → auto-focus first box on mount + countdown timer
//    useRef        → ref array for each digit <input> (focus control)
//    useNavigate   → "Back to Login" redirect
//    useLocation   → reads email passed from Login via router state
//
//  API:
//    POST /verify-otp  { email, otp }
//    Success → setVerified(true), show success screen
//    Failure → show error alert + shake animation + clear boxes
// =============================================================

import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation }    from "react-router-dom";
import axios from "axios";
import "./OTP.css";

const API      = import.meta.env.VITE_API_URL || "";
const OTP_LEN  = 6;
const OTP_SECS = 5 * 60; // 5 minutes

export default function OTP() {
  // ── Read email passed from Login page via router state ──────
  const location = useLocation();
  const navigate = useNavigate();
  const email    = location.state?.email;

  // ── Component state ─────────────────────────────────────────
  const [digits,    setDigits]    = useState(Array(OTP_LEN).fill(""));
  const [loading,   setLoading]   = useState(false);
  const [alert,     setAlert]     = useState(null); // { type, text }
  const [verified,  setVerified]  = useState(false);
  const [shake,     setShake]     = useState(false);
  const [secs,      setSecs]      = useState(OTP_SECS);
  const [resending, setResending] = useState(false);

  // One ref per digit input — used to move focus programmatically
  const boxRefs = useRef([]);

  // ── Guard: redirect to login if no email in router state ────
  useEffect(() => {
    if (!email) navigate("/", { replace: true });
  }, [email, navigate]);

  // ── Auto-focus the first digit box on mount ─────────────────
  useEffect(() => {
    boxRefs.current[0]?.focus();
  }, []);

  // ── 5-minute countdown timer ─────────────────────────────────
  useEffect(() => {
    if (verified) return; // stop ticking after success
    const id = setInterval(
      () => setSecs((s) => (s > 0 ? s - 1 : 0)),
      1000
    );
    return () => clearInterval(id);
  }, [verified]);

  // Format as MM:SS
  const timerMM = String(Math.floor(secs / 60)).padStart(2, "0");
  const timerSS = String(secs % 60).padStart(2, "0");

  // ── Handle single-digit input change ────────────────────────
  function handleChange(index, rawValue) {
    // Accept only one numeric character
    const digit = rawValue.replace(/\D/g, "").slice(-1);

    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    if (alert) setAlert(null);

    // Auto-advance focus to the next empty box
    if (digit && index < OTP_LEN - 1) {
      boxRefs.current[index + 1]?.focus();
    }
  }

  // ── Handle backspace — step focus backwards ─────────────────
  function handleKeyDown(index, e) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = "";
      setDigits(next);
      boxRefs.current[index - 1]?.focus();
    }
  }

  // ── Handle paste — fill all 6 boxes at once ─────────────────
  function handlePaste(e) {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LEN);

    if (pasted.length === OTP_LEN) {
      setDigits(pasted.split(""));
      boxRefs.current[OTP_LEN - 1]?.focus();
      e.preventDefault();
    }
  }

  // ── Shake animation helper on wrong OTP ─────────────────────
  function triggerShake() {
    setShake(true);
    setTimeout(() => {
      setShake(false);
      setDigits(Array(OTP_LEN).fill(""));
      boxRefs.current[0]?.focus();
    }, 520);
  }

  // ── Verify OTP ───────────────────────────────────────────────
  async function handleVerify(e) {
    e.preventDefault();
    const otp = digits.join("");

    // Client-side checks before hitting the API
    if (otp.length < OTP_LEN)
      return setAlert({ type: "error", text: "Please fill in all 6 digits." });
    if (secs === 0)
      return setAlert({
        type: "error",
        text: "OTP has expired. Please request a new one.",
      });

    setLoading(true);
    setAlert(null);

    try {
      const { data } = await axios.post(`${API}/verify-otp`, { email, otp });

      if (data.success) {
        // ✅ Correct OTP — show success screen
        setVerified(true);
      } else {
        setAlert({ type: "error", text: data.message });
        triggerShake();
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Verification failed. Please try again.";
      setAlert({ type: "error", text: msg });
      triggerShake();
    } finally {
      setLoading(false);
    }
  }

  // ── Resend OTP ───────────────────────────────────────────────
  async function handleResend() {
    setResending(true);
    setAlert(null);
    setDigits(Array(OTP_LEN).fill(""));
    setSecs(OTP_SECS); // reset timer

    try {
      const { data } = await axios.post(`${API}/send-otp`, { email });
      setAlert({
        type: data.success ? "success" : "error",
        text: data.message,
      });
    } catch {
      setAlert({ type: "error", text: "Failed to resend OTP. Please try again." });
    } finally {
      setResending(false);
      boxRefs.current[0]?.focus();
    }
  }

  // ── Success screen ───────────────────────────────────────────
  if (verified) {
    return (
      <div className="otp-page">
        <div className="bg-orb-1" />
        <div className="bg-orb-2" />
        <div className="bg-grid"  />

        <div className="otp-card" style={{ textAlign: "center" }}>
          {/* Brand */}
          <div className="brand">
            <div className="brand-icon">🔐</div>
            <span className="brand-name">Verify</span>
          </div>

          {/* Both bars done */}
          <div className="progress">
            <div className="progress-bar done" />
            <div className="progress-bar done" />
          </div>

          {/* Success ring with pop-in animation */}
          <div className="success-ring">✓</div>

          <h1 className="success-title">OTP Verified Successfully!</h1>
          <p className="success-sub">
            <em>{email}</em> has been verified. You're all set.
          </p>

          <button
            className="btn-primary"
            onClick={() => navigate("/")}
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  // ── OTP entry screen ─────────────────────────────────────────
  return (
    <div className="otp-page">
      <div className="bg-orb-1" />
      <div className="bg-orb-2" />
      <div className="bg-grid"  />

      <div className="otp-card">
        {/* Brand */}
        <div className="brand">
          <div className="brand-icon">🔐</div>
          <span className="brand-name">Verify</span>
        </div>

        {/* Step 2 of 2 progress */}
        <div className="progress">
          <div className="progress-bar done" />
          <div className="progress-bar active" />
        </div>

        <h1 className="card-title">Enter verification code</h1>
        <p className="card-sub">
          A 6-digit code was sent to{" "}
          <span style={{ color: "#5b9cf6", fontWeight: 500 }}>{email}</span>.
          Check your inbox.
        </p>

        {/* Form */}
        <form onSubmit={handleVerify} noValidate>
          <label className="field-label">Verification Code</label>

          {/* 6 individual digit boxes */}
          <div
            className={`otp-row${shake ? " shake" : ""}`}
            onPaste={handlePaste}
          >
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => (boxRefs.current[i] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                disabled={loading}
                className={[
                  "otp-box",
                  d           ? "filled"      : "",
                  shake       ? "error-style" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            ))}
          </div>

          {/* Countdown timer */}
          <div className={`otp-timer${secs === 0 ? " expired" : ""}`}>
            {secs > 0 ? (
              <>
                Code expires in{" "}
                <strong>
                  {timerMM}:{timerSS}
                </strong>
              </>
            ) : (
              "Code expired — request a new one below"
            )}
          </div>

          {/* Verify button */}
          <button
            type="submit"
            className={`btn-primary${loading ? " loading" : ""}`}
            disabled={loading || secs === 0}
          >
            {loading ? (
              <span className="btn-inner">
                <span className="spinner" />
                Verifying…
              </span>
            ) : (
              "Verify OTP →"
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

        {/* Footer: Resend + Change email */}
        <div className="otp-footer">
          <button
            className="link-btn"
            onClick={handleResend}
            disabled={resending}
            type="button"
          >
            {resending ? "Sending…" : "Resend code"}
          </button>
          <span className="otp-footer-sep">·</span>
          <button
            className="link-btn"
            onClick={() => navigate("/")}
            type="button"
          >
            Change email
          </button>
        </div>
      </div>
    </div>
  );
}

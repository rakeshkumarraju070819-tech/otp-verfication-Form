// =============================================================
//  backend/server.js
//  OTP Authentication Backend — Express + Brevo Email API
//
//  Endpoints:
//    POST /send-otp    → validate email, generate OTP, send via Brevo
//    POST /verify-otp  → validate OTP, check expiry, return result
//
//  Run:
//    npm install
//    Fill in .env  (BREVO_API_KEY + SENDER_EMAIL)
//    node server.js
// =============================================================

require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const crypto  = require("crypto");
const axios   = require("axios");

const app = express();

// ─── Startup: validate required environment variables ────────
// Catches misconfiguration immediately on boot instead of a
// cryptic 500 error on the first API call.
const MISSING_ENV = ["BREVO_API_KEY", "SENDER_EMAIL"].filter(
  (k) => !process.env[k]
);
if (MISSING_ENV.length > 0) {
  console.error(`
╔════════════════════════════════════════════════════════╗
║  ❌  Missing required environment variables:           ║
${MISSING_ENV.map((v) => "║     •  " + v.padEnd(48) + "║").join("\n")}
║                                                        ║
║  Steps to fix:                                         ║
║    1. Open  backend/.env                               ║
║    2. Fill in the missing values                       ║
║    3. Restart:  node server.js                         ║
║                                                        ║
║  Get your FREE Brevo API key:                          ║
║  https://app.brevo.com  →  Settings  →  API Keys      ║
╚════════════════════════════════════════════════════════╝
  `);
  process.exit(1); // Hard stop — don't serve broken requests
}

// ─── Middleware ──────────────────────────────────────────────
// Allow requests from the React frontend (Vite default: 5173)
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// ─── In-memory OTP Store ─────────────────────────────────────
// Structure: Map<email, { otp: string, expiresAt: number (ms) }>
// Replace with Redis / DB in production — resets on server restart
const otpStore = new Map();

// ─── Utility: Generate secure 6-digit OTP ───────────────────
function generateOTP() {
  // crypto.randomInt is cryptographically secure (Node.js >= 14.10)
  return crypto.randomInt(100000, 999999).toString();
}

// ─── Utility: Validate email format ─────────────────────────
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

// ─── Utility: Send OTP email via Brevo SMTP API ─────────────
async function sendOTPEmail(toEmail, otp) {
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Your OTP Code</title>
    </head>
    <body style="margin:0;padding:0;background:#f0f4ff;font-family:'Segoe UI',Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:48px 16px;">
        <tr>
          <td align="center">
            <table width="520" cellpadding="0" cellspacing="0"
              style="background:#ffffff;border-radius:20px;overflow:hidden;
                     box-shadow:0 8px 32px rgba(30,60,180,0.10);">

              <!-- Header -->
              <tr>
                <td style="background:linear-gradient(135deg,#1e3c72,#2a5298);
                           padding:36px 48px;text-align:center;">
                  <table cellpadding="0" cellspacing="0" align="center">
                    <tr>
                      <td style="background:rgba(255,255,255,0.15);border-radius:12px;
                                 padding:10px 18px;">
                        <span style="color:#ffffff;font-size:13px;font-weight:700;
                                     letter-spacing:4px;text-transform:uppercase;">
                          🔐 &nbsp;VERIFY
                        </span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding:44px 48px 36px;">
                  <p style="color:#8896b3;font-size:12px;letter-spacing:2px;
                             text-transform:uppercase;margin:0 0 16px;font-weight:600;">
                    One-Time Password
                  </p>

                  <!-- OTP Code Block -->
                  <div style="background:#f0f4ff;border:2px solid #d0dbf7;
                              border-radius:16px;padding:28px;text-align:center;
                              margin-bottom:28px;">
                    <span style="font-size:52px;font-weight:900;letter-spacing:16px;
                                 color:#1e3c72;font-family:'Courier New',monospace;">
                      ${otp}
                    </span>
                  </div>

                  <p style="color:#4a5568;font-size:15px;line-height:1.7;margin:0 0 10px;">
                    Enter this code to complete your verification.
                  </p>
                  <p style="color:#4a5568;font-size:15px;line-height:1.7;margin:0 0 24px;">
                    This code is valid for
                    <strong style="color:#1e3c72;">5 minutes</strong>
                    and can only be used once.
                  </p>

                  <!-- Warning box -->
                  <div style="background:#fff8e1;border-left:4px solid #f59e0b;
                              border-radius:8px;padding:14px 16px;">
                    <p style="margin:0;color:#92400e;font-size:13px;font-weight:500;">
                      ⚠️ &nbsp;Never share this code with anyone.
                    </p>
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background:#f8faff;padding:24px 48px;
                           border-top:1px solid #e8eef8;">
                  <p style="color:#a0aec0;font-size:12px;margin:0;line-height:1.6;">
                    If you didn't request this code, you can safely ignore this email.
                  </p>
                  <p style="color:#c0cce0;font-size:11px;margin:12px 0 0;">
                    © ${new Date().getFullYear()} Verify App · Secure Authentication
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  await axios.post(
    "https://api.brevo.com/v3/smtp/email",
    {
      sender: {
        name:  process.env.SENDER_NAME  || "Verify App",
        email: process.env.SENDER_EMAIL,
      },
      to: [{ email: toEmail }],
      subject: "Your OTP Verification Code",
      htmlContent,
    },
    {
      headers: {
        "api-key":      process.env.BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept:         "application/json",
      },
    }
  );
}

// ─── POST /send-otp ──────────────────────────────────────────
app.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Field presence
    if (!email || typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email address is required.",
      });
    }

    // 2. Format validation
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const normalised = email.trim().toLowerCase();

    // 3. Generate OTP — NOT logged to console per requirements
    const otp       = generateOTP();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 min from now

    // 4. Store in memory (overwrites any previous OTP for this email)
    otpStore.set(normalised, { otp, expiresAt });

    // 5. Send via Brevo — throws on failure
    await sendOTPEmail(normalised, otp);

    // 6. Success — do NOT include OTP in response
    return res.status(200).json({
      success: true,
      message: `OTP sent successfully to ${normalised}. Check your inbox.`,
    });

  } catch (err) {
    const brevoMsg = err?.response?.data?.message;
    console.error("[/send-otp error]", brevoMsg || err.message);

    return res.status(500).json({
      success: false,
      message: brevoMsg || "Failed to send OTP. Please try again.",
    });
  }
});

// ─── POST /verify-otp ────────────────────────────────────────
app.post("/verify-otp", (req, res) => {
  try {
    const { email, otp } = req.body;

    // 1. Both fields required
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Both email and OTP are required.",
      });
    }

    // 2. OTP must be exactly 6 digits
    if (!/^\d{6}$/.test(String(otp).trim())) {
      return res.status(400).json({
        success: false,
        message: "OTP must be a 6-digit number.",
      });
    }

    const normalised = email.trim().toLowerCase();
    const record     = otpStore.get(normalised);

    // 3. OTP must exist for this email
    if (!record) {
      return res.status(400).json({
        success: false,
        message: "No OTP found for this email. Please request a new one.",
      });
    }

    // 4. Check expiry
    if (Date.now() > record.expiresAt) {
      otpStore.delete(normalised);
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // 5. Match OTP
    if (record.otp !== String(otp).trim()) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please check and try again.",
      });
    }

    // ✅ 6. Correct — delete immediately (one-time use)
    otpStore.delete(normalised);

    return res.status(200).json({
      success: true,
      message: "OTP Verified Successfully!",
    });

  } catch (err) {
    console.error("[/verify-otp error]", err.message);
    return res.status(500).json({
      success: false,
      message: "Server error. Please try again.",
    });
  }
});

// ─── Health check ─────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Start server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════╗
║        OTP Auth Backend  —  Running ✓            ║
╠══════════════════════════════════════════════════╣
║  URL    →  http://localhost:${PORT}                  ║
║                                                  ║
║  POST   /send-otp    →  Generate & email OTP     ║
║  POST   /verify-otp  →  Validate OTP             ║
║  GET    /health      →  Health check             ║
╚══════════════════════════════════════════════════╝
  `);
});

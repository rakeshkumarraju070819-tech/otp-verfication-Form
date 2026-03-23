# OTP Authentication — React + Node.js + Brevo

Full-stack OTP email verification. React frontend, Express backend,
Brevo for email delivery. Runs on two separate ports.

---

## Project structure

```
otp-auth/
│
├── backend/
│   ├── server.js        ← Express API (send-otp + verify-otp)
│   ├── package.json
│   ├── .env             ← ⚠ fill in your Brevo credentials
│   └── .gitignore
│
└── frontend/
    ├── src/
    │   ├── main.jsx     ← Vite entry
    │   ├── index.css    ← CSS variables + keyframes
    │   ├── App.jsx      ← React Router setup
    │   ├── Login.jsx    ← Page 1: email input
    │   ├── Login.css    ← Login page styles
    │   ├── OTP.jsx      ← Page 2: 6-digit verification
    │   └── OTP.css      ← OTP page styles
    ├── index.html
    ├── package.json
    ├── vite.config.js   ← proxies API to :5000
    ├── .env.local
    └── .gitignore
```

---

## Quick start

### 1 · Backend

```bash
cd backend
npm install

# Edit .env and fill in BREVO_API_KEY and SENDER_EMAIL
node server.js
# Server → http://localhost:5000
```

### 2 · Frontend (separate terminal)

```bash
cd frontend
npm install
npm run dev
# App → http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Brevo setup (free — 300 emails/day)

| Step | Where |
|---|---|
| Create account | https://app.brevo.com |
| Get API key | Settings → API Keys → Create |
| Verify sender | Senders & IP → Senders → Add a Sender |

Then update `backend/.env`:

```env
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDER_EMAIL=you@yourdomain.com
SENDER_NAME=Verify App
```

---

## API reference

### `POST /send-otp`
```json
Request  { "email": "user@example.com" }
200 OK   { "success": true,  "message": "OTP sent successfully to …" }
400 ERR  { "success": false, "message": "Please provide a valid email address." }
500 ERR  { "success": false, "message": "<Brevo error>" }
```

### `POST /verify-otp`
```json
Request  { "email": "user@example.com", "otp": "123456" }
200 OK   { "success": true,  "message": "OTP Verified Successfully!" }
400 ERR  { "success": false, "message": "Incorrect OTP. Please check and try again." }
400 ERR  { "success": false, "message": "OTP has expired. Please request a new one." }
```

---

## Feature checklist

- ✅ React Router — two pages (`/` and `/verify`)
- ✅ `useState`, `useEffect`, `useRef`, `useNavigate`, `useLocation`
- ✅ Axios for all API calls
- ✅ Email passed between pages via router state
- ✅ 6 individual digit boxes — auto-focus, backspace nav, paste support
- ✅ OTP not logged to console
- ✅ Brevo API (not Gmail)
- ✅ 5-minute server-side expiry + live countdown in UI
- ✅ One-time use — deleted after successful verification
- ✅ Shake animation on wrong OTP
- ✅ Resend OTP + Change Email actions
- ✅ CORS + JSON middleware
- ✅ Full error handling on both client and server
- ✅ Frontend and backend run independently

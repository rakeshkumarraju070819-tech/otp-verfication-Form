// frontend/vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy /send-otp and /verify-otp to the backend in development.
    // This means axios can call "/send-otp" without needing VITE_API_URL set.
    proxy: {
      "/send-otp":   { target: "http://localhost:5000", changeOrigin: true },
      "/verify-otp": { target: "http://localhost:5000", changeOrigin: true },
    },
  },
});

// =============================================================
//  frontend/src/main.jsx
//  Vite entry point — mounts <App /> into #root
// =============================================================

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";   // Global reset + CSS variables + keyframes
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);

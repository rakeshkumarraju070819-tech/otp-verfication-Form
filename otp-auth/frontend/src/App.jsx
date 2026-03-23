// =============================================================
//  frontend/src/App.jsx
//  Root component — configures React Router
//
//  Routes:
//    /         →  <Login />   (email input → request OTP)
//    /verify   →  <OTP />     (6-digit input → verify OTP)
//    *         →  redirect to /
//
//  Future flags added to silence React Router v6 → v7 warnings:
//    v7_startTransition      — wrap state updates in React.startTransition
//    v7_relativeSplatPath    — relative route resolution inside splat routes
// =============================================================

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./Login";
import OTP   from "./OTP";

export default function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition:   true,   // fixes: "React Router Future Flag Warning"
        v7_relativeSplatPath: true,   // fixes: "Relative route resolution" warning
      }}
    >
      <Routes>
        <Route path="/"       element={<Login />} />
        <Route path="/verify" element={<OTP />} />
        <Route path="*"       element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

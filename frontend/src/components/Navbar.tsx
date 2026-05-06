import { useEffect, useState } from "react";
import { getHealth } from "../api/client";

export function Navbar() {
  const [status, setStatus] = useState<"loading" | "ok" | "err">("loading");

  useEffect(() => {
    getHealth()
      .then((data) => setStatus(data.status === "ok" ? "ok" : "err"))
      .catch(() => setStatus("err"));
  }, []);

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <a className="navbar-brand" href="/" aria-label="Về trang chủ">
          <span className="brand-icon">🎙️</span>
          <span className="brand-name">Ép Chữ AI</span>
        </a>
        <div className="navbar-right">
          <span className={`health-dot ${status === "ok" ? "ok" : status === "err" ? "err" : ""}`} />
          <span className="health-label">{status === "ok" ? "Online" : status === "err" ? "Offline" : "Đang soi server..."}</span>
        </div>
      </div>
    </nav>
  );
}

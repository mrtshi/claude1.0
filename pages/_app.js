import "../styles/globals.css";
import { useState } from "react";
import AdminTetris from "../AdminTetris";

function TetrisLauncher() {
  const [open, setOpen] = useState(false);
  return <>
    <button
      type="button"
      aria-label="Открыть Тетрис"
      title="Играть в Тетрис"
      onClick={() => setOpen(true)}
      style={{
        position: "fixed", right: 18, bottom: 16, zIndex: 40,
        width: 34, height: 34, display: "flex", alignItems: "center",
        justifyContent: "center", borderRadius: "50%",
        border: "1px solid #d1d5db", background: "#e5e7eb",
        color: "#6b7280", opacity: 0.72, cursor: "pointer",
        boxShadow: "0 2px 7px rgba(15,23,42,.10)",
        transition: "opacity .2s, background .2s"
      }}
      onMouseEnter={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.background = "#d1d5db"; }}
      onMouseLeave={e => { e.currentTarget.style.opacity = ".72"; e.currentTarget.style.background = "#e5e7eb"; }}
    >
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 8.1a3.9 3.9 0 1 0 0 7.8 3.9 3.9 0 0 0 0-7.8Z"/>
        <path d="m19.4 13.5 1.1.9-1.5 2.6-1.4-.5a7.7 7.7 0 0 1-1.5.9l-.3 1.5h-3l-.4-1.5a7.7 7.7 0 0 1-1.5-.9l-1.4.5L8 14.4l1.1-.9a7.3 7.3 0 0 1 0-1.8L8 10.8l1.5-2.6 1.4.5a7.7 7.7 0 0 1 1.5-.9l.4-1.5h3l.3 1.5a7.7 7.7 0 0 1 1.5.9l1.4-.5 1.5 2.6-1.1.9a7.3 7.3 0 0 1 0 1.8Z" transform="translate(-1.3 -1.2)"/>
      </svg>
    </button>
    {open && <AdminTetris onClose={() => setOpen(false)} />}
  </>;
}

export default function App({ Component, pageProps }) {
  return <>
    <Component {...pageProps} />
    <TetrisLauncher />
  </>;
}

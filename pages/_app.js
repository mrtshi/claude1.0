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
      className="fixed bottom-5 right-5 z-[90] flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-[#12385f] text-white shadow-[0_8px_24px_rgba(18,56,95,.28)] transition-all hover:-translate-y-0.5 hover:bg-[#1769b8] hover:shadow-[0_12px_28px_rgba(18,56,95,.34)] focus:outline-none focus:ring-4 focus:ring-blue-200"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

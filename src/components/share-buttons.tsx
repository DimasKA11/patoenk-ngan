"use client";

import { useState } from "react";
import { shareText } from "@/lib/share-text";

type Props = { summary: Parameters<typeof shareText>[0] };

/** The buttons that send the group to WhatsApp or copy its link. */
export function ShareButtons({ summary }: Props) {
  const [message, setMessage] = useState("");

  /** Opens WhatsApp with the message ready. The user picks who gets it. */
  function openWhatsApp() {
    const text = encodeURIComponent(shareText(summary, location.href));
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener");
  }

  /** Copies the link of this page and says whether that worked. */
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href);
      setMessage("Link tersalin.");
    } catch {
      setMessage("Gagal menyalin. Salin link dari bilah alamat browser.");
    }
  }

  return (
    <div className="mt-4 shrink-0">
      <div className="flex flex-wrap gap-3">
        <button
          onClick={openWhatsApp}
          className="cursor-pointer rounded-lg bg-sun px-4 py-2.5 font-semibold text-ink transition hover:bg-white motion-safe:active:scale-95 focus-visible:outline-white"
        >
          Kirim ke WhatsApp
        </button>
        <button
          onClick={copyLink}
          className="cursor-pointer rounded-lg border-2 border-white/70 px-4 py-2 font-semibold transition hover:bg-white motion-safe:active:scale-95 hover:text-ink focus-visible:outline-white"
        >
          Salin link
        </button>
      </div>
      <p role="status" className="mt-2 text-sm">
        {message}
      </p>
    </div>
  );
}

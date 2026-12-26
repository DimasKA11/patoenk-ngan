import type { Metadata, Viewport } from "next";
import { DM_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});
// For amounts, so digits line up like on a receipt.
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
});

export const metadata: Metadata = {
  title: "Patoenk-ngan",
  description: "Catat pengeluaran bareng dan lihat siapa bayar ke siapa.",
};

// Colors the browser bar on phones like the page background.
export const viewport: Viewport = { themeColor: "#0b5e57" };

/** Wraps every page: sets the language and the fonts. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${dmMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

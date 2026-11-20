import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Health – ระบบติดตามงาน กลุ่มงานสุขภาพดิจิทัล",
};

export const viewport: Viewport = { themeColor: "#f6f7f6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}

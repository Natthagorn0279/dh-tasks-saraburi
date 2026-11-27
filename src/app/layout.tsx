import type { Metadata, Viewport } from "next";
import "./globals.css";
import ZoomControl from "@/components/zoom-control";

export const metadata: Metadata = {
  title: "Digital Health – ระบบติดตามงาน กลุ่มงานสุขภาพดิจิทัล",
};

export const viewport: Viewport = { themeColor: "#f6f7f6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try{var z=+localStorage.getItem("dh_zoom");if(z>=80&&z<=150)document.documentElement.style.fontSize=z+"%";var a=localStorage.getItem("dh_accent");if(a)document.documentElement.dataset.accent=a;if(localStorage.getItem("dh_mode")==="dark")document.documentElement.dataset.mode="dark"}catch(e){}` }} /></head>
      <body className="min-h-screen">{children}<ZoomControl /></body>
    </html>
  );
}

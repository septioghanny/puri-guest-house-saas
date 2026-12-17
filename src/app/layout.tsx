import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Puri Guest House — SaaS ERP + SCM + CRM Reservasi, Pembayaran DP & Housekeeping",
  description:
    "Produk SaaS berbasis website yang mengintegrasikan ERP, SCM, dan CRM untuk Puri Guest House: kalender anti-double booking, pencatatan DP & pelunasan, gerbang verifikasi check-in, tagihan WhatsApp 1-klik, housekeeping, manajemen stok & supplier (SCM), serta loyalty & feedback tamu (CRM).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#121417",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-slate-50 text-slate-900 antialiased`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

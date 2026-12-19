"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  WalletCards,
  HeartHandshake,
  Home,
  Blocks,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Depan", fullLabel: "Dashboard Depan", icon: LayoutDashboard },
  { href: "/calendar", label: "Kalender", fullLabel: "Kalender Cabang", icon: CalendarDays },
  { href: "/payments", label: "Bayar", fullLabel: "Pembayaran & DP", icon: WalletCards },
  { href: "/crm", label: "Tamu", fullLabel: "CRM & Direktori Tamu", icon: HeartHandshake },
  { href: "/unit", label: "Unit", fullLabel: "Unit & Kebersihan", icon: Home },
  { href: "/integrasi", label: "ERP", fullLabel: "Ringkasan ERP + CRM", icon: Blocks },
];

function isLinkActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/crm") {
    return pathname.startsWith("/crm") || pathname.startsWith("/guests");
  }
  if (href === "/unit") {
    return pathname.startsWith("/unit") || pathname.startsWith("/housekeeping");
  }
  return pathname.startsWith(href);
}

function DesktopNavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-1.5 px-3 py-5">
      {NAV_LINKS.map((item) => {
        const Icon = item.icon;
        const active = isLinkActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold transition ${
              active
                ? "bg-teal-500 text-white shadow-sm"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span>{item.fullLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function MobileBottomNavLinks() {
  const pathname = usePathname();

  return (
    <div className="mx-auto grid max-w-xl grid-cols-6 gap-1">
      {NAV_LINKS.map((item) => {
        const Icon = item.icon;
        const active = isLinkActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center rounded-xl px-1 py-1.5 text-[11px] font-bold transition ${
              active
                ? "bg-teal-50 text-teal-700"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Icon
              className={`h-5 w-5 ${
                active ? "text-teal-600" : "text-slate-400"
              }`}
            />
            <span className="mt-0.5 truncate">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden print:hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-800 lg:bg-slate-900 lg:text-white">
        <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-teal-500 shadow-md">
            <Image
              src="/logo-icon-white.png"
              alt="Logo Puri Guest House"
              width={34}
              height={26}
              className="h-auto w-[34px]"
              priority
            />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-white">
              Puri Guest House
            </div>
            <div className="text-[11px] font-medium text-teal-300">
              SaaS ERP + CRM
            </div>
          </div>
        </div>

        <Suspense fallback={<div className="flex-1 px-3 py-5" />}>
          <DesktopNavLinks />
        </Suspense>

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-xl bg-slate-800/80 p-3 text-xs text-slate-300">
            <div className="font-bold text-teal-300">
              2 Cabang Full House • Semarang
            </div>
            <p className="mt-1 leading-relaxed text-slate-400">
              Sukorejo, Gunungpati • WA Admin: 0878-4684-8372 • @puri.guesthouse.id
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3 text-white shadow-md print:hidden lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-teal-500">
            <Image
              src="/logo-icon-white.png"
              alt="Logo Puri Guest House"
              width={26}
              height={20}
              className="h-auto w-[26px]"
              priority
            />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight">
              Puri Guest House
            </div>
            <div className="text-[10px] font-medium text-teal-300">
              SaaS ERP + CRM
            </div>
          </div>
        </Link>
        <Link
          href="/calendar?new=1"
          className="rounded-lg bg-teal-500 px-3 py-1.5 text-xs font-extrabold text-white"
        >
          + Reservasi
        </Link>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-24 print:ml-0 print:pb-0 lg:ml-64 lg:pb-10">
        <div className="mx-auto max-w-7xl px-3.5 py-5 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (6 tab lega & mobile-friendly) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur print:hidden lg:hidden">
        <Suspense fallback={<div className="h-12" />}>
          <MobileBottomNavLinks />
        </Suspense>
      </nav>
    </div>
  );
}

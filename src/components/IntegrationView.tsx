"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Blocks,
  Building2,
  Boxes,
  HeartHandshake,
  ArrowRight,
  Wallet,
  BedDouble,
  ClipboardList,
  MessageCircle,
  Crown,
  AlertTriangle,
  RefreshCw,
  Star,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface IntegrasiData {
  todayISO: string;
  erp: {
    totalRooms: number;
    activeStays: number;
    pendingBookings: number;
    checkedOut: number;
    totalGuests: number;
    monthRevenue: number;
    outstandingDebt: number;
    roomStatus: { READY: number; CLEANING: number; DIRTY: number };
  };
  scm: {
    totalItems: number;
    lowStockCount: number;
    lowStockItems: {
      id: string;
      name: string;
      sku: string;
      stockQty: number;
      minStock: number;
      unit: string;
      supplierName: string | null;
      supplierPhone: string | null;
    }[];
    openPurchaseOrders: number;
    openPoValue: number;
    stockValue: number;
  };
  crm: {
    totalGuests: number;
    repeatGuests: number;
    feedbackCount: number;
    avgRating: number;
    aspectAverages: { aspect: string; average: number; count: number }[];
    openInteractions: number;
  };
  integration: {
    upcomingGoldStays: number;
    dirtyRoomsAwaitingSupply: number;
    unpaidActiveStays: number;
  };
}

const PROBLEM_SOLUTIONS = [
  {
    problem:
      "Resepsionis mencatat jadwal kamar manual sehingga sering terjadi double booking",
    solution: "ERP — Tape Chart 14 hari dengan validasi anti-double booking di UI & API",
    href: "/calendar",
  },
  {
    problem:
      "Tamu baru DP tetap bisa check-in tanpa pencatatan sisa tagihan yang jelas",
    solution: "ERP — Check-In Payment Gate: blokir/minta override + audit pemilik",
    href: "/payments",
  },
  {
    problem:
      "Stok amenities & linen habis tanpa diketahui sehingga check-in tamu terganggu",
    solution: "SCM — Peringatan stok minimum + Purchase Order otomatis menambah stok",
    href: "/scm",
  },
  {
    problem:
      "Pengadaan ke supplier tersebar di chat pribadi tanpa catatan harga & kewajiban",
    solution: "SCM — Direktori supplier + PO tercatat dengan nilai & status penerimaan",
    href: "/scm",
  },
  {
    problem:
      "Tamu langganan tidak dikenali sehingga tidak ada pembinaan hubungan jangka panjang",
    solution: "CRM — Tier loyalitas GOLD/SILVER/REGULER dari riwayat menginap (ERP)",
    href: "/crm",
  },
  {
    problem:
      "Komplain & saran tamu hilang di buku tamu fisik tanpa tindak lanjut",
    solution: "CRM — Feedback per aspek + interaksi follow-up dengan tombol WA 1-klik",
    href: "/crm",
  },
  {
    problem:
      "Kamar kotor terlewat dibersihkan sebelum tamu baru tiba",
    solution: "ERP → SCM — Check-out menandai DIRTY + konsumsi stok amenities terpantau",
    href: "/housekeeping",
  },
  {
    problem:
      "Pemilik sulit memantau kas, piutang, dan kepuasan tamu secara serentak",
    solution: "Integrasi — Dashboard gabungan ERP+SCM+CRM dengan angka lintas modul",
    href: "/integrasi",
  },
];

export function IntegrationView() {
  const [data, setData] = useState<IntegrasiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const reload = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/erp/integrasi", { cache: "no-store" });
      const json = (await res.json()) as IntegrasiData;
      setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/erp/integrasi", { cache: "no-store" })
      .then((res) => res.json() as Promise<IntegrasiData>)
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  const erp = data?.erp;
  const scm = data?.scm;
  const crm = data?.crm;
  const integ = data?.integration;

  return (
    <div className="space-y-6">
      {/* Header produk */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
        <div className="absolute right-6 top-6 hidden opacity-90 sm:block">
          <div className="rounded-2xl bg-teal-500 p-3 shadow-md">
            <Image
              src="/logo-icon-white.png"
              alt="Logo Puri Guest House"
              width={52}
              height={40}
              className="h-auto w-[52px]"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Blocks className="h-6 w-6 text-teal-300" />
          <h1 className="text-xl font-black sm:text-2xl">
            SaaS Puri Guest House — Integrasi ERP, SCM &amp; CRM
          </h1>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          Satu produk SaaS berbasis website untuk mitra bisnis{" "}
          <strong className="text-white">Puri Guest House</strong>:{" "}
          <strong className="text-teal-300">ERP</strong> mengelola operasional &
          keuangan harian, <strong className="text-teal-300">SCM</strong> menjaga
          rantai pasok barang, dan <strong className="text-teal-300">CRM</strong>{" "}
          membina hubungan jangka panjang dengan tamu — ketiganya saling bertukar
          data secara langsung di bawah ini.
        </p>
        <button
          type="button"
          onClick={reload}
          disabled={refreshing}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh Data Integrasi
        </button>
      </div>

      {/* Tiga pilar */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* ERP */}
        <div className="flex flex-col rounded-2xl border-2 border-teal-500 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-teal-500 p-2.5 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">ERP Operasional</h2>
              <div className="text-[11px] font-bold uppercase text-slate-400">
                Reservasi • Kas • Housekeeping
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Pendapatan Bulan Ini</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {formatRupiah(erp?.monthRevenue ?? 0)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Sisa Piutang</div>
              <div className="mt-0.5 text-base font-black text-red-700">
                {formatRupiah(erp?.outstandingDebt ?? 0)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Menginap Aktif</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {erp?.activeStays ?? 0} kamar
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Kamar DIRTY</div>
              <div className="mt-0.5 text-base font-black text-amber-700">
                {erp?.roomStatus.DIRTY ?? 0}
              </div>
            </div>
          </div>
          <Link
            href="/"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-black text-white transition hover:bg-slate-800"
          >
            Buka Dashboard Front Desk <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* SCM */}
        <div className="flex flex-col rounded-2xl border-2 border-blue-500 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Supply Chain (SCM)</h2>
              <div className="text-[11px] font-bold uppercase text-slate-400">
                Stok • Supplier • Pengadaan
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">SKU Aktif</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {scm?.totalItems ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <div className="text-xs font-bold uppercase text-red-800">Stok Kritis</div>
              <div className="mt-0.5 text-base font-black text-red-700">
                {scm?.lowStockCount ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">PO Dipesan</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {scm?.openPurchaseOrders ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Nilai Stok</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {formatRupiah(scm?.stockValue ?? 0)}
              </div>
            </div>
          </div>
          {scm?.lowStockItems && scm.lowStockItems.length > 0 && (
            <div className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-800">
              <div className="flex items-center gap-1 font-black">
                <AlertTriangle className="h-3.5 w-3.5" /> Perlu restock segera:
              </div>
              <ul className="mt-1 list-inside list-disc">
                {scm.lowStockItems.slice(0, 3).map((i) => (
                  <li key={i.id}>
                    {i.name} — {i.stockQty}/{i.minStock} {i.unit}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link
            href="/scm"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-blue-700"
          >
            Kelola Stok &amp; Supplier <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* CRM */}
        <div className="flex flex-col rounded-2xl border-2 border-emerald-500 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-emerald-600 p-2.5 text-white">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">CRM Tamu</h2>
              <div className="text-[11px] font-bold uppercase text-slate-400">
                Loyalty • Feedback • Follow-Up
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Total Tamu</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {crm?.totalGuests ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Repeat Order</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {crm?.repeatGuests ?? 0} tamu
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center justify-center gap-1 text-xs font-bold uppercase text-slate-400">
                <Star className="h-3 w-3" /> Rating
              </div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {crm?.avgRating ? crm.avgRating.toFixed(1) : "—"}/5
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs font-bold uppercase text-slate-400">Follow-Up Aktif</div>
              <div className="mt-0.5 text-base font-black text-slate-900">
                {crm?.openInteractions ?? 0}
              </div>
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
            {crm?.feedbackCount ?? 0} feedback tercatat — aspek terlemah menjadi fokus
            perbaikan layanan bulan berikutnya.
          </div>
          <Link
            href="/crm"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-emerald-500"
          >
            Buka CRM Tamu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Alur integrasi nyata */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-black text-slate-900">
          <Blocks className="h-5 w-5 text-teal-600" />
          Alur Integrasi Antar-Modul (Data Nyata)
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Angka di bawah dihitung langsung dari database — membuktikan ketiga
          sistem benar-benar saling bertukar data, bukan aplikasi terpisah.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-red-800">
              <Wallet className="h-4 w-4" /> ERP → CRM
            </div>
            <div className="mt-2 text-3xl font-black text-red-700">
              {integ?.unpaidActiveStays ?? 0}
            </div>
            <p className="mt-1 text-xs font-semibold text-red-900">
              tamu menginap masih punya sisa tagihan → kandidat follow-up
              pelunasan WhatsApp 1-klik di CRM.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-900">
              <BedDouble className="h-4 w-4" /> ERP → SCM
            </div>
            <div className="mt-2 text-3xl font-black text-amber-950">
              {integ?.dirtyRoomsAwaitingSupply ?? 0}
            </div>
            <p className="mt-1 text-xs font-semibold text-amber-950">
              kamar DIRTY menunggu dibersihkan → menarik stok amenities, linen,
              &amp; kebutuhan kebersihan dari gudang SCM.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-emerald-800">
              <Crown className="h-4 w-4" /> CRM → ERP
            </div>
            <div className="mt-2 text-3xl font-black text-emerald-900">
              {integ?.upcomingGoldStays ?? 0}
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-900">
              reservasi mendatang dari tamu GOLD (≥5x menginap) → prioritas
              upgrade kamar &amp; perlakuan spesial saat check-in.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-blue-200 bg-blue-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-blue-800">
              <ClipboardList className="h-4 w-4" /> SCM → ERP
            </div>
            <div className="mt-2 text-3xl font-black text-blue-800">
              {(scm?.openPoValue ?? 0) > 0 ? formatRupiah(scm?.openPoValue ?? 0) : "Rp0"}
            </div>
            <p className="mt-1 text-xs font-semibold text-blue-900">
              nilai PO yang sedang dipesan → komitmen pengeluaran kas yang
              mengurangi anggaran operasional ERP.
            </p>
          </div>
        </div>
      </section>

      {/* Masalah mitra bisnis -> solusi */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-black text-slate-900">
            <MessageCircle className="h-5 w-5 text-teal-600" />
            Masalah Nyata Mitra Bisnis → Penyelesaian oleh SaaS
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Setiap masalah operasional Puri Guest House dipetakan ke modul yang
            menyelesaikannya.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-black uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Masalah Nyata Mitra Bisnis</th>
                <th className="px-5 py-3">Solusi di SaaS Puri Guest House</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PROBLEM_SOLUTIONS.map((row, idx) => (
                <tr key={idx} className="align-top hover:bg-slate-50">
                  <td className="px-5 py-3 font-semibold text-slate-700">
                    {row.problem}
                  </td>
                  <td className="px-5 py-3">
                    <Link
                      href={row.href}
                      className="inline-flex items-center gap-1.5 font-bold text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-600"
                    >
                      {row.solution} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Catatan arsitektur */}
      <section className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-slate-300 shadow-sm">
        <h3 className="text-sm font-black uppercase tracking-wide text-white">
          Arsitektur Integrasi
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs leading-relaxed md:grid-cols-3">
          <div className="rounded-xl bg-slate-800 p-4">
            <div className="font-black text-teal-300">Satu Database</div>
            <p className="mt-1">
              ERP, SCM, dan CRM berbagi satu database Prisma (SQLite dev /
              PostgreSQL prod) — Guest, Reservation, Payment, SupplyItem,
              PurchaseOrder, GuestFeedback, GuestInteraction saling berelasi.
            </p>
          </div>
          <div className="rounded-xl bg-slate-800 p-4">
            <div className="font-black text-teal-300">API Terpadu</div>
            <p className="mt-1">
              Endpoint REST Next.js (/api/reservations, /api/scm/*, /api/crm/*,
              /api/erp/integrasi) memastikan setiap perubahan status langsung
              terlihat di semua modul.
            </p>
          </div>
          <div className="rounded-xl bg-slate-800 p-4">
            <div className="font-black text-teal-300">Otomasi Bisnis</div>
            <p className="mt-1">
              Contoh: PO diterima → stok bertambah otomatis (SCM→ERP); check-out
              → kamar DIRTY + konsumsi amenities (ERP→SCM); tamu GOLD terdeteksi
              dari riwayat reservasi (CRM→ERP).
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Data dirilis langsung dari database pada {data?.todayISO ?? "hari ini"}.
        </div>
      </section>
    </div>
  );
}

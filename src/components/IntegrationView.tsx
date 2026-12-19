"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Blocks,
  Building2,
  HeartHandshake,
  ArrowRight,
  Wallet,
  Home,
  MessageCircle,
  Crown,
  RefreshCw,
  Star,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { HousekeepingStatusBadge } from "@/components/StatusBadges";

interface IntegrasiData {
  todayISO: string;
  erp: {
    totalUnits: number;
    availableUnitsToday: number;
    activeStays: number;
    pendingBookings: number;
    checkedOut: number;
    totalGuests: number;
    monthRevenue: number;
    totalRevenueAllTime: number;
    outstandingDebt: number;
    unitStatus: { READY: number; CLEANING: number; DIRTY: number };
    units: {
      id: string;
      number: string;
      name: string;
      subtitle: string;
      imageUrl: string;
      pricePerNight: number;
      housekeepingStatus: string;
      availableTonight: boolean;
    }[];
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
    unpaidBookingsCount: number;
    upcomingRepeatStays: number;
    dirtyUnitsCount: number;
  };
}

const PROBLEM_SOLUTIONS = [
  {
    problem:
      "Jadwal sewa 2 cabang rumah dicatat manual di chat sehingga rawan bentrok (double booking)",
    solution:
      "ERP — Kalender 14 Hari 2 Cabang Full House dengan validasi anti-double booking ketat",
    href: "/calendar",
  },
  {
    problem:
      "Tamu baru DP 50% tetap serah kunci tanpa pelacakan sisa tagihan yang jelas",
    solution:
      "ERP — Check-In Payment Gate: blokir merah / wajib alasan khusus + audit pemilik",
    href: "/payments",
  },
  {
    problem:
      "Mutasi m-Banking DP & pelunasan susah dicocokkan karena bukti transfer tercecer di WA",
    solution:
      "ERP — Buku Kas DP per reservasi + upload bukti transfer + Export CSV 1-klik",
    href: "/payments",
  },
  {
    problem:
      "Tamu langganan rombongan/dinas tidak terdata sehingga tidak ada repeat-order nurturing",
    solution:
      "CRM — Direktori tamu + Tier loyalitas & riwayat belanja otomatis dari ERP",
    href: "/crm",
  },
  {
    problem:
      "Penagihan sisa DP & konfirmasi lokasi cabang memakan waktu diketik manual satu per satu",
    solution:
      "CRM — Tombol WhatsApp 1-klik otomatis mencantumkan cabang (PGH-1/PGH-2), DP, & sisa tagihan",
    href: "/crm",
  },
  {
    problem:
      "Rumah setelah check-out terlewat dibersihkan sebelum rombongan berikutnya tiba",
    solution:
      "ERP — Check-out otomatis menandai cabang DIRTY + soft warning jika check-in saat unit kotor",
    href: "/unit",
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
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[1, 2].map((n) => (
          <div key={n} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  const erp = data?.erp;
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
            SaaS Puri Guest House Semarang — Integrasi ERP + CRM
          </h1>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          Satu platform SaaS untuk mengelola{" "}
          <strong className="text-white">2 cabang sewa 1 rumah penuh</strong> (Puri
          Guest House 1 &amp; 2, Sukorejo, Gunungpati):{" "}
          <strong className="text-teal-300">ERP Operasional</strong> mengelola jadwal
          anti-double booking, kas DP/pelunasan, &amp; kebersihan unit, sedangkan{" "}
          <strong className="text-teal-300">CRM Tamu</strong> membina repeat order,
          feedback, dan follow-up WhatsApp secara terhubung langsung.
        </p>
        <button
          type="button"
          onClick={reload}
          disabled={refreshing}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh Data Real-Time
        </button>
      </div>

      {/* Dua Pilar Utama: ERP Operasional & CRM Tamu */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Pilar 1: ERP Operasional */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-teal-500 bg-white p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-teal-500 p-2.5 text-white">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  ERP Operasional &amp; Keuangan
                </h2>
                <div className="text-[11px] font-bold uppercase text-slate-400">
                  2 Cabang Full House • Kas DP • Kebersihan Unit
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-emerald-50 p-3.5">
                <div className="text-[11px] font-bold uppercase text-emerald-800">
                  Pendapatan Bulan Ini
                </div>
                <div className="mt-1 text-lg font-black text-emerald-950">
                  {formatRupiah(erp?.monthRevenue ?? 0)}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 p-3.5">
                <div className="text-[11px] font-bold uppercase text-amber-900">
                  Sisa Piutang Aktif
                </div>
                <div className="mt-1 text-lg font-black text-red-700">
                  {formatRupiah(erp?.outstandingDebt ?? 0)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Menginap Aktif / Tersedia
                </div>
                <div className="mt-1 text-lg font-black text-slate-900">
                  {erp?.activeStays ?? 0} aktif • {erp?.availableUnitsToday ?? 0}/
                  {erp?.totalUnits ?? 2} kosong
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Status Kebersihan Unit
                </div>
                <div className="mt-1 text-lg font-black text-slate-900">
                  {erp?.unitStatus.READY ?? 0} Ready •{" "}
                  <span className="text-red-700">
                    {erp?.unitStatus.DIRTY ?? 0} Dirty
                  </span>
                </div>
              </div>
            </div>

            {/* Live Mini Preview 2 Cabang */}
            {erp?.units && erp.units.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {erp.units.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={u.imageUrl}
                      alt={u.name}
                      className="h-12 w-14 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-black text-slate-900">
                        {u.name}
                      </div>
                      <div className="text-[11px] font-bold text-teal-700">
                        {formatRupiah(u.pricePerNight)}/mlm
                      </div>
                      <div className="mt-0.5 scale-90 origin-left">
                        <HousekeepingStatusBadge status={u.housekeepingStatus} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-black text-white transition hover:bg-slate-800"
          >
            Buka Dashboard Depan <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Pilar 2: CRM Tamu */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-emerald-500 bg-white p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-emerald-600 p-2.5 text-white">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  CRM Tamu &amp; Loyalitas
                </h2>
                <div className="text-[11px] font-bold uppercase text-slate-400">
                  Direktori • Repeat Order • Feedback • Follow-Up WA
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Total Tamu
                </div>
                <div className="mt-1 text-lg font-black text-slate-900">
                  {crm?.totalGuests ?? 0} tamu
                </div>
              </div>
              <div className="rounded-xl bg-blue-50 p-3.5">
                <div className="text-[11px] font-bold uppercase text-blue-800">
                  Repeat Order
                </div>
                <div className="mt-1 text-lg font-black text-blue-800">
                  {crm?.repeatGuests ?? 0} tamu
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 p-3.5">
                <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase text-amber-900">
                  <Star className="h-3 w-3" /> Rating Rata-rata
                </div>
                <div className="mt-1 text-lg font-black text-amber-950">
                  {crm?.avgRating ? crm.avgRating.toFixed(1) : "—"}/5
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Follow-Up Aktif
                </div>
                <div className="mt-1 text-lg font-black text-slate-900">
                  {crm?.openInteractions ?? 0} agenda
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-900">
              <strong>{crm?.feedbackCount ?? 0} penilaian tamu</strong> tercatat dari
              riwayat sewa Full House — seluruh metrik tamu &amp; total belanja dibaca
              langsung dari tabel transaksi ERP tanpa input ganda.
            </div>
          </div>

          <Link
            href="/crm"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-emerald-500"
          >
            Buka CRM &amp; Direktori Tamu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Alur Integrasi Nyata ERP <-> CRM */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-black text-slate-900">
          <Blocks className="h-5 w-5 text-teal-600" />
          Alur Sinkronisasi ERP ↔ CRM (Data Real-Time)
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Semua metrik di bawah dihitung langsung dari database transaksi &amp; tamu yang
          sama dengan Dashboard Depan dan Buku Kas.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-red-800">
              <Wallet className="h-4 w-4" /> ERP → CRM (Penagihan)
            </div>
            <div className="mt-2 text-3xl font-black text-red-700">
              {integ?.unpaidBookingsCount ?? 0}
            </div>
            <p className="mt-1 text-xs font-semibold text-red-900">
              reservasi memiliki sisa tagihan (Belum Bayar / Baru DP) → siap
              ditindaklanjuti via WhatsApp 1-klik.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-emerald-800">
              <Crown className="h-4 w-4" /> CRM → ERP (Repeat Guest)
            </div>
            <div className="mt-2 text-3xl font-black text-emerald-900">
              {integ?.upcomingRepeatStays ?? 0}
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-900">
              jadwal kedatangan mendatang dari tamu langganan (≥2x pesan) → prioritas
              sambutan &amp; layanan ekstra saat check-in.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-900">
              <Home className="h-4 w-4" /> ERP Operasional (Kesiapan Unit)
            </div>
            <div className="mt-2 text-3xl font-black text-amber-950">
              {integ?.dirtyUnitsCount ?? 0}
            </div>
            <p className="mt-1 text-xs font-semibold text-amber-950">
              unit cabang berstatus DIRTY menunggu pembersihan menyeluruh sebelum
              rombongan tamu berikutnya tiba.
            </p>
          </div>
        </div>
      </section>

      {/* Masalah mitra bisnis -> solusi */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-black text-slate-900">
            <MessageCircle className="h-5 w-5 text-teal-600" />
            Masalah Operasional Puri Guest House → Solusi SaaS
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Dirancang khusus untuk bisnis sewa 1 rumah penuh (2 cabang) di Sukorejo,
            Gunungpati, Semarang.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-black uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Tantangan Operasional</th>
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
    </div>
  );
}

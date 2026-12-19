"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  WalletCards,
  Search,
  RefreshCw,
  MessageCircle,
  ArrowRight,
  Filter,
  Download,
} from "lucide-react";
import { formatDateShortID, formatRupiah } from "@/lib/format";
import { buildWhatsAppBillingUrl } from "@/lib/whatsapp";
import { PaymentStatusBadge, StayStatusBadge } from "@/components/StatusBadges";

interface PaymentListRow {
  id: string;
  bookingCode: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  paymentStatus: string;
  stayStatus: string;
  bookingSource: string;
  room: {
    name: string;
    type: string;
    address?: string;
  };
  guest: {
    fullName: string;
    phone: string;
  };
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    category: string;
  }>;
}

interface PaymentsResponse {
  reservations: PaymentListRow[];
  summary: {
    count: number;
    totalTagihan: number;
    totalTerbayar: number;
    totalSisaPiutang: number;
  };
}

const PAYMENT_FILTERS = [
  { key: "ALL", label: "Semua" },
  { key: "BELUM_BAYAR", label: "Belum Bayar" },
  { key: "DP_MASUK", label: "Baru DP" },
  { key: "LUNAS", label: "Lunas" },
];

export function PaymentsReconciliationView() {
  const [paymentStatus, setPaymentStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<PaymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const buildQueryUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (paymentStatus !== "ALL") params.set("paymentStatus", paymentStatus);
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    if (search.trim()) params.set("search", search.trim());
    return `/api/reservations?${params.toString()}`;
  }, [paymentStatus, fromDate, toDate, search]);

  const reload = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await fetch(buildQueryUrl(), { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data pembayaran.");
      const json = (await res.json()) as PaymentsResponse;
      setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [buildQueryUrl]);

  useEffect(() => {
    let active = true;
    const url = buildQueryUrl();
    fetch(url, { cache: "no-store" })
      .then((res) => res.json() as Promise<PaymentsResponse>)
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
  }, [buildQueryUrl]);

  const summary = data?.summary || {
    count: 0,
    totalTagihan: 0,
    totalTerbayar: 0,
    totalSisaPiutang: 0,
  };
  const rows = data?.reservations || [];

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    const headers = [
      "Kode Booking",
      "Nama Tamu",
      "No. WhatsApp",
      "Kamar",
      "Tipe Kamar",
      "Check-In",
      "Check-Out",
      "Malam",
      "Status Menginap",
      "Status Bayar",
      "Total Tagihan",
      "Sudah Masuk",
      "Sisa Tagihan",
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csvLines = [
      headers.map(escapeCsv).join(","),
      ...rows.map((r) =>
        [
          r.bookingCode,
          r.guest.fullName,
          r.guest.phone,
          r.room.name,
          r.room.type,
          r.checkInDate,
          r.checkOutDate,
          r.nights,
          r.stayStatus,
          r.paymentStatus,
          r.totalAmount,
          r.paidAmount,
          r.remainingBalance,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];

    const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `rekonsiliasi-puri-guest-house-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <WalletCards className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-black text-slate-900 sm:text-2xl">
              Rekonsiliasi Pembayaran &amp; Buku Kas DP
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Cocokkan mutasi m-Banking dengan daftar DP masuk, sisa piutang, dan tagihan
            lunas secara cepat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={reload}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-extrabold uppercase text-slate-500">
            Total Tagihan (Sesuai Filter)
          </div>
          <div className="mt-1 text-2xl font-black text-slate-950">
            {formatRupiah(summary.totalTagihan)}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <div className="text-xs font-extrabold uppercase text-emerald-800">
            Total Uang Masuk (DP + Lunas)
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-900">
            {formatRupiah(summary.totalTerbayar)}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-sm">
          <div className="text-xs font-extrabold uppercase text-amber-900">
            Total Sisa Tagihan (Piutang)
          </div>
          <div className="mt-1 text-2xl font-black text-red-700">
            {formatRupiah(summary.totalSisaPiutang)}
          </div>
        </div>
      </section>

      {/* Filter Controls */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="mr-1 h-4 w-4 text-slate-400" />
            {PAYMENT_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setPaymentStatus(f.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  paymentStatus === f.key
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari tamu / kode / cabang..."
                className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs font-semibold outline-none focus:border-teal-500"
              />
            </div>

            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Dari tanggal"
              className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold outline-none focus:border-teal-500"
            />
            <span className="text-xs font-bold text-slate-400">s/d</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Sampai tanggal"
              className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold outline-none focus:border-teal-500"
            />
            {(fromDate || toDate || search) && (
              <button
                type="button"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                  setSearch("");
                }}
                className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-slate-200 text-[11px] font-extrabold uppercase text-slate-500">
                  <th className="px-3 py-3">Kode &amp; Tamu</th>
                  <th className="px-3 py-3">Unit Cabang &amp; Jadwal</th>
                  <th className="px-3 py-3 text-right">Total Tagihan</th>
                  <th className="px-3 py-3 text-right">Sudah Masuk</th>
                  <th className="px-3 py-3 text-right">Sisa Tagihan</th>
                  <th className="px-3 py-3">Status Bayar</th>
                  <th className="px-3 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-sm font-semibold text-slate-400"
                    >
                      Tidak ada data reservasi yang cocok dengan filter ini.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => {
                    const waUrl = buildWhatsAppBillingUrl({
                      guestName: r.guest.fullName,
                      phone: r.guest.phone,
                      bookingCode: r.bookingCode,
                      roomName: r.room.name,
                      roomType: r.room.type,
                      address: r.room.address,
                      checkInDate: r.checkInDate,
                      checkOutDate: r.checkOutDate,
                      nights: r.nights,
                      totalAmount: r.totalAmount,
                      paidAmount: r.paidAmount,
                      remainingBalance: r.remainingBalance,
                    });

                    return (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-3 py-3.5">
                          <div className="font-mono text-[11px] font-bold text-slate-500">
                            {r.bookingCode}
                          </div>
                          <div className="text-sm font-black text-slate-900">
                            {r.guest.fullName}
                          </div>
                          <div className="mt-0.5">
                            <StayStatusBadge stayStatus={r.stayStatus} />
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-extrabold text-slate-800">
                            {r.room.name} ({r.room.type})
                          </div>
                          <div className="text-slate-500">
                            {formatDateShortID(r.checkInDate)} →{" "}
                            {formatDateShortID(r.checkOutDate)} ({r.nights} mlm)
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-bold text-slate-900">
                          {formatRupiah(r.totalAmount)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-black text-emerald-700">
                          {formatRupiah(r.paidAmount)}
                        </td>
                        <td
                          className={`px-3 py-3.5 text-right font-black ${
                            r.remainingBalance > 0
                              ? "text-red-600"
                              : "text-slate-400"
                          }`}
                        >
                          {formatRupiah(r.remainingBalance)}
                        </td>
                        <td className="px-3 py-3.5">
                          <PaymentStatusBadge
                            paymentStatus={r.paymentStatus}
                            remainingBalance={r.remainingBalance}
                          />
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 font-extrabold text-emerald-800 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WA
                            </a>
                            <Link
                              href={`/reservations/${r.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800"
                            >
                              Catat Bayar
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  LogIn,
  LogOut,
  BedDouble,
  Wallet,
  MessageCircle,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  CalendarPlus,
  Sparkles,
  Loader2,
  UserCheck,
} from "lucide-react";
import {
  formatDateFullID,
  formatDateShortID,
  formatRupiah,
} from "@/lib/format";
import { buildWhatsAppBillingUrl } from "@/lib/whatsapp";
import {
  PaymentStatusBadge,
  StayStatusBadge,
  HousekeepingStatusBadge,
} from "@/components/StatusBadges";
import { CheckInModal, CheckInCandidate } from "@/components/CheckInModal";

interface ReservationItem {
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
    id: string;
    number: string;
    name: string;
    type: string;
    housekeepingStatus: string;
  };
  guest: {
    id: string;
    fullName: string;
    phone: string;
  };
}

interface DashboardData {
  todayISO: string;
  kpi: {
    checkInTodayCount: number;
    checkInPendingCount: number;
    checkOutTodayCount: number;
    checkOutPendingCount: number;
    availableRoomsToday: number;
    totalRooms: number;
    activeReceivables: number;
    unpaidReservationsCount: number;
    dirtyRoomsCount: number;
  };
  checkInsToday: ReservationItem[];
  checkOutsToday: ReservationItem[];
  inHouseGuests: ReservationItem[];
}

export function FrontDeskDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"CHECKIN" | "CHECKOUT" | "INHOUSE">("CHECKIN");
  const [checkInTarget, setCheckInTarget] = useState<CheckInCandidate | null>(null);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const reloadDashboard = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data dashboard.");
      const json = (await res.json()) as DashboardData;
      setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat dashboard.");
        return res.json() as Promise<DashboardData>;
      })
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

  const showBanner = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(null), 5000);
  };

  const handleCheckOut = async (reservation: ReservationItem) => {
    if (checkingOutId) return;
    setCheckingOutId(reservation.id);
    try {
      const res = await fetch(`/api/reservations/${reservation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CHECK_OUT" }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memproses Check-Out.");
      showBanner(
        json.message ||
          `Check-Out ${reservation.guest.fullName} berhasil! ${reservation.room.name} otomatis ditandai DIRTY.`
      );
      await reloadDashboard();
    } catch (err) {
      showBanner(
        err instanceof Error ? err.message : "Gagal memproses Check-Out."
      );
    } finally {
      setCheckingOutId(null);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const { kpi, checkInsToday, checkOutsToday, inHouseGuests, todayISO } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
            Ringkasan Harian Resepsionis • {formatDateFullID(todayISO)}
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
            Dashboard Front Desk Puri Guest House
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Pantau jadwal check-in, check-out, status pelunasan, dan kesiapan kamar hari ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/calendar"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-500 active:scale-95"
          >
            <CalendarPlus className="h-4 w-4" />
            Buat Reservasi Baru
          </Link>
          <button
            type="button"
            onClick={reloadDashboard}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Toast / Action Banner */}
      {banner && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-900 shadow-xs">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{banner}</span>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-slate-500">
            <span>Check-In Hari Ini</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <LogIn className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-950">
            {kpi.checkInTodayCount}{" "}
            <span className="text-sm font-bold text-slate-500">tamu</span>
          </div>
          <div className="mt-1.5 text-xs font-semibold text-emerald-700">
            {kpi.checkInPendingCount} menunggu kedatangan
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-slate-500">
            <span>Check-Out Hari Ini</span>
            <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
              <LogOut className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-950">
            {kpi.checkOutTodayCount}{" "}
            <span className="text-sm font-bold text-slate-500">kamar</span>
          </div>
          <div className="mt-1.5 text-xs font-semibold text-blue-700">
            {kpi.checkOutPendingCount} belum proses check-out
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-slate-500">
            <span>Kamar Tersedia Hari Ini</span>
            <div className="rounded-xl bg-teal-50 p-2 text-teal-600">
              <BedDouble className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-black text-teal-700">
            {kpi.availableRoomsToday}{" "}
            <span className="text-sm font-bold text-slate-400">
              / {kpi.totalRooms} kamar
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500">Siap dipesan malam ini</span>
            {kpi.dirtyRoomsCount > 0 && (
              <Link
                href="/housekeeping"
                className="inline-flex items-center gap-1 font-extrabold text-red-600 hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {kpi.dirtyRoomsCount} kotor
              </Link>
            )}
          </div>
        </div>

        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-amber-900">
            <span>Piutang / Sisa Tagihan Aktif</span>
            <div className="rounded-xl bg-amber-200/70 p-2 text-amber-800">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-950 sm:text-3xl">
            {formatRupiah(kpi.activeReceivables)}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-amber-900">
            <span>{kpi.unpaidReservationsCount} reservasi belum lunas</span>
            <Link href="/payments" className="font-extrabold underline">
              Cek Buku Kas
            </Link>
          </div>
        </div>
      </section>

      {/* Actionable Agenda Hari Ini */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-black text-slate-900">Agenda Hari Ini</h2>
            <p className="text-xs text-slate-500">
              Klik <strong>Proses Check-In</strong> untuk memverifikasi pelunasan atau{" "}
              <strong>Kirim WA</strong> untuk pengingat tagihan otomatis.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("CHECKIN")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeTab === "CHECKIN"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Check-In Hari Ini ({checkInsToday.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("CHECKOUT")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeTab === "CHECKOUT"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
              Check-Out Hari Ini ({checkOutsToday.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("INHOUSE")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeTab === "INHOUSE"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Sedang Menginap ({inHouseGuests.length})
            </button>
          </div>
        </div>

        {/* TAB 1: Daftar Check-In Hari Ini */}
        {activeTab === "CHECKIN" && (
          <div className="divide-y divide-slate-100">
            {checkInsToday.length === 0 ? (
              <div className="p-10 text-center text-sm font-semibold text-slate-400">
                Tidak ada jadwal Check-In untuk hari ini.
              </div>
            ) : (
              checkInsToday.map((resv) => {
                const waUrl = buildWhatsAppBillingUrl({
                  guestName: resv.guest.fullName,
                  phone: resv.guest.phone,
                  bookingCode: resv.bookingCode,
                  roomName: resv.room.name,
                  roomType: resv.room.type,
                  checkInDate: resv.checkInDate,
                  checkOutDate: resv.checkOutDate,
                  nights: resv.nights,
                  totalAmount: resv.totalAmount,
                  paidAmount: resv.paidAmount,
                  remainingBalance: resv.remainingBalance,
                });

                return (
                  <div
                    key={resv.id}
                    className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50/70 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-black text-white">
                          {resv.room.name} ({resv.room.type})
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {resv.bookingCode}
                        </span>
                        <StayStatusBadge stayStatus={resv.stayStatus} />
                        {resv.room.housekeepingStatus === "DIRTY" && (
                          <HousekeepingStatusBadge status="DIRTY" />
                        )}
                      </div>

                      <div className="text-lg font-black text-slate-900">
                        {resv.guest.fullName}{" "}
                        <span className="text-xs font-semibold text-slate-500">
                          ({resv.guest.phone})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                        <span>
                          {formatDateShortID(resv.checkInDate)} →{" "}
                          {formatDateShortID(resv.checkOutDate)} ({resv.nights} malam)
                        </span>
                        <span>•</span>
                        <span>Total: {formatRupiah(resv.totalAmount)}</span>
                        <PaymentStatusBadge
                          paymentStatus={resv.paymentStatus}
                          remainingBalance={resv.remainingBalance}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {resv.stayStatus === "BOOKED" ? (
                        <button
                          type="button"
                          onClick={() => setCheckInTarget(resv)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black text-white shadow-sm transition active:scale-95 ${
                            resv.remainingBalance > 0
                              ? "bg-amber-600 hover:bg-amber-700"
                              : "bg-emerald-600 hover:bg-emerald-700"
                          }`}
                        >
                          <LogIn className="h-4 w-4" />
                          Proses Check-In
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-2 text-xs font-extrabold text-blue-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Sudah Check-In
                        </span>
                      )}

                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Kirim WA
                      </a>

                      <Link
                        href={`/reservations/${resv.id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        Detail
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: Daftar Check-Out Hari Ini */}
        {activeTab === "CHECKOUT" && (
          <div className="divide-y divide-slate-100">
            {checkOutsToday.length === 0 ? (
              <div className="p-10 text-center text-sm font-semibold text-slate-400">
                Tidak ada jadwal Check-Out untuk hari ini.
              </div>
            ) : (
              checkOutsToday.map((resv) => (
                <div
                  key={resv.id}
                  className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50/70 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-blue-700 px-2.5 py-0.5 text-xs font-black text-white">
                        {resv.room.name} ({resv.room.type})
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {resv.bookingCode}
                      </span>
                      <StayStatusBadge stayStatus={resv.stayStatus} />
                    </div>
                    <div className="text-lg font-black text-slate-900">
                      {resv.guest.fullName}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                      <span>
                        Menginap: {formatDateShortID(resv.checkInDate)} →{" "}
                        {formatDateShortID(resv.checkOutDate)} ({resv.nights} malam)
                      </span>
                      <PaymentStatusBadge
                        paymentStatus={resv.paymentStatus}
                        remainingBalance={resv.remainingBalance}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {resv.stayStatus === "CHECKED_IN" ? (
                      <button
                        type="button"
                        disabled={checkingOutId === resv.id}
                        onClick={() => handleCheckOut(resv)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-slate-800 active:scale-95 disabled:opacity-60"
                      >
                        {checkingOutId === resv.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <LogOut className="h-4 w-4 text-amber-400" />
                        )}
                        Proses Check-Out
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Selesai Check-Out
                      </span>
                    )}

                    <Link
                      href={`/reservations/${resv.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      Detail
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: Sedang Menginap (In-House) */}
        {activeTab === "INHOUSE" && (
          <div className="divide-y divide-slate-100">
            {inHouseGuests.length === 0 ? (
              <div className="p-10 text-center text-sm font-semibold text-slate-400">
                Belum ada tamu yang sedang menginap saat ini.
              </div>
            ) : (
              inHouseGuests.map((resv) => (
                <div
                  key={resv.id}
                  className="flex flex-col justify-between gap-4 p-5 hover:bg-slate-50/70 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-blue-600 px-2.5 py-0.5 text-xs font-black text-white">
                        {resv.room.name} ({resv.room.type})
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {resv.bookingCode}
                      </span>
                      <PaymentStatusBadge
                        paymentStatus={resv.paymentStatus}
                        remainingBalance={resv.remainingBalance}
                      />
                    </div>
                    <div className="text-base font-black text-slate-900">
                      {resv.guest.fullName}
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      Check-Out: {formatDateShortID(resv.checkOutDate)} ({resv.nights} malam)
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={checkingOutId === resv.id}
                      onClick={() => handleCheckOut(resv)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Check-Out
                    </button>
                    <Link
                      href={`/reservations/${resv.id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      Detail &amp; Kas
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Check-In Payment Gate Modal */}
      {checkInTarget && (
        <CheckInModal
          reservation={checkInTarget}
          onClose={() => setCheckInTarget(null)}
          onSuccess={async (msg) => {
            setCheckInTarget(null);
            showBanner(msg);
            await reloadDashboard();
          }}
        />
      )}
    </div>
  );
}

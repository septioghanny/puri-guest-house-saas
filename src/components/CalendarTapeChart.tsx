"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  CheckCircle2,
  MessageCircle,
  ArrowRight,
  X,
  LogIn,
} from "lucide-react";
import {
  addDaysISO,
  calculateNights,
  formatDateShortID,
  formatDayColumn,
  formatRupiah,
} from "@/lib/format";
import { buildWhatsAppBillingUrl } from "@/lib/whatsapp";
import {
  NewReservationModal,
  ModalGuestOption,
  ModalRoomOption,
} from "@/components/NewReservationModal";
import {
  PaymentStatusBadge,
  StayStatusBadge,
  HousekeepingStatusBadge,
} from "@/components/StatusBadges";
import { CheckInModal } from "@/components/CheckInModal";

interface CalendarRoom extends ModalRoomOption {
  subtitle: string;
  address: string;
  capacityLabel: string;
  imageUrl: string;
  floor: number;
  capacity: number;
  housekeepingStatus: string;
}

interface CalendarReservation {
  id: string;
  bookingCode: string;
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  paymentStatus: string;
  stayStatus: string;
  bookingSource: string;
  notes: string | null;
  room: CalendarRoom;
  guest: {
    id: string;
    fullName: string;
    phone: string;
  };
}

const TOTAL_DAYS = 14;

function getBarColorClass(resv: CalendarReservation): string {
  if (resv.stayStatus === "CHECKED_OUT") {
    return "bg-slate-400 text-white border-slate-500 hover:bg-slate-500";
  }
  if (resv.stayStatus === "CHECKED_IN") {
    return "bg-blue-600 text-white border-blue-700 hover:bg-blue-700";
  }
  if (resv.paymentStatus === "LUNAS" || resv.remainingBalance <= 0) {
    return "bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700";
  }
  return "bg-amber-400 text-amber-950 border-amber-500 hover:bg-amber-500";
}

export function CalendarTapeChart() {
  const [todayISO, setTodayISO] = useState("");
  const [startDateISO, setStartDateISO] = useState("");
  const [rooms, setRooms] = useState<CalendarRoom[]>([]);
  const [unitFilter, setUnitFilter] = useState<string>("ALL");
  const [guests, setGuests] = useState<ModalGuestOption[]>([]);
  const [reservations, setReservations] = useState<CalendarReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [newBookingDefaults, setNewBookingDefaults] = useState<{
    roomId?: string;
    checkInDate?: string;
  } | null>(null);
  const [selectedReservation, setSelectedReservation] =
    useState<CalendarReservation | null>(null);
  const [checkInTarget, setCheckInTarget] = useState<CalendarReservation | null>(
    null
  );
  const [banner, setBanner] = useState<string | null>(null);

  const dates = useMemo(
    () =>
      startDateISO
        ? Array.from({ length: TOTAL_DAYS }, (_, idx) =>
            addDaysISO(startDateISO, idx)
          )
        : [],
    [startDateISO]
  );

  const windowEndISO = startDateISO ? addDaysISO(startDateISO, TOTAL_DAYS) : "";

  const visibleUnits = useMemo(
    () =>
      unitFilter === "ALL"
        ? rooms
        : rooms.filter((r) => r.id === unitFilter),
    [rooms, unitFilter]
  );

  const fetchAll = useCallback(async () => {
    try {
      setRefreshing(true);
      const [roomsRes, resvRes, guestsRes] = await Promise.all([
        fetch("/api/rooms", { cache: "no-store" }),
        fetch("/api/reservations", { cache: "no-store" }),
        fetch("/api/guests", { cache: "no-store" }),
      ]);
      const roomsJson = (await roomsRes.json()) as {
        rooms: CalendarRoom[];
        todayISO?: string;
      };
      const resvJson = (await resvRes.json()) as {
        reservations: CalendarReservation[];
      };
      const guestsJson = (await guestsRes.json()) as {
        guests: ModalGuestOption[];
      };
      if (roomsJson.todayISO) {
        setTodayISO(roomsJson.todayISO);
        setStartDateISO((prev) => prev || addDaysISO(roomsJson.todayISO!, -2));
      }
      setRooms(roomsJson.rooms || []);
      setReservations(
        (resvJson.reservations || []).filter((r) => r.stayStatus !== "CANCELLED")
      );
      setGuests(guestsJson.guests || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/rooms", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/reservations", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/guests", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([roomsJson, resvJson, guestsJson]) => {
        if (!active) return;
        const typedRooms = roomsJson as {
          rooms: CalendarRoom[];
          todayISO?: string;
        };
        const loadedRooms = typedRooms.rooms || [];
        if (typedRooms.todayISO) {
          setTodayISO(typedRooms.todayISO);
          setStartDateISO(addDaysISO(typedRooms.todayISO, -2));
        }
        setRooms(loadedRooms);
        setReservations(
          (
            (resvJson as { reservations: CalendarReservation[] }).reservations ||
            []
          ).filter((r) => r.stayStatus !== "CANCELLED")
        );
        setGuests((guestsJson as { guests: ModalGuestOption[] }).guests || []);

        // Tangkap query param ?bookUnit=<id> atau ?new=1 dari Dashboard Depan
        if (typeof window !== "undefined") {
          const sp = new URLSearchParams(window.location.search);
          const bookUnit = sp.get("bookUnit");
          const openNew = sp.get("new");
          if (bookUnit && loadedRooms.some((r) => r.id === bookUnit)) {
            setNewBookingDefaults({
              roomId: bookUnit,
              checkInDate: typedRooms.todayISO,
            });
          } else if (openNew === "1") {
            setNewBookingDefaults({ checkInDate: typedRooms.todayISO });
          }
        }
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

  if (loading || !startDateISO) {
    return (
      <div className="space-y-4">
        <div className="h-20 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-black text-slate-900 sm:text-2xl">
              Kalender Ketersediaan Cabang (14 Hari)
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Anti-double booking per cabang Full House. Klik sel tanggal kosong untuk
            pesan cepat, atau klik balok reservasi untuk detail &amp; pembayaran.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setStartDateISO((d) => addDaysISO(d, -7))}
              className="rounded-lg p-2 text-slate-700 hover:bg-white hover:shadow-xs"
              title="Minggu Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setStartDateISO(addDaysISO(todayISO, -2))}
              className="rounded-lg px-3 py-1.5 text-xs font-extrabold text-slate-800 hover:bg-white hover:shadow-xs"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setStartDateISO((d) => addDaysISO(d, 7))}
              className="rounded-lg p-2 text-slate-700 hover:bg-white hover:shadow-xs"
              title="Minggu Berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setNewBookingDefaults({ checkInDate: todayISO })}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-teal-600 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Buat Reservasi Baru
          </button>

          <button
            type="button"
            onClick={fetchAll}
            disabled={refreshing}
            className="rounded-xl border border-slate-300 bg-white p-2.5 text-slate-700 hover:bg-slate-50"
            title="Refresh Kalender"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Legend & Quick Branch Filter */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-slate-500">Status Warna:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-amber-400" />
            Booked / Baru DP
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-emerald-600" />
            Confirmed / Lunas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-blue-600" />
            Checked-In
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-slate-400" />
            Checked-Out
          </span>
        </div>

        {/* Filter Cabang: Semua Cabang (2) | Puri Guest House 1 | Puri Guest House 2 */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400">Filter Cabang:</span>
          <button
            type="button"
            onClick={() => setUnitFilter("ALL")}
            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
              unitFilter === "ALL"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Semua Cabang ({rooms.length})
          </button>
          {rooms.map((unit) => (
            <button
              key={unit.id}
              type="button"
              onClick={() => setUnitFilter(unit.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                unitFilter === unit.id
                  ? "bg-teal-500 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {unit.name}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>{banner}</span>
        </div>
      )}

      {/* Horizontal Tape Chart Matrix (2 Spacious Rows with Thumbnails) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <div className="min-w-[1120px]">
            {/* Date Header Row */}
            <div className="grid grid-cols-[260px_1fr] border-b-2 border-slate-200 bg-slate-50">
              <div className="sticky left-0 z-20 flex items-center border-r border-slate-200 bg-slate-100 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-700">
                Unit / Cabang Guest House
              </div>
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${TOTAL_DAYS}, minmax(60px, 1fr))`,
                }}
              >
                {dates.map((dateISO) => {
                  const col = formatDayColumn(dateISO);
                  const isToday = dateISO === todayISO;
                  return (
                    <div
                      key={dateISO}
                      className={`border-r border-slate-200 px-1 py-2.5 text-center last:border-r-0 ${
                        isToday ? "bg-teal-500 text-white" : "text-slate-700"
                      }`}
                    >
                      <div
                        className={`text-[10px] font-bold uppercase ${
                          isToday ? "text-teal-50" : "text-slate-400"
                        }`}
                      >
                        {isToday ? "HARI INI" : col.dayName}
                      </div>
                      <div className="text-base font-black leading-tight">
                        {col.dayNum}
                      </div>
                      <div
                        className={`text-[10px] font-semibold ${
                          isToday ? "text-teal-50" : "text-slate-500"
                        }`}
                      >
                        {col.monthShort}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Unit Rows */}
            <div className="divide-y divide-slate-200">
              {visibleUnits.map((unit) => {
                const unitBookings = reservations.filter(
                  (r) =>
                    r.roomId === unit.id &&
                    r.checkInDate < windowEndISO &&
                    r.checkOutDate > startDateISO
                );

                return (
                  <div
                    key={unit.id}
                    className="grid grid-cols-[260px_1fr] items-stretch"
                  >
                    {/* Sticky Unit Thumbnail & Info */}
                    <div className="sticky left-0 z-10 flex items-center gap-3 border-r border-slate-200 bg-white px-3.5 py-3">
                      <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={unit.imageUrl}
                          alt={unit.name}
                          className="h-full w-full object-cover"
                        />
                        <span
                          className={`absolute right-1 bottom-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                            unit.housekeepingStatus === "READY"
                              ? "bg-emerald-500"
                              : unit.housekeepingStatus === "CLEANING"
                                ? "bg-amber-500"
                                : "bg-red-500"
                          }`}
                          title={`Status Kebersihan: ${unit.housekeepingStatus}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-black text-slate-900">
                          {unit.name}
                        </div>
                        <div className="truncate text-[11px] font-semibold text-slate-500">
                          {unit.subtitle}
                        </div>
                        <div className="mt-0.5 text-xs font-extrabold text-teal-700">
                          {formatRupiah(unit.pricePerNight)}/mlm
                        </div>
                      </div>
                    </div>

                    {/* 14-Day Interactive Timeline Track (taller & cleaner) */}
                    <div className="relative min-h-[96px]">
                      <div
                        className="grid h-full"
                        style={{
                          gridTemplateColumns: `repeat(${TOTAL_DAYS}, minmax(60px, 1fr))`,
                        }}
                      >
                        {dates.map((dateISO) => {
                          const isToday = dateISO === todayISO;
                          return (
                            <button
                              key={dateISO}
                              type="button"
                              onClick={() =>
                                setNewBookingDefaults({
                                  roomId: unit.id,
                                  checkInDate: dateISO,
                                })
                              }
                              className={`h-full min-h-[96px] border-r border-slate-100 transition last:border-r-0 hover:bg-teal-50/70 ${
                                isToday ? "bg-teal-50/40" : ""
                              }`}
                              title={`Klik untuk pesan ${unit.name} mulai ${formatDateShortID(
                                dateISO
                              )}`}
                            />
                          );
                        })}
                      </div>

                      {/* Overlay Booking Bars */}
                      {unitBookings.map((resv) => {
                        const rawStartOffset = calculateNights(
                          startDateISO,
                          resv.checkInDate
                        );
                        const rawEndOffset = calculateNights(
                          startDateISO,
                          resv.checkOutDate
                        );

                        const clampedStart = Math.max(0, rawStartOffset);
                        const clampedEnd = Math.min(TOTAL_DAYS, rawEndOffset);
                        const spanCols = clampedEnd - clampedStart;
                        if (spanCols <= 0) return null;

                        const leftPct = (clampedStart / TOTAL_DAYS) * 100;
                        const widthPct = (spanCols / TOTAL_DAYS) * 100;

                        return (
                          <button
                            key={resv.id}
                            type="button"
                            onClick={() => setSelectedReservation(resv)}
                            style={{
                              left: `calc(${leftPct}% + 4px)`,
                              width: `calc(${widthPct}% - 8px)`,
                            }}
                            className={`absolute top-3 bottom-3 z-10 flex flex-col justify-center overflow-hidden rounded-xl border px-3 text-left shadow-sm transition active:scale-[0.99] ${getBarColorClass(
                              resv
                            )}`}
                            title={`${resv.guest.fullName} (${resv.bookingCode}) • ${formatDateShortID(
                              resv.checkInDate
                            )} - ${formatDateShortID(resv.checkOutDate)}`}
                          >
                            <div className="truncate text-xs font-black leading-tight sm:text-sm">
                              {resv.guest.fullName}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] font-bold opacity-90">
                              {resv.stayStatus === "CHECKED_IN"
                                ? `Menginap • ${resv.nights} mlm`
                                : resv.stayStatus === "CHECKED_OUT"
                                  ? `Selesai • ${resv.nights} mlm`
                                  : resv.remainingBalance <= 0
                                    ? `LUNAS • ${resv.nights} mlm`
                                    : resv.paidAmount > 0
                                      ? `DP (-${formatRupiah(resv.remainingBalance)})`
                                      : "BELUM BAYAR"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Detail Drawer when clicking any Booking Block */}
      {selectedReservation && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col justify-between bg-white shadow-2xl">
            <div className="overflow-y-auto p-6">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <div className="font-mono text-xs font-bold text-slate-500">
                    {selectedReservation.bookingCode}
                  </div>
                  <h3 className="mt-0.5 text-xl font-black text-slate-900">
                    {selectedReservation.guest.fullName}
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <StayStatusBadge stayStatus={selectedReservation.stayStatus} />
                    <PaymentStatusBadge
                      paymentStatus={selectedReservation.paymentStatus}
                      remainingBalance={selectedReservation.remainingBalance}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReservation(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 space-y-4 text-sm">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <div className="relative h-32 w-full bg-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedReservation.room.imageUrl}
                      alt={selectedReservation.room.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">
                        {selectedReservation.room.name}
                      </span>
                      <HousekeepingStatusBadge
                        status={selectedReservation.room.housekeepingStatus}
                      />
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-slate-600">
                      {formatDateShortID(selectedReservation.checkInDate)} →{" "}
                      {formatDateShortID(selectedReservation.checkOutDate)} (
                      {selectedReservation.nights} malam • Full House)
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      WhatsApp: {selectedReservation.guest.phone} • Sumber:{" "}
                      {selectedReservation.bookingSource}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Tagihan
                    </div>
                    <div className="mt-1 text-xs font-black text-slate-900">
                      {formatRupiah(selectedReservation.totalAmount)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <div className="text-[10px] font-bold uppercase text-emerald-700">
                      Dibayar
                    </div>
                    <div className="mt-1 text-xs font-black text-emerald-800">
                      {formatRupiah(selectedReservation.paidAmount)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <div className="text-[10px] font-bold uppercase text-amber-800">
                      Sisa
                    </div>
                    <div className="mt-1 text-xs font-black text-amber-950">
                      {formatRupiah(selectedReservation.remainingBalance)}
                    </div>
                  </div>
                </div>

                {selectedReservation.notes && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                    <div className="font-bold text-slate-800">Catatan:</div>
                    <p className="mt-1 whitespace-pre-line">
                      {selectedReservation.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 bg-slate-50 p-5">
              {selectedReservation.stayStatus === "BOOKED" && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedReservation;
                    setSelectedReservation(null);
                    setCheckInTarget(target);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-black text-white hover:bg-amber-700"
                >
                  <LogIn className="h-4 w-4" />
                  Proses Check-In
                </button>
              )}

              <Link
                href={`/reservations/${selectedReservation.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-black text-white hover:bg-slate-800"
              >
                Buka Detail &amp; Catat Pembayaran (DP/Lunas)
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href={buildWhatsAppBillingUrl({
                  guestName: selectedReservation.guest.fullName,
                  phone: selectedReservation.guest.phone,
                  bookingCode: selectedReservation.bookingCode,
                  roomName: selectedReservation.room.name,
                  roomType: selectedReservation.room.type,
                  address: selectedReservation.room.address,
                  checkInDate: selectedReservation.checkInDate,
                  checkOutDate: selectedReservation.checkOutDate,
                  nights: selectedReservation.nights,
                  totalAmount: selectedReservation.totalAmount,
                  paidAmount: selectedReservation.paidAmount,
                  remainingBalance: selectedReservation.remainingBalance,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-extrabold text-emerald-800 hover:bg-emerald-100"
              >
                <MessageCircle className="h-4 w-4" />
                Kirim Tagihan / Konfirmasi via WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal Buat Reservasi Baru */}
      {newBookingDefaults && (
        <NewReservationModal
          rooms={rooms}
          guests={guests}
          existingReservations={reservations}
          defaultRoomId={newBookingDefaults.roomId}
          defaultCheckInDate={newBookingDefaults.checkInDate || todayISO}
          onClose={() => setNewBookingDefaults(null)}
          onCreated={async (code) => {
            setNewBookingDefaults(null);
            showBanner(`Reservasi baru ${code} berhasil disimpan ke kalender!`);
            await fetchAll();
          }}
        />
      )}

      {/* Check-In Payment Gate Modal */}
      {checkInTarget && (
        <CheckInModal
          reservation={checkInTarget}
          onClose={() => setCheckInTarget(null)}
          onSuccess={async (msg) => {
            setCheckInTarget(null);
            showBanner(msg);
            await fetchAll();
          }}
        />
      )}
    </div>
  );
}

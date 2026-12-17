"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Brush,
  AlertTriangle,
  BedDouble,
  Loader2,
  User,
} from "lucide-react";
import { formatDateShortID, formatDateTimeID, formatRupiah } from "@/lib/format";
import { HousekeepingStatusBadge } from "@/components/StatusBadges";

interface HousekeepingRoom {
  id: string;
  number: string;
  name: string;
  type: string;
  floor: number;
  pricePerNight: number;
  capacity: number;
  housekeepingStatus: "READY" | "DIRTY" | "CLEANING" | string;
  lastCleanedAt: string | null;
  notes: string | null;
  occupancyStatus: "TERISI" | "KOSONG";
  currentReservation: {
    id: string;
    bookingCode: string;
    guestName: string;
    checkInDate: string;
    checkOutDate: string;
    paymentStatus: string;
  } | null;
  arrivingToday: {
    id: string;
    bookingCode: string;
    guestName: string;
    paymentStatus: string;
  } | null;
}

export function HousekeepingView() {
  const [rooms, setRooms] = useState<HousekeepingRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const reloadRooms = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/rooms", { cache: "no-store" });
      const data = (await res.json()) as { rooms: HousekeepingRoom[] };
      setRooms(data.rooms || []);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/rooms", { cache: "no-store" })
      .then((res) => res.json() as Promise<{ rooms: HousekeepingRoom[] }>)
      .then((data) => {
        if (active) setRooms(data.rooms || []);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateRoomStatus = async (
    room: HousekeepingRoom,
    nextStatus: "READY" | "CLEANING" | "DIRTY"
  ) => {
    if (updatingId) return;
    setUpdatingId(room.id);
    try {
      const res = await fetch(`/api/rooms/${room.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ housekeepingStatus: nextStatus }),
      });
      if (!res.ok) throw new Error("Gagal mengubah status kamar.");

      const labelMap = {
        READY: "SIAP PAKAI (READY)",
        CLEANING: "SEDANG DIBERSIHKAN",
        DIRTY: "KOTOR (DIRTY)",
      };
      setToast(`${room.name} diperbarui menjadi ${labelMap[nextStatus]}.`);
      setTimeout(() => setToast(null), 4000);
      await reloadRooms();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-52 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  const readyCount = rooms.filter((r) => r.housekeepingStatus === "READY").length;
  const dirtyCount = rooms.filter((r) => r.housekeepingStatus === "DIRTY").length;
  const cleaningCount = rooms.filter(
    (r) => r.housekeepingStatus === "CLEANING"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-black text-slate-900 sm:text-2xl">
              Housekeeping &amp; Kesiapan Kamar
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Saat tamu melakukan Check-Out, kamar otomatis berubah menjadi{" "}
            <strong className="text-red-700">KOTOR (DIRTY)</strong> agar tim kebersihan
            langsung mengetahuinya.
          </p>
        </div>

        <button
          type="button"
          onClick={reloadRooms}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh Status
        </button>
      </div>

      {/* Status Summary Chips */}
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center shadow-xs">
          <div className="text-xs font-extrabold uppercase text-emerald-800">
            Siap Pakai (Ready)
          </div>
          <div className="mt-1 text-3xl font-black text-emerald-900">
            {readyCount}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center shadow-xs">
          <div className="text-xs font-extrabold uppercase text-amber-900">
            Sedang Dibersihkan
          </div>
          <div className="mt-1 text-3xl font-black text-amber-950">
            {cleaningCount}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-center shadow-xs">
          <div className="text-xs font-extrabold uppercase text-red-800">
            Perlu Dibersihkan (Dirty)
          </div>
          <div className="mt-1 text-3xl font-black text-red-700">
            {dirtyCount}
          </div>
        </div>
      </section>

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Room Status Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => {
          const isDirty = room.housekeepingStatus === "DIRTY";
          const isCleaning = room.housekeepingStatus === "CLEANING";
          const isBusy = updatingId === room.id;

          return (
            <div
              key={room.id}
              className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-5 shadow-sm transition ${
                isDirty
                  ? "border-red-400 ring-2 ring-red-100"
                  : isCleaning
                    ? "border-amber-400 ring-2 ring-amber-100"
                    : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <BedDouble className="h-5 w-5 text-teal-600" />
                      <h2 className="text-lg font-black text-slate-900">
                        {room.name}
                      </h2>
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-slate-500">
                      Tipe {room.type} • Lantai {room.floor} •{" "}
                      {formatRupiah(room.pricePerNight)}/malam
                    </div>
                  </div>

                  {/* Occupancy Pill */}
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-black uppercase ${
                      room.occupancyStatus === "TERISI"
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {room.occupancyStatus === "TERISI" ? "TERISI" : "KOSONG"}
                  </span>
                </div>

                {/* Housekeeping Status Badge */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <HousekeepingStatusBadge status={room.housekeepingStatus} />
                  {room.lastCleanedAt && (
                    <span className="text-[11px] text-slate-400">
                      Bersih: {formatDateTimeID(room.lastCleanedAt)}
                    </span>
                  )}
                </div>

                {/* Active Stay / Arriving Info */}
                <div className="mt-4 space-y-2">
                  {room.currentReservation && (
                    <Link
                      href={`/reservations/${room.currentReservation.id}`}
                      className="flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-900 hover:bg-blue-100"
                    >
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <User className="h-3.5 w-3.5" />
                        {room.currentReservation.guestName}
                      </span>
                      <span className="font-semibold">
                        Out: {formatDateShortID(room.currentReservation.checkOutDate)}
                      </span>
                    </Link>
                  )}

                  {room.arrivingToday && (
                    <Link
                      href={`/reservations/${room.arrivingToday.id}`}
                      className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                    >
                      <span>Check-In Hari Ini: {room.arrivingToday.guestName}</span>
                      <span className="underline">Detail</span>
                    </Link>
                  )}

                  {room.notes && (
                    <p className="text-xs text-slate-500">{room.notes}</p>
                  )}
                </div>
              </div>

              {/* 1-Tap Housekeeping Progression Buttons */}
              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                {isDirty && (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateRoomStatus(room, "CLEANING")}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-black text-slate-950 shadow-xs transition hover:bg-amber-400 active:scale-95 disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Brush className="h-4 w-4" />
                      )}
                      Mulai Bersihkan
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateRoomStatus(room, "READY")}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-emerald-500 active:scale-95 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Tandai Ready
                    </button>
                  </>
                )}

                {isCleaning && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateRoomStatus(room, "READY")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-xs transition hover:bg-emerald-500 active:scale-95 disabled:opacity-60"
                  >
                    {isBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Tandai Siap Pakai / Ready
                  </button>
                )}

                {room.housekeepingStatus === "READY" && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => updateRoomStatus(room, "DIRTY")}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    Tandai Perlu Dibersihkan (Dirty)
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

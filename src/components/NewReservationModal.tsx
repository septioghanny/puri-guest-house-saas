"use client";

import { useState, useMemo } from "react";
import {
  X,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  Users,
  Loader2,
  CalendarDays,
} from "lucide-react";
import {
  addDaysISO,
  calculateNights,
  formatDateShortID,
  formatRupiah,
  getTodayISO,
} from "@/lib/format";

export interface ModalRoomOption {
  id: string;
  number: string;
  name: string;
  subtitle?: string;
  type: string;
  capacityLabel?: string;
  imageUrl?: string;
  pricePerNight: number;
}

export interface ModalGuestOption {
  id: string;
  fullName: string;
  phone: string;
}

export interface ExistingCalendarReservation {
  id: string;
  bookingCode: string;
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  stayStatus: string;
  guest: { fullName: string };
}

interface NewReservationModalProps {
  rooms: ModalRoomOption[];
  guests: ModalGuestOption[];
  existingReservations: ExistingCalendarReservation[];
  defaultRoomId?: string;
  defaultCheckInDate?: string;
  onClose: () => void;
  onCreated: (bookingCode: string) => void;
}

export function NewReservationModal({
  rooms,
  guests,
  existingReservations,
  defaultRoomId,
  defaultCheckInDate,
  onClose,
  onCreated,
}: NewReservationModalProps) {
  const initialCheckIn = defaultCheckInDate || getTodayISO();
  const [roomId, setRoomId] = useState(defaultRoomId || rooms[0]?.id || "");
  const [checkInDate, setCheckInDate] = useState(initialCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(addDaysISO(initialCheckIn, 1));
  const [guestMode, setGuestMode] = useState<"EXISTING" | "NEW">("EXISTING");
  const [guestId, setGuestId] = useState(guests[0]?.id || "");
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestPhone, setNewGuestPhone] = useState("");
  const [newGuestNotes, setNewGuestNotes] = useState("");
  const [bookingSource, setBookingSource] = useState("WhatsApp");
  const [notes, setNotes] = useState("");

  // Optional DP awal
  const [initialDpAmount, setInitialDpAmount] = useState("");
  const [initialDpMethod, setInitialDpMethod] = useState("Transfer Bank");
  const [initialDpRef, setInitialDpRef] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const nights = useMemo(() => {
    if (!checkInDate || !checkOutDate) return 0;
    return calculateNights(checkInDate, checkOutDate);
  }, [checkInDate, checkOutDate]);

  const totalAmount =
    selectedRoom && nights > 0 ? selectedRoom.pricePerNight * nights : 0;

  // CLIENT-SIDE STRICT ANTI-DOUBLE BOOKING CHECK
  const conflict = useMemo(() => {
    if (!roomId || !checkInDate || !checkOutDate || nights < 1) return null;
    return existingReservations.find(
      (r) =>
        r.roomId === roomId &&
        (r.stayStatus === "BOOKED" || r.stayStatus === "CHECKED_IN") &&
        checkInDate < r.checkOutDate &&
        checkOutDate > r.checkInDate
    );
  }, [roomId, checkInDate, checkOutDate, nights, existingReservations]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || conflict || nights < 1) return;

    setSubmitting(true);
    setServerError(null);

    try {
      const payload = {
        roomId,
        checkInDate,
        checkOutDate,
        bookingSource,
        notes,
        ...(guestMode === "EXISTING"
          ? { guestId }
          : {
              newGuest: {
                fullName: newGuestName,
                phone: newGuestPhone,
                notes: newGuestNotes,
              },
            }),
        initialDpAmount: Number(initialDpAmount || 0),
        initialDpMethod,
        initialDpReference: initialDpRef,
      };

      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        reservation?: { bookingCode: string };
        error?: string;
      };

      if (!res.ok || !data.reservation) {
        throw new Error(data.error || "Gagal menyimpan reservasi baru.");
      }

      onCreated(data.reservation.bookingCode);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-5 w-5 text-teal-400" />
            <div>
              <h2 className="text-lg font-black leading-tight">
                Buat Reservasi Baru (Full House)
              </h2>
              <p className="text-[11px] font-medium text-slate-300">
                Pilih cabang Puri Guest House Semarang yang akan disewa penuh
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[82vh] space-y-5 overflow-y-auto p-6">
          {/* Visual Radio Cards: Pilih Cabang Guest House */}
          <div>
            <label className="mb-2 block text-xs font-extrabold uppercase text-slate-700">
              Pilih Cabang Guest House *
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {rooms.map((unit) => {
                const selected = roomId === unit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => setRoomId(unit.id)}
                    className={`flex items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition ${
                      selected
                        ? "border-teal-500 bg-teal-50/70 ring-2 ring-teal-200"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={unit.imageUrl || "/images/puri-guest-house-1.jpg"}
                        alt={unit.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-sm font-black text-slate-900">
                          {unit.name}
                        </span>
                        {selected && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                        )}
                      </div>
                      <div className="truncate text-[11px] font-semibold text-slate-500">
                        {unit.subtitle || unit.type}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs font-black text-teal-700">
                        <span>{formatRupiah(unit.pricePerNight)}/mlm</span>
                        {unit.capacityLabel && (
                          <span className="text-[10px] font-bold text-slate-500">
                            {unit.capacityLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tanggal & Sumber Booking */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Tanggal Check-In
              </label>
              <input
                type="date"
                required
                value={checkInDate}
                onChange={(e) => {
                  const nextIn = e.target.value;
                  setCheckInDate(nextIn);
                  if (nextIn >= checkOutDate) {
                    setCheckOutDate(addDaysISO(nextIn, 1));
                  }
                }}
                className="w-full rounded-xl border-2 border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Tanggal Check-Out
              </label>
              <input
                type="date"
                required
                min={addDaysISO(checkInDate, 1)}
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Sumber Booking
              </label>
              <select
                value={bookingSource}
                onChange={(e) => setBookingSource(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-teal-500"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Instagram">Instagram (@puri.guesthouse.id)</option>
                <option value="Walk-in">Walk-in (Langsung)</option>
                <option value="Telepon">Telepon</option>
                <option value="OTA">OTA (Traveloka/Tiket/dll)</option>
              </select>
            </div>
          </div>

          {/* ANTI-DOUBLE BOOKING ALERT */}
          {conflict ? (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-red-400 bg-red-50 p-4 text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
              <div>
                <div className="font-black text-red-700">
                  TIDAK BISA DIPESAN — JADWAL CABANG BENTROK (DOUBLE BOOKING)!
                </div>
                <p className="mt-1 text-xs font-semibold leading-relaxed">
                  <strong>{selectedRoom?.name}</strong> sudah dipesan penuh (Full House)
                  oleh <strong>{conflict.guest.fullName}</strong> ({conflict.bookingCode})
                  untuk tanggal {formatDateShortID(conflict.checkInDate)} s/d{" "}
                  {formatDateShortID(conflict.checkOutDate)}. Silakan pilih cabang lain
                  atau geser tanggal menginap.
                </p>
              </div>
            </div>
          ) : nights >= 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
              <div className="flex items-center gap-2 font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span>
                  {selectedRoom?.name} tersedia • {nights} malam ×{" "}
                  {formatRupiah(selectedRoom?.pricePerNight || 0)}
                </span>
              </div>
              <div className="text-lg font-black text-emerald-950">
                Total: {formatRupiah(totalAmount)}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800">
              Tanggal Check-Out harus minimal 1 hari setelah tanggal Check-In.
            </div>
          )}

          {/* Data Tamu (Existing vs Quick Create New Guest) */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase text-slate-700">
                Data Tamu
              </span>
              <div className="flex rounded-xl bg-slate-200 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setGuestMode("EXISTING")}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                    guestMode === "EXISTING"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Tamu Terdaftar
                </button>
                <button
                  type="button"
                  onClick={() => setGuestMode("NEW")}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                    guestMode === "NEW"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Tamu Baru
                </button>
              </div>
            </div>

            {guestMode === "EXISTING" ? (
              <select
                value={guestId}
                onChange={(e) => setGuestId(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-teal-500"
              >
                {guests.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.fullName} — {g.phone}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Nama Lengkap Tamu *
                  </label>
                  <input
                    type="text"
                    required
                    value={newGuestName}
                    onChange={(e) => setNewGuestName(e.target.value)}
                    placeholder="Contoh: Agus Salim"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Nomor WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newGuestPhone}
                    onChange={(e) => setNewGuestPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Catatan Preferensi Tamu (Opsional)
                  </label>
                  <input
                    type="text"
                    value={newGuestNotes}
                    onChange={(e) => setNewGuestNotes(e.target.value)}
                    placeholder="Contoh: Rombongan wisuda 8 orang, butuh parkir 2 mobil"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Input DP Awal Opsional */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold uppercase text-slate-700">
                  Pembayaran DP Awal (Opsional)
                </div>
                <div className="text-[11px] text-slate-500">
                  Kosongkan jika tamu belum transfer DP.
                </div>
              </div>

              {totalAmount > 0 && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setInitialDpAmount(String(Math.round(totalAmount * 0.5)))
                    }
                    className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900 hover:bg-amber-200"
                  >
                    DP 50% ({formatRupiah(Math.round(totalAmount * 0.5))})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInitialDpAmount(String(totalAmount))}
                    className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-900 hover:bg-emerald-200"
                  >
                    Lunas 100%
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  Nominal DP (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalAmount || undefined}
                  value={initialDpAmount}
                  onChange={(e) => setInitialDpAmount(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-black outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  Metode Bayar
                </label>
                <select
                  value={initialDpMethod}
                  onChange={(e) => setInitialDpMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Tunai">Tunai</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  No. Referensi (Opsional)
                </label>
                <input
                  type="text"
                  value={initialDpRef}
                  onChange={(e) => setInitialDpRef(e.target.value)}
                  placeholder="Misal: TRF-BCA-01"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Catatan Reservasi */}
          <div>
            <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
              Catatan Reservasi (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Rombongan 8 orang, estimasi tiba pukul 15.00 WIB"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          {serverError && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
              {serverError}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || Boolean(conflict) || nights < 1}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan Reservasi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Brush,
  AlertTriangle,
  Home,
  Loader2,
  User,
  MapPin,
  Users,
  Pencil,
  X,
  CalendarPlus,
  CalendarClock,
} from "lucide-react";
import { formatDateShortID, formatDateTimeID, formatRupiah } from "@/lib/format";
import { HousekeepingStatusBadge } from "@/components/StatusBadges";

interface PropertyUnitCardData {
  id: string;
  number: string;
  name: string;
  subtitle: string;
  type: string;
  address: string;
  facilities: string;
  capacityLabel: string;
  imageUrl: string;
  floor: number;
  pricePerNight: number;
  capacity: number;
  housekeepingStatus: "READY" | "DIRTY" | "CLEANING" | string;
  lastCleanedAt: string | null;
  notes: string | null;
  occupancyStatus: "TERISI" | "KOSONG";
  liveOccupancyBadge: "CHECK_IN_HARI_INI" | "TERISI" | "TERSEDIA";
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
    checkInDate: string;
    checkOutDate: string;
    paymentStatus: string;
  } | null;
  nextBooking: {
    id: string;
    bookingCode: string;
    guestName: string;
    checkInDate: string;
    checkOutDate: string;
    paymentStatus: string;
  } | null;
}

export function HousekeepingView() {
  const [units, setUnits] = useState<PropertyUnitCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Edit Unit Rate / Info Modal
  const [editingUnit, setEditingUnit] = useState<PropertyUnitCardData | null>(
    null
  );
  const [editPrice, setEditPrice] = useState("");
  const [editSubtitle, setEditSubtitle] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editCapacityLabel, setEditCapacityLabel] = useState("");
  const [editFacilities, setEditFacilities] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const reloadUnits = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/rooms", { cache: "no-store" });
      const data = (await res.json()) as { rooms: PropertyUnitCardData[] };
      setUnits(data.rooms || []);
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
      .then((res) => res.json() as Promise<{ rooms: PropertyUnitCardData[] }>)
      .then((data) => {
        if (active) setUnits(data.rooms || []);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const updateUnitStatus = async (
    unit: PropertyUnitCardData,
    nextStatus: "READY" | "CLEANING" | "DIRTY"
  ) => {
    if (updatingId) return;
    setUpdatingId(unit.id);
    try {
      const res = await fetch(`/api/rooms/${unit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ housekeepingStatus: nextStatus }),
      });
      if (!res.ok) throw new Error("Gagal mengubah status kebersihan unit.");

      const labelMap = {
        READY: "SIAP PAKAI (READY)",
        CLEANING: "SEDANG DIBERSIHKAN",
        DIRTY: "KOTOR (DIRTY)",
      };
      showToast(`${unit.name} diperbarui menjadi ${labelMap[nextStatus]}.`);
      await reloadUnits();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const openEditModal = (unit: PropertyUnitCardData) => {
    setEditingUnit(unit);
    setEditPrice(String(unit.pricePerNight));
    setEditSubtitle(unit.subtitle);
    setEditAddress(unit.address);
    setEditCapacityLabel(unit.capacityLabel);
    setEditFacilities(unit.facilities);
    setEditNotes(unit.notes || "");
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUnit || savingEdit) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/rooms/${editingUnit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pricePerNight: Number(editPrice),
          subtitle: editSubtitle,
          address: editAddress,
          capacityLabel: editCapacityLabel,
          facilities: editFacilities,
          notes: editNotes,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan perubahan unit.");

      setEditingUnit(null);
      showToast(`Tarif & detail ${editingUnit.name} berhasil diperbarui.`);
      await reloadUnits();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[1, 2].map((n) => (
          <div key={n} className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  const readyCount = units.filter((r) => r.housekeepingStatus === "READY").length;
  const dirtyCount = units.filter((r) => r.housekeepingStatus === "DIRTY").length;
  const cleaningCount = units.filter(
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
              Unit &amp; Kebersihan Cabang (Full House)
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Kelola tarif per malam, fasilitas, dan kesiapan kebersihan{" "}
            <strong>Puri Guest House 1 &amp; 2</strong>. Saat tamu Check-Out, unit otomatis
            menjadi <strong className="text-red-700">KOTOR (DIRTY)</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={reloadUnits}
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
            {readyCount} <span className="text-sm font-bold">/ {units.length}</span>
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

      {/* Large 2-Column Showcase Cards for Puri Guest House 1 & 2 */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {units.map((unit) => {
          const isDirty = unit.housekeepingStatus === "DIRTY";
          const isCleaning = unit.housekeepingStatus === "CLEANING";
          const isBusy = updatingId === unit.id;
          const facilityChips = unit.facilities
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

          return (
            <div
              key={unit.id}
              className={`flex flex-col justify-between overflow-hidden rounded-3xl border-2 bg-white shadow-sm transition ${
                isDirty
                  ? "border-red-400 ring-2 ring-red-100"
                  : isCleaning
                    ? "border-amber-400 ring-2 ring-amber-100"
                    : "border-slate-200"
              }`}
            >
              <div>
                {/* Property Photo Banner */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={unit.imageUrl}
                    alt={unit.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-slate-950/35" />

                  <div className="absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-black uppercase shadow-sm ${
                        unit.occupancyStatus === "TERISI"
                          ? "bg-blue-600 text-white"
                          : unit.liveOccupancyBadge === "CHECK_IN_HARI_INI"
                            ? "bg-amber-500 text-slate-950"
                            : "bg-emerald-600 text-white"
                      }`}
                    >
                      {unit.occupancyStatus === "TERISI"
                        ? "TERISI"
                        : unit.liveOccupancyBadge === "CHECK_IN_HARI_INI"
                          ? "CHECK-IN HARI INI"
                          : "KOSONG / TERSEDIA"}
                    </span>
                    <HousekeepingStatusBadge status={unit.housekeepingStatus} />
                  </div>

                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
                    <div>
                      <span className="rounded bg-white/20 px-2 py-0.5 font-mono text-[10px] font-extrabold backdrop-blur-xs">
                        {unit.number}
                      </span>
                      <h2 className="mt-1 flex items-center gap-2 text-2xl font-black leading-tight">
                        <Home className="h-5 w-5 text-teal-300" />
                        {unit.name}
                      </h2>
                      <div className="text-xs font-semibold text-slate-200">
                        {unit.subtitle}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-950/80 px-3.5 py-2 text-right backdrop-blur-xs">
                      <div className="text-lg font-black text-amber-400">
                        {formatRupiah(unit.pricePerNight)}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-300">
                        / malam (1 rumah full)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Details Body */}
                <div className="space-y-4 p-5">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-start gap-2 font-semibold text-slate-700">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      <span>{unit.address}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-bold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-4 w-4 text-teal-600" />
                        {unit.capacityLabel}
                      </span>
                      {unit.lastCleanedAt && (
                        <span className="text-[11px] font-semibold text-slate-400">
                          • Terakhir bersih: {formatDateTimeID(unit.lastCleanedAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Facilities Pills */}
                  <div>
                    <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Fasilitas Unit Full House
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {facilityChips.map((item, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Active Stay & Next Check-In Preview */}
                  <div className="space-y-2">
                    {unit.currentReservation && (
                      <Link
                        href={`/reservations/${unit.currentReservation.id}`}
                        className="flex items-center justify-between rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900 hover:bg-blue-100"
                      >
                        <span className="inline-flex items-center gap-1.5 font-extrabold">
                          <User className="h-3.5 w-3.5" />
                          Sedang Menginap: {unit.currentReservation.guestName}
                        </span>
                        <span className="font-bold">
                          Out: {formatDateShortID(unit.currentReservation.checkOutDate)}
                        </span>
                      </Link>
                    )}

                    {unit.nextBooking && (
                      <Link
                        href={`/reservations/${unit.nextBooking.id}`}
                        className="flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 hover:bg-amber-100"
                      >
                        <span className="inline-flex items-center gap-1.5 font-extrabold">
                          <CalendarClock className="h-3.5 w-3.5 text-amber-700" />
                          Check-In Berikutnya: {unit.nextBooking.guestName}
                        </span>
                        <span className="font-bold">
                          {formatDateShortID(unit.nextBooking.checkInDate)}
                        </span>
                      </Link>
                    )}

                    {unit.notes && (
                      <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                        Catatan: {unit.notes}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Controls: Housekeeping 1-Tap + Edit Tarif & Pesan Unit */}
              <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/70 p-5">
                <div className="flex flex-wrap gap-2">
                  {isDirty && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => updateUnitStatus(unit, "CLEANING")}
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
                        onClick={() => updateUnitStatus(unit, "READY")}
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
                      onClick={() => updateUnitStatus(unit, "READY")}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-emerald-500 active:scale-95 disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Tandai Siap Pakai / Ready
                    </button>
                  )}

                  {unit.housekeepingStatus === "READY" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateUnitStatus(unit, "DIRTY")}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      Tandai Perlu Bersih (Dirty)
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(unit)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5 text-teal-600" />
                    Edit Tarif &amp; Info Unit
                  </button>
                  <Link
                    href={`/calendar?bookUnit=${unit.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2.5 text-xs font-black text-white shadow-xs hover:bg-teal-600"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    + Pesan Unit Ini
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Modal Edit Tarif & Info Unit (untuk Owner / Admin) */}
      {editingUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="my-auto w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-bold uppercase text-teal-700">
                  Pengaturan Cabang ({editingUnit.number})
                </div>
                <h3 className="text-lg font-black text-slate-900">
                  Edit Tarif &amp; Info {editingUnit.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingUnit(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                    Tarif per Malam (Rp) *
                  </label>
                  <input
                    type="number"
                    min={50000}
                    step={10000}
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base font-black text-slate-900 outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                    Kapasitas Tamu
                  </label>
                  <input
                    type="text"
                    value={editCapacityLabel}
                    onChange={(e) => setEditCapacityLabel(e.target.value)}
                    placeholder="Contoh: Hingga 8–10 tamu"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Subtitle / Tipe Rumah
                </label>
                <input
                  type="text"
                  value={editSubtitle}
                  onChange={(e) => setEditSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Alamat Lengkap Cabang
                </label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Fasilitas (pisahkan dengan koma)
                </label>
                <textarea
                  rows={3}
                  value={editFacilities}
                  onChange={(e) => setEditFacilities(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Catatan Internal Unit
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>

              {editError && (
                <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-black text-white hover:bg-teal-600 disabled:opacity-60"
                >
                  {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

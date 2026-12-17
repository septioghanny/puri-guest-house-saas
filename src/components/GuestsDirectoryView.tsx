"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  MessageCircle,
  UserPlus,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  X,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { formatDateShortID, formatRupiah } from "@/lib/format";
import {
  buildSimpleWhatsAppUrl,
  buildWhatsAppBillingUrl,
} from "@/lib/whatsapp";
import { PaymentStatusBadge, StayStatusBadge } from "@/components/StatusBadges";

interface GuestReservationSummary {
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
  room: {
    name: string;
    number: string;
    type: string;
  };
}

interface GuestRow {
  id: string;
  fullName: string;
  phone: string;
  idNumber: string | null;
  email: string | null;
  notes: string | null;
  totalStays: number;
  totalSpent: number;
  totalBilled: number;
  outstandingBalance: number;
  latestReservation: GuestReservationSummary | null;
  reservations: GuestReservationSummary[];
}

export function GuestsDirectoryView() {
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Guest Form
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const reloadGuests = useCallback(async (searchText: string) => {
    try {
      const url = searchText.trim()
        ? `/api/guests?q=${encodeURIComponent(searchText.trim())}`
        : "/api/guests";
      const res = await fetch(url, { cache: "no-store" });
      const data = (await res.json()) as { guests: GuestRow[] };
      setGuests(data.guests || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const url = query.trim()
      ? `/api/guests?q=${encodeURIComponent(query.trim())}`
      : "/api/guests";
    fetch(url, { cache: "no-store" })
      .then((res) => res.json() as Promise<{ guests: GuestRow[] }>)
      .then((data) => {
        if (active) setGuests(data.guests || []);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, notes }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menambah tamu.");
      setShowAddModal(false);
      setFullName("");
      setPhone("");
      setNotes("");
      setToast("Data tamu baru berhasil ditambahkan ke direktori CRM.");
      setTimeout(() => setToast(null), 4000);
      await reloadGuests(query);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan data tamu."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-black text-slate-900 sm:text-2xl">
              CRM Direktori Tamu &amp; Tagihan WhatsApp
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Riwayat menginap, total belanja, preferensi kamar, dan kirim pesan WhatsApp
            1-klik tanpa biaya API tambahan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-teal-500 active:scale-95"
        >
          <UserPlus className="h-4 w-4" />
          Tambah Tamu Baru
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Search Bar & Guest List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama tamu, nomor WhatsApp, atau catatan..."
              className="w-full rounded-xl border border-slate-300 py-2.5 pr-4 pl-10 text-sm font-semibold outline-none focus:border-teal-500"
            />
          </div>
          <div className="text-xs font-bold text-slate-500">
            Menampilkan {guests.length} profil tamu
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : guests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm font-semibold text-slate-400">
            Tidak ada profil tamu yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {guests.map((guest) => {
              const isExpanded = expandedId === guest.id;
              const latest = guest.latestReservation;
              const waUrl = latest
                ? buildWhatsAppBillingUrl({
                    guestName: guest.fullName,
                    phone: guest.phone,
                    bookingCode: latest.bookingCode,
                    roomName: latest.room.name,
                    roomType: latest.room.type,
                    checkInDate: latest.checkInDate,
                    checkOutDate: latest.checkOutDate,
                    nights: latest.nights,
                    totalAmount: latest.totalAmount,
                    paidAmount: latest.paidAmount,
                    remainingBalance: latest.remainingBalance,
                  })
                : buildSimpleWhatsAppUrl(guest.phone, guest.fullName);

              return (
                <div key={guest.id} className="py-4">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-black text-slate-900">
                          {guest.fullName}
                        </h2>
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                          {guest.phone}
                        </span>
                        {guest.outstandingBalance > 0 && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900">
                            Sisa Tagihan: {formatRupiah(guest.outstandingBalance)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                        <span>
                          Total Menginap: <strong>{guest.totalStays}×</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Total Belanja Dibayar:{" "}
                          <strong className="text-emerald-700">
                            {formatRupiah(guest.totalSpent)}
                          </strong>
                        </span>
                      </div>

                      {guest.notes && (
                        <p className="text-xs text-slate-500">
                          Preferensi: {guest.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-emerald-500"
                      >
                        <MessageCircle className="h-4 w-4" />
                        {latest ? "Kirim Tagihan WA" : "Chat WhatsApp"}
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : guest.id)
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Riwayat ({guest.reservations.length})
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Stay History */}
                  {isExpanded && (
                    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      {guest.reservations.length === 0 ? (
                        <div className="text-xs font-semibold text-slate-400">
                          Belum ada riwayat menginap.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {guest.reservations.map((r) => (
                            <div
                              key={r.id}
                              className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono font-bold text-slate-600">
                                    {r.bookingCode}
                                  </span>
                                  <span className="font-extrabold text-slate-900">
                                    {r.room.name} ({r.room.type})
                                  </span>
                                  <StayStatusBadge stayStatus={r.stayStatus} />
                                  <PaymentStatusBadge
                                    paymentStatus={r.paymentStatus}
                                    remainingBalance={r.remainingBalance}
                                  />
                                </div>
                                <div className="text-slate-500">
                                  {formatDateShortID(r.checkInDate)} →{" "}
                                  {formatDateShortID(r.checkOutDate)} ({r.nights} malam) •
                                  Total {formatRupiah(r.totalAmount)}
                                </div>
                              </div>

                              <Link
                                href={`/reservations/${r.id}`}
                                className="inline-flex w-fit items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800"
                              >
                                Detail
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Tambah Tamu Baru */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-black text-slate-900">
                Tambah Profil Tamu Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddGuest} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Fajar Nugroho"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Nomor WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Catatan / Preferensi (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Suka kamar tenang, tidak merokok"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>

              {formError && (
                <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-black text-white hover:bg-teal-500 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Tamu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

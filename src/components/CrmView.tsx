"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  HeartHandshake,
  RefreshCw,
  Star,
  MessageSquareHeart,
  Users,
  Repeat,
  Plus,
  Loader2,
  CheckCircle2,
  MessageCircle,
  Crown,
  Phone,
  Mail,
  Search,
  UserPlus,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  X,
} from "lucide-react";
import { formatRupiah, formatDateShortID } from "@/lib/format";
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
    address: string;
  };
}

interface GuestStat {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  notes: string | null;
  stayCount: number;
  completedStays: number;
  totalSpend: number;
  outstandingBalance: number;
  lastStay: string | null;
  tier: "GOLD" | "SILVER" | "REGULER" | "BARU";
  latestReservation: GuestReservationSummary | null;
  reservations: GuestReservationSummary[];
}

interface Feedback {
  id: string;
  rating: number;
  aspect: string;
  comment: string | null;
  createdAt: string;
  guest: { id: string; fullName: string };
  reservation: {
    id: string;
    bookingCode: string;
    checkOutDate: string;
    room?: { name: string };
  };
}

interface ReservationLite {
  id: string;
  bookingCode: string;
  guestName: string;
  unitName: string;
  checkOutDate: string;
  stayStatus: string;
}

interface Interaction {
  id: string;
  type: string;
  channel: string;
  summary: string;
  status: string;
  followUpAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  guest: { id: string; fullName: string; phone: string };
}

type Tab = "direktori" | "loyalitas" | "feedback" | "interaksi";

const TIER_STYLE: Record<string, string> = {
  GOLD: "bg-amber-100 text-amber-900",
  SILVER: "bg-slate-200 text-slate-700",
  REGULER: "bg-blue-100 text-blue-800",
  BARU: "bg-emerald-100 text-emerald-800",
};

const TYPE_LABEL: Record<string, string> = {
  FOLLOW_UP: "Follow-Up",
  KOMPLAIN: "Komplain",
  APRESIASI: "Apresiasi",
  PROMO: "Promo",
};

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${
            n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
          }`}
        />
      ))}
    </span>
  );
}

export function CrmView() {
  const [guests, setGuests] = useState<GuestStat[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [reservations, setReservations] = useState<ReservationLite[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>("direktori");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGuestId, setExpandedGuestId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [showInteractionForm, setShowInteractionForm] = useState(false);
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);

  // Add Guest Modal State
  const [newFullName, setNewFullName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [addGuestError, setAddGuestError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const reloadAll = useCallback(async () => {
    try {
      setRefreshing(true);
      const [fbRes, intRes] = await Promise.all([
        fetch("/api/crm/feedback", { cache: "no-store" }),
        fetch("/api/crm/interactions", { cache: "no-store" }),
      ]);
      const fbData = (await fbRes.json()) as {
        feedbacks: Feedback[];
        guests: GuestStat[];
        reservations: ReservationLite[];
      };
      const intData = (await intRes.json()) as {
        interactions: Interaction[];
      };
      setFeedbacks(fbData.feedbacks || []);
      setGuests(fbData.guests || []);
      setReservations(fbData.reservations || []);
      setInteractions(intData.interactions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/crm/feedback", { cache: "no-store" }).then(
        (r) =>
          r.json() as Promise<{
            feedbacks: Feedback[];
            guests: GuestStat[];
            reservations: ReservationLite[];
          }>
      ),
      fetch("/api/crm/interactions", { cache: "no-store" }).then(
        (r) =>
          r.json() as Promise<{
            interactions: Interaction[];
          }>
      ),
    ])
      .then(([fbData, intData]) => {
        if (!active) return;
        setFeedbacks(fbData.feedbacks || []);
        setGuests(fbData.guests || []);
        setReservations(fbData.reservations || []);
        setInteractions(intData.interactions || []);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.fullName.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q) ||
        (g.notes && g.notes.toLowerCase().includes(q))
    );
  }, [guests, searchQuery]);

  const avgRating = useMemo(
    () =>
      feedbacks.length
        ? feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length
        : 0,
    [feedbacks]
  );
  const repeatGuests = useMemo(
    () => guests.filter((g) => g.stayCount >= 2).length,
    [guests]
  );
  const totalSpentAllGuests = useMemo(
    () => guests.reduce((sum, g) => sum + g.totalSpend, 0),
    [guests]
  );
  const openInteractions = useMemo(
    () => interactions.filter((i) => i.status === "OPEN").length,
    [interactions]
  );

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyId) return;
    setBusyId("add-guest");
    setAddGuestError(null);
    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newFullName,
          phone: newPhone,
          notes: newNotes,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan tamu baru.");
      setShowAddGuestModal(false);
      setNewFullName("");
      setNewPhone("");
      setNewNotes("");
      showToast("Profil tamu baru berhasil ditambahkan ke CRM.");
      await reloadAll();
    } catch (err) {
      setAddGuestError(
        err instanceof Error ? err.message : "Gagal menyimpan tamu."
      );
    } finally {
      setBusyId(null);
    }
  };

  const submitFeedback = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (busyId) return;
    setBusyId("new-feedback");
    try {
      const res = await fetch("/api/crm/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId: String(fd.get("reservationId") || ""),
          rating: Number(fd.get("rating") || 0),
          aspect: String(fd.get("aspect") || ""),
          comment: String(fd.get("comment") || ""),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error);
      showToast("Feedback tamu berhasil dicatat.");
      setShowFeedbackForm(false);
      await reloadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan feedback.");
    } finally {
      setBusyId(null);
    }
  };

  const submitInteraction = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (busyId) return;
    setBusyId("new-interaction");
    try {
      const res = await fetch("/api/crm/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId: String(fd.get("guestId") || ""),
          type: String(fd.get("type") || ""),
          channel: String(fd.get("channel") || "WhatsApp"),
          summary: String(fd.get("summary") || ""),
          followUpAt: String(fd.get("followUpAt") || "") || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error);
      showToast("Interaksi tamu berhasil dicatat.");
      setShowInteractionForm(false);
      await reloadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mencatat interaksi.");
    } finally {
      setBusyId(null);
    }
  };

  const resolveInteraction = async (interaction: Interaction) => {
    if (busyId) return;
    setBusyId(interaction.id);
    try {
      const res = await fetch(`/api/crm/interactions/${interaction.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "DONE" }),
      });
      if (!res.ok) throw new Error();
      showToast(
        `Interaksi "${TYPE_LABEL[interaction.type] ?? interaction.type}" untuk ${interaction.guest.fullName} ditandai selesai.`
      );
      await reloadAll();
    } catch {
      showToast("Gagal memperbarui status interaksi.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-black text-slate-900 sm:text-2xl">
              CRM &amp; Direktori Tamu Puri Guest House
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Data tamu terpadu: direktori kontak, loyalitas repeat order, feedback
            kepuasan, dan follow-up WhatsApp 1-klik — sinkron langsung dari ERP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddGuestModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-teal-600 active:scale-95"
          >
            <UserPlus className="h-4 w-4" />
            Tambah Tamu Baru
          </button>
          <button
            type="button"
            onClick={reloadAll}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-xs font-extrabold uppercase text-slate-500">
            <Users className="h-3.5 w-3.5" /> Total Tamu
          </div>
          <div className="mt-1 text-3xl font-black text-slate-900">
            {guests.length}
          </div>
          <div className="text-[11px] font-semibold text-slate-400">
            Terdaftar di database CRM
          </div>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-xs font-extrabold uppercase text-blue-800">
            <Repeat className="h-3.5 w-3.5" /> Repeat Order
          </div>
          <div className="mt-1 text-3xl font-black text-blue-800">
            {repeatGuests}
          </div>
          <div className="text-[11px] font-semibold text-blue-700">
            Tamu memesan ≥ 2 kali
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-xs font-extrabold uppercase text-emerald-800">
            <Crown className="h-3.5 w-3.5" /> Total Belanja Masuk
          </div>
          <div className="mt-1 text-xl font-black text-emerald-900 sm:text-2xl">
            {formatRupiah(totalSpentAllGuests)}
          </div>
          <div className="text-[11px] font-semibold text-emerald-800">
            Sinkron dengan buku kas ERP
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-xs font-extrabold uppercase text-amber-900">
            <Star className="h-3.5 w-3.5" /> Rating Rata-rata
          </div>
          <div className="mt-1 text-3xl font-black text-amber-950">
            {avgRating ? avgRating.toFixed(1) : "—"}
          </div>
          <div className="text-[11px] font-semibold text-amber-900">
            {feedbacks.length} feedback • {openInteractions} follow-up aktif
          </div>
        </div>
      </section>

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* 4 Unified CRM Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "direktori", label: `Direktori Tamu (${guests.length})`, icon: Users },
            { key: "loyalitas", label: "Loyalitas & Tier", icon: Crown },
            { key: "feedback", label: `Feedback (${feedbacks.length})`, icon: Star },
            {
              key: "interaksi",
              label: `Follow-Up (${openInteractions} Aktif)`,
              icon: MessageSquareHeart,
            },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition sm:text-sm ${
              tab === key
                ? "bg-teal-500 text-white shadow-sm"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ================= TAB 1: DIREKTORI TAMU (UNIFIED) ================= */}
      {tab === "direktori" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama tamu, nomor WhatsApp, atau preferensi..."
                className="w-full rounded-xl border border-slate-300 py-2.5 pr-4 pl-10 text-sm font-semibold outline-none focus:border-teal-500"
              />
            </div>
            <div className="text-xs font-bold text-slate-500">
              Menampilkan {filteredGuests.length} dari {guests.length} tamu
            </div>
          </div>

          {filteredGuests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm font-semibold text-slate-400">
              Tidak ada profil tamu yang cocok dengan pencarian Anda.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredGuests.map((guest) => {
                const isExpanded = expandedGuestId === guest.id;
                const latest = guest.latestReservation;
                const waUrl = latest
                  ? buildWhatsAppBillingUrl({
                      guestName: guest.fullName,
                      phone: guest.phone,
                      bookingCode: latest.bookingCode,
                      roomName: latest.room.name,
                      roomType: latest.room.type,
                      address: latest.room.address,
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
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${TIER_STYLE[guest.tier]}`}
                          >
                            {guest.tier}
                          </span>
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
                            Total Reservasi: <strong>{guest.stayCount}×</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Total Belanja Dibayar:{" "}
                            <strong className="text-emerald-700">
                              {formatRupiah(guest.totalSpend)}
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
                            setExpandedGuestId(isExpanded ? null : guest.id)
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

                    {isExpanded && (
                      <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        {guest.reservations.length === 0 ? (
                          <div className="text-xs font-semibold text-slate-400">
                            Belum ada riwayat sewa unit.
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
                                      {r.room.name}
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
      )}

      {/* ================= TAB 2: LOYALITAS & TIER ================= */}
      {tab === "loyalitas" && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tamu</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3 text-center">Total Menginap</th>
                  <th className="px-4 py-3 text-right">Total Belanja Masuk</th>
                  <th className="px-4 py-3 text-right">Sisa Tagihan</th>
                  <th className="px-4 py-3">Jadwal Terakhir</th>
                  <th className="px-4 py-3 text-center">Hubungi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {guests.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{g.fullName}</div>
                      <div className="text-xs font-semibold text-slate-400">
                        {g.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-black ${TIER_STYLE[g.tier]}`}
                      >
                        {g.tier}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-black text-slate-900">
                      {g.stayCount}x
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">
                      {formatRupiah(g.totalSpend)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        g.outstandingBalance > 0
                          ? "text-red-600"
                          : "text-slate-400"
                      }`}
                    >
                      {formatRupiah(g.outstandingBalance)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-500">
                      {g.lastStay ? formatDateShortID(g.lastStay) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <a
                          href={buildSimpleWhatsAppUrl(g.phone, g.fullName)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Kirim WhatsApp"
                          className="rounded-lg bg-emerald-100 p-2 text-emerald-800 transition hover:bg-emerald-200"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                        <a
                          href={`tel:${g.phone}`}
                          title="Telepon"
                          className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                        >
                          <Phone className="h-4 w-4" />
                        </a>
                        {g.email && (
                          <a
                            href={`mailto:${g.email}`}
                            title="Email"
                            className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                          >
                            <Mail className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500">
            Tier loyalitas properti Full House: <strong>GOLD</strong> ≥ 3x sewa,{" "}
            <strong>SILVER</strong> 2x (Repeat Order), <strong>REGULER</strong> 1x,{" "}
            <strong>BARU</strong> belum pernah memesan.
          </div>
        </section>
      )}

      {/* ================= TAB 3: FEEDBACK ================= */}
      {tab === "feedback" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-900">
              Feedback &amp; Kepuasan Tamu
            </h2>
            <button
              type="button"
              onClick={() => setShowFeedbackForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-600"
            >
              <Plus className="h-4 w-4" /> Catat Feedback
            </button>
          </div>

          {showFeedbackForm && (
            <form
              onSubmit={submitFeedback}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-4"
            >
              <label className="text-xs font-bold text-slate-600 md:col-span-2">
                Reservasi *
                <select
                  name="reservationId"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  <option value="">— Pilih reservasi —</option>
                  {reservations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.bookingCode} — {r.guestName} ({r.unitName})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Aspek Penilaian *
                <select
                  name="aspect"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  <option value="">— Pilih aspek —</option>
                  {["Kebersihan", "Pelayanan", "Kenyamanan", "Nilai Harga"].map(
                    (a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    )
                  )}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Rating (1–5) *
                <input
                  name="rating"
                  type="number"
                  min={1}
                  max={5}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600 md:col-span-3">
                Komentar Tamu
                <input
                  name="comment"
                  placeholder="Catatan pujian / saran dari tamu"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={busyId === "new-feedback"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {busyId === "new-feedback" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Simpan Feedback
                </button>
              </div>
            </form>
          )}

          {/* Rata-rata per aspek */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {["Kebersihan", "Pelayanan", "Kenyamanan", "Nilai Harga"].map(
              (aspect) => {
                const list = feedbacks.filter((f) => f.aspect === aspect);
                const avg = list.length
                  ? list.reduce((s, f) => s + f.rating, 0) / list.length
                  : 0;
                return (
                  <div
                    key={aspect}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="text-xs font-extrabold uppercase text-slate-500">
                      {aspect}
                    </div>
                    <div className="mt-1 text-2xl font-black text-slate-900">
                      {avg ? avg.toFixed(1) : "—"}
                      <span className="text-sm font-bold text-slate-400">/5</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${(avg / 5) * 100}%` }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-slate-400">
                      {list.length} penilaian
                    </div>
                  </div>
                );
              }
            )}
          </div>

          <div className="space-y-3">
            {feedbacks.map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">
                      {f.guest.fullName}
                    </div>
                    <div className="text-xs font-semibold text-slate-400">
                      {f.reservation.bookingCode}
                      {f.reservation.room?.name ? ` • ${f.reservation.room.name}` : ""} •
                      Check-out {formatDateShortID(f.reservation.checkOutDate)} •{" "}
                      {f.aspect}
                    </div>
                  </div>
                  <Stars rating={f.rating} />
                </div>
                {f.comment && (
                  <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm font-medium text-slate-600">
                    “{f.comment}”
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================= TAB 4: INTERAKSI & FOLLOW-UP ================= */}
      {tab === "interaksi" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-900">
              Interaksi &amp; Follow-Up Tamu
            </h2>
            <button
              type="button"
              onClick={() => setShowInteractionForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-600"
            >
              <Plus className="h-4 w-4" /> Catat Interaksi
            </button>
          </div>

          {showInteractionForm && (
            <form
              onSubmit={submitInteraction}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-5"
            >
              <label className="text-xs font-bold text-slate-600">
                Tamu *
                <select
                  name="guestId"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  <option value="">— Pilih tamu —</option>
                  {guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.fullName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Jenis *
                <select
                  name="type"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  <option value="">— Pilih —</option>
                  {Object.entries(TYPE_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Kanal
                <select
                  name="channel"
                  defaultValue="WhatsApp"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  {["WhatsApp", "Telepon", "Email"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Tanggal Follow-Up
                <input
                  name="followUpAt"
                  type="date"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Ringkasan *
                <input
                  name="summary"
                  required
                  placeholder="Contoh: ingatkan DP Puri Guest House 2"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <div className="flex items-end md:col-span-5">
                <button
                  type="submit"
                  disabled={busyId === "new-interaction"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {busyId === "new-interaction" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Simpan Interaksi
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {interactions.map((it) => {
              const isBusy = busyId === it.id;
              const isOpen = it.status === "OPEN";
              return (
                <div
                  key={it.id}
                  className={`rounded-2xl border bg-white p-5 shadow-sm ${
                    isOpen
                      ? "border-amber-300 ring-2 ring-amber-100"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {it.guest.fullName}
                        </span>
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-black text-blue-800">
                          {TYPE_LABEL[it.type] ?? it.type}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                            isOpen
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {isOpen ? "TERBUKA" : "SELESAI"}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                          via {it.channel}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-medium text-slate-600">
                        {it.summary}
                      </p>
                      <div className="mt-1 text-xs font-semibold text-slate-400">
                        Dicatat {formatDateShortID(it.createdAt)}
                        {it.followUpAt
                          ? ` • Follow-up ${formatDateShortID(it.followUpAt)}`
                          : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOpen && (
                        <>
                          <a
                            href={buildSimpleWhatsAppUrl(
                              it.guest.phone,
                              it.guest.fullName
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-black text-white transition hover:bg-emerald-500"
                          >
                            <MessageCircle className="h-4 w-4" /> Kirim WA
                          </a>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => resolveInteraction(it)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Selesai
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal Tambah Tamu Baru */}
      {showAddGuestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-black text-slate-900">
                Tambah Profil Tamu Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddGuestModal(false)}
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
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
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
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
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
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Contoh: Suka Puri Guest House 1 (2 lantai)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
                />
              </div>

              {addGuestError && (
                <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                  {addGuestError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyId === "add-guest"}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-black text-white hover:bg-teal-600 disabled:opacity-60"
                >
                  {busyId === "add-guest" && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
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

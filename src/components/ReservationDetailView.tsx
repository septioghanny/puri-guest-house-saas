"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MessageCircle,
  LogIn,
  LogOut,
  Wallet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Loader2,
  XCircle,
  Eye,
  X,
  BedDouble,
  User,
  Copy,
  Printer,
} from "lucide-react";
import {
  formatDateShortID,
  formatDateTimeID,
  formatRupiah,
} from "@/lib/format";
import {
  buildWhatsAppBillingMessage,
  buildWhatsAppBillingUrl,
} from "@/lib/whatsapp";
import {
  PaymentStatusBadge,
  StayStatusBadge,
  HousekeepingStatusBadge,
} from "@/components/StatusBadges";
import { CheckInModal } from "@/components/CheckInModal";

interface PaymentRecord {
  id: string;
  amount: number;
  category: string;
  method: string;
  referenceNo: string | null;
  note: string | null;
  proofUrl: string | null;
  paidAt: string;
}

interface ReservationDetailData {
  id: string;
  bookingCode: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  pricePerNight: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  paymentStatus: string;
  stayStatus: string;
  bookingSource: string;
  notes: string | null;
  checkInOverrideReason: string | null;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  room: {
    id: string;
    number: string;
    name: string;
    type: string;
    address: string;
    imageUrl: string;
    housekeepingStatus: string;
  };
  guest: {
    id: string;
    fullName: string;
    phone: string;
    email: string | null;
    notes: string | null;
  };
  payments: PaymentRecord[];
}

export function ReservationDetailView({ reservationId }: { reservationId: string }) {
  const [resv, setResv] = useState<ReservationDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Payment Form State
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<"DP" | "PELUNASAN" | "DEPOSIT">("DP");
  const [method, setMethod] = useState("Transfer Bank");
  const [referenceNo, setReferenceNo] = useState("");
  const [note, setNote] = useState("");
  const [proofDataUrl, setProofDataUrl] = useState<string | null>(null);
  const [proofFileName, setProofFileName] = useState<string | null>(null);
  const [savingPayment, setSavingPayment] = useState(false);

  // Modal & Preview state
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [copiedWa, setCopiedWa] = useState(false);
  const paymentSectionRef = useRef<HTMLDivElement | null>(null);

  const reloadDetail = useCallback(async () => {
    try {
      const res = await fetch(`/api/reservations/${reservationId}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Reservasi tidak ditemukan.");
      const data = (await res.json()) as { reservation: ReservationDetailData };
      setResv(data.reservation);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat detail reservasi."
      );
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/reservations/${reservationId}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Reservasi tidak ditemukan.");
        return res.json() as Promise<{ reservation: ReservationDetailData }>;
      })
      .then((data) => {
        if (active) {
          setResv(data.reservation);
          setErrorMsg(null);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Gagal memuat detail reservasi."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reservationId]);

  const showToast = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(null), 5000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setProofDataUrl(null);
      setProofFileName(null);
      return;
    }
    setProofFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProofDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resv || savingPayment) return;

    const numericAmount = Math.round(Number(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg("Masukkan nominal pembayaran yang valid.");
      return;
    }

    setSavingPayment(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/reservations/${resv.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          category,
          method,
          referenceNo,
          note,
          proofDataUrl,
        }),
      });
      const json = (await res.json()) as {
        reservation?: ReservationDetailData;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.reservation) {
        throw new Error(json.error || "Gagal mencatat pembayaran.");
      }

      setResv(json.reservation);
      setAmount("");
      setReferenceNo("");
      setNote("");
      setProofDataUrl(null);
      setProofFileName(null);
      showToast(
        json.message ||
          `Pembayaran ${formatRupiah(numericAmount)} berhasil dicatat!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan pembayaran."
      );
    } finally {
      setSavingPayment(false);
    }
  };

  const handleStayAction = async (action: "CHECK_OUT" | "CANCEL") => {
    if (!resv || actionBusy) return;
    setActionBusy(action);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/reservations/${resv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json()) as {
        reservation?: ReservationDetailData;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.reservation) {
        throw new Error(json.error || "Gagal memperbarui status reservasi.");
      }
      setResv(json.reservation);
      showToast(json.message || "Status reservasi diperbarui.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memproses aksi."
      );
    } finally {
      setActionBusy(null);
    }
  };

  const scrollToPaymentForm = () => {
    if (resv && resv.remainingBalance > 0) {
      setAmount(String(resv.remainingBalance));
      setCategory("PELUNASAN");
    }
    paymentSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!resv) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
        <p className="font-bold text-red-700">
          {errorMsg || "Reservasi tidak ditemukan."}
        </p>
        <Link
          href="/calendar"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Kalender
        </Link>
      </div>
    );
  }

  const waParams = {
    guestName: resv.guest.fullName,
    phone: resv.guest.phone,
    bookingCode: resv.bookingCode,
    roomName: resv.room.name,
    roomType: resv.room.type,
    address: resv.room.address,
    checkInDate: resv.checkInDate,
    checkOutDate: resv.checkOutDate,
    nights: resv.nights,
    totalAmount: resv.totalAmount,
    paidAmount: resv.paidAmount,
    remainingBalance: resv.remainingBalance,
  };

  const waUrl = buildWhatsAppBillingUrl(waParams);

  const handleCopyWaText = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppBillingMessage(waParams));
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      showToast("Gagal menyalin teks ke clipboard.");
    }
  };

  const dp50Amount = Math.round(resv.totalAmount * 0.5);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Kalender Cabang
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900">
              {resv.bookingCode}
            </h1>
            <StayStatusBadge stayStatus={resv.stayStatus} />
            <PaymentStatusBadge
              paymentStatus={resv.paymentStatus}
              remainingBalance={resv.remainingBalance}
            />
          </div>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            {resv.guest.fullName} ({resv.guest.phone}) • {resv.room.name} ({resv.room.type}) •{" "}
            {formatDateShortID(resv.checkInDate)} s/d {formatDateShortID(resv.checkOutDate)} (
            {resv.nights} malam)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {resv.stayStatus === "BOOKED" && (
            <button
              type="button"
              onClick={() => setShowCheckInModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-black text-white shadow-sm transition active:scale-95 ${
                resv.remainingBalance > 0
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              <LogIn className="h-4 w-4" />
              Proses Check-In
            </button>
          )}

          {resv.stayStatus === "CHECKED_IN" && (
            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() => handleStayAction("CHECK_OUT")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
            >
              {actionBusy === "CHECK_OUT" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4 text-amber-400" />
              )}
              Proses Check-Out
            </button>
          )}

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-extrabold text-emerald-800 hover:bg-emerald-100"
          >
            <MessageCircle className="h-4 w-4" />
            Kirim Tagihan WA
          </a>

          <button
            type="button"
            onClick={handleCopyWaText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Copy className="h-4 w-4" />
            {copiedWa ? "Tersalin!" : "Salin Teks WA"}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Cetak Nota
          </button>

          {resv.stayStatus === "BOOKED" && (
            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() => handleStayAction("CANCEL")}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <XCircle className="h-4 w-4" />
              Batalkan
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>{banner}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800">
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Override Audit Banner jika tamu di-check-in dengan alasan khusus */}
      {resv.checkInOverrideReason && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <div className="font-black">
              Catatan Audit Override Check-In (Belum Lunas)
            </div>
            <p className="mt-0.5 font-semibold">
              Alasan tercatat: &ldquo;{resv.checkInOverrideReason}&rdquo;
            </p>
          </div>
        </div>
      )}

      {/* Ringkasan Keuangan (Financial Summary) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-extrabold uppercase text-slate-500">
            Total Tagihan ({resv.nights} malam)
          </div>
          <div className="mt-1.5 text-3xl font-black text-slate-950">
            {formatRupiah(resv.totalAmount)}
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-500">
            {formatRupiah(resv.pricePerNight)} × {resv.nights} malam
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <div className="text-xs font-extrabold uppercase text-emerald-800">
            Total Sudah Dibayar
          </div>
          <div className="mt-1.5 text-3xl font-black text-emerald-900">
            {formatRupiah(resv.paidAmount)}
          </div>
          <div className="mt-1 text-xs font-semibold text-emerald-700">
            Dari {resv.payments.length} transaksi tercatat
          </div>
        </div>

        <div
          className={`rounded-2xl border-2 p-5 shadow-sm ${
            resv.remainingBalance > 0
              ? "border-amber-400 bg-amber-50"
              : "border-emerald-300 bg-white"
          }`}
        >
          <div className="text-xs font-extrabold uppercase text-slate-600">
            Sisa Tagihan
          </div>
          <div
            className={`mt-1.5 text-3xl font-black ${
              resv.remainingBalance > 0 ? "text-red-700" : "text-emerald-700"
            }`}
          >
            {formatRupiah(resv.remainingBalance)}
          </div>
          <div className="mt-1 text-xs font-bold text-slate-600">
            {resv.remainingBalance > 0
              ? "Perlu dilunasi sebelum/saat Check-In"
              : "✓ Sudah lunas seluruhnya"}
          </div>
        </div>
      </section>

      {/* Main Grid: Form Catat Pembayaran + Detail Kamar/Tamu + Riwayat Pembayaran */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: Form Catat Pembayaran (DP / Pelunasan) */}
        <div
          id="catat-pembayaran"
          ref={paymentSectionRef}
          className="rounded-2xl border-2 border-slate-900 bg-white p-5 shadow-sm print:hidden lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Wallet className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-black text-slate-900">
              Catat Pembayaran (DP / Pelunasan)
            </h2>
          </div>

          {/* Quick-Fill Buttons */}
          {resv.remainingBalance > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setAmount(String(Math.min(dp50Amount, resv.remainingBalance)));
                  setCategory("DP");
                }}
                className="flex-1 rounded-xl bg-amber-100 px-3 py-2 text-xs font-black text-amber-950 transition hover:bg-amber-200"
              >
                Bayar DP 50% ({formatRupiah(Math.min(dp50Amount, resv.remainingBalance))})
              </button>
              <button
                type="button"
                onClick={() => {
                  setAmount(String(resv.remainingBalance));
                  setCategory("PELUNASAN");
                }}
                className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white transition hover:bg-emerald-500"
              >
                Lunasi Sisa ({formatRupiah(resv.remainingBalance)})
              </button>
            </div>
          )}

          <form onSubmit={handleRecordPayment} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Nominal Pembayaran (Rp) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Contoh: 250000"
                className="w-full rounded-xl border-2 border-slate-300 px-4 py-2.5 text-lg font-black text-slate-950 outline-none focus:border-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "DP" | "PELUNASAN" | "DEPOSIT")
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-teal-600"
                >
                  <option value="DP">DP (Uang Muka)</option>
                  <option value="PELUNASAN">PELUNASAN</option>
                  <option value="DEPOSIT">DEPOSIT</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                  Metode Bayar
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-teal-600"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Tunai">Tunai</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                No. Referensi / Mutasi Bank (Opsional)
              </label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="Contoh: TRF-BCA-99812"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Catatan Pembayaran (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Transfer dari rekening istri tamu"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>

            {/* Upload Bukti Transfer */}
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Upload Bukti Transfer / Struk (Opsional)
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-600 transition hover:border-teal-500 hover:bg-teal-50/40">
                <Upload className="h-4 w-4 text-teal-600" />
                <span>
                  {proofFileName
                    ? `File dipilih: ${proofFileName}`
                    : "Pilih foto bukti transfer (PNG/JPG/WebP)"}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {proofDataUrl && (
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={proofDataUrl}
                    alt="Preview bukti transfer"
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                  <div className="flex-1 text-xs font-semibold text-slate-600">
                    Siap diunggah saat tombol Simpan ditekan.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProofDataUrl(null);
                      setProofFileName(null);
                    }}
                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingPayment}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-500 disabled:opacity-60"
            >
              {savingPayment && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan Pembayaran ke Buku Kas
            </button>
          </form>
        </div>

        {/* RIGHT: Riwayat Pembayaran & Info Tamu/Kamar */}
        <div className="space-y-5 lg:col-span-7">
          {/* Info Ringkas Kamar & Tamu */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                <User className="h-4 w-4 text-teal-600" />
                Profil Tamu
              </div>
              <div className="mt-2 text-base font-black text-slate-900">
                {resv.guest.fullName}
              </div>
              <div className="text-xs font-semibold text-slate-600">
                WA: {resv.guest.phone}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Sumber: <strong>{resv.bookingSource}</strong>
              </div>
              {resv.guest.notes && (
                <div className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                  Preferensi: {resv.guest.notes}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                <BedDouble className="h-4 w-4 text-teal-600" />
                Unit Cabang &amp; Status Kebersihan
              </div>
              <div className="mt-2 flex items-center gap-3">
                {resv.room.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resv.room.imageUrl}
                    alt={resv.room.name}
                    className="h-14 w-16 shrink-0 rounded-xl object-cover"
                  />
                )}
                <div>
                  <div className="text-base font-black text-slate-900">
                    {resv.room.name}
                  </div>
                  <div className="mt-1">
                    <HousekeepingStatusBadge status={resv.room.housekeepingStatus} />
                  </div>
                </div>
              </div>
              {resv.notes && (
                <div className="mt-2 rounded-lg bg-slate-50 p-2 text-xs whitespace-pre-line text-slate-600">
                  {resv.notes}
                </div>
              )}
            </div>
          </div>

          {/* Tabel Riwayat Pembayaran */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-slate-700" />
                <h2 className="text-base font-black text-slate-900">
                  Riwayat Pembayaran Bertahap (Ledger)
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                {resv.payments.length} transaksi
              </span>
            </div>

            {resv.payments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm font-semibold text-slate-400">
                Belum ada pembayaran DP maupun pelunasan tercatat untuk reservasi ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-500">
                      <th className="py-2.5 pr-3">Waktu</th>
                      <th className="py-2.5 pr-3">Kategori</th>
                      <th className="py-2.5 pr-3">Metode &amp; Ref</th>
                      <th className="py-2.5 pr-3 text-right">Nominal</th>
                      <th className="py-2.5 text-center">Bukti</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {resv.payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-3 font-medium text-slate-600">
                          {formatDateTimeID(pay.paidAt)}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-md px-2 py-0.5 font-black ${
                              pay.category === "PELUNASAN"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {pay.category}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-bold text-slate-800">
                            {pay.method}
                          </div>
                          {(pay.referenceNo || pay.note) && (
                            <div className="text-[11px] text-slate-500">
                              {[pay.referenceNo, pay.note].filter(Boolean).join(" • ")}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-right text-sm font-black text-emerald-700">
                          {formatRupiah(pay.amount)}
                        </td>
                        <td className="py-3 text-center">
                          {pay.proofUrl ? (
                            <button
                              type="button"
                              onClick={() => setPreviewImage(pay.proofUrl)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 font-bold text-teal-700 hover:bg-teal-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Lihat
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Preview Bukti Transfer */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-xl rounded-2xl bg-white p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute -top-3 -right-3 rounded-full bg-slate-900 p-2 text-white shadow-lg"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImage}
              alt="Bukti Transfer Pembayaran"
              className="max-h-[75vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Check-In Payment Gate Modal */}
      {showCheckInModal && (
        <CheckInModal
          reservation={resv}
          onClose={() => setShowCheckInModal(false)}
          onScrollToPayment={scrollToPaymentForm}
          onSuccess={async (msg) => {
            setShowCheckInModal(false);
            showToast(msg);
            await reloadDetail();
          }}
        />
      )}
    </div>
  );
}

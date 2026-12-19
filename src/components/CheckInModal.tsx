"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ShieldAlert,
  Wallet,
  CheckCircle2,
  Sparkles,
  X,
  Loader2,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

export interface CheckInCandidate {
  id: string;
  bookingCode: string;
  remainingBalance: number;
  totalAmount: number;
  paidAmount: number;
  guest: {
    fullName: string;
  };
  room: {
    name: string;
    type: string;
    housekeepingStatus: string;
  };
}

interface CheckInModalProps {
  reservation: CheckInCandidate;
  onClose: () => void;
  onSuccess: (message: string) => void;
  /** Opsional: jika modal dibuka di halaman /reservations/[id], langsung scroll ke form bayar */
  onScrollToPayment?: () => void;
}

export function CheckInModal({
  reservation,
  onClose,
  onSuccess,
  onScrollToPayment,
}: CheckInModalProps) {
  const router = useRouter();
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasUnpaidBalance = reservation.remainingBalance > 0;
  const isRoomDirty = reservation.room.housekeepingStatus === "DIRTY";

  const handlePayNow = () => {
    onClose();
    if (onScrollToPayment) {
      onScrollToPayment();
    } else {
      router.push(`/reservations/${reservation.id}#catat-pembayaran`);
    }
  };

  const executeCheckIn = async (reason?: string) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/reservations/${reservation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CHECK_IN",
          ...(reason ? { overrideReason: reason } : {}),
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses Check-In.");
      }
      onSuccess(data.message || "Tamu berhasil Check-In.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan saat Check-In."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (overrideReason.trim().length < 3) {
      setErrorMsg("Alasan khusus wajib diisi minimal 3 karakter untuk audit.");
      return;
    }
    await executeCheckIn(overrideReason.trim());
  };

  // ============================================================================
  // CASE 1: RED CHECK-IN PAYMENT GATE (remainingBalance > 0)
  // ============================================================================
  if (hasUnpaidBalance) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div className="w-full max-w-lg overflow-hidden rounded-3xl border-4 border-red-600 bg-white shadow-2xl">
          {/* High-Contrast Red Warning Banner */}
          <div className="flex items-start justify-between gap-3 bg-red-600 px-6 py-5 text-white">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-red-600 shadow">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-red-100">
                  Gerbang Pembayaran Check-In
                </div>
                <h2 className="mt-0.5 text-xl font-black leading-tight">
                  PERINGATAN PEMBAYARAN!
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-red-700/80 p-1.5 text-white hover:bg-red-800"
              aria-label="Tutup peringatan"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4 p-6">
            <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
              <p className="text-base font-bold text-red-950">
                Tamu <strong>{reservation.guest.fullName}</strong> ({reservation.room.name})
                masih memiliki sisa tagihan sebesar:
              </p>
              <div className="mt-2 text-3xl font-black text-red-700">
                {formatRupiah(reservation.remainingBalance)}
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-red-900/80">
                <span>Total: {formatRupiah(reservation.totalAmount)}</span>
                <span>•</span>
                <span>Sudah Dibayar: {formatRupiah(reservation.paidAmount)}</span>
                <span>•</span>
                <span className="font-mono">{reservation.bookingCode}</span>
              </div>
            </div>

            {isRoomDirty && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Perhatian Kebersihan Unit: <strong>{reservation.room.name}</strong> masih
                  berstatus <strong>KOTOR (DIRTY)</strong>. Pastikan seluruh rumah sudah
                  siap sebelum menyerahkan kunci.
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl bg-red-100 px-3.5 py-2.5 text-xs font-bold text-red-800">
                {errorMsg}
              </div>
            )}

            {!showOverrideForm ? (
              <div className="space-y-2.5 pt-1">
                {/* Action 1: Primary — Catat Pelunasan Sekarang */}
                <button
                  type="button"
                  onClick={handlePayNow}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-4 text-base font-black text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-[0.99]"
                >
                  <Wallet className="h-5 w-5" />
                  Catat Pelunasan Sekarang
                </button>

                {/* Action 2: Secondary — Tetap Check-In (Catat Alasan Khusus) */}
                <button
                  type="button"
                  onClick={() => setShowOverrideForm(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-red-300 bg-white px-5 py-3 text-sm font-extrabold text-red-700 transition hover:bg-red-50"
                >
                  <AlertTriangle className="h-4 w-4" />
                  Tetap Check-In (Catat Alasan Khusus)
                </button>
              </div>
            ) : (
              <form onSubmit={handleOverrideSubmit} className="space-y-3 border-t border-slate-200 pt-4">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold uppercase text-slate-700">
                    Alasan Khusus Override Check-In (Wajib untuk Catatan Audit)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Contoh: Disetujui Owner, tamu korporat akan melunasi via transfer besok pagi."
                    className="w-full rounded-xl border-2 border-red-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-red-600"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowOverrideForm(false);
                      setErrorMsg(null);
                    }}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-black text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Konfirmasi Override &amp; Check-In
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // CASE 2: PAID OFF (LUNAS) — Smooth Confirmation (+ Soft Warning if Room DIRTY)
  // ============================================================================
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div
          className={`flex items-center justify-between px-6 py-4 text-white ${
            isRoomDirty ? "bg-amber-600" : "bg-emerald-600"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isRoomDirty ? (
              <AlertTriangle className="h-6 w-6" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
            <h2 className="text-lg font-black">
              {isRoomDirty ? "Peringatan Kebersihan Unit" : "Konfirmasi Check-In"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-black/15 p-1 text-white hover:bg-black/30"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-2xl bg-slate-50 p-4 text-sm">
            <div className="font-extrabold text-slate-900">
              {reservation.guest.fullName}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-600">
              {reservation.room.name} ({reservation.room.type}) •{" "}
              <span className="font-mono">{reservation.bookingCode}</span>
            </div>
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800">
              ✓ Pembayaran LUNAS ({formatRupiah(reservation.totalAmount)})
            </div>
          </div>

          {isRoomDirty && (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-xs font-bold leading-relaxed text-amber-950">
              ⚠️ <strong>Soft Warning Kebersihan:</strong> {reservation.room.name} saat
              ini masih berstatus <strong>KOTOR (DIRTY)</strong>. Mohon konfirmasi ke tim
              kebersihan sebelum serah kunci rumah, atau lanjutkan Check-In jika unit
              sebenarnya sudah selesai dibersihkan.
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-red-100 px-3 py-2 text-xs font-bold text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => executeCheckIn()}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-black text-white shadow transition disabled:opacity-60 ${
                isRoomDirty
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isRoomDirty ? "Tetap Proses Check-In" : "Proses Check-In Sekarang"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

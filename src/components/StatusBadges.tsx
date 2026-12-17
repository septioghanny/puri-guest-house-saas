import { formatRupiah } from "@/lib/format";

export function PaymentStatusBadge({
  paymentStatus,
  remainingBalance,
}: {
  paymentStatus: string;
  remainingBalance: number;
}) {
  if (paymentStatus === "LUNAS" || remainingBalance <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
        LUNAS
      </span>
    );
  }

  if (paymentStatus === "DP_MASUK") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
        BARU DP - Kurang {formatRupiah(remainingBalance)}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-extrabold text-red-800">
      <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
      BELUM BAYAR ({formatRupiah(remainingBalance)})
    </span>
  );
}

export function StayStatusBadge({ stayStatus }: { stayStatus: string }) {
  switch (stayStatus) {
    case "BOOKED":
      return (
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
          Dipesan (Booked)
        </span>
      );
    case "CHECKED_IN":
      return (
        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800">
          Sedang Menginap
        </span>
      );
    case "CHECKED_OUT":
      return (
        <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700">
          Sudah Check-Out
        </span>
      );
    case "CANCELLED":
      return (
        <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
          Dibatalkan
        </span>
      );
    default:
      return (
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
          {stayStatus}
        </span>
      );
  }
}

export function HousekeepingStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "READY":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          SIAP PAKAI (READY)
        </span>
      );
    case "CLEANING":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
          SEDANG DIBERSIHKAN
        </span>
      );
    case "DIRTY":
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-extrabold text-red-800">
          <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
          KOTOR (DIRTY)
        </span>
      );
  }
}

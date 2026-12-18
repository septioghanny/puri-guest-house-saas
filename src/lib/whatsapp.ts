import { formatDateShortID, formatRupiah } from "@/lib/format";

/**
 * Menormalkan nomor telepon Indonesia ke format internasional untuk wa.me
 * Contoh: "0812-3456-7890" -> "6281234567890"
 */
export function normalizeIndonesianPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export interface WhatsAppBillingParams {
  guestName: string;
  phone: string;
  bookingCode: string;
  roomName: string;
  roomType?: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
}

export function buildWhatsAppBillingMessage(
  params: WhatsAppBillingParams
): string {
  const propertyName =
    process.env.NEXT_PUBLIC_PROPERTY_NAME || "Puri Guest House";
  const bankAccount =
    process.env.NEXT_PUBLIC_BANK_ACCOUNT ||
    "BCA 1234567890 a.n. Puri Guest House";

  const isPaidOff = params.remainingBalance <= 0;

  const statusLine = isPaidOff
    ? "✅ Status Pembayaran: *LUNAS*"
    : params.paidAmount > 0
      ? `⚠️ Status Pembayaran: *BARU DP*\n• DP Sudah Masuk: ${formatRupiah(
          params.paidAmount
        )}\n• Sisa Tagihan: *${formatRupiah(params.remainingBalance)}*`
      : `⚠️ Status Pembayaran: *BELUM BAYAR*\n• Total Sisa Tagihan: *${formatRupiah(
          params.remainingBalance
        )}*`;

  const footerLine = isPaidOff
    ? "Terima kasih, pembayaran Anda sudah LUNAS. Kami tunggu kedatangan Anda di resepsionis."
    : `Mohon kesediaannya untuk menyelesaikan pelunasan sebelum/saat check-in melalui transfer ke *${bankAccount}* atau langsung di resepsionis, lalu kirimkan bukti transfernya di chat ini ya. Terima kasih 🙏`;

  return [
    `*${propertyName} — Konfirmasi & Rincian Reservasi*`,
    `Halo Kak *${params.guestName}*, berikut detail reservasi Anda:`,
    "",
    `• Kode Booking: *${params.bookingCode}*`,
    `• Kamar: *${params.roomName}${params.roomType ? ` (${params.roomType})` : ""}*`,
    `• Check-In: ${formatDateShortID(params.checkInDate)} (mulai 14.00 WIB)`,
    `• Check-Out: ${formatDateShortID(params.checkOutDate)} (maks. 12.00 WIB)`,
    `• Durasi: ${params.nights} malam`,
    "",
    `• Total Tagihan: *${formatRupiah(params.totalAmount)}*`,
    statusLine,
    "",
    footerLine,
  ].join("\n");
}

export function buildWhatsAppBillingUrl(params: WhatsAppBillingParams): string {
  const phone = normalizeIndonesianPhone(params.phone);
  const message = buildWhatsAppBillingMessage(params);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildSimpleWhatsAppUrl(phone: string, guestName: string): string {
  const propertyName =
    process.env.NEXT_PUBLIC_PROPERTY_NAME || "Puri Guest House";
  const normalized = normalizeIndonesianPhone(phone);
  const text = `Halo Kak ${guestName}, salam hangat dari ${propertyName}. Ada yang bisa kami bantu terkait reservasi kamar Anda?`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

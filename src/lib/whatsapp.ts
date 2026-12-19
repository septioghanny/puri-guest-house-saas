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
  roomName: string; // e.g., "Puri Guest House 1" | "Puri Guest House 2"
  roomType?: string;
  address?: string;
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
  const adminWa =
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "0878-4684-8372";
  const instagram =
    process.env.NEXT_PUBLIC_INSTAGRAM || "@puri.guesthouse.id";
  const bankAccount =
    process.env.NEXT_PUBLIC_BANK_ACCOUNT ||
    "BCA 1234567890 a.n. Puri Guest House Semarang";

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
    ? "Terima kasih, pembayaran sewa 1 rumah penuh Anda sudah LUNAS. Kami tunggu kedatangan Anda di lokasi!"
    : `Mohon kesediaannya untuk menyelesaikan DP/pelunasan sebelum atau saat check-in melalui transfer ke *${bankAccount}*, lalu kirimkan bukti transfernya di chat ini ya. Terima kasih 🙏`;

  const lines = [
    `*${propertyName} Semarang — Konfirmasi & Tagihan Sewa Full House*`,
    `Halo Kak *${params.guestName}*, berikut detail reservasi Anda:`,
    "",
    `• Kode Booking: *${params.bookingCode}*`,
    `• Unit / Cabang: *${params.roomName}* (Sewa 1 Rumah Penuh)`,
    ...(params.address ? [`• Alamat: ${params.address}`] : []),
    `• Check-In: ${formatDateShortID(params.checkInDate)} (mulai 14.00 WIB)`,
    `• Check-Out: ${formatDateShortID(params.checkOutDate)} (maks. 12.00 WIB)`,
    `• Durasi: ${params.nights} malam`,
    "",
    `• Total Tagihan: *${formatRupiah(params.totalAmount)}*`,
    statusLine,
    "",
    footerLine,
    "",
    `— Admin ${propertyName} Semarang`,
    `📍 Sukorejo, Gunungpati, Kota Semarang`,
    `📞 WA Admin: ${adminWa} | IG: ${instagram}`,
  ];

  return lines.join("\n");
}

export function buildWhatsAppBillingUrl(params: WhatsAppBillingParams): string {
  const phone = normalizeIndonesianPhone(params.phone);
  const message = buildWhatsAppBillingMessage(params);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildSimpleWhatsAppUrl(phone: string, guestName: string): string {
  const propertyName =
    process.env.NEXT_PUBLIC_PROPERTY_NAME || "Puri Guest House";
  const adminWa =
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "0878-4684-8372";
  const normalized = normalizeIndonesianPhone(phone);
  const text = [
    `Halo Kak ${guestName}, salam hangat dari ${propertyName} Semarang (Sukorejo, Gunungpati).`,
    "Ada yang bisa kami bantu terkait jadwal sewa 1 rumah penuh (Puri Guest House 1 / Puri Guest House 2)?",
    "",
    `— Admin ${propertyName} (${adminWa})`,
  ].join("\n");
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

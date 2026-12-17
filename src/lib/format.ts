import { format, parseISO, differenceInCalendarDays, addDays } from "date-fns";
import { id as idLocale } from "date-fns/locale";

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(rounded)
    .replace(/\u00a0/g, "");
}

export function getTodayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function addDaysISO(dateISO: string, days: number): string {
  return format(addDays(parseISO(dateISO), days), "yyyy-MM-dd");
}

export function calculateNights(checkInISO: string, checkOutISO: string): number {
  const start = parseISO(checkInISO);
  const end = parseISO(checkOutISO);
  return differenceInCalendarDays(end, start);
}

export function formatDateShortID(dateISO: string): string {
  return format(parseISO(dateISO), "d MMM yyyy", { locale: idLocale });
}

export function formatDateFullID(dateISO: string): string {
  return format(parseISO(dateISO), "EEEE, d MMMM yyyy", { locale: idLocale });
}

export function formatDateTimeID(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return format(d, "d MMM yyyy, HH:mm", { locale: idLocale }) + " WIB";
}

export function formatDayColumn(dateISO: string): {
  dayName: string;
  dayNum: string;
  monthShort: string;
} {
  const d = parseISO(dateISO);
  return {
    dayName: format(d, "EEE", { locale: idLocale }),
    dayNum: format(d, "dd"),
    monthShort: format(d, "MMM", { locale: idLocale }),
  };
}

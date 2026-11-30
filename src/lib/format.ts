import type { Locale, Localized } from "@/lib/i18n";

/** The entry with the lowest price, or undefined for an empty list. */
export function cheapest<T>(items: T[], price: (item: T) => number): T | undefined {
  if (!items.length) return undefined;
  return items.reduce((min, item) => (price(item) < price(min) ? item : min));
}

/** No-break space: a price or "144 soat" never splits across two lines. */
export const NBSP = "\u00a0";

/** 250000 -> "250 000 so'm" / "250 000 сум" / "250,000 UZS" (spaces are no-break). */
export function formatPrice(amount: number, lang: Locale): string {
  if (lang === "en") return `${new Intl.NumberFormat("en-US").format(amount)}${NBSP}UZS`;
  // Spaces as thousands separators, as the centre writes prices.
  const digits = String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return lang === "ru" ? `${digits}${NBSP}сум` : `${digits}${NBSP}so'm`;
}

/** A UZS amount as display text in every language. */
export function priceText(amount: number): Localized<string> {
  return { uz: formatPrice(amount, "uz"), ru: formatPrice(amount, "ru"), en: formatPrice(amount, "en") };
}

const dateLocales: Record<Locale, string> = { uz: "uz-Latn-UZ", ru: "ru-RU", en: "en-GB" };

const sizeUnits: Record<Locale, [kb: string, mb: string]> = { uz: ["KB", "MB"], ru: ["КБ", "МБ"], en: ["KB", "MB"] };

/** 1258291 -> "1,2 MB" / "1,2 МБ" / "1.2 MB". */
export function formatBytes(bytes: number, lang: Locale): string {
  const [kb, mb] = sizeUnits[lang];
  const big = bytes >= 1024 * 1024;
  const value = big ? bytes / (1024 * 1024) : Math.max(1, Math.round(bytes / 1024));
  const digits = new Intl.NumberFormat(dateLocales[lang], { maximumFractionDigits: 1 }).format(value);
  return `${digits} ${big ? mb : kb}`;
}

/** "2026-06-15" -> "15-iyun, 2026" / "15 июня 2026 г." / "15 June 2026". */
export function formatDate(iso: string, lang: Locale): string {
  return new Intl.DateTimeFormat(dateLocales[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

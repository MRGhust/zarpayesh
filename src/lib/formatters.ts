import type { CurrencyUnit } from "@/types/market";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function isUsdSymbol(symbolOrId?: string): boolean {
  return (
    symbolOrId === "ons" ||
    symbolOrId === "silver" ||
    symbolOrId === "silver_ons"
  );
}

export function toPersianDigits(
  input: number | string | undefined | null,
): string {
  if (input === undefined || input === null) return "۰";
  const str = input.toString();
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[parseInt(d, 10)] || d);
}

export function formatNumberWithCommas(num: number): string {
  if (!Number.isFinite(num)) return "—";
  const parts = num.toString().split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return parts.join("٫");
}

export function formatPrice(
  amount: number,
  unit: CurrencyUnit = "toman",
  includeUnit = false,
  isUsd = false,
): string {
  if (isUsd) {
    const formatted = formatNumberWithCommas(Math.round(amount * 100) / 100);
    return includeUnit
      ? `${toPersianDigits(formatted)} دلار`
      : toPersianDigits(formatted);
  }
  const displayVal =
    unit === "toman" ? Math.round(amount) : Math.round(amount * 10);
  const formatted = formatNumberWithCommas(displayVal);
  const persianStr = toPersianDigits(formatted);
  return includeUnit
    ? `${persianStr} ${unit === "toman" ? "تومان" : "ریال"}`
    : persianStr;
}

export function formatSignedPrice(
  amount: number,
  unit: CurrencyUnit = "toman",
  includeUnit = false,
  isUsd = false,
): string {
  if (!Number.isFinite(amount)) return "—";
  const prefix = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${prefix}${formatPrice(Math.abs(amount), unit, includeUnit, isUsd)}`;
}

export function formatPercent(percent: number): {
  text: string;
  isPositive: boolean;
  isNeutral: boolean;
} {
  const isNeutral = Math.abs(percent) < 0.001;
  const isPositive = percent > 0;
  const absVal = Math.abs(percent).toFixed(2);
  const sign = isPositive ? "+" : isNeutral ? "" : "-";
  const text = `${sign}${toPersianDigits(absVal)}٪`;
  return { text, isPositive, isNeutral };
}

export function parseLocalizedNumber(input: string): number {
  const value = input
    .trim()
    .replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
    .replace(/[,٬،\s]/g, "")
    .replace("٫", ".");
  return /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
}

/**
 * Formats large IRR/Toman numbers into readable Persian scale words
 * (e.g., 252260000 -> "۲۵۲ میلیون و ۲۶۰ هزار تومان") to prevent zero-miscounting.
 */
export function formatHumanPersianScale(
  amount: number,
  unitLabel = "تومان",
): string {
  if (!Number.isFinite(amount) || amount <= 0) return `۰ ${unitLabel}`;
  const rounded = Math.round(amount);
  const scales: [number, string][] = [
    [1_000_000_000_000, "هزار میلیارد"],
    [1_000_000_000, "میلیارد"],
    [1_000_000, "میلیون"],
    [1_000, "هزار"],
  ];

  let remaining = rounded;
  const parts: string[] = [];

  for (const [value, label] of scales) {
    if (remaining >= value) {
      const count = Math.floor(remaining / value);
      remaining -= count * value;
      parts.push(`${toPersianDigits(formatNumberWithCommas(count))} ${label}`);
      if (parts.length >= 2) break;
    }
  }

  if (parts.length === 0) {
    return `${toPersianDigits(formatNumberWithCommas(rounded))} ${unitLabel}`;
  }

  if (parts.length < 2 && remaining > 0 && rounded < 1_000_000) {
    parts.push(toPersianDigits(formatNumberWithCommas(remaining)));
  }

  return `${parts.join(" و ")} ${unitLabel}`;
}

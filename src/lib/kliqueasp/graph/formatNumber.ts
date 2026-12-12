/**
 * Formats visible numeric values with English decimal and grouping separators.
 * Without an explicit precision, integers (counts, costs) are shown without decimals
 * and other values with one decimal; an explicit precision is always honoured.
 */
export function formatNumber(value: number | null | undefined, fractionDigits?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "n/a";

  const digits = fractionDigits === undefined
    ? (Number.isInteger(value) ? 0 : 1)
    : Number.isInteger(fractionDigits)
      ? Math.min(20, Math.max(0, fractionDigits))
      : 1;

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

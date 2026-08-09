/**
 * Canonical non-negative decimal text for SQLite TEXT decimal columns. Keeping
 * the original precision makes JSON/CSV exports lossless while still giving
 * callers a predictable value for validation and comparisons.
 */
export function normalizeDecimal(value: string | number): string {
  const raw = String(value).trim();
  if (!/^\d+(?:\.\d+)?$/.test(raw)) {
    throw new Error("Invalid decimal value");
  }

  const [integerPart, fractionPart] = raw.split(".");
  const integer = integerPart.replace(/^0+(?=\d)/, "") || "0";
  const fraction = fractionPart?.replace(/0+$/, "");
  return fraction ? `${integer}.${fraction}` : integer;
}

export function decimalToNumber(value: string | null): number | null {
  if (value === null) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

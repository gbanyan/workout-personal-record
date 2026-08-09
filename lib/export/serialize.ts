/**
 * Prefix spreadsheet formula markers in textual cells. CSV quoting alone does
 * not stop Excel/LibreOffice from evaluating values such as "=HYPERLINK(...)".
 */
function safeSpreadsheetText(value: string): string {
  return /^[\t\r\n ]*[=+\-@]/.test(value) ? `'${value}` : value;
}

function csvCell(value: unknown): string {
  const text =
    value === null || value === undefined
      ? ""
      : typeof value === "string"
        ? safeSpreadsheetText(value)
        : String(value);

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Stable JSON envelope so future fields can be added without changing import detection. */
export function serializeWorkoutExportJson<T>(rows: readonly T[]): string {
  return JSON.stringify({ version: 1, rows });
}

/** RFC 4180-compatible serializer with spreadsheet-formula hardening. */
export function serializeWorkoutExportCsv<T extends object>(rows: readonly T[]): string {
  if (rows.length === 0) {
    return "";
  }

  const headers = Object.keys(rows[0]) as Array<keyof T>;
  return [
    headers.map((header) => csvCell(String(header))).join(","),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(",")),
  ].join("\r\n");
}

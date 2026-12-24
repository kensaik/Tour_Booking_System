export type CsvCell = string | number | null | undefined;

function formatCell(value: CsvCell): string {
  if (value == null) return "";
  let text = String(value);
  if (typeof value === "string") {
    if (/^0\d+$/.test(value)) {
      // Keeps the leading zero of phone numbers, which Excel would drop.
      text = `="${value}"`;
    } else if (/^[=+\-@\t\r]/.test(value)) {
      // Excel would run text starting with these characters as a formula.
      text = `'${value}`;
    }
  }
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: CsvCell[][]): string {
  return rows.map((row) => row.map(formatCell).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, rows: CsvCell[][]) {
  // The byte order mark makes Excel read Vietnamese text as UTF-8.
  const blob = new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

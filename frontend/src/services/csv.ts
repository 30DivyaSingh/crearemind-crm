type Row = Record<string, string | number>;

export function downloadCsv(fileName: string, rows: Row[]) {
  if (rows.length === 0) return;

  const clean = (value: string | number) => {
    let text = String(value);
    if (/^[=+\-@]/.test(text)) text = `'${text}`; // Excel formula se bachav
    return `"${text.replace(/"/g, '""')}"`;
  };

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(clean).join(","),
    ...rows.map((row) => headers.map((h) => clean(row[h])).join(",")),
  ];

  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
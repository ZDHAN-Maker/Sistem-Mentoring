/** Kunci tanggal YYYY-MM-DD menurut zona waktu perangkat (toISOString memakai UTC, bisa meleset sehari). */
export function toLocalDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

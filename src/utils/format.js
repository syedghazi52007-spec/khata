export function uid(prefix) {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function todayStr(offsetDays = 0) {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function monthStr(offsetMonths = 0) {
  const d = new Date();
  if (offsetMonths) d.setMonth(d.getMonth() + offsetMonths);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(ym) {
  const parts = String(ym || "").split("-");
  if (parts.length !== 2) return ym || "";
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function formatMoney(amount, currency = "Rs.") {
  return `${currency} ${Math.round(Number(amount) || 0).toLocaleString("en-US")}`;
}

export function initials(name) {
  const p = String(name || "?").trim().split(/\s+/);
  return ((p[0] || "?")[0] + (p[1] ? p[1][0] : "")).toUpperCase();
}

export function productLabel(p) {
  return p?.nameUr ? `${p.name} (${p.nameUr})` : (p?.name || "");
}

export function productMatches(p, query, getCatName) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  return (
    (p.name || "").toLowerCase().includes(q) ||
    (p.nameUr || "").toLowerCase().includes(q) ||
    (getCatName ? getCatName(p.categoryId).toLowerCase().includes(q) : false)
  );
}

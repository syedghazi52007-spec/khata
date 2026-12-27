import { formatMoney } from "./format.js";

export function formatWaPhone(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0092")) d = d.slice(2);
  else if (d.startsWith("0") && d.length === 11) d = "92" + d.slice(1);
  else if (d.startsWith("3") && d.length === 10) d = "92" + d;
  return d;
}

export function fillWaTemplate(template, { name, shop, amount, currency, invoice }) {
  return String(template || "")
    .replace(/\{name\}/g, name || "Customer")
    .replace(/\{shop\}/g, shop || "My Shop")
    .replace(/\{amount\}/g, formatMoney(amount, currency))
    .replace(/\{invoice\}/g, invoice || "");
}

export function openWhatsAppChat(phoneRaw, message) {
  const ph = formatWaPhone(phoneRaw);
  if (!ph || ph.length < 10) return false;
  const url = `https://wa.me/${ph}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}

export function parseUtilityBillText(text) {
  const out = {};
  const unitM = text.match(/(?:units?|kwh)\s*[:=\-]?\s*(\d{1,5})/i) || text.match(/(\d{1,5})\s*(?:units?|kwh)/i);
  if (unitM) out.units = Number(unitM[1]);
  const amtM = text.match(/(?:rs\.?|pkr|payable|total|amount)\s*[:=\-]?\s*([\d,]+(?:\.\d+)?)/i);
  if (amtM) out.amount = Math.round(Number(amtM[1].replace(/,/g, "")));
  const dateM = text.match(/(\d{4}-\d{2}-\d{2})/);
  if (dateM) out.dueDate = dateM[1];
  return out;
}

// Tiện ích: tiền, ngày, mã.

export function fmt(n) {
  const v = Math.round(Number(n) || 0);
  const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (v < 0 ? '−' : '') + s;
}
export const money = (n) => fmt(n) + 'đ';
export function parseMoney(s) {
  const d = String(s ?? '').replace(/\D/g, '');
  return d ? Number(d) : 0;
}
export function fmtQty(q) {
  const v = Math.round((Number(q) || 0) * 10) / 10;
  return String(v).replace('.', ',');
}

const pad = (n) => String(n).padStart(2, '0');
export function iso(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function today() { return iso(new Date()); }
export function toDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(s, n) { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); }
export function diffDays(a, b) { return Math.round((toDate(a) - toDate(b)) / 86400000); }
export function dm(s) { const d = toDate(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; }
export function dmy(s) { const d = toDate(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; }
export const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const WD_FULL = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export function weekday(s) { return WD_FULL[toDate(s).getDay()]; }
export function relDay(s) {
  const n = diffDays(s, today());
  if (n === 0) return 'Hôm nay';
  if (n === 1) return 'Ngày mai';
  if (n === 2) return 'Ngày kia';
  if (n === -1) return 'Hôm qua';
  return weekday(s);
}
export function monthStart(s) { return s.slice(0, 8) + '01'; }
export function monthEnd(s) { const d = toDate(monthStart(s)); d.setMonth(d.getMonth() + 1); d.setDate(0); return iso(d); }
export function addMonths(s, n) { const d = toDate(monthStart(s)); d.setMonth(d.getMonth() + n); return iso(d); }
export function weekStart(s) { const d = toDate(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); }
export function nowTime() { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }

export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

export function noAccent(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}
export function matches(text, q) {
  return noAccent(text).toLowerCase().includes(noAccent(q).toLowerCase().trim());
}
export function sum(arr, f = (x) => x) { return arr.reduce((s, x) => s + (Number(f(x)) || 0), 0); }

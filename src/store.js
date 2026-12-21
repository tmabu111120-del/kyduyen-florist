// Kho dữ liệu của app. Bản 1 lưu ngay trong máy (localStorage).
// Mọi thay đổi đi qua update(), nên sau này gắn đồng bộ lên mạng chỉ cần sửa ở file này.

const KEY = 'kyduyen-florist-v1';

export function emptyDb() {
  return {
    v: 1,
    demo: false,
    settings: { shopName: 'Kỳ Duyên Florist', phone: '', address: '', bankBin: '', accountNo: '', accountName: '' },
    customers: [],   // {id, name, phone, kind:'le'|'quen'|'congty', note, dates:[{md:'14-02', label}]}
    suppliers: [],   // {id, name, phone, note}
    items: [],       // kho: {id, name, group, unit, qty, cost}  cost = giá vốn bình quân 1 đơn vị
    purchases: [],   // {id, date, supplierId, lines:[{itemId, name, unit, group, qty, price}], note}
    orders: [],      // xem logic.js
    payments: [],    // {id, date, kind:'in'|'out', orderId?, supplierId?, amount, method:'tm'|'ck', note}
    expenses: [],    // chi lắt nhắt {id, date, category, name, amount, method}
    wastes: [],      // hoa héo/hỏng {id, date, itemId, name, unit, qty, cost}
    seq: { order: 0 },
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...emptyDb(), ...JSON.parse(raw) };
  } catch (e) { console.warn('Không đọc được dữ liệu', e); }
  return null;
}

let db = load();
const subs = new Set();

export function hasData() { return !!db; }
export function getDb() { return db; }
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
function notify() { subs.forEach((fn) => fn()); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { alert('Không lưu được dữ liệu vào máy: ' + e.message); }
}

/** Sửa dữ liệu: update(db => { ... }) rồi tự lưu và vẽ lại màn hình. */
export function update(fn) {
  const out = fn(db);
  save();
  notify();
  return out;
}

export function replaceDb(next) {
  db = { ...emptyDb(), ...next };
  save();
  notify();
}

export function exportJson() { return JSON.stringify(db, null, 1); }

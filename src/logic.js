// Phép tính nghiệp vụ: đơn hàng, tiền, kho, công nợ, báo cáo.
import { uid, today, sum, diffDays, addDays, toDate } from './util.js';

export const STATUS = { cho: 'Chờ làm', lam: 'Đang làm', giao: 'Đã giao' };
export const STATUS_TAG = { cho: 'amber', lam: 'blue', giao: 'green' };
export const PRODUCT_TYPES = ['Bó hoa', 'Lẵng chúc mừng', 'Kệ khai trương', 'Giỏ hoa quả', 'Lẵng quả', 'Cưới hỏi', 'Chia buồn', 'Khác'];
export const CHANNELS = ['Facebook', 'Zalo', 'Gọi điện', 'Tại tiệm', 'Khác'];
export const CUSTOMER_KINDS = { le: 'Khách lẻ', quen: 'Khách quen', congty: 'Công ty' };
export const GROUPS = ['Hoa', 'Phụ kiện', 'Quả', 'Khác'];
export const UNITS = ['bó', 'cành', 'cái', 'kg', 'tờ', 'cuộn', 'viên', 'phần'];
export const EXPENSE_CATS = ['Kéo · bấm · ghim', 'Sơn · keo', 'Giấy · băng keo · dây', 'Dụng cụ khác', 'Xăng xe', 'Khác'];
export const REMINDS = { '1h': 'Trước 1 tiếng', sang: 'Sáng hôm giao', '1ngay': 'Trước 1 ngày' };
export const METHOD = { tm: 'tiền mặt', ck: 'chuyển khoản' };

// ---------- Đơn hàng ----------
export const orderPrice = (o) => sum(o.deliveries, (d) => d.amount);
export const orderCost = (o) => (o.costMode === 'nhanh' ? Number(o.quickCost) || 0 : sum(o.materials || [], (m) => m.qty * m.cost));
export const orderTitle = (o) => o.title || o.productType || 'Đơn hàng';
export const firstDate = (o) => o.deliveries.reduce((m, d) => (d.date < m ? d.date : m), o.deliveries[0]?.date || today());
export const orderPayments = (db, o) => db.payments.filter((p) => p.kind === 'in' && p.orderId === o.id);
export const orderPaid = (db, o) => sum(orderPayments(db, o), (p) => p.amount);
export const deliveredAmount = (o) => sum(o.deliveries.filter((d) => d.status === 'giao'), (d) => d.amount);
export function deliveryShare(o, d) {
  const price = orderPrice(o);
  return price > 0 ? d.amount / price : 1 / (o.deliveries.length || 1);
}
export const sortedDeliveries = (o) => [...o.deliveries].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
export const customerKey = (o) => o.customerId || 'ten:' + (o.customerName || 'Khách lẻ');
export const liveOrders = (db) => db.orders.filter((o) => !o.cancelled);

/** Chia tiền khách đã trả vào từng đợt giao (đợt sớm trước), tách tiền mặt / chuyển khoản. */
export function allocate(db, o) {
  const pays = orderPayments(db, o).sort((a, b) => a.date.localeCompare(b.date)).map((p) => ({ left: p.amount, method: p.method }));
  const out = {};
  for (const d of sortedDeliveries(o)) {
    let need = d.amount;
    const r = { tm: 0, ck: 0, unpaid: 0 };
    for (const p of pays) {
      if (need <= 0) break;
      const take = Math.min(p.left, need);
      if (take > 0) { r[p.method] += take; p.left -= take; need -= take; }
    }
    r.unpaid = need;
    out[d.id] = r;
  }
  return out;
}

/** Trừ (sign = -1) hoặc trả lại (sign = +1) hoa, phụ kiện của một đợt giao vào kho. */
function applyStock(db, o, d, sign) {
  const share = deliveryShare(o, d);
  for (const m of o.materials || []) {
    if (!m.itemId) continue;
    const it = db.items.find((x) => x.id === m.itemId);
    if (it) it.qty = Math.round((it.qty + sign * m.qty * share) * 100) / 100;
  }
}

export function setDeliveryStatus(db, orderId, deliveryId, status) {
  const o = db.orders.find((x) => x.id === orderId);
  const d = o?.deliveries.find((x) => x.id === deliveryId);
  if (!d) return;
  if (status === 'giao' && !d.stockApplied && o.costMode !== 'nhanh') { applyStock(db, o, d, -1); d.stockApplied = true; }
  if (status !== 'giao' && d.stockApplied) { applyStock(db, o, d, +1); d.stockApplied = false; }
  d.status = status;
}

export function findOrCreateCustomer(db, { customerId, name, phone, kind }) {
  name = (name || '').trim();
  phone = (phone || '').trim();
  let c = customerId && db.customers.find((x) => x.id === customerId);
  if (!c && phone) c = db.customers.find((x) => x.phone && x.phone.replace(/\D/g, '') === phone.replace(/\D/g, ''));
  if (!c && name && name.toLowerCase() !== 'khách lẻ') c = db.customers.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!c) {
    if (!name || name.toLowerCase() === 'khách lẻ') return null;
    c = { id: uid(), name, phone, kind: kind || 'le', note: '', dates: [] };
    db.customers.push(c);
  } else {
    if (phone && !c.phone) c.phone = phone;
    if (kind) c.kind = kind;
  }
  return c;
}

/** Lưu đơn mới hoặc đơn sửa. draft giống cấu trúc đơn, thêm deposit / depositMethod / specialDate. */
export function saveOrder(db, draft) {
  const old = draft.id && db.orders.find((x) => x.id === draft.id);
  if (old) for (const d of old.deliveries) if (d.stockApplied) applyStock(db, old, d, +1);

  const c = findOrCreateCustomer(db, { customerId: draft.customerId, name: draft.customerName, phone: draft.customerPhone, kind: draft.kind });
  if (c && draft.specialDate && draft.specialDate.md) {
    if (!c.dates.some((x) => x.md === draft.specialDate.md)) c.dates.push({ md: draft.specialDate.md, label: draft.specialDate.label || 'Ngày nhớ' });
  }

  const deliveries = draft.deliveries.map((d) => {
    const prev = old?.deliveries.find((x) => x.id === d.id);
    return { id: d.id || uid(), date: d.date, time: d.time || '', address: d.address || '', receiver: d.receiver || '', title: d.title || '', amount: Number(d.amount) || 0, status: prev?.status || d.status || 'cho', stockApplied: prev?.stockApplied || false };
  });

  const o = {
    id: old?.id || uid(),
    code: old?.code || nextCode(db),
    createdAt: old?.createdAt || today(),
    customerId: c?.id || null,
    customerName: c?.name || (draft.customerName || '').trim() || 'Khách lẻ',
    customerPhone: (draft.customerPhone || c?.phone || '').trim(),
    kind: draft.kind || 'le',
    channel: draft.channel || '',
    productType: draft.productType || '',
    title: (draft.title || '').trim(),
    note: (draft.note || '').trim(),
    deliveries,
    costMode: draft.costMode || 'kho',
    materials: (draft.materials || []).filter((m) => m.name && m.qty > 0).map((m) => ({ id: m.id || uid(), itemId: m.itemId || null, name: m.name, unit: m.unit || 'phần', qty: Number(m.qty) || 0, cost: Number(m.cost) || 0 })),
    quickCost: Number(draft.quickCost) || 0,
    remind: draft.remind || [],
    cancelled: false,
  };
  if (old) Object.assign(old, o); else db.orders.push(o);
  const saved = old || o;
  for (const d of saved.deliveries) if (d.stockApplied && saved.costMode !== 'nhanh') applyStock(db, saved, d, -1);

  if (!old && draft.deposit > 0) {
    db.payments.push({ id: uid(), date: today(), kind: 'in', orderId: saved.id, amount: draft.deposit, method: draft.depositMethod || 'ck', note: 'Đặt cọc / trả trước' });
  }
  return saved.id;
}

function nextCode(db) {
  db.seq.order = (db.seq.order || 0) + 1;
  return 'DH' + String(db.seq.order).padStart(4, '0');
}

export function cancelOrder(db, orderId) {
  const o = db.orders.find((x) => x.id === orderId);
  if (!o) return;
  for (const d of o.deliveries) if (d.stockApplied) { applyStock(db, o, d, +1); d.stockApplied = false; }
  o.cancelled = true;
}

export function addOrderPayment(db, orderId, amount, method, note = '') {
  if (!(amount > 0)) return;
  db.payments.push({ id: uid(), date: today(), kind: 'in', orderId, amount, method, note });
}

// ---------- Công nợ khách ----------
export function customerDebts(db) {
  const groups = {};
  for (const o of liveOrders(db)) {
    const paid = orderPaid(db, o);
    const due = deliveredAmount(o) - paid;
    if (due <= 0) continue;
    const k = customerKey(o);
    const g = (groups[k] ||= { key: k, name: o.customerName, phone: o.customerPhone, due: 0, orders: [], oldest: null });
    g.due += due;
    g.orders.push({ o, due });
    const delivered = o.deliveries.filter((d) => d.status === 'giao').map((d) => d.date).sort()[0];
    if (delivered && (!g.oldest || delivered < g.oldest)) g.oldest = delivered;
  }
  return Object.values(groups).map((g) => ({ ...g, days: g.oldest ? diffDays(today(), g.oldest) : 0 })).sort((a, b) => b.days - a.days);
}

/** Khách trả một khoản: tự chia vào các đơn cũ nhất trước. Trả về số tiền còn dư (nếu khách trả lố). */
export function payCustomer(db, key, amount, method) {
  let left = amount;
  const orders = liveOrders(db).filter((o) => customerKey(o) === key).sort((a, b) => firstDate(a).localeCompare(firstDate(b)));
  const pass = (getDue) => {
    for (const o of orders) {
      if (left <= 0) return;
      const due = getDue(o);
      if (due <= 0) continue;
      const take = Math.min(due, left);
      db.payments.push({ id: uid(), date: today(), kind: 'in', orderId: o.id, amount: take, method, note: 'Thu nợ' });
      left -= take;
    }
  };
  pass((o) => deliveredAmount(o) - orderPaid(db, o));
  pass((o) => orderPrice(o) - orderPaid(db, o));
  return left;
}

// ---------- Nhà cung cấp (mối) ----------
export const purchaseTotal = (p) => sum(p.lines, (l) => l.qty * l.price);

export function supplierDebts(db) {
  return db.suppliers.map((s) => {
    const purchases = db.purchases.filter((p) => p.supplierId === s.id);
    const pays = db.payments.filter((p) => p.kind === 'out' && p.supplierId === s.id).sort((a, b) => b.date.localeCompare(a.date));
    const total = sum(purchases, purchaseTotal);
    const paid = sum(pays, (p) => p.amount);
    const last = purchases.map((p) => p.date).sort().pop();
    return { supplier: s, total, paid, due: Math.max(total - paid, 0), pays, last };
  });
}

export function paySupplier(db, supplierId, amount, method, note = 'Trả mối') {
  if (!(amount > 0)) return;
  db.payments.push({ id: uid(), date: today(), kind: 'out', supplierId, amount, method, note });
}

export function findOrCreateSupplier(db, name) {
  name = (name || '').trim();
  if (!name) return null;
  let s = db.suppliers.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!s) { s = { id: uid(), name, phone: '', note: '' }; db.suppliers.push(s); }
  return s;
}

/** Lưu phiếu nhập: cộng hàng vào kho, tính lại giá vốn bình quân, ghi tiền đã trả mối. */
export function savePurchase(db, { date, supplierId, lines, paid, method, note }) {
  const p = { id: uid(), date: date || today(), supplierId, lines: [], note: note || '' };
  for (const l of lines) {
    let it = l.itemId && db.items.find((x) => x.id === l.itemId);
    if (!it) it = db.items.find((x) => x.name.toLowerCase() === l.name.trim().toLowerCase() && x.unit === l.unit);
    if (!it) { it = { id: uid(), name: l.name.trim(), group: l.group || 'Hoa', unit: l.unit, qty: 0, cost: 0 }; db.items.push(it); }
    const oldQty = Math.max(it.qty, 0);
    const newQty = oldQty + l.qty;
    it.cost = newQty > 0 ? Math.round((oldQty * it.cost + l.qty * l.price) / newQty) : l.price;
    it.qty = Math.round((it.qty + l.qty) * 100) / 100;
    p.lines.push({ itemId: it.id, name: it.name, unit: it.unit, group: it.group, qty: l.qty, price: l.price });
  }
  db.purchases.push(p);
  if (paid > 0) db.payments.push({ id: uid(), date: p.date, kind: 'out', supplierId, purchaseId: p.id, amount: paid, method: method || 'tm', note: 'Trả khi nhập' });
  return p;
}

export function deletePurchase(db, id) {
  const p = db.purchases.find((x) => x.id === id);
  if (!p) return;
  for (const l of p.lines) {
    const it = db.items.find((x) => x.id === l.itemId);
    if (it) it.qty = Math.round((it.qty - l.qty) * 100) / 100;
  }
  db.purchases = db.purchases.filter((x) => x.id !== id);
  db.payments = db.payments.filter((x) => x.purchaseId !== id);
}

// ---------- Kho ----------
export function addWaste(db, itemId, qty) {
  const it = db.items.find((x) => x.id === itemId);
  if (!it || !(qty > 0)) return;
  it.qty = Math.round((it.qty - qty) * 100) / 100;
  db.wastes.push({ id: uid(), date: today(), itemId, name: it.name, unit: it.unit, qty, cost: Math.round(qty * it.cost) });
}
export const stockValue = (db) => sum(db.items, (i) => Math.max(i.qty, 0) * i.cost);

/** Cần chuẩn bị cho một ngày: cộng hoa của các đơn ngày đó, so với kho sau khi đã trừ phần các đơn trước đó cần. */
export function prepForDay(db, date) {
  const need = {}, before = {}, special = {};
  for (const o of liveOrders(db)) {
    if (o.costMode === 'nhanh') continue;
    for (const d of o.deliveries) {
      if (d.status === 'giao' || d.date > date) continue;
      const share = deliveryShare(o, d);
      for (const m of o.materials || []) {
        if (!m.itemId) {
          if (d.date === date) { const k = m.name; special[k] = special[k] || { name: m.name, unit: m.unit, need: 0 }; special[k].need += m.qty * share; }
          continue;
        }
        const bag = d.date === date ? need : before;
        bag[m.itemId] = (bag[m.itemId] || 0) + m.qty * share;
      }
    }
  }
  const rows = Object.keys(need).map((id) => {
    const it = db.items.find((x) => x.id === id) || { name: '(đã xoá)', unit: '', qty: 0 };
    const available = it.qty - (before[id] || 0);
    const short = Math.max(0, need[id] - Math.max(available, 0));
    return { name: it.name, unit: it.unit, need: need[id], have: Math.max(available, 0), short: Math.ceil(short * 10) / 10 };
  });
  const specials = Object.values(special).map((s) => ({ ...s, special: true }));
  return [...rows.sort((a, b) => b.short - a.short), ...specials];
}

// ---------- Theo ngày ----------
export function dayDeliveries(db, date) {
  const out = [];
  for (const o of liveOrders(db)) for (const d of o.deliveries) if (d.date === date) out.push({ o, d });
  return out.sort((a, b) => (a.d.time || '99').localeCompare(b.d.time || '99'));
}

export function batchLabel(o, d) {
  if (o.deliveries.length < 2) return '';
  const i = sortedDeliveries(o).findIndex((x) => x.id === d.id);
  return `Đợt ${i + 1}/${o.deliveries.length}`;
}

export function todaySummary(db) {
  const t = today();
  const list = dayDeliveries(db, t);
  let sale = 0, cost = 0, tm = 0, ck = 0, unpaid = 0;
  const orderIds = new Set();
  for (const { o, d } of list) {
    orderIds.add(o.id);
    sale += d.amount;
    cost += orderCost(o) * deliveryShare(o, d);
    const a = allocate(db, o)[d.id];
    tm += a.tm; ck += a.ck; unpaid += a.unpaid;
  }
  const oldDebtToday = sum(db.payments.filter((p) => p.kind === 'in' && p.date === t && !orderIds.has(p.orderId)), (p) => p.amount);
  return { count: list.length, sale, profit: sale - cost, tm, ck, unpaid, oldDebtToday };
}

export function reminders(db) {
  const t = today();
  const out = [];
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  for (const { o, d } of dayDeliveries(db, t)) {
    if (d.status === 'giao' || !d.time) continue;
    const [h, m] = d.time.split(':').map(Number);
    const left = h * 60 + m - mins;
    if (left < -60) out.push({ tone: 'rose', orderId: o.id, text: `Trễ giờ giao: ${d.time} ${orderTitle(o)} · ${o.customerName}` });
    else if (left <= 180) out.push({ tone: 'amber', orderId: o.id, text: `${left <= 0 ? 'Đến giờ' : 'Còn ' + (left >= 60 ? Math.floor(left / 60) + ' tiếng ' + (left % 60 ? (left % 60) + ' phút' : '') : left + ' phút')}: ${d.time} giao ${orderTitle(o)} cho ${o.customerName}` });
  }
  for (const c of db.customers) {
    for (const x of c.dates || []) {
      const [dd, mm] = x.md.split('-').map(Number);
      let next = new Date(now.getFullYear(), mm - 1, dd);
      if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next = new Date(now.getFullYear() + 1, mm - 1, dd);
      const n = Math.round((next - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
      if (n <= 7) out.push({ tone: 'purple', customerId: c.id, text: `${n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : n + ' ngày nữa'} (${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}): ${x.label} · ${c.name}. Gọi mời khách?` });
    }
  }
  const late = customerDebts(db).filter((g) => g.days > 14);
  if (late.length) out.push({ tone: 'rose', debts: true, text: `${late.length} khách nợ quá 2 tuần, tổng ${late.reduce((s, g) => s + g.due, 0).toLocaleString('vi-VN')}đ` });
  return out;
}

// ---------- Báo cáo ----------
export function report(db, from, to) {
  const end = to < today() ? to : today();
  const byDay = {}, byType = {};
  let revenue = 0, cost = 0;
  const orders = new Set(), typed = new Set();
  for (const o of liveOrders(db)) {
    for (const d of o.deliveries) {
      if (d.date < from || d.date > end) continue;
      orders.add(o.id);
      revenue += d.amount;
      cost += orderCost(o) * deliveryShare(o, d);
      byDay[d.date] = (byDay[d.date] || 0) + d.amount;
      const t = o.productType || 'Khác';
      byType[t] = byType[t] || { amount: 0, count: 0 };
      byType[t].amount += d.amount;
      if (!typed.has(o.id)) { byType[t].count += 1; typed.add(o.id); }
    }
  }
  const inRange = (x) => x.date >= from && x.date <= end;
  const expenses = sum(db.expenses.filter(inRange), (e) => e.amount);
  const waste = sum(db.wastes.filter(inRange), (w) => w.cost);
  const pIn = db.payments.filter((p) => p.kind === 'in' && inRange(p));
  const pOut = db.payments.filter((p) => p.kind === 'out' && inRange(p));
  const purchases = sum(db.purchases.filter(inRange), purchaseTotal);
  return {
    from, to, end, revenue, cost, expenses, waste,
    profit: revenue - cost - expenses - waste,
    byDay,
    byType: Object.entries(byType).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.amount - a.amount),
    inTm: sum(pIn.filter((p) => p.method === 'tm'), (p) => p.amount),
    inCk: sum(pIn.filter((p) => p.method === 'ck'), (p) => p.amount),
    outSuppliers: sum(pOut, (p) => p.amount),
    purchases,
    receivable: sum(customerDebts(db), (g) => g.due),
    orderCount: orders.size,
  };
}

export function customerStats(db, c) {
  const orders = liveOrders(db).filter((o) => o.customerId === c.id).sort((a, b) => firstDate(b).localeCompare(firstDate(a)));
  const total = sum(orders, orderPrice);
  const due = sum(orders, (o) => Math.max(deliveredAmount(o) - orderPaid(db, o), 0));
  return { orders, total, due };
}

export function recentExpenseShortcuts(db) {
  const seen = new Map();
  for (const e of [...db.expenses].sort((a, b) => b.date.localeCompare(a.date))) {
    const name = e.name || e.category;
    if (!seen.has(name)) seen.set(name, e);
    if (seen.size >= 8) break;
  }
  return [...seen.values()];
}

export function daysUntil(dateIso) { return diffDays(dateIso, today()); }
export { addDays, toDate };

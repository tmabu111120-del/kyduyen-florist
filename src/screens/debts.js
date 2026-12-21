// Công nợ: khách nợ mình, mình nợ mối. Trả / thu một phần được.
import { html, useState } from '../deps.js';
import { getDb, update } from '../store.js';
import { BottomNav, MoneyInput, Empty, toast, Tag } from '../ui.js';
import { fmt, money, dm, sum } from '../util.js';
import { customerDebts, supplierDebts, payCustomer, paySupplier, orderTitle, METHOD } from '../logic.js';

export function Debts({ tab }) {
  const db = getDb();
  const cust = customerDebts(db);
  const sup = supplierDebts(db).filter((s) => s.due > 0 || s.pays.length);
  const tabBtn = (k, label, amount, color) => html`<button type="button" aria-pressed=${tab === k} onClick=${() => (location.hash = '#/congno/' + k)}
    style=${`display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border-radius:14px;cursor:pointer;text-align:left;border:1px solid ${tab === k ? color : 'var(--line2)'};background:${tab === k ? color : '#fff'};color:${tab === k ? '#fff' : 'var(--text)'}`}>
    <span class="small">${label}</span><b class="money" style="font-size:18px">${money(amount)}</b></button>`;

  return html`
  <div class="page has-nav">
    <h1 style="margin:0;font-size:22px;font-weight:700">Công nợ</h1>
    <div class="grid2">
      ${tabBtn('khach', 'Khách nợ mình', sum(cust, (g) => g.due), '#A01F50')}
      ${tabBtn('moi', 'Mình nợ mối', sum(sup, (s) => s.due), '#8A5300')}
    </div>
    ${tab === 'moi'
      ? (sup.length ? sup.map((s) => html`<${SupplierCard} key=${s.supplier.id} s=${s} />`) : html`<${Empty}>Không nợ mối nào.<//>`)
      : (cust.length ? cust.map((g) => html`<${CustomerCard} key=${g.key} g=${g} />`) : html`<${Empty}>Không khách nào nợ. Tuyệt vời!<//>`)}
    ${tab !== 'moi' && html`<div class="small muted" style="text-align:center">Chỉ tính đơn đã giao. Khách trả một phần, app tự trừ vào đơn cũ nhất trước.</div>`}
  </div>
  <${BottomNav} active="congno" />`;
}

function PayBox({ due, verb, onPay, extra }) {
  const [amount, setAmount] = useState(0);
  const go = (method) => {
    if (!(amount > 0)) return toast('Nhập số tiền');
    onPay(Math.min(amount, due), method);
    toast(`Đã ghi ${verb} ${money(Math.min(amount, due))}`);
    setAmount(0);
  };
  return html`
    <div class="field">${verb === 'thu' ? 'Khách trả bao nhiêu' : 'Lần này trả mối bao nhiêu'}
      <${MoneyInput} value=${amount} placeholder="Nhập số tiền, VD: 380.000" onChange=${setAmount} />
    </div>
    <div class="wrap">
      <button type="button" class="chip" onClick=${() => setAmount(Math.round(due / 2000) * 1000)}>Một nửa</button>
      <button type="button" class="chip" onClick=${() => setAmount(due)}>Trả hết</button>
      ${extra || ''}
    </div>
    <div class="grid2">
      <button type="button" class="btn ghost-green small" onClick=${() => go('tm')}>Ghi · tiền mặt</button>
      <button type="button" class="btn green small" onClick=${() => go('ck')}>Ghi · chuyển khoản</button>
    </div>`;
}

function CustomerCard({ g }) {
  const db = getDb();
  return html`<div class="card">
    <div class="between">
      <div class="grow"><b style="font-size:15px">${g.name}</b><div class="small muted">${g.orders.length} đơn · đơn cũ nhất ${g.days} ngày${g.phone ? ' · ' + g.phone : ''}</div></div>
      <div class="right"><div class="small muted">còn nợ</div><b class="money danger" style="font-size:17px">${fmt(g.due)}</b></div>
    </div>
    ${g.days > 14 && html`<span><${Tag} tone="rose">Quá 2 tuần chưa trả<//></span>`}
    <div style="background:#F5F0EB;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:2px">
      ${g.orders.map(({ o, due }) => html`<a href=${'#/don/' + o.id} class="between small" style="text-decoration:none;color:inherit"><span>${o.code} · ${orderTitle(o)}</span><b class="money">${fmt(due)}</b></a>`)}
    </div>
    <${PayBox} due=${g.due} verb="thu" onPay=${(a, m) => update((db) => payCustomer(db, g.key, a, m))}
      extra=${html`<a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href=${'#/don/' + g.orders[0].o.id + '/phieu'}>Nhắc nợ + QR</a>`} />
  </div>`;
}

function SupplierCard({ s }) {
  return html`<div class="card">
    <div class="between">
      <div class="grow"><b style="font-size:15px">${s.supplier.name}</b><div class="small muted">${s.last ? 'Nhập gần nhất ' + dm(s.last) : ''}</div></div>
      <div class="right"><div class="small muted">còn nợ</div><b class="money" style="font-size:17px;color:${s.due ? 'var(--amber-text)' : 'var(--green-text)'}">${fmt(s.due)}</b></div>
    </div>
    <div style="background:#F5F0EB;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:2px">
      <div class="small muted">Tổng nhập ${fmt(s.total)} · đã trả ${fmt(s.paid)}</div>
      ${s.pays.slice(0, 5).map((p) => html`<div class="small">${dm(p.date)} · đã trả ${fmt(p.amount)} · ${METHOD[p.method]}</div>`)}
    </div>
    ${s.due > 0 ? html`<${PayBox} due=${s.due} verb="trả" onPay=${(a, m) => update((db) => paySupplier(db, s.supplier.id, a, m))} />`
      : html`<div class="pill green">Đã trả đủ, hết nợ</div>`}
  </div>`;
}

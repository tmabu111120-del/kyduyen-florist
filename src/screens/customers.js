// Danh sách khách hàng, ngày nhớ của khách.
import { html, useState } from '../deps.js';
import { getDb, update } from '../store.js';
import { TopBar, Chips, Field, Empty, Icon, toast } from '../ui.js';
import { fmt, money, matches, dm } from '../util.js';
import { CUSTOMER_KINDS, customerStats, orderTitle, firstDate, orderPrice } from '../logic.js';

export function Customers({ open: openId }) {
  const db = getDb();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(openId || null);
  const list = db.customers.filter((c) => !q || matches(c.name + ' ' + (c.phone || ''), q)).map((c) => ({ c, ...customerStats(db, c) })).sort((a, b) => b.total - a.total);

  return html`
  <${TopBar} title="Khách hàng" sub=${db.customers.length + ' khách'} />
  <div class="page">
    <input class="in" placeholder="Tìm tên hoặc số điện thoại" value=${q} onInput=${(e) => setQ(e.target.value)} />
    ${list.length === 0 && html`<${Empty}>Chưa có khách. Khách tự được lưu khi chị tạo đơn.<//>`}
    ${list.map(({ c, orders, total, due }) => html`<div class="card" style="gap:8px">
      <button type="button" class="between" style="background:none;border:none;padding:0;text-align:left;cursor:pointer;width:100%" aria-expanded=${open === c.id} onClick=${() => setOpen(open === c.id ? null : c.id)}>
        <span class="grow"><b style="font-size:15px">${c.name}</b><br /><span class="small muted">${CUSTOMER_KINDS[c.kind] || ''}${c.phone ? ' · ' + c.phone : ''} · ${orders.length} đơn</span></span>
        <span class="right"><b class="money">${fmt(total)}</b>${due > 0 ? html`<br /><span class="small danger b">nợ ${fmt(due)}</span>` : ''}</span>
      </button>
      ${open === c.id && html`<${CustomerDetail} c=${c} orders=${orders} />`}
    </div>`)}
  </div>`;
}

function CustomerDetail({ c, orders }) {
  const [date, setDate] = useState('');
  const [label, setLabel] = useState('');
  const set = (patch) => update((db) => Object.assign(db.customers.find((x) => x.id === c.id), patch));
  function addDate() {
    const m = date.match(/^\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*$/);
    if (!m || +m[1] > 31 || +m[2] > 12) return toast('Gõ ngày dạng 14/02');
    update((db) => db.customers.find((x) => x.id === c.id).dates.push({ md: `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`, label: label.trim() || 'Ngày nhớ' }));
    setDate(''); setLabel('');
  }
  return html`<div style="display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--line);padding-top:10px">
    ${c.phone && html`<a class="btn ghost small" href=${'tel:' + c.phone.replace(/\s/g, '')}>${Icon.phone()} Gọi ${c.phone}</a>`}
    <${Chips} options=${CUSTOMER_KINDS} value=${c.kind} onChange=${(kind) => set({ kind })} />
    <${Field} label="Ghi chú về khách"><input class="in" value=${c.note || ''} placeholder="VD: thích tông pastel, hay đặt cuối tuần" onChange=${(e) => set({ note: e.target.value })} /><//>
    <div class="field">Ngày nhớ (app nhắc trước 7 ngày, hằng năm)</div>
    ${(c.dates || []).map((d, i) => html`<div class="between small"><span>${d.md.replace('-', '/')} · ${d.label}</span>
      <button type="button" class="iconbtn" style="width:32px;height:32px" aria-label="Xoá ngày nhớ" onClick=${() => update((db) => db.customers.find((x) => x.id === c.id).dates.splice(i, 1))}>${Icon.trash(16)}</button></div>`)}
    <div class="row">
      <input class="in" style="width:90px;flex:none" placeholder="14/02" value=${date} onInput=${(e) => setDate(e.target.value)} />
      <input class="in" placeholder="Sinh nhật vợ…" value=${label} onInput=${(e) => setLabel(e.target.value)} />
      <button type="button" class="btn green small" onClick=${addDate}>Thêm</button>
    </div>
    <div class="field">Các đơn đã đặt</div>
    ${orders.length === 0 && html`<div class="small muted">Chưa có đơn.</div>`}
    ${orders.slice(0, 10).map((o) => html`<a href=${'#/don/' + o.id} class="between small" style="text-decoration:none;color:inherit"><span>${dm(firstDate(o))} · ${orderTitle(o)}</span><b class="money">${fmt(orderPrice(o))}</b></a>`)}
    <a class="btn ghost-rose small" href="#/don/moi">+ Tạo đơn mới</a>
  </div>`;
}

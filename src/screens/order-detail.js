// Chi tiết một đơn: trạng thái từng đợt, lãi lỗ, thu tiền.
import { html, useState } from '../deps.js';
import { getDb, update } from '../store.js';
import { TopBar, MoneyInput, Chips, Tag, toast, Icon } from '../ui.js';
import { fmt, money, dmy, relDay, fmtQty } from '../util.js';
import {
  STATUS, STATUS_TAG, orderTitle, orderPrice, orderCost, orderPaid, orderPayments, sortedDeliveries,
  setDeliveryStatus, addOrderPayment, cancelOrder, CUSTOMER_KINDS, METHOD, batchLabel,
} from '../logic.js';

export function OrderDetail({ id }) {
  const db = getDb();
  const o = db.orders.find((x) => x.id === id);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState('ck');
  if (!o) return html`<${TopBar} title="Không thấy đơn" /><div class="page"><div class="empty">Đơn này không còn.</div></div>`;
  const price = orderPrice(o), cost = orderCost(o), paid = orderPaid(db, o), left = price - paid;
  const pays = orderPayments(db, o).sort((a, b) => a.date.localeCompare(b.date));

  function pay() {
    if (!(amount > 0)) return toast('Nhập số tiền khách trả');
    update((db) => addOrderPayment(db, o.id, amount, method));
    setAmount(0);
    toast('Đã ghi thu ' + money(amount));
  }

  return html`
  <${TopBar} title=${orderTitle(o)} sub=${o.code + (o.cancelled ? ' · ĐÃ HUỶ' : '')} back="#/" right=${html`<a class="textbtn" href=${'#/don/' + o.id + '/sua'}>Sửa</a>`} />
  <div class="page has-bar">
    ${o.cancelled && html`<div class="note rose">Đơn này đã huỷ, không tính vào doanh thu.</div>`}
    <div class="card">
      <h2 class="h2">${o.deliveries.length > 1 ? `Giao ${o.deliveries.length} đợt` : 'Giao hàng'}</h2>
      ${sortedDeliveries(o).map((d) => html`<div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px">
        <div class="between">
          <div>
            <div class="b">${relDay(d.date)} · ${dmy(d.date)}${d.time ? ' · ' + d.time : ''}</div>
            <div class="small muted">${d.title || orderTitle(o)}${d.address ? ' · ' + d.address : ''}${d.receiver ? ' · nhận: ' + d.receiver : ''}</div>
          </div>
          <div class="right">${batchLabel(o, d) && html`<${Tag} tone="purple">${batchLabel(o, d)}<//><br />`}<b class="money small">${fmt(d.amount)}</b></div>
        </div>
        <div class="grid3">
          ${Object.entries(STATUS).map(([k, v]) => html`<button type="button" class=${'chip' + (d.status === k ? ' on green' : '')} style="border-radius:10px;min-height:42px" aria-pressed=${d.status === k}
            onClick=${() => { update((db) => setDeliveryStatus(db, o.id, d.id, k)); if (k === 'giao') toast('Đã giao · kho đã trừ hoa của đơn'); }}>${v}</button>`)}
        </div>
      </div>`)}
    </div>

    <div class="card" style="gap:6px">
      <h2 class="h2">Khách</h2>
      <div class="kv"><span>Tên</span><span class="b">${o.customerName}${o.customerId ? html` · <a href=${'#/khach/' + o.customerId}>xem khách</a>` : ''}</span></div>
      ${o.customerPhone && html`<div class="kv"><span>Điện thoại</span><a href=${'tel:' + o.customerPhone.replace(/\s/g, '')} class="b">${o.customerPhone}</a></div>`}
      <div class="kv"><span>Loại khách</span><span>${CUSTOMER_KINDS[o.kind] || ''}${o.channel ? ' · đặt qua ' + o.channel : ''}</span></div>
      ${o.note && html`<div class="note" style="background:#F5F0EB;padding:8px 10px">${o.note}</div>`}
    </div>

    <div class="card" style="gap:4px">
      <div class="between"><h2 class="h2">Lãi lỗ đơn này</h2>${price > 0 && html`<span class=${'small b ' + (price - cost >= 0 ? 'ok' : 'danger')}>Lãi ${Math.round(((price - cost) / price) * 100)}%</span>`}</div>
      <div class="between b" style="padding:4px 0"><span>Giá bán</span><span class="money">${money(price)}</span></div>
      ${o.costMode === 'nhanh' ? html`<div class="between small"><span>Vốn ghi nhanh</span><span class="money">${fmt(o.quickCost)}</span></div>`
        : (o.materials || []).map((m) => html`<div class="between small" style="padding:3px 0"><span>${m.name} · ${fmtQty(m.qty)} ${m.unit}${m.itemId ? ' × ' + fmt(m.cost) : ' (mua riêng)'}</span><span class="money">${fmt(m.qty * m.cost)}</span></div>`)}
      ${o.costMode !== 'nhanh' && (o.materials || []).length === 0 && html`<div class="small muted">Chưa ghi hoa, phụ kiện dùng. Bấm “Sửa” để ghi vốn.</div>`}
      <div class="between b" style="border-top:1px solid var(--line);padding-top:8px;margin-top:4px"><span>Tổng vốn</span><span class="money">${money(cost)}</span></div>
      <div class=${'pill ' + (price - cost >= 0 ? 'green' : 'rose')} style="margin-top:6px"><span>Lãi</span><span class="money">${money(price - cost)}</span></div>
    </div>

    <div class="card">
      <h2 class="h2">Thanh toán</h2>
      ${pays.length === 0 && html`<div class="small muted">Khách chưa trả đồng nào.</div>`}
      ${pays.map((p) => html`<div class="between small"><span>${dmy(p.date)} · ${METHOD[p.method]}${p.note ? ' · ' + p.note : ''}</span>
        <span class="row" style="gap:4px"><b class="money">${fmt(p.amount)}</b>
          <button type="button" class="iconbtn" style="width:32px;height:32px" aria-label="Xoá lần trả này" onClick=${() => confirm('Xoá lần trả ' + money(p.amount) + '?') && update((db) => { db.payments = db.payments.filter((x) => x.id !== p.id); })}>${Icon.trash(16)}</button>
        </span></div>`)}
      <div class=${'pill ' + (left > 0 ? 'rose' : 'green')}><span>${left > 0 ? 'Còn phải thu' : 'Đã trả đủ'}</span><span class="money">${money(Math.max(left, 0))}</span></div>
      ${left > 0 && !o.cancelled && html`
        <div class="field">Khách trả thêm
          <${MoneyInput} value=${amount} placeholder="Nhập số tiền" onChange=${setAmount} />
        </div>
        <div class="wrap">
          <button type="button" class="chip" onClick=${() => setAmount(left)}>Trả hết ${fmt(left)}</button>
          <button type="button" class="chip" onClick=${() => setAmount(Math.round(left / 2000) * 1000)}>Một nửa</button>
        </div>
        <${Chips} options=${{ ck: 'Chuyển khoản', tm: 'Tiền mặt' }} value=${method} onChange=${setMethod} green />
        <button type="button" class="btn green full" onClick=${pay}>Ghi đã thu</button>`}
    </div>

    ${!o.cancelled && html`<button type="button" class="linkbtn" style="color:var(--muted);text-align:center" onClick=${() => {
      if (confirm('Huỷ đơn ' + o.code + '? Đơn sẽ không tính vào doanh thu, hoa đã trừ sẽ trả lại kho.')) { update((db) => cancelOrder(db, o.id)); toast('Đã huỷ đơn'); }
    }}>Huỷ đơn này</button>`}
  </div>
  <div class="actionbar">
    <a class="btn ghost-rose" style="flex:1" href=${'#/don/' + o.id + '/phieu'}>Gửi phiếu + QR</a>
    ${left > 0 && !o.cancelled
      ? html`<button type="button" class="btn rose" style="flex:1" onClick=${() => { update((db) => addOrderPayment(db, o.id, left, method)); toast('Đã thu đủ ' + money(left)); }}>Thu đủ ${fmt(left)}</button>`
      : html`<a class="btn rose" style="flex:1" href="#/">Về trang chủ</a>`}
  </div>`;
}

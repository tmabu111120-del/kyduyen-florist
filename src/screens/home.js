// Trang chủ: tiền hôm nay, nhắc việc, lịch đơn 7 ngày.
import { html, useState } from '../deps.js';
import { getDb, update } from '../store.js';
import { BottomNav, Flower, Icon, Tag } from '../ui.js';
import { fmt, money, today, addDays, dm, weekday, relDay, WD, toDate, fmtQty } from '../util.js';
import {
  todaySummary, reminders, dayDeliveries, prepForDay, customerDebts, supplierDebts, STATUS, STATUS_TAG,
  orderTitle, batchLabel, allocate, orderPaid, orderPrice, setDeliveryStatus,
} from '../logic.js';

export function Home() {
  const db = getDb();
  const t = today();
  const [day, setDay] = useState(t);
  const [open, setOpen] = useState(null);
  const s = todaySummary(db);
  const rem = reminders(db);
  const owe = customerDebts(db).reduce((a, g) => a + g.due, 0);
  const sup = supplierDebts(db).filter((x) => x.due > 0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i));
  const list = dayDeliveries(db, day);
  const prep = prepForDay(db, day);
  const total = list.reduce((a, x) => a + x.d.amount, 0);
  const weekCount = days.reduce((a, d) => a + dayDeliveries(db, d).length, 0);

  return html`
  <div class="page has-nav">
    <div class="between" style="align-items:center">
      <div class="row">
        <${Flower} size=${42} radius=${12} />
        <div>
          <div class="small muted">${weekday(t)}, ${dm(t)}/${toDate(t).getFullYear()}</div>
          <h1 style="margin:0;font-size:21px;font-weight:700;letter-spacing:-0.3px">${db.settings.shopName || 'Kỳ Duyên Florist'}</h1>
        </div>
      </div>
      <a class="iconbtn" href="#/caidat" aria-label="Cài đặt">${Icon.gear()}</a>
    </div>

    ${db.demo && html`<div class="note amber"><span><b>Đang là dữ liệu mẫu</b> để chị bấm thử. Khi dùng thật, vào <a href="#/caidat">Cài đặt</a> bấm “Xoá dữ liệu mẫu”.</span></div>`}

    <div class="hero">
      <div class="between" style="align-items:flex-end">
        <div><div class="lbl">Bán hôm nay · ${s.count} đơn</div><div class="big money">${money(s.sale)}</div></div>
        <div class="right"><div class="lbl">Lãi đơn</div><div style="font-size:17px;font-weight:700" class="money">${fmt(s.profit)}</div></div>
      </div>
      <div class="grid3">
        <div class="box"><span>Tiền mặt</span><b class="money">${fmt(s.tm)}</b></div>
        <div class="box"><span>Chuyển khoản</span><b class="money">${fmt(s.ck)}</b></div>
        <div class="box white"><span>Chưa thu</span><b class="money">${fmt(s.unpaid)}</b></div>
      </div>
      <div class="tiny" style="color:#7A5A65">Tiền mặt + Chuyển khoản + Chưa thu = Bán hôm nay${s.oldDebtToday ? ` · Thu nợ cũ hôm nay: ${fmt(s.oldDebtToday)}` : ''}</div>
    </div>

    ${rem.map((r) => html`<a href=${r.orderId ? '#/don/' + r.orderId : r.customerId ? '#/khach/' + r.customerId : '#/congno'} class="note alert" style="text-decoration:none">${Icon.bell()}<span>${r.text}</span><span class="go" aria-hidden="true">›</span></a>`)}

    <div class="grid2">
      <a href="#/congno/khach" class="card" style="padding:12px 14px;gap:2px;text-decoration:none;color:inherit">
        <span class="small muted">Khách còn nợ mình</span>
        <b class="money danger" style="font-size:18px">${money(owe)}</b>
      </a>
      <a href="#/congno/moi" class="card" style="padding:12px 14px;gap:2px;text-decoration:none;color:inherit">
        <span class="small muted">Mình còn nợ mối</span>
        <b class="money" style="font-size:18px">${money(sup.reduce((a, x) => a + x.due, 0))}</b>
      </a>
    </div>
    <div class="grid3">
      <a href="#/kho" class="btn ghost small">${Icon.box(18)} Kho</a>
      <a href="#/khach" class="btn ghost small">${Icon.users(18)} Khách</a>
      <a href="#/nhap/chi" class="btn ghost small">Ghi chi</a>
    </div>

    <div class="card" style="gap:12px">
      <div class="between"><h2 class="h2" style="font-size:16px">Lịch đơn</h2><span class="small muted">7 ngày tới · ${weekCount} đơn</span></div>
      <div class="days">
        ${days.map((d, i) => {
          const n = dayDeliveries(db, d).length;
          return html`<button type="button" class=${'day' + (d === day ? ' on' : '')} aria-pressed=${d === day} aria-label=${`${relDay(d)} ${dm(d)}, ${n} đơn`} onClick=${() => { setDay(d); setOpen(null); }}>
            <span class="t">${i === 0 ? 'Nay' : i === 1 ? 'Mai' : WD[toDate(d).getDay()]}</span>
            <span class="n">${toDate(d).getDate()}</span>
            <span class=${'c' + (n ? '' : ' none')}>${n ? n + ' đơn' : '–'}</span>
          </button>`;
        })}
      </div>
      <div class="between" style="align-items:center">
        <div>
          <div style="font-size:15px;font-weight:700">${relDay(day) !== weekday(day) ? relDay(day) + ' · ' : ''}${weekday(day)} ${dm(day)}</div>
          <div class="small muted">${list.length ? `${list.length} đơn · tổng ${money(total)} · bấm vào đơn để xem chi tiết` : 'Chưa có đơn'}</div>
        </div>
        <a class="btn ghost-rose small nowrap" style="flex:none" href=${'#/don/moi?ngay=' + day}>+ Đơn</a>
      </div>

      ${list.length === 0 && html`<div class="note green" style="justify-content:center">Ngày này chưa có đơn, còn nhận thêm đơn được.</div>`}

      ${list.map(({ o, d }) => {
        const key = o.id + d.id;
        const isOpen = open === key;
        const a = allocate(db, o)[d.id];
        const left = orderPrice(o) - orderPaid(db, o);
        const label = batchLabel(o, d);
        return html`<div class="order">
          <button type="button" aria-expanded=${isOpen} onClick=${() => setOpen(isOpen ? null : key)}>
            <span style="width:42px;flex:none;font-size:13px;font-weight:600">${d.time || '--:--'}</span>
            <span class="grow" style="display:flex;flex-direction:column">
              <span style="font-size:14px;font-weight:600">${d.title || orderTitle(o)}</span>
              <span class="small muted ellipsis">${o.customerName}</span>
              ${label && html`<span class="tag purple" style="align-self:flex-start;margin-top:2px">${label}</span>`}
            </span>
            <span style="display:flex;flex-direction:column;align-items:flex-end;gap:3px">
              <span class="money" style="font-size:13px;font-weight:600">${fmt(d.amount)}</span>
              <${Tag} tone=${STATUS_TAG[d.status]}>${STATUS[d.status]}<//>
              ${a.unpaid > 0 ? html`<span class="tiny danger b">chưa thu</span>` : html`<span class="tiny ok b">đã trả</span>`}
            </span>
            <span class=${'chev' + (isOpen ? ' open' : '')}>${Icon.chev()}</span>
          </button>
          ${isOpen && html`<div class="detail">
            <div class="kv"><span>Khách</span><span>${o.customerName}${o.customerPhone ? html` · <a href=${'tel:' + o.customerPhone.replace(/\s/g, '')}>${o.customerPhone}</a>` : ''}</span></div>
            <div class="kv"><span>Giao</span><span>${d.time || 'chưa hẹn giờ'} · ${d.address || 'chưa có địa chỉ'}${d.receiver ? ' · nhận: ' + d.receiver : ''}</span></div>
            ${o.costMode !== 'nhanh' && (o.materials || []).length > 0 && html`<div class="kv"><span>Cần dùng</span><span>${o.materials.map((m) => `${m.name} ${fmtQty(m.qty * (o.deliveries.length > 1 ? d.amount / orderPrice(o) : 1))} ${m.unit}`).join(', ')}</span></div>`}
            ${o.note && html`<div class="kv"><span>Ghi chú</span><span>${o.note}</span></div>`}
            <div class="kv"><span>Tiền</span><span>Giá ${fmt(d.amount)} · đã trả ${fmt(a.tm + a.ck)} · <b class="danger">còn thu ${fmt(a.unpaid)}</b>${o.deliveries.length > 1 ? html`<br /><span class="tiny muted">Cả đơn còn thu ${fmt(left)}</span>` : ''}</span></div>
            <div class="wrap" style="margin-top:4px">
              ${Object.entries(STATUS).map(([k, v]) => html`<button type="button" class=${'chip' + (d.status === k ? ' on green' : '')} onClick=${() => update((db) => setDeliveryStatus(db, o.id, d.id, k))}>${v}</button>`)}
            </div>
            <a href=${'#/don/' + o.id} class="linkbtn" style="text-decoration:none">Mở đơn đầy đủ ›</a>
          </div>`}
        </div>`;
      })}

      ${list.length > 0 && prep.length > 0 && html`
        <div style="background:#FBF8F5;border:1px solid var(--line);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px">
          <div style="font-size:13px;font-weight:700">Cần chuẩn bị cho ngày này · so với kho</div>
          ${prep.map((r) => html`<div class="between" style="font-size:13px">
            <span>${r.name} · cần ${fmtQty(r.need)} ${r.unit}</span>
            ${r.special ? html`<span class="b muted nowrap">Mua riêng</span>`
              : r.short > 0 ? html`<span class="b danger nowrap">Thiếu ${fmtQty(r.short)} ${r.unit}</span>`
              : html`<span class="b ok nowrap">Đủ (kho ${fmtQty(r.have)})</span>`}
          </div>`)}
          ${prep.some((r) => r.short > 0) && html`<a href="#/nhap" class="btn rose small" style="margin-top:4px">Lập phiếu nhập phần còn thiếu</a>`}
        </div>`}
    </div>
  </div>
  <${BottomNav} active="home" />`;
}

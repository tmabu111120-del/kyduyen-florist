// Báo cáo lãi lỗ theo ngày / tuần / tháng.
import { html, useState } from '../deps.js';
import { getDb } from '../store.js';
import { BottomNav, Seg, Icon } from '../ui.js';
import { fmt, money, today, addDays, monthStart, monthEnd, addMonths, weekStart, dm, toDate } from '../util.js';
import { report } from '../logic.js';

export function Report() {
  const db = getDb();
  const [range, setRange] = useState('thang');
  const [anchor, setAnchor] = useState(today());
  let from, to, label;
  if (range === 'ngay') { from = to = anchor; label = (anchor === today() ? 'Hôm nay · ' : '') + dm(anchor) + '/' + toDate(anchor).getFullYear(); }
  else if (range === 'tuan') { from = weekStart(anchor); to = addDays(from, 6); label = `Tuần ${dm(from)} – ${dm(to)}`; }
  else { from = monthStart(anchor); to = monthEnd(anchor); const d = toDate(from); label = `Tháng ${d.getMonth() + 1}/${d.getFullYear()}${to >= today() && from <= today() ? ' · đến ngày ' + toDate(today()).getDate() : ''}`; }
  const r = report(db, from, to);
  const move = (n) => setAnchor(range === 'ngay' ? addDays(anchor, n) : range === 'tuan' ? addDays(anchor, 7 * n) : addMonths(anchor, n));
  const canNext = to < today();

  const days = [];
  if (range !== 'ngay') for (let d = from; d <= r.end; d = addDays(d, 1)) days.push(d);
  const max = Math.max(1, ...days.map((d) => r.byDay[d] || 0));
  const best = days.reduce((b, d) => ((r.byDay[d] || 0) > (r.byDay[b] || 0) ? d : b), days[0]);

  return html`
  <div class="page has-nav">
    <h1 style="margin:0;font-size:22px;font-weight:700">Báo cáo</h1>
    <${Seg} options=${{ ngay: 'Ngày', tuan: 'Tuần', thang: 'Tháng' }} value=${range} onChange=${(k) => { setRange(k); setAnchor(today()); }} />
    <div class="between" style="align-items:center">
      <button type="button" class="iconbtn" aria-label="Trước" onClick=${() => move(-1)}>${Icon.back(20)}</button>
      <b style="font-size:15px">${label}</b>
      <button type="button" class="iconbtn" aria-label="Sau" disabled=${!canNext} style=${canNext ? '' : 'opacity:.3'} onClick=${() => canNext && move(1)}>${Icon.next(20)}</button>
    </div>

    <div class="hero" style="gap:6px">
      <div class="lbl">Lãi ${range === 'ngay' ? 'ngày' : range === 'tuan' ? 'tuần' : 'tháng'} này (đã trừ hết chi phí)</div>
      <div class="big money">${money(r.profit)}</div>
      <div style="display:flex;flex-direction:column;gap:3px;font-size:13px;margin-top:4px">
        <div class="between"><span style="color:#6B4F59">Bán được · ${r.orderCount} đơn</span><b class="money">${fmt(r.revenue)}</b></div>
        <div class="between"><span style="color:#6B4F59">− Vốn hoa, phụ kiện, quả</span><b class="money">${fmt(r.cost)}</b></div>
        <div class="between"><span style="color:#6B4F59">− Chi lắt nhắt</span><b class="money">${fmt(r.expenses)}</b></div>
        <div class="between"><span style="color:#6B4F59">− Hoa héo bỏ đi</span><b class="money">${fmt(r.waste)}</b></div>
      </div>
    </div>

    ${days.length > 1 && html`<div class="card">
      <div class="between"><h2 class="h2">Bán theo ngày</h2><span class="small muted">nghìn đồng</span></div>
      <div class="bars" role="img" aria-label=${`Doanh thu từng ngày, cao nhất ngày ${dm(best)}: ${fmt(r.byDay[best] || 0)} đồng`}>
        ${days.map((d) => html`<div class="col" title=${`${dm(d)}: ${fmt(r.byDay[d] || 0)}đ`}>
          <div class=${'bar' + (d === today() ? ' today' : '')} style=${`height:${Math.round(((r.byDay[d] || 0) / max) * 100)}px`}></div>
          <span class="lb">${toDate(d).getDate()}</span>
        </div>`)}
      </div>
      <div class="small muted">Cao nhất: ${dm(best)} · ${money(r.byDay[best] || 0)}</div>
    </div>`}

    <div class="card" style="gap:6px">
      <h2 class="h2">Bán theo loại</h2>
      ${r.byType.length === 0 && html`<div class="small muted">Chưa bán được đơn nào.</div>`}
      ${r.byType.map((t) => html`<div class="between"><span>${t.name} · ${t.count} đơn</span><b class="money">${fmt(t.amount)}</b></div>`)}
    </div>

    <div class="card" style="gap:6px">
      <h2 class="h2">Tiền ra vào</h2>
      <div class="between"><span>Khách trả · tiền mặt</span><b class="money">${fmt(r.inTm)}</b></div>
      <div class="between"><span>Khách trả · chuyển khoản</span><b class="money">${fmt(r.inCk)}</b></div>
      <div class="between"><span>Đã trả mối</span><b class="money">−${fmt(r.outSuppliers)}</b></div>
      <div class="between"><span>Chi lắt nhắt</span><b class="money">−${fmt(r.expenses)}</b></div>
      <div class="between"><span>Nhập hàng trong kỳ</span><span class="money muted">${fmt(r.purchases)}</span></div>
      <div class="between danger" style="border-top:1px solid var(--line);padding-top:6px"><span>Khách còn nợ (hiện tại)</span><b class="money">${fmt(r.receivable)}</b></div>
    </div>
    <div class="small muted">Lãi tính theo ngày giao hàng: đơn giao trong kỳ nào thì tính vào kỳ đó. Vốn lấy theo giá nhập của hoa, phụ kiện đã dùng.</div>
  </div>
  <${BottomNav} active="baocao" />`;
}

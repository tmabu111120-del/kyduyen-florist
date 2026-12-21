// Kho hàng: còn bao nhiêu, giá vốn, ghi hoa héo, kiểm kho.
import { html, useState } from '../deps.js';
import { getDb, update } from '../store.js';
import { TopBar, Seg, toast } from '../ui.js';
import { fmt, money, dm, today, fmtQty, monthStart, sum, diffDays } from '../util.js';
import { GROUPS, addWaste, stockValue } from '../logic.js';

export function Stock() {
  const db = getDb();
  const [g, setG] = useState('Hoa');
  const items = db.items.filter((i) => i.group === g).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const from = monthStart(today());
  const wastes = db.wastes.filter((w) => w.date >= from);
  const lastIn = (id) => db.purchases.filter((p) => p.lines.some((l) => l.itemId === id)).map((p) => p.date).sort().pop();

  function waste(it) {
    const step = it.unit === 'cành' || it.unit === 'tờ' || it.unit === 'cái' ? 1 : 0.5;
    const v = prompt(`Bỏ bao nhiêu ${it.unit} ${it.name} bị héo / hỏng?`, String(step).replace('.', ','));
    const q = parseFloat(String(v || '').replace(',', '.'));
    if (!(q > 0)) return;
    update((db) => addWaste(db, it.id, q));
    toast(`Đã ghi bỏ ${fmtQty(q)} ${it.unit} ${it.name}`);
  }
  function recount(it) {
    const v = prompt(`Kiểm kho: thực tế còn bao nhiêu ${it.unit} ${it.name}?`, String(it.qty).replace('.', ','));
    const q = parseFloat(String(v ?? '').replace(',', '.'));
    if (isNaN(q)) return;
    update((db) => { const x = db.items.find((y) => y.id === it.id); x.qty = q; });
    toast('Đã cập nhật số lượng');
  }

  return html`
  <${TopBar} title="Kho hàng" back="#/nhap" right=${html`<a class="textbtn" href="#/nhap">+ Nhập</a>`} />
  <div class="page">
    <div class="hero" style="flex-direction:row;justify-content:space-between;align-items:flex-end">
      <div><div class="lbl">Hàng đang có trong kho</div><div class="big money">${money(stockValue(db))}</div></div>
      <div class="lbl right">tính theo<br />giá nhập</div>
    </div>
    <${Seg} options=${GROUPS} value=${g} onChange=${setG} />
    <div class="card tight" style="padding-top:4px">
      ${items.length === 0 && html`<div class="empty">Chưa có hàng nhóm này. Vào Nhập hàng để thêm.</div>`}
      ${items.map((it) => {
        const li = lastIn(it.id);
        const old = g === 'Hoa' && li && diffDays(today(), li) >= 4 && it.qty > 0;
        return html`<div class="list-item" style="align-items:flex-start">
          <div class="grow">
            <b style="font-size:14px">${it.name}</b>
            <div class="small muted">${fmt(it.cost)} / ${it.unit}${li ? ' · nhập ' + dm(li) : ''}</div>
            ${old && html`<div class="tiny b" style="color:var(--amber-text)">Nhập đã ${diffDays(today(), li)} ngày, nên dùng sớm</div>`}
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
            <b class=${it.qty < 0 ? 'danger' : ''} style="font-size:15px">còn ${fmtQty(it.qty)} ${it.unit}</b>
            <div class="row" style="gap:4px">
              <button type="button" class="tag gray" style="border:none;cursor:pointer;padding:6px 10px;font-size:12px" onClick=${() => recount(it)}>Kiểm</button>
              ${it.qty > 0 && html`<button type="button" class="tag rose" style="border:none;cursor:pointer;padding:6px 10px;font-size:12px" onClick=${() => waste(it)}>Bỏ héo</button>`}
            </div>
          </div>
        </div>`;
      })}
    </div>
    ${g === 'Quả' && html`<div class="small muted">Quả thường mua riêng cho từng giỏ quả (ghi “Món mua riêng” trong đơn). Quả còn thừa mới để kho.</div>`}
    <div class="card">
      <div class="between"><b>Hoa héo, hỏng bỏ đi tháng này</b><b class="money danger" style="font-size:17px">${money(sum(wastes, (w) => w.cost))}</b></div>
      ${wastes.slice(-5).reverse().map((w) => html`<div class="between small"><span>${dm(w.date)} · ${w.name} ${fmtQty(w.qty)} ${w.unit}</span><span class="money">${fmt(w.cost)}</span></div>`)}
      <div class="small muted">Tiền hoa héo trừ vào lãi cuối tháng. Nhìn con số này chị biết mình nhập dư nhiều hay ít.</div>
    </div>
    <div class="small muted">Số âm nghĩa là đã dùng nhiều hơn số đã nhập: bấm “Kiểm” để sửa lại cho đúng thực tế.</div>
  </div>`;
}

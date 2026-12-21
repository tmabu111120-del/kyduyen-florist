// Nhập hàng vào kho + chi lắt nhắt.
import { html, useState } from '../deps.js';
import { getDb, update } from '../store.js';
import { BottomNav, MoneyInput, NumberInput, Chips, Seg, Field, Icon, toast } from '../ui.js';
import { fmt, money, today, dm, matches, fmtQty, sum, monthStart } from '../util.js';
import { GROUPS, UNITS, EXPENSE_CATS, METHOD, savePurchase, deletePurchase, findOrCreateSupplier, purchaseTotal, recentExpenseShortcuts } from '../logic.js';
import { uid } from '../util.js';

export function Purchase({ tab }) {
  return html`
  <div class="page has-nav">
    <div class="between" style="align-items:center">
      <h1 style="margin:0;font-size:22px;font-weight:700">Nhập hàng · Chi tiêu</h1>
      <a class="textbtn" href="#/kho">Xem kho ›</a>
    </div>
    <${Seg} options=${{ nhap: 'Nhập hàng', chi: 'Chi lắt nhắt' }} value=${tab} onChange=${(k) => (location.hash = '#/nhap/' + k)} />
    ${tab === 'chi' ? html`<${Expenses} />` : html`<${NewPurchase} />`}
  </div>
  <${BottomNav} active="nhap" />`;
}

const blankLine = () => ({ itemId: null, name: '', group: 'Hoa', unit: 'bó', qty: 1, price: 0 });

function NewPurchase() {
  const db = getDb();
  const [supplierId, setSupplierId] = useState(db.suppliers[0]?.id || null);
  const [newSup, setNewSup] = useState('');
  const [lines, setLines] = useState([]);
  const [line, setLine] = useState(blankLine());
  const [paid, setPaid] = useState(0);
  const [method, setMethod] = useState('tm');
  const [date, setDate] = useState(today());
  const total = sum(lines, (l) => l.qty * l.price);
  const sugg = line.name && !line.itemId ? db.items.filter((i) => matches(i.name, line.name)).slice(0, 6) : [];

  function addLine() {
    if (!line.name.trim()) return toast('Gõ tên món');
    if (!(line.qty > 0)) return toast('Nhập số lượng');
    if (!(line.price > 0)) return toast('Nhập giá 1 ' + line.unit);
    setLines([...lines, { ...line, id: uid() }]);
    setLine(blankLine());
  }
  function save() {
    if (!lines.length) return toast('Chưa có món nào trong phiếu');
    let sid = supplierId;
    update((db) => {
      if (sid === 'new') sid = findOrCreateSupplier(db, newSup || 'Mối mới').id;
      savePurchase(db, { date, supplierId: sid, lines, paid: Math.min(paid, total), method });
    });
    toast(`Đã nhập ${lines.length} món vào kho`);
    setLines([]); setPaid(0); setNewSup(''); setSupplierId(sid);
  }

  const recent = [...db.purchases].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const supName = (id) => db.suppliers.find((s) => s.id === id)?.name || 'Mối';

  return html`
    <div class="card">
      <h2 class="h2">Nhập của mối nào</h2>
      <${Chips} options=${[...db.suppliers.map((s) => [s.id, s.name]), ['new', '+ Mối mới']]} value=${supplierId} onChange=${setSupplierId} green />
      ${supplierId === 'new' && html`<input class="in" placeholder="Tên mối, VD: Chị Hoa · mối hoa" value=${newSup} onInput=${(e) => setNewSup(e.target.value)} />`}
      <${Field} label="Ngày nhập"><input class="in" type="date" value=${date} onInput=${(e) => setDate(e.target.value)} /><//>
      <div class="note green">${Icon.box(18)}<span>Hàng nhập vào <b>Kho</b>. Khi tạo đơn, chị lấy từ kho ra dùng, một lần nhập dùng được cho nhiều đơn.</span></div>
    </div>

    <div class="card">
      <div class="between"><h2 class="h2">Hàng nhập</h2><span class="small muted">${lines.length} món</span></div>
      ${lines.map((l, i) => html`<div class="list-item">
        <div class="grow"><b style="font-size:14px">${l.name}</b> <span class="tag gray">${l.group}</span><div class="small muted">${fmtQty(l.qty)} ${l.unit} × ${fmt(l.price)}</div></div>
        <b class="money">${fmt(l.qty * l.price)}</b>
        <button type="button" class="iconbtn" style="width:36px;height:36px" aria-label=${'Bỏ ' + l.name} onClick=${() => setLines(lines.filter((_, j) => j !== i))}>${Icon.trash()}</button>
      </div>`)}
      <div style="display:flex;flex-direction:column;gap:8px;background:#FBF8F5;border-radius:12px;padding:12px">
        <div class="b small">Thêm món</div>
        <${Field} label="Tên món">
          <input class="in" placeholder="Gõ: hồng, cúc, giấy, xốp…" value=${line.name} onInput=${(e) => setLine({ ...line, name: e.target.value, itemId: null })} />
        <//>
        ${sugg.length > 0 && html`<div class="wrap">${sugg.map((it) => html`<button type="button" class="chip" onClick=${() => setLine({ ...line, itemId: it.id, name: it.name, group: it.group, unit: it.unit, price: line.price || it.cost })}>${it.name} · ${it.unit}</button>`)}</div>`}
        ${!line.itemId && html`<${Chips} options=${GROUPS} value=${line.group} onChange=${(group) => setLine({ ...line, group })} green />`}
        ${!line.itemId && html`<${Chips} options=${UNITS} value=${line.unit} onChange=${(unit) => setLine({ ...line, unit })} />`}
        <div class="grid2" style="align-items:end">
          <div class="field">Số lượng (${line.unit})<${NumberInput} value=${line.qty} onChange=${(qty) => setLine({ ...line, qty })} /></div>
          <div class="field">Giá 1 ${line.unit}<${MoneyInput} value=${line.price} placeholder="VD: 180.000" onChange=${(price) => setLine({ ...line, price })} /></div>
        </div>
        <button type="button" class="btn ghost-rose small" onClick=${addLine}>+ Thêm vào phiếu${line.qty * line.price ? ' · ' + fmt(line.qty * line.price) : ''}</button>
      </div>
    </div>

    <div class="card">
      <div class="between b" style="font-size:16px"><span>Tổng phiếu nhập</span><span class="money">${money(total)}</span></div>
      <div class="grid2" style="align-items:end">
        <div class="field">Đã trả mối<${MoneyInput} value=${paid} onChange=${setPaid} /></div>
        <div class="field">Còn nợ mối<div class="pill amber" style="min-height:44px"><span class="money">${money(Math.max(total - paid, 0))}</span></div></div>
      </div>
      <div class="wrap">
        <button type="button" class="chip" onClick=${() => setPaid(total)}>Trả đủ</button>
        <button type="button" class="chip" onClick=${() => setPaid(0)}>Nợ hết</button>
        <span style="flex:1"></span>
        <${Chips} options=${{ tm: 'Tiền mặt', ck: 'Chuyển khoản' }} value=${method} onChange=${setMethod} green />
      </div>
    </div>
    <button type="button" class="btn green full" onClick=${save} disabled=${!lines.length}>Lưu phiếu nhập</button>

    <div class="card tight">
      <h2 class="h2" style="padding-bottom:6px">Phiếu nhập gần đây</h2>
      ${recent.length === 0 && html`<div class="empty">Chưa có phiếu nhập.</div>`}
      ${recent.map((p) => html`<div class="list-item">
        <div class="grow"><b style="font-size:14px">${supName(p.supplierId)}</b><div class="small muted ellipsis">${dm(p.date)} · ${p.lines.map((l) => `${l.name} ${fmtQty(l.qty)} ${l.unit}`).join(', ')}</div></div>
        <b class="money">${fmt(purchaseTotal(p))}</b>
        <button type="button" class="iconbtn" style="width:36px;height:36px" aria-label="Xoá phiếu nhập" onClick=${() => confirm('Xoá phiếu nhập này? Hàng sẽ bị trừ khỏi kho.') && update((db) => deletePurchase(db, p.id))}>${Icon.trash()}</button>
      </div>`)}
    </div>`;
}

function Expenses() {
  const db = getDb();
  const [amount, setAmount] = useState(0);
  const [cat, setCat] = useState(EXPENSE_CATS[0]);
  const [name, setName] = useState('');
  const [method, setMethod] = useState('tm');
  const from = monthStart(today());
  const month = [...db.expenses].filter((e) => e.date >= from).sort((a, b) => b.date.localeCompare(a.date));
  const quick = recentExpenseShortcuts(db);

  function add(e) {
    update((db) => db.expenses.push({ id: uid(), date: today(), ...e }));
    toast(`Đã ghi ${e.name || e.category} ${money(e.amount)}`);
  }
  return html`
    ${quick.length > 0 && html`<div class="card">
      <h2 class="h2">Mua lại nhanh <span class="small muted" style="font-weight:400">· bấm một lần là ghi</span></h2>
      <div class="wrap">${quick.map((e) => html`<button type="button" class="chip" style="background:#FDFBF9" onClick=${() => add({ category: e.category, name: e.name, amount: e.amount, method: e.method })}>+ ${e.name || e.category} ${fmt(e.amount)}</button>`)}</div>
    </div>`}
    <div class="card">
      <h2 class="h2">Ghi khoản chi mới</h2>
      <div class="field">Số tiền<${MoneyInput} big value=${amount} placeholder="VD: 45.000" onChange=${setAmount} /></div>
      <div class="grid3">${EXPENSE_CATS.map((c) => html`<button type="button" class=${'tile' + (cat === c ? ' on' : '')} aria-pressed=${cat === c} onClick=${() => setCat(c)}>${c}</button>`)}</div>
      <${Field} label="Mua gì (không bắt buộc)"><input class="in" placeholder="VD: 2 cuộn băng keo trong" value=${name} onInput=${(e) => setName(e.target.value)} /><//>
      <${Chips} options=${{ tm: 'Tiền mặt', ck: 'Chuyển khoản' }} value=${method} onChange=${setMethod} green />
      <button type="button" class="btn green full" onClick=${() => { if (!(amount > 0)) return toast('Nhập số tiền'); add({ category: cat, name: name.trim(), amount, method }); setAmount(0); setName(''); }}>Ghi khoản chi</button>
    </div>
    <div class="card tight">
      <div class="between" style="padding-bottom:6px"><h2 class="h2">Tháng này chi lắt nhắt</h2><b class="money">${money(sum(month, (e) => e.amount))}</b></div>
      ${month.length === 0 && html`<div class="empty">Tháng này chưa chi gì.</div>`}
      ${month.map((e) => html`<div class="list-item">
        <div class="grow"><b style="font-size:14px">${e.name || e.category}</b><div class="small muted">${dm(e.date)} · ${METHOD[e.method]}${e.name ? ' · ' + e.category : ''}</div></div>
        <b class="money">${fmt(e.amount)}</b>
        <button type="button" class="iconbtn" style="width:36px;height:36px" aria-label="Xoá khoản chi" onClick=${() => confirm('Xoá khoản chi này?') && update((db) => { db.expenses = db.expenses.filter((x) => x.id !== e.id); })}>${Icon.trash()}</button>
      </div>`)}
      <div class="small muted" style="padding-top:8px">Khoản này trừ vào lãi cuối tháng, không tính vào từng đơn.</div>
    </div>`;
}

// Tạo đơn mới / sửa đơn.
import { html, useState } from '../deps.js';
import { getDb, update } from '../store.js';
import { TopBar, MoneyInput, NumberInput, Chips, Seg, Field, Sheet, Icon, toast } from '../ui.js';
import { fmt, money, today, uid, matches, fmtQty, sum } from '../util.js';
import { PRODUCT_TYPES, CHANNELS, CUSTOMER_KINDS, REMINDS, GROUPS, saveOrder, orderPaid } from '../logic.js';

function blankDelivery(date) { return { id: uid(), date: date || today(), time: '', address: '', receiver: '', title: '', amount: 0 }; }

function fromOrder(db, o) {
  return {
    id: o.id, customerId: o.customerId, customerName: o.customerName, customerPhone: o.customerPhone, kind: o.kind || 'le',
    channel: o.channel, productType: o.productType, title: o.title, note: o.note,
    mode: o.deliveries.length > 1 ? 'nhieu' : 'mot',
    deliveries: o.deliveries.map((d) => ({ ...d })),
    costMode: o.costMode || 'kho', materials: (o.materials || []).map((m) => ({ ...m })), quickCost: o.quickCost || 0,
    remind: o.remind || [], deposit: 0, depositMethod: 'ck', specialDate: { md: '', label: '' },
  };
}

export function OrderForm({ id, date }) {
  const db = getDb();
  const existing = id && db.orders.find((o) => o.id === id);
  const [f, setF] = useState(() => existing ? fromOrder(db, existing) : {
    customerId: null, customerName: '', customerPhone: '', kind: 'le', channel: 'Zalo', productType: '', title: '', note: '',
    mode: 'mot', deliveries: [blankDelivery(date)], costMode: 'kho', materials: [], quickCost: 0,
    remind: ['1h'], deposit: 0, depositMethod: 'ck', specialDate: { md: '', label: '' },
  });
  const [picker, setPicker] = useState(false);
  const [suggest, setSuggest] = useState(false);
  const [sdText, setSdText] = useState('');
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const setDel = (i, patch) => setF((x) => ({ ...x, deliveries: x.deliveries.map((d, j) => (j === i ? { ...d, ...patch } : d)) }));
  const setMat = (i, patch) => setF((x) => ({ ...x, materials: x.materials.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));

  const price = sum(f.deliveries, (d) => d.amount);
  const cost = f.costMode === 'nhanh' ? f.quickCost : sum(f.materials, (m) => m.qty * m.cost);
  const paidBefore = existing ? orderPaid(db, existing) : 0;
  const left = Math.max(price - paidBefore - (existing ? 0 : f.deposit), 0);
  const custMatches = f.customerName.length >= 1 && suggest
    ? db.customers.filter((c) => matches(c.name + ' ' + (c.phone || ''), f.customerName)).slice(0, 5) : [];

  function pickCustomer(c) {
    set({ customerId: c.id, customerName: c.name, customerPhone: c.phone || '', kind: c.kind || 'le' });
    setSuggest(false);
  }
  function setMode(mode) {
    if (mode === 'nhieu' && f.deliveries.length < 2) set({ mode, deliveries: [...f.deliveries, blankDelivery(f.deliveries[0]?.date)] });
    else if (mode === 'mot') set({ mode, deliveries: [{ ...f.deliveries[0], amount: price }] });
    else set({ mode });
  }
  function parseSpecial(text) {
    setSdText(text);
    const m = text.match(/^\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[-–:·,]?\s*(.*)$/);
    if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) set({ specialDate: { md: `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`, label: m[3] || 'Ngày nhớ' } });
    else set({ specialDate: { md: '', label: '' } });
  }

  function onSave() {
    if (!f.productType && !f.title) return toast('Chọn khách đặt gì');
    if (f.deliveries.some((d) => !d.date)) return toast('Chọn ngày giao');
    if (!(price > 0)) return toast('Nhập giá bán');
    const newId = update((db) => saveOrder(db, f));
    toast(existing ? 'Đã lưu thay đổi' : 'Đã tạo đơn');
    location.hash = '#/don/' + newId;
  }

  return html`
  <${TopBar} title=${existing ? 'Sửa đơn ' + existing.code : 'Tạo đơn mới'} back=${existing ? '#/don/' + existing.id : '#/'} />
  <div class="page has-bar">
    <div class="card">
      <h2 class="h2">1. Khách hàng</h2>
      <${Field} label="Tên khách (gõ để chọn khách cũ)">
        <input class="in" placeholder="VD: Anh Tuấn" value=${f.customerName} onFocus=${() => setSuggest(true)}
          onInput=${(e) => { set({ customerName: e.target.value, customerId: null }); setSuggest(true); }} />
      <//>
      ${custMatches.length > 0 && html`<div class="wrap">${custMatches.map((c) => html`<button type="button" class="chip" onClick=${() => pickCustomer(c)}>${c.name}${c.phone ? ' · ' + c.phone : ''}</button>`)}</div>`}
      <${Field} label="Số điện thoại"><input class="in" inputmode="tel" placeholder="09xx xxx xxx" value=${f.customerPhone} onInput=${(e) => set({ customerPhone: e.target.value })} /><//>
      <${Chips} options=${CUSTOMER_KINDS} value=${f.kind} onChange=${(kind) => set({ kind })} />
      <div class="field">Khách đặt qua</div>
      <${Chips} options=${CHANNELS} value=${f.channel} onChange=${(channel) => set({ channel })} />
    </div>

    <div class="card">
      <h2 class="h2">2. Khách đặt gì</h2>
      <${Chips} options=${PRODUCT_TYPES} value=${f.productType} onChange=${(productType) => set({ productType })} />
      <${Field} label="Mô tả ngắn (không bắt buộc)"><input class="in" placeholder="VD: Bó hồng 50 bông" value=${f.title} onInput=${(e) => set({ title: e.target.value })} /><//>
      <${Field} label="Chữ trên băng rôn / thiệp, ghi chú"><textarea class="in" rows="2" placeholder="VD: Chúc mừng khai trương – Cty Minh Phát" value=${f.note} onInput=${(e) => set({ note: e.target.value })}></textarea><//>
    </div>

    <div class="card">
      <h2 class="h2">3. Giao hàng</h2>
      <${Seg} options=${{ mot: 'Giao một lần', nhieu: 'Giao nhiều đợt' }} value=${f.mode} onChange=${setMode} />
      ${f.mode === 'mot' ? html`
        <div class="grid2">
          <${Field} label="Ngày giao"><input class="in" type="date" value=${f.deliveries[0].date} onInput=${(e) => setDel(0, { date: e.target.value })} /><//>
          <${Field} label="Giờ giao"><input class="in" type="time" value=${f.deliveries[0].time} onInput=${(e) => setDel(0, { time: e.target.value })} /><//>
        </div>
        <${Field} label="Địa chỉ giao"><input class="in" placeholder="Số nhà, đường · hoặc: lấy tại tiệm" value=${f.deliveries[0].address} onInput=${(e) => setDel(0, { address: e.target.value })} /><//>
        <${Field} label="Người nhận · SĐT (nếu khác người đặt)"><input class="in" placeholder="Không bắt buộc" value=${f.deliveries[0].receiver} onInput=${(e) => setDel(0, { receiver: e.target.value })} /><//>
      ` : html`
        <div class="small muted">Mỗi đợt hiện riêng đúng ngày trên lịch đơn ở trang chủ.</div>
        ${f.deliveries.map((d, i) => html`<div style="border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;background:#FDFBF9">
          <div class="between" style="align-items:center"><span class="tag purple">Đợt ${i + 1}</span>
            ${f.deliveries.length > 1 && html`<button type="button" class="iconbtn" style="width:36px;height:36px" aria-label=${'Xoá đợt ' + (i + 1)} onClick=${() => set({ deliveries: f.deliveries.filter((_, j) => j !== i) })}>${Icon.trash()}</button>`}
          </div>
          <div class="grid2">
            <${Field} label="Ngày"><input class="in" type="date" value=${d.date} onInput=${(e) => setDel(i, { date: e.target.value })} /><//>
            <${Field} label="Giờ"><input class="in" type="time" value=${d.time} onInput=${(e) => setDel(i, { time: e.target.value })} /><//>
          </div>
          <${Field} label="Đợt này giao gì"><input class="in" placeholder="VD: 2 kệ · chi nhánh 1" value=${d.title} onInput=${(e) => setDel(i, { title: e.target.value })} /><//>
          <${Field} label="Địa chỉ"><input class="in" value=${d.address} onInput=${(e) => setDel(i, { address: e.target.value })} /><//>
          <${Field} label="Tiền đợt này"><${MoneyInput} value=${d.amount} onChange=${(amount) => setDel(i, { amount })} /><//>
        </div>`)}
        <button type="button" class="dashed" style="color:var(--purple-text);border-color:#C9B8EE" onClick=${() => set({ deliveries: [...f.deliveries, blankDelivery(f.deliveries[f.deliveries.length - 1]?.date)] })}>+ Thêm đợt giao</button>
        <div class="between b small"><span>Cả đơn ${f.deliveries.length} đợt</span><span class="money">${money(price)}</span></div>
      `}
      <div class="field">Nhắc chị (chọn nhiều được)</div>
      <${Chips} options=${REMINDS} value=${f.remind} multi onChange=${(remind) => set({ remind })} />
      <${Field} label="Ngày nhớ của khách (năm sau tự nhắc lại)" hint=${f.specialDate.md ? `Sẽ nhắc ngày ${f.specialDate.md.replace('-', '/')} hằng năm: ${f.specialDate.label}` : 'Gõ dạng: 14/02 sinh nhật vợ'}>
        <input class="in" placeholder="VD: 14/02 sinh nhật vợ anh Tuấn" value=${sdText} onInput=${(e) => parseSpecial(e.target.value)} />
      <//>
    </div>

    <div class="card">
      <h2 class="h2">4. Tiền</h2>
      ${f.mode === 'mot' && html`<${Field} label="Giá bán"><${MoneyInput} big value=${f.deliveries[0].amount} placeholder="VD: 1.200.000" onChange=${(amount) => setDel(0, { amount })} /><//>`}
      ${existing ? html`<div class="between small"><span class="muted">Khách đã trả</span><b class="money">${money(paidBefore)}</b></div>`
        : html`<div class="grid2">
          <${Field} label="Đặt cọc / trả trước"><${MoneyInput} value=${f.deposit} onChange=${(deposit) => set({ deposit })} /><//>
          <div class="field">Trả bằng<${Chips} options=${{ ck: 'Chuyển khoản', tm: 'Tiền mặt' }} value=${f.depositMethod} onChange=${(depositMethod) => set({ depositMethod })} /></div>
        </div>`}
      <div class="pill rose"><span>Còn phải thu</span><span class="money">${money(left)}</span></div>
    </div>

    <div class="card">
      <div class="between"><h2 class="h2">5. Vốn của đơn</h2><span class="tiny muted">ghi sau khi làm cũng được</span></div>
      <${Seg} options=${{ kho: 'Lấy từ kho', nhanh: 'Ghi nhanh tổng' }} value=${f.costMode} onChange=${(costMode) => set({ costMode })} />
      ${f.costMode === 'kho' ? html`
        ${f.materials.length === 0 && html`<div class="small muted">Chưa có món nào. Bấm “Lấy từ kho” để chọn hoa, phụ kiện.</div>`}
        ${f.materials.map((m, i) => html`<div style="border-top:1px solid #F3ECE5;padding-top:8px;display:flex;flex-direction:column;gap:6px">
          <div class="between" style="align-items:center">
            ${m.itemId ? html`<b style="font-size:14px">${m.name}</b>` : html`<input class="in" style="min-height:38px;padding:6px 10px" placeholder="Tên món mua riêng" value=${m.name} onInput=${(e) => setMat(i, { name: e.target.value })} />`}
            <button type="button" class="iconbtn" style="width:36px;height:36px" aria-label=${'Bỏ ' + m.name} onClick=${() => set({ materials: f.materials.filter((_, j) => j !== i) })}>${Icon.trash()}</button>
          </div>
          <div class="grid2" style="align-items:end">
            <div class="field">Số lượng (${m.unit})<${NumberInput} value=${m.qty} step=${m.unit === 'cành' || m.unit === 'tờ' ? 1 : 0.5} onChange=${(qty) => setMat(i, { qty })} /></div>
            <div class="field">${m.itemId ? 'Giá vốn 1 ' + m.unit : 'Giá mua'}<${MoneyInput} value=${m.cost} onChange=${(cost) => setMat(i, { cost })} /></div>
          </div>
          ${m.itemId && html`<div class="tiny muted">${(() => { const it = db.items.find((x) => x.id === m.itemId); return it ? `Kho còn ${fmtQty(it.qty)} ${it.unit}` : ''; })()} · thành tiền ${fmt(m.qty * m.cost)}</div>`}
        </div>`)}
        <div class="grid2">
          <button type="button" class="btn ghost-rose small" onClick=${() => setPicker(true)}>+ Lấy từ kho</button>
          <button type="button" class="btn ghost small" onClick=${() => set({ materials: [...f.materials, { id: uid(), itemId: null, name: '', unit: 'phần', qty: 1, cost: 0 }] })}>+ Món mua riêng</button>
        </div>
      ` : html`
        <${Field} label="Tổng vốn đơn này, ước chừng"><${MoneyInput} value=${f.quickCost} placeholder="VD: 645.000" onChange=${(quickCost) => set({ quickCost })} /><//>
        <div class="small muted">Dùng khi bận, không kịp ghi từng bó. Kho sẽ không tự trừ.</div>
      `}
      <div class="grid2">
        <div class="pill gray" style="flex-direction:column;align-items:flex-start;gap:2px"><span class="small muted" style="font-weight:400">Vốn</span><span class="money">${money(cost)}</span></div>
        <div class=${'pill ' + (price - cost >= 0 ? 'green' : 'rose')} style="flex-direction:column;align-items:flex-start;gap:2px"><span class="small" style="font-weight:400">Lãi đơn này</span><span class="money">${money(price - cost)}</span></div>
      </div>
    </div>
  </div>
  <div class="actionbar"><button type="button" class="btn rose full" onClick=${onSave}>${existing ? 'Lưu thay đổi' : 'Lưu đơn'}</button></div>
  ${picker && html`<${ItemPicker} items=${db.items} onClose=${() => setPicker(false)} onPick=${(it) => {
    setF((x) => {
      const ex = x.materials.findIndex((m) => m.itemId === it.id);
      if (ex >= 0) return { ...x, materials: x.materials.map((m, j) => (j === ex ? { ...m, qty: m.qty + 1 } : m)) };
      return { ...x, materials: [...x.materials, { id: uid(), itemId: it.id, name: it.name, unit: it.unit, qty: 1, cost: it.cost }] };
    });
    toast('Đã thêm ' + it.name);
  }} />`}`;
}

export function ItemPicker({ items, onClose, onPick }) {
  const [q, setQ] = useState('');
  const [g, setG] = useState('Hoa');
  const list = items.filter((i) => (q ? matches(i.name, q) : i.group === g)).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  return html`<${Sheet} title="Lấy từ kho" onClose=${onClose}>
    <input class="in" placeholder="Tìm: hồng, giỏ, giấy…" value=${q} onInput=${(e) => setQ(e.target.value)} />
    ${!q && html`<${Seg} options=${GROUPS} value=${g} onChange=${setG} />`}
    <div class="card tight" style="padding:4px 14px">
      ${list.length === 0 && html`<div class="empty">Kho chưa có món này. Nhập hàng trước, hoặc dùng “Món mua riêng”.</div>`}
      ${list.map((it) => html`<button type="button" class="list-item" style="width:100%;background:none;border-left:none;border-right:none;border-bottom:none;text-align:left;cursor:pointer" onClick=${() => onPick(it)}>
        <span class="grow"><b style="font-size:14px">${it.name}</b><br /><span class="small muted">${fmt(it.cost)} / ${it.unit}</span></span>
        <span class=${'b small ' + (it.qty > 0 ? '' : 'danger')}>còn ${fmtQty(it.qty)} ${it.unit}</span>
        <span class="tag rose">+ 1</span>
      </button>`)}
    </div>
    <button type="button" class="btn green full" onClick=${onClose}>Xong</button>
  <//>`;
}

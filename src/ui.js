// Thành phần giao diện dùng chung.
import { html, useState, useEffect } from './deps.js';
import { fmt, parseMoney } from './util.js';

const svg = (d, size = 22, sw = 1.8) => html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${sw} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: d }}></svg>`;
export const Icon = {
  home: (s) => svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>', s),
  box: (s) => svg('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>', s),
  plus: (s) => svg('<path d="M12 5v14M5 12h14"/>', s, 2.2),
  wallet: (s) => svg('<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>', s),
  chart: (s) => svg('<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>', s),
  back: (s) => svg('<path d="M15 5l-7 7 7 7"/>', s, 2),
  next: (s) => svg('<path d="M9 5l7 7-7 7"/>', s, 2),
  chev: (s) => svg('<path d="M6 9l6 6 6-6"/>', s || 16, 2),
  bell: (s) => svg('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>', s || 20),
  gear: (s) => svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', s),
  users: (s) => svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>', s),
  trash: (s) => svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', s || 18),
  x: (s) => svg('<path d="M18 6 6 18M6 6l12 12"/>', s, 2),
  phone: (s) => svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>', s || 16),
  minus: (s) => svg('<path d="M5 12h14"/>', s || 18, 2.2),
};

export function Flower({ size = 42, radius = 12 }) {
  const petals = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="32" cy="17" rx="8.5" ry="12.5" transform="rotate(${a} 32 32)"/>`).join('');
  const s = Math.round(size * 0.72);
  return html`<div class="flower" style=${`width:${size}px;height:${size}px;border-radius:${radius}px`}>
    <svg width=${s} height=${s} viewBox="0 0 64 64" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: `<g fill="#fff">${petals}</g><circle cx="32" cy="32" r="7" fill="#F4C25B"/>` }}></svg>
  </div>`;
}

export function TopBar({ title, sub, back = '#/', right }) {
  return html`<div class="topbar">
    <a class="iconbtn" href=${back} aria-label="Quay lại">${Icon.back()}</a>
    <h1>${title}${sub ? html`<div class="sub">${sub}</div>` : ''}</h1>
    ${right || ''}
  </div>`;
}

export function BottomNav({ active }) {
  const it = (key, href, icon, label) => html`<a href=${href} class=${'nv' + (active === key ? ' on' : '')}>${icon}${label}</a>`;
  return html`<nav class="bottomnav" aria-label="Chuyển trang">
    ${it('home', '#/', Icon.home(), 'Hôm nay')}
    ${it('nhap', '#/nhap', Icon.box(), 'Nhập hàng')}
    <a href="#/don/moi" class="plus" aria-label="Tạo đơn mới">${Icon.plus(26)}</a>
    ${it('congno', '#/congno', Icon.wallet(), 'Công nợ')}
    ${it('baocao', '#/baocao', Icon.chart(), 'Báo cáo')}
  </nav>`;
}

/** Ô nhập tiền: gõ 1200000 tự hiện 1.200.000. value là số. */
export function MoneyInput({ value, onChange, placeholder = '0', big, id, autoFocus }) {
  const shown = value ? fmt(value) : '';
  return html`<div class="in-money">
    <input id=${id} class=${'in money' + (big ? ' big' : '')} inputmode="numeric" placeholder=${placeholder} value=${shown} autoFocus=${autoFocus}
      onInput=${(e) => { const v = parseMoney(e.target.value); e.target.value = v ? fmt(v) : ''; onChange(v); }} />
  </div>`;
}

export function NumberInput({ value, onChange, placeholder = '0', step = 1 }) {
  return html`<div class="row" style="gap:6px">
    <button type="button" class="iconbtn" style="border:1px solid var(--line2);width:40px;height:40px" aria-label="Bớt" onClick=${() => onChange(Math.max(0, Math.round(((Number(value) || 0) - step) * 10) / 10))}>${Icon.minus()}</button>
    <input class="in" style="text-align:center;min-width:0" inputmode="decimal" placeholder=${placeholder} value=${value === 0 || value ? String(value).replace('.', ',') : ''}
      onInput=${(e) => { const v = parseFloat(e.target.value.replace(',', '.')); onChange(isNaN(v) ? 0 : v); }} />
    <button type="button" class="iconbtn" style="border:1px solid var(--line2);width:40px;height:40px" aria-label="Thêm" onClick=${() => onChange(Math.round(((Number(value) || 0) + step) * 10) / 10)}>${Icon.plus(18)}</button>
  </div>`;
}

export function Chips({ options, value, onChange, multi, green }) {
  const list = Array.isArray(options) ? options.map((o) => (Array.isArray(o) ? o : [o, o])) : Object.entries(options);
  const isOn = (k) => (multi ? (value || []).includes(k) : value === k);
  const toggle = (k) => (multi ? onChange(isOn(k) ? value.filter((x) => x !== k) : [...(value || []), k]) : onChange(k));
  return html`<div class="wrap">${list.map(([k, label]) => html`<button type="button" class=${'chip' + (isOn(k) ? ' on' : '') + (green ? ' green' : '')} aria-pressed=${isOn(k)} onClick=${() => toggle(k)}>${label}</button>`)}</div>`;
}

export function Seg({ options, value, onChange }) {
  const list = Array.isArray(options) ? options.map((o) => (Array.isArray(o) ? o : [o, o])) : Object.entries(options);
  return html`<div class="seg">${list.map(([k, label]) => html`<button type="button" class=${value === k ? 'on' : ''} aria-pressed=${value === k} onClick=${() => onChange(k)}>${label}</button>`)}</div>`;
}

export function Field({ label, children, hint }) {
  return html`<label class="field">${label}${children}${hint ? html`<span class="tiny muted">${hint}</span>` : ''}</label>`;
}

export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, []);
  return html`<div class="sheet-bg" onClick=${(e) => e.target === e.currentTarget && onClose()}>
    <div class="sheet" role="dialog" aria-modal="true" aria-label=${title}>
      <div class="sheet-head"><h2>${title}</h2><button type="button" class="iconbtn" aria-label="Đóng" onClick=${onClose}>${Icon.x()}</button></div>
      <div class="sheet-body">${children}</div>
    </div>
  </div>`;
}

let toastSet = null;
export function toast(msg) { toastSet && toastSet(msg); }
export function Toaster() {
  const [msg, setMsg] = useState('');
  useEffect(() => { toastSet = (m) => { setMsg(m); clearTimeout(window.__tt); window.__tt = setTimeout(() => setMsg(''), 2200); }; }, []);
  return msg ? html`<div class="toast" role="status">${msg}</div>` : null;
}

export function Tag({ tone = 'gray', children }) { return html`<span class=${'tag ' + tone}>${children}</span>`; }

export function Empty({ children }) { return html`<div class="empty">${children}</div>`; }

// Điểm vào của app: chọn màn hình theo địa chỉ (#/...).
import { html, render, useState, useEffect } from './deps.js';
import { getDb, subscribe, hasData, replaceDb } from './store.js';
import { demoDb } from './seed.js';
import { Toaster } from './ui.js';
import { Home } from './screens/home.js';
import { OrderForm } from './screens/order-form.js';
import { OrderDetail } from './screens/order-detail.js';
import { Receipt } from './screens/receipt.js';
import { Purchase } from './screens/purchase.js';
import { Stock } from './screens/stock.js';
import { Debts } from './screens/debts.js';
import { Report } from './screens/report.js';
import { Customers } from './screens/customers.js';
import { Settings } from './screens/settings.js';

if (!hasData()) replaceDb(demoDb());

function parse() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}

function route({ parts, q }) {
  const [a, b, c] = parts;
  if (!a) return html`<${Home} />`;
  if (a === 'don' && b === 'moi') return html`<${OrderForm} key=${'new' + (q.get('ngay') || '')} date=${q.get('ngay')} />`;
  if (a === 'don' && b && c === 'sua') return html`<${OrderForm} key=${'edit' + b} id=${b} />`;
  if (a === 'don' && b && c === 'phieu') return html`<${Receipt} id=${b} />`;
  if (a === 'don' && b) return html`<${OrderDetail} id=${b} />`;
  if (a === 'nhap') return html`<${Purchase} tab=${b || 'nhap'} />`;
  if (a === 'kho') return html`<${Stock} />`;
  if (a === 'congno') return html`<${Debts} tab=${b || 'khach'} />`;
  if (a === 'baocao') return html`<${Report} />`;
  if (a === 'khach') return html`<${Customers} open=${b} />`;
  if (a === 'caidat') return html`<${Settings} />`;
  return html`<${Home} />`;
}

function App() {
  const [loc, setLoc] = useState(parse());
  const [, setTick] = useState(0);
  useEffect(() => {
    const onHash = () => { setLoc(parse()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    const off = subscribe(() => setTick((n) => n + 1));
    return () => { window.removeEventListener('hashchange', onHash); off(); };
  }, []);
  getDb();
  return html`<div class="app">${route(loc)}<${Toaster} /></div>`;
}

render(html`<${App} />`, document.getElementById('app'));

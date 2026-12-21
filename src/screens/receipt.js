// Phiếu thanh toán gửi khách, có mã VietQR đúng số tiền.
import { html } from '../deps.js';
import { getDb } from '../store.js';
import { TopBar, Flower, toast } from '../ui.js';
import { fmt, money, dmy } from '../util.js';
import { orderTitle, orderPrice, orderPaid, sortedDeliveries } from '../logic.js';
import { vietqrPayload, qrSvg, qrMatrix, bankName, cleanInfo } from '../vietqr.js';

export function Receipt({ id }) {
  const db = getDb();
  const o = db.orders.find((x) => x.id === id);
  if (!o) return html`<${TopBar} title="Không thấy đơn" /><div class="page"><div class="empty">Đơn này không còn.</div></div>`;
  const st = db.settings;
  const price = orderPrice(o), paid = orderPaid(db, o), left = Math.max(price - paid, 0);
  const info = cleanInfo(`${o.code} ${o.customerName}`);
  const hasBank = st.bankBin && st.accountNo;
  const payload = hasBank && left > 0 ? vietqrPayload({ bin: st.bankBin, account: st.accountNo, amount: left, info }) : '';
  const lines = sortedDeliveries(o).map((d) => [d.title || orderTitle(o), d.amount, d.date]);

  async function shareImage() {
    try {
      const blob = await drawReceipt({ st, o, lines, price, paid, left, payload, info });
      const file = new File([blob], `phieu-${o.code}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Phiếu thanh toán ' + o.code });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        toast('Đã lưu ảnh phiếu');
      }
    } catch (e) { if (e.name !== 'AbortError') toast('Không tạo được ảnh: ' + e.message); }
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); } catch { toast('Không chép được'); }
  }

  return html`
  <${TopBar} title="Phiếu gửi khách" sub=${o.code} back=${'#/don/' + o.id} />
  <div class="page has-bar" style="background:#F1EAE3">
    <div style="background:#fff;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 4px 18px rgba(60,30,20,.08)">
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center">
        <${Flower} size=${44} radius=${12} />
        <div style="font-size:20px;font-weight:700;color:var(--rose)">${st.shopName || 'Kỳ Duyên Florist'}</div>
        <div class="small muted">Hoa tươi · Giỏ quả · Cưới hỏi${st.phone ? ' · ' + st.phone : ''}</div>
      </div>
      <div style="border-top:1px dashed var(--line2)"></div>
      <div class="between small"><span class="muted">Phiếu thanh toán</span><b>${o.code}</b></div>
      <div class="between small"><span class="muted">Khách</span><b>${o.customerName}</b></div>
      ${lines.map(([t, a, d]) => html`<div class="between small"><span>${t}${lines.length > 1 ? ' · ' + dmy(d) : ''}</span><span class="money">${fmt(a)}</span></div>`)}
      <div class="between small"><span>Giao hàng</span><span>Miễn phí</span></div>
      ${paid > 0 && html`<div class="between small"><span>Đã trả</span><span class="money">−${fmt(paid)}</span></div>`}
      <div class="between" style="font-size:17px;font-weight:700;border-top:1px dashed var(--line2);padding-top:10px"><span>${left > 0 ? 'Cần thanh toán' : 'Đã thanh toán đủ'}</span><span class="money" style="color:var(--rose)">${money(left)}</span></div>
      ${left > 0 && (hasBank ? html`
        <div class="row" style="gap:14px;background:#FBF8F5;border-radius:14px;padding:12px;align-items:center">
          <div class="qr" style="width:140px;flex:none" dangerouslySetInnerHTML=${{ __html: qrSvg(payload) }}></div>
          <div style="display:flex;flex-direction:column;gap:3px;font-size:12px;min-width:0">
            <span class="muted">Ngân hàng</span><b>${bankName(st.bankBin)}</b>
            <span class="muted">Số tài khoản</span><b>${st.accountNo}</b>
            ${st.accountName && html`<span class="muted">Chủ tài khoản</span><b>${st.accountName}</b>`}
            <span class="muted">Nội dung</span><b>${info}</b>
          </div>
        </div>` : html`<div class="note amber"><span>Chưa có số tài khoản để tạo mã QR. Vào <a href="#/caidat">Cài đặt</a> điền ngân hàng và số tài khoản một lần.</span></div>`)}
      <div class="small muted" style="text-align:center">Cảm ơn quý khách đã tin chọn ${st.shopName || 'Kỳ Duyên Florist'}</div>
    </div>
    ${hasBank && html`<div class="grid2">
      <button type="button" class="btn ghost small" onClick=${() => copy(st.accountNo, 'Đã chép số tài khoản')}>Chép số TK</button>
      <button type="button" class="btn ghost small" onClick=${() => copy(`${bankName(st.bankBin)} ${st.accountNo}${st.accountName ? ' ' + st.accountName : ''} - ${money(left)} - ND: ${info}`, 'Đã chép thông tin chuyển khoản')}>Chép tin nhắn CK</button>
    </div>`}
  </div>
  <div class="actionbar"><button type="button" class="btn rose full" onClick=${shareImage}>Gửi ảnh phiếu (Zalo, Messenger…)</button></div>`;
}

/** Vẽ phiếu thành ảnh PNG để gửi qua Zalo / Messenger. */
async function drawReceipt({ st, o, lines, price, paid, left, payload, info }) {
  await document.fonts?.ready;
  const W = 720, pad = 48, F = "'Be Vietnam Pro', system-ui, sans-serif";
  const rows = lines.length + (paid > 0 ? 1 : 0) + 4;
  const H = 300 + rows * 44 + (payload ? 380 : 0) + 90;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  // bông hoa
  x.save(); x.translate(W / 2, 80); x.fillStyle = '#B4235A';
  x.beginPath(); x.roundRect(-40, -40, 80, 80, 20); x.fill();
  x.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) { x.save(); x.rotate((i * 72 * Math.PI) / 180); x.beginPath(); x.ellipse(0, -16, 8.5, 12.5, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  x.fillStyle = '#F4C25B'; x.beginPath(); x.arc(0, 0, 7, 0, Math.PI * 2); x.fill(); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#B4235A'; x.font = `700 36px ${F}`; x.fillText(st.shopName || 'Kỳ Duyên Florist', W / 2, 170);
  x.fillStyle = '#6B5F57'; x.font = `400 22px ${F}`; x.fillText('Hoa tươi · Giỏ quả · Cưới hỏi' + (st.phone ? ' · ' + st.phone : ''), W / 2, 206);
  let y = 260;
  const row = (l, r, bold, color) => {
    x.textAlign = 'left'; x.fillStyle = color || '#2A211C'; x.font = `${bold ? 700 : 400} ${bold ? 30 : 24}px ${F}`; x.fillText(l, pad, y);
    x.textAlign = 'right'; x.fillText(r, W - pad, y); y += bold ? 52 : 44;
  };
  row('Phiếu ' + o.code, dmy(new Date().toISOString().slice(0, 10)));
  row('Khách', o.customerName);
  for (const [t, a, d] of lines) row(t.length > 32 ? t.slice(0, 31) + '…' : t + (lines.length > 1 ? ' · ' + dmy(d).slice(0, 5) : ''), fmt(a));
  row('Giao hàng', 'Miễn phí');
  if (paid > 0) row('Đã trả', '−' + fmt(paid));
  x.strokeStyle = '#E3D8CE'; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(pad, y - 26); x.lineTo(W - pad, y - 26); x.stroke(); x.setLineDash([]);
  y += 10;
  row(left > 0 ? 'Cần thanh toán' : 'Đã thanh toán đủ', fmt(left) + 'đ', true, '#B4235A');
  if (payload) {
    const { n, dark } = qrMatrix(payload);
    const size = 300, cell = size / n, qx = (W - size) / 2;
    x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (dark(r, k)) x.fillRect(qx + k * cell, y + r * cell, cell + 0.5, cell + 0.5);
    y += size + 40;
    x.textAlign = 'center'; x.fillStyle = '#2A211C'; x.font = `600 22px ${F}`;
    x.fillText(`${bankName(st.bankBin)} · ${st.accountNo}${st.accountName ? ' · ' + st.accountName : ''}`, W / 2, y); y += 32;
    x.fillStyle = '#6B5F57'; x.font = `400 20px ${F}`; x.fillText('Nội dung: ' + info, W / 2, y); y += 10;
  }
  x.textAlign = 'center'; x.fillStyle = '#6B5F57'; x.font = `400 20px ${F}`;
  x.fillText('Cảm ơn quý khách đã tin chọn ' + (st.shopName || 'Kỳ Duyên Florist'), W / 2, H - 40);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

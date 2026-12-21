// Cài đặt: thông tin tiệm, tài khoản ngân hàng, sao lưu dữ liệu.
import { html, useState } from '../deps.js';
import { getDb, update, replaceDb, emptyDb, exportJson } from '../store.js';
import { TopBar, Field, Flower, toast } from '../ui.js';
import { today } from '../util.js';
import { demoDb } from '../seed.js';
import { BANKS, vietqrPayload, qrSvg } from '../vietqr.js';

export function Settings() {
  const db = getDb();
  const [s, setS] = useState({ ...db.settings });
  const set = (patch) => setS({ ...s, ...patch });
  const dirty = JSON.stringify(s) !== JSON.stringify(db.settings);

  function save() { update((db) => { db.settings = { ...s }; }); toast('Đã lưu cài đặt'); }
  function backup() {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `kyduyen-sao-luu-${today()}.json`; a.click();
    toast('Đã tải file sao lưu');
  }
  function restore(e) {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then((t) => {
      const data = JSON.parse(t);
      if (!data.orders || !data.settings) throw new Error('File không đúng');
      if (confirm('Thay toàn bộ dữ liệu hiện tại bằng file sao lưu này?')) { replaceDb(data); setS({ ...data.settings }); toast('Đã khôi phục dữ liệu'); }
    }).catch((err) => toast('Không đọc được file: ' + err.message));
    e.target.value = '';
  }

  return html`
  <${TopBar} title="Cài đặt" />
  <div class="page">
    <div class="card" style="align-items:center;text-align:center;gap:6px">
      <${Flower} size=${64} radius=${15} />
      <b style="font-size:18px">${s.shopName || 'Kỳ Duyên Florist'}</b>
    </div>

    <div class="card">
      <h2 class="h2">Thông tin tiệm (in trên phiếu gửi khách)</h2>
      <${Field} label="Tên tiệm"><input class="in" value=${s.shopName} onInput=${(e) => set({ shopName: e.target.value })} /><//>
      <${Field} label="Số điện thoại tiệm"><input class="in" inputmode="tel" value=${s.phone} placeholder="09xx xxx xxx" onInput=${(e) => set({ phone: e.target.value })} /><//>
      <${Field} label="Địa chỉ tiệm"><input class="in" value=${s.address} onInput=${(e) => set({ address: e.target.value })} /><//>
    </div>

    <div class="card">
      <h2 class="h2">Tài khoản nhận chuyển khoản (để tạo mã QR)</h2>
      <${Field} label="Ngân hàng">
        <select class="in" value=${s.bankBin} onChange=${(e) => set({ bankBin: e.target.value })}>
          <option value="">— Chọn ngân hàng —</option>
          ${BANKS.map(([bin, name]) => html`<option value=${bin}>${name}</option>`)}
        </select>
      <//>
      <${Field} label="Số tài khoản"><input class="in" inputmode="numeric" value=${s.accountNo} onInput=${(e) => set({ accountNo: e.target.value.replace(/\s/g, '') })} /><//>
      <${Field} label="Tên chủ tài khoản (viết hoa không dấu)"><input class="in" value=${s.accountName} placeholder="VD: NGUYEN THI KY DUYEN" onInput=${(e) => set({ accountName: e.target.value.toUpperCase() })} /><//>
      ${s.bankBin && s.accountNo && html`<div class="note green" style="align-items:center">
        <div class="qr" style="width:96px;flex:none" dangerouslySetInnerHTML=${{ __html: qrSvg(vietqrPayload({ bin: s.bankBin, account: s.accountNo, amount: 1000, info: 'THU QR' })) }}></div>
        <span>Mã thử 1.000đ. Chị mở app ngân hàng quét thử: nếu hiện đúng tên chủ tài khoản là dùng được.</span>
      </div>`}
    </div>
    <button type="button" class="btn rose full" disabled=${!dirty} onClick=${save}>${dirty ? 'Lưu cài đặt' : 'Đã lưu'}</button>

    <div class="card">
      <h2 class="h2">Cài app lên iPhone</h2>
      <div class="small">Mở trang này bằng <b>Safari</b> → bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) → chọn <b>“Thêm vào Màn hình chính”</b>. Biểu tượng bông hoa sẽ hiện như app bình thường.</div>
    </div>

    <div class="card">
      <h2 class="h2">Dữ liệu</h2>
      <div class="small muted">Bản này lưu dữ liệu ngay trong máy đang dùng. Nên tải file sao lưu mỗi tuần một lần.</div>
      <button type="button" class="btn ghost full" onClick=${backup}>Tải file sao lưu</button>
      <label class="btn ghost full" style="cursor:pointer">Khôi phục từ file sao lưu<input type="file" accept="application/json,.json" style="display:none" onChange=${restore} /></label>
      ${db.demo
        ? html`<button type="button" class="btn rose full" onClick=${() => { if (confirm('Xoá hết dữ liệu mẫu để bắt đầu dùng thật? Thông tin tiệm và tài khoản ngân hàng vẫn giữ.')) { const fresh = emptyDb(); fresh.settings = { ...getDb().settings }; replaceDb(fresh); toast('Đã xoá dữ liệu mẫu. Bắt đầu dùng thật!'); location.hash = '#/'; } }}>Xoá dữ liệu mẫu, bắt đầu dùng thật</button>`
        : html`<button type="button" class="btn ghost full" onClick=${() => { if (confirm('Nạp dữ liệu mẫu sẽ XOÁ toàn bộ dữ liệu thật hiện tại. Chắc chắn chưa? Nên tải file sao lưu trước.')) { replaceDb(demoDb()); location.hash = '#/'; } }}>Nạp dữ liệu mẫu để thử</button>`}
    </div>

    <div class="card">
      <h2 class="h2">Nhân viên</h2>
      <div class="small muted">Sắp có: tài khoản riêng cho nhân viên (chỉ ghi đơn, không xem lãi). Cần bật đồng bộ lên mạng trước.</div>
    </div>
    <div class="tiny muted" style="text-align:center">Kỳ Duyên Florist · bản 1.0</div>
  </div>`;
}

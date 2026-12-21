// Tạo mã VietQR (chuẩn NAPAS) ngay trong máy, không gửi dữ liệu đi đâu.
import { qrcode } from './deps.js';
import { noAccent } from './util.js';

// Mã BIN ngân hàng (NAPAS). Trước khi dùng thật hãy thử chuyển 1.000đ để kiểm tra.
export const BANKS = [
  ['970436', 'Vietcombank'], ['970415', 'VietinBank'], ['970418', 'BIDV'], ['970405', 'Agribank'],
  ['970407', 'Techcombank'], ['970422', 'MB Bank'], ['970416', 'ACB'], ['970432', 'VPBank'],
  ['970423', 'TPBank'], ['970403', 'Sacombank'], ['970441', 'VIB'], ['970437', 'HDBank'],
  ['970443', 'SHB'], ['970448', 'OCB'], ['970426', 'MSB'], ['970440', 'SeABank'],
  ['970431', 'Eximbank'], ['970449', 'LPBank'], ['970428', 'Nam A Bank'], ['970409', 'Bac A Bank'],
  ['970425', 'ABBANK'], ['970452', 'KienlongBank'], ['970427', 'VietABank'], ['970412', 'PVcomBank'],
  ['970438', 'BaoViet Bank'], ['970400', 'Saigonbank'], ['970419', 'NCB'], ['970454', 'BVBank'],
];
export const bankName = (bin) => (BANKS.find((b) => b[0] === bin) || [])[1] || '';

const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;

function crc16(s) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function cleanInfo(s) {
  return noAccent(s).replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 25);
}

export function vietqrPayload({ bin, account, amount, info }) {
  const acc = tlv('00', bin) + tlv('01', String(account).replace(/\s/g, ''));
  const mai = tlv('00', 'A000000727') + tlv('01', acc) + tlv('02', 'QRIBFTTA');
  let s = tlv('00', '01') + tlv('01', amount ? '12' : '11') + tlv('38', mai) + tlv('53', '704');
  if (amount) s += tlv('54', String(Math.round(amount)));
  s += tlv('58', 'VN');
  const add = cleanInfo(info);
  if (add) s += tlv('62', tlv('08', add));
  s += '6304';
  return s + crc16(s);
}

/** Ma trận ô vuông của mã QR: trả về {n, dark(r,c)}. */
export function qrMatrix(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return { n, dark: (r, c) => qr.isDark(r, c) };
}

export function qrSvg(text) {
  const { n, dark } = qrMatrix(text);
  const m = 2, size = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (dark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="Mã QR chuyển khoản"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

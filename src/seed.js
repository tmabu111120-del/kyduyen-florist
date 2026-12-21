// Dữ liệu mẫu để chị bấm thử. Xoá được trong Cài đặt.
import { emptyDb } from './store.js';
import { savePurchase, saveOrder, setDeliveryStatus, findOrCreateSupplier, paySupplier } from './logic.js';
import { today, addDays, uid } from './util.js';

export function demoDb() {
  const db = emptyDb();
  db.demo = true;
  const t = today();
  const D = (n) => addDays(t, n);

  const hoa = findOrCreateSupplier(db, 'Chị Hoa · mối hoa');
  const binh = findOrCreateSupplier(db, 'Anh Bình · phụ kiện');

  savePurchase(db, { date: D(-20), supplierId: binh.id, paid: 600000, method: 'tm', lines: [
    { name: 'Giỏ mây', group: 'Phụ kiện', unit: 'cái', qty: 8, price: 45000 },
    { name: 'Kệ gỗ', group: 'Phụ kiện', unit: 'cái', qty: 6, price: 120000 },
    { name: 'Giấy gói Hàn', group: 'Phụ kiện', unit: 'tờ', qty: 40, price: 5000 },
    { name: 'Xốp cắm hoa', group: 'Phụ kiện', unit: 'viên', qty: 10, price: 12000 },
    { name: 'Nơ ruy băng', group: 'Phụ kiện', unit: 'cuộn', qty: 5, price: 25000 },
  ] });
  savePurchase(db, { date: D(-6), supplierId: hoa.id, paid: 1000000, method: 'ck', lines: [
    { name: 'Hồng đỏ', group: 'Hoa', unit: 'bó', qty: 8, price: 180000 },
    { name: 'Đồng tiền', group: 'Hoa', unit: 'bó', qty: 4, price: 90000 },
    { name: 'Cúc mẫu đơn', group: 'Hoa', unit: 'bó', qty: 4, price: 120000 },
    { name: 'Lá, cỏ trang trí', group: 'Hoa', unit: 'bó', qty: 3, price: 60000 },
  ] });
  savePurchase(db, { date: D(-1), supplierId: hoa.id, paid: 300000, method: 'tm', lines: [
    { name: 'Lan hồ điệp', group: 'Hoa', unit: 'cành', qty: 12, price: 36000 },
    { name: 'Cẩm chướng', group: 'Hoa', unit: 'bó', qty: 2, price: 85000 },
    { name: 'Hoa trắng (cúc, ly)', group: 'Hoa', unit: 'bó', qty: 2, price: 110000 },
  ] });
  paySupplier(db, binh.id, 200000, 'tm');

  const item = (name) => db.items.find((i) => i.name === name);
  const mat = (name, qty) => { const i = item(name); return { itemId: i.id, name: i.name, unit: i.unit, qty, cost: i.cost }; };
  const own = (name, cost) => ({ itemId: null, name, unit: 'phần', qty: 1, cost });
  const one = (date, time, address, amount) => [{ id: uid(), date, time, address, amount }];

  const orders = [
    // đơn cũ đã giao, còn nợ
    { customerName: 'Cty An Khang', customerPhone: '0901 111 222', kind: 'congty', channel: 'Zalo', productType: 'Giỏ hoa quả', title: 'Giỏ hoa quả tặng đối tác', deliveries: one(D(-18), '09:00', '88 Quang Trung', 1800000), materials: [mat('Giỏ mây', 2), mat('Hồng đỏ', 1), own('Quả nhập khẩu', 500000)], done: true },
    { customerName: 'Chị Mai', customerPhone: '0902 333 444', kind: 'quen', channel: 'Facebook', productType: 'Lẵng chúc mừng', deliveries: one(D(-5), '10:00', '5 Hai Bà Trưng', 1000000), materials: [mat('Cúc mẫu đơn', 1), mat('Hồng đỏ', 1), mat('Xốp cắm hoa', 1)], done: true },
    { customerName: 'Anh Long', customerPhone: '0903 555 666', kind: 'le', channel: 'Gọi điện', productType: 'Bó hoa', deliveries: one(D(-3), '17:00', 'Lấy tại tiệm', 500000), materials: [mat('Hồng đỏ', 1), mat('Giấy gói Hàn', 3)], done: true, paid: [500000, 'tm'] },
    // hôm nay
    { customerName: 'Cty Minh Phát', customerPhone: '0904 777 888', kind: 'congty', channel: 'Zalo', productType: 'Kệ khai trương', note: 'Băng rôn: Chúc mừng khai trương – Hồng phát', deliveries: one(t, '08:30', '12 Lê Lợi', 1500000), materials: [mat('Hồng đỏ', 2), mat('Đồng tiền', 2), mat('Kệ gỗ', 1), mat('Lá, cỏ trang trí', 1)], done: true },
    { customerName: 'Chị Lan', customerPhone: '0905 123 456', kind: 'quen', channel: 'Tại tiệm', productType: 'Bó hoa', title: 'Bó hồng sinh nhật', note: 'Thiệp: Mừng sinh nhật mẹ', deliveries: one(t, '10:00', 'Lấy tại tiệm', 450000), materials: [mat('Hồng đỏ', 1), mat('Giấy gói Hàn', 3)], done: true, paid: [450000, 'tm'] },
    { customerName: 'Anh Tuấn', customerPhone: '0906 789 012', kind: 'le', channel: 'Facebook', productType: 'Giỏ hoa quả', note: 'Đã chuyển khoản trước', deliveries: one(t, '14:00', '45 Trần Phú', 1200000), materials: [mat('Hồng đỏ', 1), mat('Cúc mẫu đơn', 1), mat('Giỏ mây', 1), own('Táo, nho, lê', 250000)], status: 'lam', paid: [1200000, 'ck'], specialDate: { md: '14-02', label: 'Sinh nhật vợ anh Tuấn' } },
    { customerName: 'Khách lẻ', customerPhone: '', kind: 'le', channel: 'Gọi điện', productType: 'Lẵng chúc mừng', note: 'Tông vàng, chữ: Thành công', deliveries: one(t, '16:30', '8 Nguyễn Huệ', 800000), materials: [mat('Lan hồ điệp', 3), mat('Cẩm chướng', 1), mat('Xốp cắm hoa', 1)] },
    // sắp tới
    { customerName: 'Cty Phú Gia', customerPhone: '0907 246 810', kind: 'congty', channel: 'Zalo', productType: 'Kệ khai trương', title: 'Kệ khai trương 3 chi nhánh', note: 'Mỗi chi nhánh 2 kệ, băng rôn theo tên chi nhánh', deliveries: [
      { id: uid(), date: D(1), time: '07:30', address: '200 Hùng Vương', title: 'Chi nhánh 1 · 2 kệ', amount: 3000000 },
      { id: uid(), date: D(3), time: '08:00', address: '15 Điện Biên Phủ', title: 'Chi nhánh 2 · 2 kệ', amount: 3000000 },
      { id: uid(), date: D(6), time: '08:00', address: '9 Võ Văn Tần', title: 'Chi nhánh 3 · 2 kệ', amount: 3000000 },
    ], materials: [mat('Hồng đỏ', 12), mat('Đồng tiền', 12), mat('Kệ gỗ', 6)], deposit: [1000000, 'ck'] },
    { customerName: 'Chị Ngọc', customerPhone: '0908 135 790', kind: 'le', channel: 'Facebook', productType: 'Bó hoa', title: 'Bó hồng 50 bông', note: 'Giấy màu kem, nơ đỏ', deliveries: one(D(1), '10:00', '17 Lý Thường Kiệt', 950000), materials: [mat('Hồng đỏ', 2), mat('Giấy gói Hàn', 4), mat('Nơ ruy băng', 1)] },
    { customerName: 'Cô Thu', customerPhone: '0909 864 202', kind: 'quen', channel: 'Zalo', productType: 'Lẵng quả', deliveries: one(D(1), '15:00', '3 Phan Chu Trinh', 700000), materials: [mat('Giỏ mây', 1), own('Quả nhập khẩu', 300000)], deposit: [700000, 'ck'] },
    { customerName: 'Gia đình ông Bảy', customerPhone: '0910 112 233', kind: 'le', channel: 'Gọi điện', productType: 'Chia buồn', note: 'Băng: Thành kính phân ưu', deliveries: one(D(2), '09:00', 'Nhà tang lễ thành phố', 1200000), materials: [mat('Hoa trắng (cúc, ly)', 3), mat('Kệ gỗ', 1)] },
    { customerName: 'Nhà cô Hạnh', customerPhone: '0911 445 566', kind: 'le', channel: 'Gọi điện', productType: 'Cưới hỏi', title: 'Cưới hỏi trọn gói', note: 'Tông đỏ. Tráp + bàn gia tiên, cổng hoa + xe hoa', deliveries: [
      { id: uid(), date: D(4), time: '07:00', address: '22 Bạch Đằng', title: 'Lễ ăn hỏi: tráp, bàn gia tiên', amount: 5000000 },
      { id: uid(), date: D(6), time: '06:00', address: '22 Bạch Đằng', title: 'Lễ cưới: cổng hoa, xe hoa', amount: 7000000 },
    ], materials: [mat('Hồng đỏ', 20), mat('Lan hồ điệp', 20), mat('Cúc mẫu đơn', 4)], deposit: [3000000, 'ck'] },
  ];

  for (const x of orders) {
    const id = saveOrder(db, { ...x, costMode: 'kho', remind: ['1h'], deposit: x.deposit?.[0] || 0, depositMethod: x.deposit?.[1] });
    const o = db.orders.find((y) => y.id === id);
    o.createdAt = addDays(o.deliveries[0].date, -2);
    if (x.done) for (const d of o.deliveries) setDeliveryStatus(db, o.id, d.id, 'giao');
    if (x.status) for (const d of o.deliveries) setDeliveryStatus(db, o.id, d.id, x.status);
    if (x.paid) db.payments.push({ id: uid(), date: o.deliveries[0].date, kind: 'in', orderId: o.id, amount: x.paid[0], method: x.paid[1], note: '' });
  }
  db.payments.filter((p) => p.note === 'Đặt cọc / trả trước').forEach((p) => {
    const o = db.orders.find((y) => y.id === p.orderId);
    p.date = o.createdAt;
  });

  const exp = (n, category, name, amount, method = 'tm') => db.expenses.push({ id: uid(), date: D(n), category, name, amount, method });
  exp(-12, 'Sơn · keo', 'Sơn xịt vàng', 75000);
  exp(-9, 'Kéo · bấm · ghim', 'Kéo cắt cành', 220000, 'ck');
  exp(-7, 'Kéo · bấm · ghim', 'Ghim bấm', 20000);
  exp(-4, 'Giấy · băng keo · dây', 'Băng keo', 15000);
  exp(-2, 'Xăng xe', 'Xăng xe giao hàng', 80000);

  const cc = db.items.find((i) => i.name === 'Cẩm chướng');
  db.wastes.push({ id: uid(), date: D(-2), itemId: cc.id, name: cc.name, unit: cc.unit, qty: 0.5, cost: Math.round(cc.cost * 0.5) });
  cc.qty -= 0.5;
  return db;
}

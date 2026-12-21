# Kỳ Duyên Florist: app quản lý tiệm hoa

App web (PWA) để quản lý đơn hàng, kho, công nợ và lãi lỗ của tiệm. Trên iPhone, app được thêm ra màn hình chính và dùng như app thường.

## Chạy thử trên máy Mac

```bash
cd "/Users/nguyencongthanh/Hoa Tươi Kỳ Duyên" && python3 -m http.server 5173
```

Sau đó mở trình duyệt vào http://localhost:5173.

## Bản hiện tại (giai đoạn 1)

- Dữ liệu lưu ngay trong trình duyệt của máy đang dùng, chưa đồng bộ giữa iPhone và máy tính.
- Lần đầu mở, app có sẵn **dữ liệu mẫu** để bấm thử. Khi dùng thật, vào Cài đặt và bấm "Xoá dữ liệu mẫu".
- Nên vào Cài đặt và bấm "Tải file sao lưu" mỗi tuần một lần.

## Giai đoạn tiếp theo

1. **Đồng bộ và đưa lên mạng:** dữ liệu lưu trên Supabase, trang web đặt trên Vercel hoặc Netlify. Có đăng nhập, iPhone và máy tính thấy chung một dữ liệu.
2. **Thông báo đẩy lên điện thoại:** nhắc giờ giao hàng, ngày nhớ của khách, khách nợ lâu.
3. **Tài khoản nhân viên.**

## Cấu trúc

| Thư mục / file | Nội dung |
|---|---|
| `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `icons/` | Khung app |
| `src/logic.js` | Mọi phép tính: giá, vốn, kho, công nợ, báo cáo |
| `src/store.js` | Lưu dữ liệu |
| `src/vietqr.js` | Tạo mã QR chuyển khoản |
| `src/screens/` | Từng màn hình |

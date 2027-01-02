# SideView

Biến điện thoại, máy tính bảng thành màn hình phụ cho máy tính Windows — qua ứng dụng Android hoặc ngay trên trình duyệt của iPhone, iPad và Android.

**[Xem giới thiệu và tải SideView](https://anhtu1012.github.io/SideView-releases/)**

| Thiết bị | Bản mới nhất |
|---|---|
| Máy tính Windows 10/11, 64-bit | [SideView-windows-x64-setup.exe](https://github.com/anhtu1012/SideView-releases/releases/latest/download/SideView-windows-x64-setup.exe) |
| Android 7.1 trở lên | [SideView.apk](https://github.com/anhtu1012/SideView-releases/releases/latest/download/SideView.apk) |
| iPhone, iPad, Android (không cần cài app) | Quét mã QR từ SideView trên Windows |

Các bản trước và ghi chú của từng bản: [Releases](https://github.com/anhtu1012/SideView-releases/releases).

## Về trang web

Repo này chứa các bản phát hành của SideView và mã nguồn của trang giới thiệu (React, Vite). Repo công
khai, nên không đặt khóa, mật khẩu hay mã bí mật nào ở đây.

- **Phiên bản mới tự hiện.** Mỗi lần có người mở, trang hỏi GitHub bản phát hành mới nhất. Phát hành bản
  mới thì không cần sửa hay đưa trang lên lại.
- **Sửa chữ trên trang:** [`src/content.ts`](src/content.ts), có cả tiếng Việt và tiếng Anh. Đẩy lên
  nhánh `main` là trang tự cập nhật.
- **Xem thử trên máy:** cần Node 24. Chạy `npm install`, rồi `npm run dev`. Kiểm tra bằng `npm test` và
  `npm run build`.
- **Chuyển sang tên miền hoặc nơi khác:** đổi `SITE_URL` trong [`site.config.ts`](site.config.ts). Đường
  dẫn, mã QR và ảnh chia sẻ đổi theo. Trên Cloudflare Pages, lệnh build là `npm run build`, thư mục kết
  quả là `dist`.
- **Thêm trang:** tạo `<tên>/index.html` như [`en/index.html`](en/index.html) và phần nội dung trong
  `src/pages`, rồi thêm file vào `input` trong [`vite.config.ts`](vite.config.ts) và danh sách trong
  [`scripts/prerender.js`](scripts/prerender.js).
- **Trang kết nối** [`public/app`](public/app) là trang điện thoại mở khi quét mã QR trong SideView trên máy
  tính. Không sửa ở đây: bản gốc nằm trong mã nguồn SideView (`web/page`), chép đè cả thư mục. Đừng đổi
  đường dẫn `/app/`, vì mã QR và biểu tượng khách đã lưu đều trỏ tới đó.
- **Gọi máy chủ khác** (ví dụ để kiểm tra mã kích hoạt): thêm địa chỉ vào `connect-src` trong
  [`vite.config.ts`](vite.config.ts), nếu không trình duyệt sẽ chặn.
- **Lượt tải:** mỗi tối GitHub tự ghi số lượt tải vào nhánh
  [`thong-ke`](https://github.com/anhtu1012/SideView-releases/tree/thong-ke), có biểu đồ và file CSV. Muốn
  cập nhật ngay thì vào **Actions**, chọn **Downloads report**, rồi bấm **Run workflow**.

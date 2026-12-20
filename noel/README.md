# Quà Giáng Sinh Bí Mật 3D — Hướng dẫn bảo vệ mã nguồn & Build

## 1. Cấu hình tên miền & chế độ bảo vệ
Mở `guard.config.js` và cập nhật:
- `allowedDomains`: thay `tenmiencuaban.com` bằng tên miền thật của bạn.
- `devMode`: đặt `true` khi đang chỉnh sửa/debug ở máy, đặt `false` trước khi build bản phát hành.

## 2. Đóng gói & làm rối mã nguồn (Production Build)
Yêu cầu Node.js >= 18:

```bash
npm install
npm run build
```

Thư mục `dist/` sau khi build sẽ gồm:
- HTML và CSS đã minify sạch comment, không có source map.
- `main.js`, `guard.js`, `audio.js`, `scare.js` được obfuscate mạnh (mã hóa chuỗi base64, đổi tên biến hex, `selfDefending`).
- `scene3d.js` dùng profile nhẹ hơn (`controlFlowFlattening: false`) để giữ ổn định 60fps WebGL trên điện thoại.
- Tự động kèm các file cấu hình bảo vệ hosting (`_headers`, `vercel.json`, `.htaccess`).

## 3. Deploy tĩnh
- **Cloudflare Pages / Netlify:** upload thư mục `dist/` (tự áp dụng `_headers`).
- **Vercel:** deploy thư mục `dist/` (tự áp dụng `vercel.json`).
- **Apache / cPanel:** upload nội dung `dist/` và sửa lại `tenmiencuaban\.com` trong `.htaccess` để chặn hotlink âm thanh/tài nguyên.

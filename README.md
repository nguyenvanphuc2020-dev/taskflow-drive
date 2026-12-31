# TaskFlow Drive Pro

Ứng dụng web quản lý công việc đa nền tảng (Windows & Điện thoại Android/iOS), tích hợp:
- Tổng quan tiến độ & phân bổ theo 4 danh mục (Giảng dạy, Quản lý khoa, Nghiên cứu, Cá nhân).
- Bảng Kanban kéo thả (chuột trên Windows) và nút chuyển nhanh (trên điện thoại).
- Nhắc nhở thông báo đẩy (Web Notifications API).
- Giao diện Sáng / Tối (Dark Mode).
- Đồng bộ trực tiếp lên Google Drive (`taskflow_backup.json`) qua OAuth 2.0.

## Cấu trúc thư mục
- `index.html`: Giao diện chính
- `css/style.css`: Tinh chỉnh giao diện & kéo thả
- `js/app.js`: Logic ứng dụng, thông báo đẩy, lưu cục bộ
- `js/gdrive.js`: Logic đồng bộ Google Drive REST API v3
- `manifest.json`: Cấu hình PWA để cài ra màn hình chính điện thoại

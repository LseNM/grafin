# Grafin (app Chi tiêu)

App ghi chi tiêu cá nhân (PWA) cho điện thoại Android và laptop.

- Điện thoại có 4 tab: Nhập, Tổng quan, Ngân sách, Lịch sử. Laptop có 6 tab: thêm Ngày lương và Quỹ & tiết kiệm.
- Dữ liệu chỉ nằm trong Google Sheet của người dùng, đồng bộ qua Apps Script (`apps-script/Code.gs`). App không kết nối ngân hàng.
- Thông báo:
  - Ngay sau mỗi khoản chi: còn bao nhiêu trong tuần, cảnh báo khi dùng tới 80%, báo khi lố.
  - Khoảng 21:00 mỗi tối, Apps Script gửi một tín hiệu Web Push rỗng (VAPID ES256, viết thuần JS trong `Code.gs`). Service worker nhận tín hiệu rồi tự soạn nội dung từ dữ liệu: ngày thường là tóm tắt ngày, Chủ nhật là tổng kết tuần, ngày cuối tháng là báo cáo tháng.
- Đọc bill bằng Gemini. Key chỉ lưu trong `localStorage` của từng máy.

Code không chứa số liệu cá nhân. Ngân sách mặc định nằm trong `js/logic.js` (`DEFAULT_CFG`); sau khi kết nối thì app dùng ngân sách lưu trong Sheet.

Mỗi lần phát hành: đổi `VERSION` trong `sw.js` và `CT.VERSION` trong `js/logic.js`.

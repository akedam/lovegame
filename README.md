# Hai Mình

Game cho hai người thay phiên trên cùng một điện thoại. Mở link để chơi. Có thể đổi tên người chơi trước hoặc trong ván. Tên lưu trên thiết bị, điểm tính theo từng ván.

Chọn chế độ rồi chọn 30, 50, 100 hoặc tất cả thẻ còn lại. Game trộn câu từ các bộ thẻ của chế độ và lưu lịch sử thẻ đã hiện trên thiết bị. Khi hết thẻ mới, dùng **Đặt lại lịch sử thẻ** nếu muốn chơi lại câu cũ. Chế độ có câu hỏi 18+ sẽ có tùy chọn để đưa các câu đó vào ván.

## Sửa câu hỏi ngay trên GitHub

1. Mở `questions.json` trong repo, bấm biểu tượng bút chì để sửa.
2. Tìm chế độ bằng tên **Thật và thách** hoặc **Deeptalk**, rồi tìm bộ thẻ trong `topics`. Mỗi dòng trong `cards` là một thẻ. Sửa, thêm hoặc xoá dòng tại đây.
3. Bấm **Commit changes** vào nhánh `main`. Sau khi GitHub Pages phát hành bản mới, mở lại game khi có mạng để lấy câu hỏi mới.

Để thêm một bộ thẻ, chèn một mục như bên dưới vào `topics`. Giữa hai mục hoặc hai câu cần có dấu phẩy. Mục cuối cùng không có dấu phẩy.

```json
{
  "title": "Kỷ niệm của hai mình",
  "icon": "📸",
  "cards": [
    "Kỷ niệm nào của hai mình khiến bạn cười mỗi khi nhớ lại?",
    "Bạn muốn quay lại khoảnh khắc nào cùng mình?"
  ]
}
```

Thêm `"adult": true` để game chỉ rút câu từ bộ đó khi người chơi bật **Bao gồm câu hỏi 18+**. Muốn thêm chế độ trên trang chủ, thêm một mục cùng cấp với hai chế độ hiện có, gồm `title`, `icon` và `topics`. Mỗi chế độ cần có ít nhất một bộ thẻ, mỗi bộ thẻ cần có ít nhất một câu.

## Đưa game lên HTTPS bằng GitHub Pages

- Dùng thư mục này làm thư mục gốc của repo GitHub. Trên gói GitHub Free, chọn repo công khai để dùng Pages. Nội dung trong `questions.json` cũng sẽ đọc được công khai.
- Push lên nhánh `main`. Trong GitHub, mở **Settings → Pages → Build and deployment**, chọn **Deploy from a branch**, chọn nhánh **main** và thư mục **/ (root)**, rồi bấm **Save**.
- Mở link HTTPS hiển thị trong **Settings → Pages** sau khi phát hành xong. Link có dạng `https://TEN-GITHUB.github.io/TEN-REPO/`.
- Trên iPhone, mở link trong Safari rồi chọn **Chia sẻ → Thêm vào Màn hình chính**. Game có thể chơi offline sau khi đã tải xong qua mạng.

Để xem thử trên laptop, phục vụ thư mục này bằng một máy chủ HTTP như Live Server trong VS Code. Khi mở trực tiếp một tệp HTML từ ổ đĩa, trình duyệt có thể chặn việc tải `questions.json`.

# Pack cộng đồng

Mỗi pack là một file `ten-pack.packrip.json` (xuất từ game: Cửa hàng → pack tự tạo → Chia sẻ).

Để thêm một pack vào mục "Pack cộng đồng" cho mọi người chơi:
1. Kiểm tra ảnh trong pack (đúng quyền sử dụng, không có nội dung khiêu dâm/vi phạm).
2. Chép file vào thư mục này, tên chỉ gồm chữ thường, số và dấu gạch ngang.
3. Thêm một dòng vào `index.json`:
   `{ "file": "ten-pack.packrip.json", "name": "Tên pack", "author": "Tác giả", "count": 12 }`
4. Push lên nhánh `main` và `gh-pages`.

Người chơi gửi pack qua GitHub Issue (nhãn `community-pack`), nút "Gửi lên Pack cộng đồng" trong game sẽ mở sẵn trang đó.

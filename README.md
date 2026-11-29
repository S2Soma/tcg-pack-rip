# Pack Rip TCG – game mở pack thẻ bài

Chơi online: https://s2soma.github.io/tcg-pack-rip/

Hoặc mở `index.html` bằng trình duyệt (Chrome/Edge/Safari) là chơi được, không cần server.
Toàn bộ là HTML/CSS/JS thuần: **không thư viện ngoài, không CDN, không gọi mạng** (CSP chặn `connect-src`).
Dữ liệu lưu trong `localStorage` của trình duyệt (nút ↺ để chơi lại).

## Tính năng
- **5 bộ sưu tập, 173 lá**: Học Viện Tinh Tú (38 lá), Neon Ronin (24 lá), Lễ Hội Biển (26 lá), Linh Thú (33 lá – sinh vật tiến hoá 3 giai đoạn), Meme Muôn Loài (52 lá – ảnh động vật hài hước có giấy phép mở và tranh cổ đã thành meme, nguồn ở `CREDITS.md`). Ba loại thẻ: Nhân vật, Trang bị, Bối cảnh. Độ hiếm C / U / R / SR (holo) / SEC (full-art vàng).
- **Pack lẻ & hộp**: mỗi loại pack có cách xếp thẻ cố định
  - Booster Tinh Tú / Booster Neon: 6 thẻ, thẻ hiếm ở **cuối**
  - Booster Hoàng Kim: 5 thẻ, thẻ hiếm ở **giữa** (lá 3)
  - Booster Overdrive: 4 thẻ, chắc chắn SR+ ở lá 2
  - Hộp = 10–12 pack, đảm bảo ≥1 SR.
- **Pack & hộp 3D thật (WebGL tự viết)**: pack phồng, có ánh sáng/độ bóng foil, xoay theo chuột; hộp có nắp mở, pack bay ra.
- **Mở pack**: xé ngang (kéo dọc mép răng cưa trên), xé dọc (kéo mép phải xuống), bóc từ sau lưng (bóc đường dán), hoặc **dùng kéo**: vẽ đường cắt — cắt trong vùng răng cưa thì an toàn, cắt vào thân pack thì **toàn bộ thẻ bị cắt, giá trị = 0**. Có thể bắt đầu kéo từ ngoài pack.
- Xé xong vỏ pack rơi xuống, lộ bộ thẻ; **vuốt thẻ lên** (hoặc bấm / Space) để xem lá tiếp theo.
- Tuỳ chọn **đảo thẻ hiếm về cuối** sau khi xé (bật/tắt ở màn mở pack hoặc Kho).
- Lá hiếm phía dưới phát sáng khi bạn bắt đầu vuốt; lá SR/SEC có hiệu ứng holo và pháo sáng.
- **Chợ**: đăng bán (đặt giá, có giá mặc định) → NPC ngẫu nhiên ghé trả giá; bạn chốt, từ chối hoặc mặc cả.
  Đăng trao đổi (nhận mọi đề xuất / theo bộ / theo độ hiếm / đúng lá) → NPC đổi ngay, đề xuất lá khác, bù tiền hoặc đòi kèm thêm lá.
- Bán nhanh cho cửa hàng 40% giá; vứt thẻ bị cắt. Có tiền thì mua thêm pack.
- **Danh sách thẻ**: mỗi bộ/pack có nút xem trước toàn bộ lá có thể ra, lọc theo độ hiếm/loại/chưa có.
- **God pack**: 1/250 (pack cao cấp 1/150) mọi thẻ đều SR/SEC, có hiệu ứng riêng khi xé. Mở trang với `?godpack` để xem thử.
- **Livestream**: chọn bối cảnh (bàn học, góc gaming, tiệm thẻ, bãi biển, quán cà phê, sân thượng), chọn pack trong khay để xé trên live. Người xem NPC bình luận theo từng lá, tặng quà ra xu, nhờ mở hộ (trả tiền công, thẻ gửi lại cho họ), trả giá thẻ vừa ra, rủ cược, thách xé kiểu khác.
- **Pack tự tạo**: Cửa hàng → Tạo pack mới → chọn nhiều ảnh → Tạo pack (hoặc kéo thả ảnh vào cửa hàng). Độ hiếm chia tự động, sửa được. Ảnh lưu trong IndexedDB của trình duyệt.
- **Chia sẻ pack**: xuất file `.packrip.json` (điện thoại dùng menu chia sẻ của máy) → người nhận bấm Nhập pack hoặc kéo thả file. Muốn mọi người cùng thấy: gửi lên mục Pack cộng đồng (xem `community/README.md`).

## Cấu trúc
```
index.html          giao diện
css/style.css       toàn bộ style (thẻ, pack 3D, hiệu ứng)
js/data.js          dữ liệu: thẻ, độ hiếm, pack, hộp, NPC
js/covers.js        ảnh bìa pack nhúng sẵn (tự sinh, cho WebGL chạy được từ file://)
js/core.js          state, lưu game, vẽ thẻ, âm thanh WebAudio
js/gl.js            bộ dựng hình WebGL: pack phồng, hộp, texture vẽ bằng canvas
js/opening.js       mở pack 3D (xé/cắt), vuốt thẻ, mở hộp
js/market.js        chợ, NPC trả giá & trao đổi
js/ui.js            các màn hình, modal, khởi động
assets/cards/*.webp ảnh nhân vật (640px)
art_src/            ảnh gốc từ Gemini/ChatGPT (chỉ có ở máy, không đưa lên repo vì nặng)
tools/crop_art.py   cắt lưới gốc thành ảnh thẻ (Pillow)
tools/build_covers.py  sinh js/covers.js từ ảnh bìa
tools/compose_cutouts.py  ghép nhân vật đã tách nền lên phông bối cảnh
```

## Thêm thẻ / bộ mới
1. Tạo ảnh lưới 2x2 (Gemini) hoặc ảnh dọc 2:3 (thẻ full-art), đặt vào `art_src/`.
2. Khai báo tên file → id thẻ trong `tools/crop_art.py`, chạy `python3 tools/crop_art.py`.
3. Thêm dòng thẻ vào `CARDS` trong `js/data.js` (và pack/hộp nếu là bộ mới).

Nguồn ảnh: ChatGPT (4 thẻ Bí mật) và Gemini (23 thẻ còn lại).

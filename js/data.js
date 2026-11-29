// ===== TCG data: collections, cards, packs, boxes =====
// Mọi dữ liệu tĩnh của game. Không dùng thư viện ngoài.
'use strict';

const RARITY = {
  C:   { name: 'Thường',      short: 'C',   base: 5,   color: '#9aa3ad', order: 0 },
  U:   { name: 'Không thường', short: 'U',  base: 15,  color: '#3fc59b', order: 1 },
  R:   { name: 'Hiếm',        short: 'R',   base: 60,  color: '#4aa3ff', order: 2 },
  SR:  { name: 'Siêu hiếm',   short: 'SR',  base: 220, color: '#c070ff', order: 3 },
  SEC: { name: 'Bí mật',      short: 'SEC', base: 800, color: '#ffcf4a', order: 4 },
};

const ELEMENTS = {
  star:   { name: 'Tinh tú', icon: '✦', color: '#b48cff' },
  fire:   { name: 'Hỏa',     icon: '🔥', color: '#ff6a3d' },
  ice:    { name: 'Băng',    icon: '❄', color: '#7fd8ff' },
  nature: { name: 'Mộc',     icon: '❀', color: '#6fdc6f' },
  light:  { name: 'Thánh quang', icon: '☀', color: '#ffe27a' },
  shadow: { name: 'Bóng tối', icon: '☾', color: '#a070d0' },
  storm:  { name: 'Lôi',     icon: 'ϟ', color: '#8fb8ff' },
  tech:   { name: 'Công nghệ', icon: '⚙', color: '#40f0ff' },
  neon:   { name: 'Neon',    icon: '◆', color: '#ff3fbf' },
  blade:  { name: 'Kiếm',    icon: '⚔', color: '#ff4060' },
  water:  { name: 'Thủy',    icon: '≈', color: '#3fc6e8' },
  sun:    { name: 'Nắng',    icon: '☼', color: '#ffb340' },
};

// factor: hệ số giá riêng của từng lá (lá được yêu thích đắt hơn)
const CARDS = [
  // ---- Collection A: Học Viện Tinh Tú ----
  { id: 'a01', set: 'A', name: 'Lyra',      title: 'Pháp sư Tinh Tú',     r: 'SR', el: 'star',   atk: 2800, hp: 2400, factor: 1.10, quote: 'Mỗi vì sao là một lời hứa.' },
  { id: 'a02', set: 'A', name: 'Seraphine', title: 'Nữ hoàng Lửa',        r: 'R',  el: 'fire',   atk: 2500, hp: 1900, factor: 1.15, quote: 'Ngọn lửa không bao giờ cúi đầu.' },
  { id: 'a03', set: 'A', name: 'Mirelle',   title: 'Phù thủy Băng',       r: 'R',  el: 'ice',    atk: 2200, hp: 2300, factor: 1.00, quote: 'Lặng như tuyết, sắc như băng.' },
  { id: 'a04', set: 'A', name: 'Fenna',     title: 'Tư tế Rừng Xanh',     r: 'U',  el: 'nature', atk: 1500, hp: 2000, factor: 1.05, quote: 'Rừng nhớ tên mọi người.' },
  { id: 'a05', set: 'A', name: 'Aurelia',   title: 'Hiệp sĩ Thánh',       r: 'U',  el: 'light',  atk: 1900, hp: 2100, factor: 1.10, quote: 'Ánh sáng là lá chắn của ta.' },
  { id: 'a06', set: 'A', name: 'Nyx',       title: 'Sát thủ Bóng Đêm',    r: 'U',  el: 'shadow', atk: 2100, hp: 1300, factor: 1.20, quote: 'Ngươi sẽ không nghe thấy ta.' },
  { id: 'a07', set: 'A', name: 'Rosalind',  title: 'Nhà Giả Kim',         r: 'C',  el: 'nature', atk: 1100, hp: 1200, factor: 1.00, quote: 'Thêm một giọt nữa thôi...' },
  { id: 'a08', set: 'A', name: 'Elowen',    title: 'Tu sĩ Chữa Lành',     r: 'C',  el: 'light',  atk: 800,  hp: 1600, factor: 1.00, quote: 'Đừng sợ, có ta ở đây.' },
  { id: 'a09', set: 'A', name: 'Kaya',      title: 'Cung thủ Bão Tố',     r: 'C',  el: 'storm',  atk: 1300, hp: 1000, factor: 1.00, quote: 'Gió dẫn đường cho mũi tên.' },
  { id: 'a10', set: 'A', name: 'Isolde',    title: 'Hiền giả Thư Viện',   r: 'C',  el: 'star',   atk: 1000, hp: 1300, factor: 1.00, quote: 'Câu trả lời nằm ở trang 394.' },
  { id: 'a11', set: 'A', name: 'Talia',     title: 'Người Thuần Thú',     r: 'C',  el: 'nature', atk: 1200, hp: 1100, factor: 1.05, quote: 'Hồ ly, lên nào!' },
  { id: 'a12', set: 'A', name: 'Brienne',   title: 'Tân binh Hiệp sĩ',    r: 'C',  el: 'light',  atk: 1100, hp: 1400, factor: 0.95, quote: 'Một ngày ta sẽ là đội trưởng!' },
  { id: 'as1', set: 'A', name: 'Lyra',      title: 'Starfall',            r: 'SEC', el: 'star',  atk: 3500, hp: 3000, factor: 1.10, quote: 'Hãy để bầu trời rơi xuống.', full: true },
  { id: 'as2', set: 'A', name: 'Seraphine', title: 'Phoenix Queen',       r: 'SEC', el: 'fire',  atk: 3600, hp: 2800, factor: 1.00, quote: 'Từ tro tàn, ta trỗi dậy.', full: true },

  // đợt 2 – Học Viện Tinh Tú
  { id: 'a13', set: 'A', name: 'Celeste',  title: 'Tư tế Ánh Trăng',     r: 'U',  el: 'star',   atk: 1700, hp: 2000, factor: 1.10, quote: 'Trăng tròn đêm nay là của ta.' },
  { id: 'a14', set: 'A', name: 'Vera',     title: 'Vũ nữ Sa Mạc',        r: 'R',  el: 'sun',    atk: 2300, hp: 1800, factor: 1.15, quote: 'Cát sẽ nhảy theo nhịp chân ta.' },
  { id: 'a15', set: 'A', name: 'Ember',    title: 'Vũ công Lửa',         r: 'U',  el: 'fire',   atk: 1900, hp: 1300, factor: 1.05, quote: 'Đêm nay ai dám chạm vào lửa?' },
  { id: 'a16', set: 'A', name: 'Lumi',     title: 'Cung thủ Tiên Rừng',  r: 'C',  el: 'nature', atk: 1200, hp: 1000, factor: 1.05, quote: 'Mũi tên của ta biết nở hoa.' },
  { id: 'a17', set: 'A', name: 'Morgana',  title: 'Nữ bá tước Huyết Nguyệt', r: 'SR', el: 'shadow', atk: 2900, hp: 2300, factor: 1.20, quote: 'Rượu vang hay máu, cũng đỏ như nhau.' },
  { id: 'a18', set: 'A', name: 'Sylph',    title: 'Tinh linh Gió',       r: 'C',  el: 'storm',  atk: 1000, hp: 1200, factor: 1.00, quote: 'Bắt ta được thì ta là của ngươi.' },
  { id: 'a19', set: 'A', name: 'Rhea',     title: 'Chiến binh Sói Tuyết',r: 'U',  el: 'ice',    atk: 2000, hp: 1700, factor: 1.05, quote: 'Bầy sói không bỏ ai lại phía sau.' },
  { id: 'a20', set: 'A', name: 'Oriana',   title: 'Thuyền trưởng Hải Yêu', r: 'R', el: 'water',  atk: 2400, hp: 2000, factor: 1.10, quote: 'Biển cả là kho báu của ta.' },
  { id: 'a21', set: 'A', name: 'Aria',     title: 'Kỵ sĩ Bạc Vô Danh',   r: 'SR', el: 'blade',  atk: 3000, hp: 2400, factor: 1.15, quote: 'Mũ giáp này chưa từng được tháo.' },
  { id: 'a22', set: 'A', name: 'Lilith',   title: 'Ác nữ Roi Gai',       r: 'R',  el: 'shadow', atk: 2500, hp: 1700, factor: 1.15, quote: 'Quỳ xuống, rồi ta sẽ tha cho.' },
  { id: 'a23', set: 'A', name: 'Carmilla', title: 'Phu nhân Đêm Đen',    r: 'R',  el: 'shadow', atk: 2200, hp: 2100, factor: 1.10, quote: 'Khách đến giờ này, chắc là đói lắm.' },
  { id: 'as3', set: 'A', name: 'Morgana',  title: 'Crimson Night',       r: 'SEC', el: 'shadow', atk: 3700, hp: 2900, factor: 1.05, quote: 'Ngai vàng này chỉ dành cho bóng đêm.', full: true },
  { id: 'ia1', set: 'A', kind: 'item', name: 'Trượng Nguyệt Tinh', title: 'Vũ khí · Phép', r: 'R', el: 'star', atk: 600, hp: 200, factor: 1.0, quote: 'Tăng sức mạnh phép cho Pháp sư Tinh Tú.' },
  { id: 'ia2', set: 'A', kind: 'item', name: 'Đại kiếm Hỏa Ngục', title: 'Vũ khí · Kiếm', r: 'R', el: 'fire', atk: 800, hp: 0, factor: 1.05, quote: 'Mỗi nhát chém để lại vệt dung nham.' },
  { id: 'ia3', set: 'A', kind: 'item', name: 'Cung Băng Tinh', title: 'Vũ khí · Cung', r: 'U', el: 'ice', atk: 450, hp: 100, factor: 1.0, quote: 'Mũi tên đóng băng mọi thứ chạm vào.' },
  { id: 'ia4', set: 'A', kind: 'item', name: 'Bùa Rễ Cổ Thụ', title: 'Trang sức', r: 'U', el: 'nature', atk: 100, hp: 500, factor: 1.0, quote: 'Hồi phục sinh lực mỗi lượt.' },
  { id: 'ia5', set: 'A', kind: 'item', name: 'Khiên Thiên Sứ', title: 'Giáp · Khiên', r: 'U', el: 'light', atk: 0, hp: 700, factor: 1.0, quote: 'Chặn đòn tấn công đầu tiên.' },
  { id: 'ia6', set: 'A', kind: 'item', name: 'Vương miện Hắc Ám', title: 'Trang sức · Cổ vật', r: 'SR', el: 'shadow', atk: 700, hp: 400, factor: 1.1, quote: 'Ai đội lên sẽ nghe tiếng thì thầm.' },
  { id: 'ia7', set: 'A', kind: 'item', name: 'Gậy Lôi Thần', title: 'Vũ khí · Phép', r: 'R', el: 'storm', atk: 650, hp: 150, factor: 1.0, quote: 'Gọi sấm sét trúng mọi kẻ địch.' },
  { id: 'ia8', set: 'A', kind: 'item', name: 'Ma thư Cổ Ngữ', title: 'Vật phẩm · Sách', r: 'C', el: 'star', atk: 250, hp: 150, factor: 1.0, quote: 'Rút thêm 1 lá bài.' },
  { id: 'sa1', set: 'A', kind: 'scene', name: 'Học viện Trên Mây', title: 'Bối cảnh', r: 'R', el: 'star', atk: 0, hp: 0, factor: 1.05, quote: 'Pháp sư được +300 ATK.' },
  { id: 'sa2', set: 'A', kind: 'scene', name: 'Thư viện Pha Lê', title: 'Bối cảnh', r: 'U', el: 'star', atk: 0, hp: 0, factor: 1.0, quote: 'Mỗi lượt rút thêm 1 lá.' },
  { id: 'sa3', set: 'A', kind: 'scene', name: 'Núi lửa Thức Giấc', title: 'Bối cảnh', r: 'U', el: 'fire', atk: 0, hp: 0, factor: 1.0, quote: 'Hệ Hỏa +200 ATK, hệ Băng -200 HP.' },
  { id: 'sa4', set: 'A', kind: 'scene', name: 'Hồ Cực Quang', title: 'Bối cảnh', r: 'C', el: 'ice', atk: 0, hp: 0, factor: 1.0, quote: 'Hệ Băng +200 HP.' },

  // ---- Collection B: Neon Ronin ----
  { id: 'b01', set: 'B', name: 'Akane',  title: 'Ronin Huyết Kiếm',     r: 'SR', el: 'blade', atk: 3000, hp: 2200, factor: 1.10, quote: 'Một nhát. Không hơn.' },
  { id: 'b02', set: 'B', name: 'Yuki',   title: 'Geisha Điện Tử',       r: 'R',  el: 'neon',  atk: 2300, hp: 2000, factor: 1.10, quote: 'Điệu múa cuối cùng của thành phố.' },
  { id: 'b03', set: 'B', name: 'Rei',    title: 'Phi công Mecha',       r: 'R',  el: 'tech',  atk: 2600, hp: 2100, factor: 1.00, quote: 'Đồng bộ thần kinh: 100%.' },
  { id: 'b04', set: 'B', name: 'Mika',   title: 'Hacker Drone',         r: 'U',  el: 'tech',  atk: 1600, hp: 1500, factor: 1.05, quote: 'Tường lửa của ngươi? Dễ thương đấy.' },
  { id: 'b05', set: 'B', name: 'Sora',   title: 'Tay đua Đường Phố',    r: 'U',  el: 'neon',  atk: 1800, hp: 1400, factor: 1.00, quote: 'Đèn đỏ chỉ là gợi ý.' },
  { id: 'b06', set: 'B', name: 'Kira',   title: 'Nữ Ninja Neon',        r: 'U',  el: 'blade', atk: 2000, hp: 1200, factor: 1.15, quote: 'Bóng tối cũng có màu hồng.' },
  { id: 'b07', set: 'B', name: 'Hana',   title: 'Bartender Cyborg',     r: 'C',  el: 'tech',  atk: 1000, hp: 1500, factor: 1.00, quote: 'Mì ramen, thêm trứng nhé?' },
  { id: 'b08', set: 'B', name: 'Juno',   title: 'DJ Hologram',          r: 'C',  el: 'neon',  atk: 1200, hp: 1100, factor: 1.05, quote: 'Bass drop trong 3, 2, 1...' },
  { id: 'b09', set: 'B', name: 'Nova',   title: 'Android Y Tế',         r: 'C',  el: 'tech',  atk: 700,  hp: 1800, factor: 1.00, quote: 'Chẩn đoán: cần nghỉ ngơi.' },
  { id: 'b10', set: 'B', name: 'Ivy',    title: 'Họa sĩ Graffiti',      r: 'C',  el: 'neon',  atk: 1100, hp: 1000, factor: 1.00, quote: 'Cả thành phố là bức tranh.' },
  { id: 'b11', set: 'B', name: 'Luna',   title: 'Thợ Săn Tiền Thưởng',  r: 'C',  el: 'blade', atk: 1400, hp: 1100, factor: 1.00, quote: 'Đầu ngươi đáng giá 50 nghìn.' },
  // đợt 2 – Neon Ronin
  { id: 'b12', set: 'B', name: 'Vivi',     title: 'Idol Hologram',       r: 'R',  el: 'neon',  atk: 2200, hp: 2000, factor: 1.20, quote: 'Hét to lên nào, fan của tôi!' },
  { id: 'b13', set: 'B', name: 'Raven',    title: 'Nữ Biker Đêm',        r: 'U',  el: 'neon',  atk: 1800, hp: 1500, factor: 1.05, quote: 'Bám chắc vào, mình đi xa đấy.' },
  { id: 'b14', set: 'B', name: 'Jade',     title: 'Nhà cái Casino',      r: 'R',  el: 'tech',  atk: 2100, hp: 2100, factor: 1.15, quote: 'Nhà cái luôn thắng, cưng à.' },
  { id: 'b15', set: 'B', name: 'Nami',     title: 'Hacker Hồ Bơi',       r: 'U',  el: 'water', atk: 1600, hp: 1600, factor: 1.10, quote: 'Hack xong rồi, giờ đi bơi thôi.' },
  { id: 'b16', set: 'B', name: 'Scarlet',  title: 'Võ sĩ Ngầm',          r: 'U',  el: 'blade', atk: 2100, hp: 1400, factor: 1.05, quote: 'Hiệp một. Hết giờ cho ngươi.' },
  { id: 'b17', set: 'B', name: 'Aya',      title: 'Vu nữ Neon',          r: 'R',  el: 'neon',  atk: 2000, hp: 2200, factor: 1.10, quote: 'Bùa này trừ cả virus lẫn tà ma.' },
  { id: 'b18', set: 'B', name: 'Lexi',     title: 'Race Queen',          r: 'C',  el: 'tech',  atk: 1100, hp: 1200, factor: 1.05, quote: 'Cờ đã phất, đua đi!' },
  { id: 'b19', set: 'B', name: 'Mei',      title: 'Bartender Đêm',       r: 'C',  el: 'neon',  atk: 1000, hp: 1300, factor: 1.00, quote: 'Ly này mình mời, kể chuyện đi.' },
  { id: 'b20', set: 'B', name: 'Selene',   title: 'Quý cô Tím',          r: 'R',  el: 'shadow',atk: 1900, hp: 2300, factor: 1.20, quote: 'Ở lại thêm một ly nữa chứ?' },
  { id: 'bs3', set: 'B', name: 'Vivi',     title: 'Neon Diva',           r: 'SEC', el: 'neon', atk: 3400, hp: 3200, factor: 1.05, quote: 'Cả thành phố đang hát theo tôi.', full: true },
  { id: 'bs4', set: 'B', name: 'Selene',   title: 'Midnight Lace',       r: 'SEC', el: 'shadow', atk: 3300, hp: 3300, factor: 1.10, quote: 'Đêm còn dài lắm.', full: true },
  { id: 'bs1', set: 'B', name: 'Akane',  title: 'Blood Moon',           r: 'SEC', el: 'blade', atk: 3800, hp: 2700, factor: 1.10, quote: 'Trăng máu đã lên.', full: true },
  { id: 'bs2', set: 'B', name: 'Yuki',   title: 'Sakura Hologram',      r: 'SEC', el: 'neon',  atk: 3300, hp: 3100, factor: 1.00, quote: 'Hoa anh đào không bao giờ tàn.', full: true },

  // ---- Collection C: Lễ Hội Biển ----
  { id: 'c01', set: 'C', name: 'Marina', title: 'Nữ hoàng Lướt Sóng', r: 'SR', el: 'water', atk: 2900, hp: 2300, factor: 1.15, quote: 'Con sóng lớn nhất là của tôi!' },
  { id: 'c02', set: 'C', name: 'Sakura', title: 'Đêm Hội Pháo Hoa',   r: 'R',  el: 'fire',  atk: 2100, hp: 2100, factor: 1.20, quote: 'Ước gì đêm hè không bao giờ hết.' },
  { id: 'c03', set: 'C', name: 'Coral',  title: 'Cứu hộ Bãi Biển',    r: 'U',  el: 'water', atk: 1500, hp: 2000, factor: 1.05, quote: 'Bơi xa quá là tôi thổi còi đấy!' },
  { id: 'c04', set: 'C', name: 'Kiki',   title: 'Bóng chuyền Bãi Cát', r: 'C', el: 'sun',   atk: 1300, hp: 1100, factor: 1.05, quote: 'Đập bóng nè!' },
  { id: 'c05', set: 'C', name: 'Pearl',  title: 'Diva Ngọc Trai',     r: 'SR', el: 'water', atk: 2700, hp: 2600, factor: 1.15, quote: 'Mỗi viên ngọc là một lời thì thầm của biển.' },
  { id: 'c06', set: 'C', name: 'Lola',   title: 'Phục vụ Tiki Bar',   r: 'C',  el: 'sun',   atk: 900,  hp: 1400, factor: 1.00, quote: 'Cocktail dừa ướp lạnh đây!' },
  { id: 'c07', set: 'C', name: 'Nadia',  title: 'Thợ lặn Rạn San Hô', r: 'U',  el: 'water', atk: 1700, hp: 1600, factor: 1.05, quote: 'Dưới kia đẹp hơn trên này nhiều.' },
  { id: 'c08', set: 'C', name: 'Hoa',    title: 'Áo Dài Hoàng Hôn',   r: 'R',  el: 'sun',   atk: 2000, hp: 2200, factor: 1.20, quote: 'Gió biển mát quá, đi dạo không?' },
  { id: 'c09', set: 'C', name: 'Tia',    title: 'DJ Tiệc Biển',       r: 'U',  el: 'neon',  atk: 1800, hp: 1300, factor: 1.05, quote: 'Bass drop ngay trên bãi cát!' },
  { id: 'c10', set: 'C', name: 'Yuna',   title: 'Mọt sách Ô Dù',      r: 'C',  el: 'sun',   atk: 800,  hp: 1500, factor: 1.05, quote: 'Chương này đang hay lắm…' },
  { id: 'c11', set: 'C', name: 'Sasha',  title: 'Tay đua Mô Tô Nước', r: 'R',  el: 'water', atk: 2300, hp: 1800, factor: 1.10, quote: 'Ướt hết rồi, thêm vòng nữa!' },
  { id: 'c12', set: 'C', name: 'Amara',  title: 'Yoga Hoàng Hôn',     r: 'U',  el: 'nature',atk: 1400, hp: 1900, factor: 1.05, quote: 'Hít vào… thở ra… ngắm mặt trời.' },
  { id: 'cs1', set: 'C', name: 'Marina', title: 'Summer Queen',       r: 'SEC', el: 'water', atk: 3600, hp: 3000, factor: 1.10, quote: 'Mùa hè này, tôi là nữ hoàng.', full: true },
  { id: 'cs2', set: 'C', name: 'Sakura', title: 'Hanabi Night',       r: 'SEC', el: 'fire',  atk: 3300, hp: 3300, factor: 1.10, quote: 'Pháo hoa đẹp, nhưng bạn nhìn tôi kìa.', full: true },
  { id: 'ic1', set: 'C', kind: 'item', name: 'Ván Lướt Nhiệt Đới', title: 'Trang bị', r: 'U', el: 'water', atk: 300, hp: 300, factor: 1.0, quote: 'Hệ Thủy được tấn công trước.' },
  { id: 'ic2', set: 'C', kind: 'item', name: 'Súng Nước Neon', title: 'Vũ khí · Đồ chơi', r: 'C', el: 'water', atk: 350, hp: 0, factor: 1.0, quote: 'Làm ướt kẻ địch, giảm 100 ATK.' },
  { id: 'ic3', set: 'C', kind: 'item', name: 'Cocktail Hoàng Hôn', title: 'Vật phẩm · Đồ uống', r: 'C', el: 'sun', atk: 0, hp: 400, factor: 1.0, quote: 'Hồi 400 HP.' },
  { id: 'ic4', set: 'C', kind: 'item', name: 'Rương Ngọc Trai', title: 'Cổ vật', r: 'R', el: 'water', atk: 200, hp: 600, factor: 1.1, quote: 'Mở ra nhận thêm 50 xu (trong truyện).' },
  { id: 'ic5', set: 'C', kind: 'item', name: 'Bikini Hoa Dâm Bụt', title: 'Trang phục', r: 'U', el: 'sun', atk: 200, hp: 300, factor: 1.05, quote: 'Sức hút +100.' },
  { id: 'ic6', set: 'C', kind: 'item', name: 'Kính Lặn', title: 'Trang bị', r: 'C', el: 'water', atk: 100, hp: 300, factor: 1.0, quote: 'Nhìn thấu lá úp của đối thủ.' },
  { id: 'ic7', set: 'C', kind: 'item', name: 'Mũ Cói Mùa Hè', title: 'Phụ kiện', r: 'C', el: 'sun', atk: 100, hp: 250, factor: 1.0, quote: 'Miễn nhiễm nắng gắt.' },
  { id: 'ic8', set: 'C', kind: 'item', name: 'Túi Đi Biển', title: 'Vật phẩm', r: 'C', el: 'sun', atk: 0, hp: 350, factor: 1.0, quote: 'Mang thêm 1 vật phẩm.' },
  { id: 'sc1', set: 'C', kind: 'scene', name: 'Bến Gỗ Ngọc Bích', title: 'Bối cảnh', r: 'U', el: 'water', atk: 0, hp: 0, factor: 1.0, quote: 'Hệ Thủy +200 HP.' },
  { id: 'sc2', set: 'C', kind: 'scene', name: 'Đêm Hội Đèn Lồng', title: 'Bối cảnh', r: 'R', el: 'fire', atk: 0, hp: 0, factor: 1.05, quote: 'Mọi nhân vật +150 ATK.' },
  { id: 'sc3', set: 'C', kind: 'scene', name: 'Rạn San Hô', title: 'Bối cảnh', r: 'U', el: 'water', atk: 0, hp: 0, factor: 1.0, quote: 'Thợ lặn được rút thêm 1 lá.' },
  { id: 'sc4', set: 'C', kind: 'scene', name: 'Làng Chài Hoàng Hôn', title: 'Bối cảnh', r: 'C', el: 'sun', atk: 0, hp: 0, factor: 1.0, quote: 'Hồi 100 HP mỗi lượt.' },

  // ---- Collection D: Linh Thú ----
  { id: 'd01', set: 'D', name: 'Lò Con', title: 'Giai đoạn 1', stage: 1, r: 'C', el: 'fire', atk: 900, hp: 1100, factor: 1.05, quote: 'Gấu than nhỏ, bụng là lò lửa ấm.' },
  { id: 'd02', set: 'D', name: 'Lò Rèn', title: 'Giai đoạn 2 · tiến hoá từ Lò Con', stage: 2, r: 'U', el: 'fire', atk: 1600, hp: 1500, factor: 1.0, quote: 'Thợ rèn của rừng, búa nện ra tia lửa.' },
  { id: 'd03', set: 'D', name: 'Hỏa Sơn Vương', title: 'Giai đoạn 3 · tiến hoá từ Lò Rèn', stage: 3, r: 'SR', el: 'fire', atk: 3000, hp: 2500, factor: 1.15, quote: 'Mang cả miệng núi lửa trên lưng.' },
  { id: 'd04', set: 'D', name: 'Sứa Bông', title: 'Giai đoạn 1', stage: 1, r: 'C', el: 'water', atk: 900, hp: 1100, factor: 1.05, quote: 'Bồng bềnh như cục bông dưới nước.' },
  { id: 'd05', set: 'D', name: 'Sứa Hoa Đăng', title: 'Giai đoạn 2 · tiến hoá từ Sứa Bông', stage: 2, r: 'U', el: 'water', atk: 1600, hp: 1500, factor: 1.0, quote: 'Thân là chiếc đèn hoa đăng phát sáng.' },
  { id: 'd06', set: 'D', name: 'Long Cung Sứa Mẫu', title: 'Giai đoạn 3 · tiến hoá từ Sứa Hoa Đăng', stage: 3, r: 'R', el: 'water', atk: 2700, hp: 2500, factor: 1.15, quote: 'Nữ hoàng cung điện san hô dưới đáy biển.' },
  { id: 'd07', set: 'D', name: 'Ấm Con', title: 'Giai đoạn 1', stage: 1, r: 'C', el: 'nature', atk: 900, hp: 1100, factor: 1.05, quote: 'Mai là chiếc ấm nhỏ, nắp mọc lá chè.' },
  { id: 'd08', set: 'D', name: 'Ấm Trà', title: 'Giai đoạn 2 · tiến hoá từ Ấm Con', stage: 2, r: 'U', el: 'nature', atk: 1600, hp: 1500, factor: 1.0, quote: 'Lá chè và hoa phủ kín mai ấm.' },
  { id: 'd09', set: 'D', name: 'Trà Sơn Cổ Thụ', title: 'Giai đoạn 3 · tiến hoá từ Ấm Trà', stage: 3, r: 'R', el: 'nature', atk: 2700, hp: 2500, factor: 1.15, quote: 'Cõng cả đồi chè và thác nước trên lưng.' },
  { id: 'd10', set: 'D', name: 'Ấu Trùng Sét', title: 'Giai đoạn 1', stage: 1, r: 'C', el: 'storm', atk: 900, hp: 1100, factor: 1.05, quote: 'Đuôi lóe tia điện mỗi khi vui.' },
  { id: 'd11', set: 'D', name: 'Chuồn Chuồn Lôi', title: 'Giai đoạn 2 · tiến hoá từ Ấu Trùng Sét', stage: 2, r: 'U', el: 'storm', atk: 1600, hp: 1500, factor: 1.0, quote: 'Đôi cánh kính vằn tia chớp.' },
  { id: 'd12', set: 'D', name: 'Lôi Điệp Vương', title: 'Giai đoạn 3 · tiến hoá từ Chuồn Chuồn Lôi', stage: 3, r: 'R', el: 'storm', atk: 2700, hp: 2500, factor: 1.15, quote: 'Vỗ cánh là gọi về cả cơn giông.' },
  { id: 'd13', set: 'D', name: 'Cú Bông', title: 'Giai đoạn 1', stage: 1, r: 'C', el: 'ice', atk: 900, hp: 1100, factor: 1.05, quote: 'Cục tuyết tròn biết chớp mắt.' },
  { id: 'd14', set: 'D', name: 'Cú Sương', title: 'Giai đoạn 2 · tiến hoá từ Cú Bông', stage: 2, r: 'U', el: 'ice', atk: 1600, hp: 1500, factor: 1.0, quote: 'Lông vũ kết từ tinh thể sương giá.' },
  { id: 'd15', set: 'D', name: 'Đại Cú Băng Giá', title: 'Giai đoạn 3 · tiến hoá từ Cú Sương', stage: 3, r: 'SR', el: 'ice', atk: 3000, hp: 2500, factor: 1.15, quote: 'Đôi cánh băng hà dưới vầng cực quang.' },
  { id: 'd16', set: 'D', name: 'Mèo Lồng', title: 'Giai đoạn 1', stage: 1, r: 'C', el: 'shadow', atk: 900, hp: 1100, factor: 1.05, quote: 'Mèo đen nhỏ xách đèn lồng trên đuôi.' },
  { id: 'd17', set: 'D', name: 'Miêu Đăng', title: 'Giai đoạn 2 · tiến hoá từ Mèo Lồng', stage: 2, r: 'U', el: 'shadow', atk: 1600, hp: 1500, factor: 1.0, quote: 'Ba chiếc đèn lồng xoay quanh thân.' },
  { id: 'd18', set: 'D', name: 'Dạ Miêu Quỷ Vương', title: 'Giai đoạn 3 · tiến hoá từ Miêu Đăng', stage: 3, r: 'SR', el: 'shadow', atk: 3000, hp: 2500, factor: 1.15, quote: 'Vua mèo đêm với chín đèn lồng ma.' },
  { id: 'd19', set: 'D', name: 'Tê Giác Thạch Anh', title: 'Linh thú', r: 'U', el: 'light', atk: 2000, hp: 2400, factor: 1.05, quote: 'Sừng pha lê sáng lên khi gặp kẻ xấu.' },
  { id: 'd20', set: 'D', name: 'Hươu Mây', title: 'Linh thú', r: 'R', el: 'light', atk: 2200, hp: 2200, factor: 1.05, quote: 'Sừng là mây trôi, bước đi để lại cầu vồng.' },
  { id: 'd21', set: 'D', name: 'Rái Cá Sen', title: 'Linh thú', r: 'C', el: 'water', atk: 1100, hp: 1200, factor: 1.05, quote: 'Đội lá sen làm mũ, đuôi là dòng suối.' },
  { id: 'd22', set: 'D', name: 'Cáo Lá Tre', title: 'Linh thú', r: 'U', el: 'nature', atk: 1800, hp: 1400, factor: 1.05, quote: 'Đuôi như ngọn bút, vẽ mực khắp rừng tre.' },
  { id: 'ds1', set: 'D', name: 'Phượng Hoàng', title: 'Hừng Đông · Huyền thoại', r: 'SEC', el: 'fire', atk: 3800, hp: 3200, factor: 1.1, quote: 'Mỗi bình minh là một lần tái sinh.', full: true },
  { id: 'id1', set: 'D', kind: 'item', name: 'Bùa Than Hồng', title: 'Vật phẩm thuần thú', r: 'U', el: 'fire', atk: 400, hp: 200, factor: 1.0, quote: 'Linh thú Lửa +300 ATK.' },
  { id: 'id2', set: 'D', kind: 'item', name: 'Vỏ Ngọc Trai', title: 'Vật phẩm thuần thú', r: 'U', el: 'water', atk: 100, hp: 500, factor: 1.0, quote: 'Linh thú Nước hồi 300 HP.' },
  { id: 'id3', set: 'D', kind: 'item', name: 'Quả Mọng Sao', title: 'Vật phẩm thuần thú', r: 'C', el: 'nature', atk: 0, hp: 400, factor: 1.0, quote: 'Cho linh thú ăn: +400 HP.' },
  { id: 'id4', set: 'D', kind: 'item', name: 'Chuông Sấm', title: 'Vật phẩm thuần thú', r: 'U', el: 'storm', atk: 350, hp: 150, factor: 1.0, quote: 'Đánh thức linh thú Sấm, tấn công trước.' },
  { id: 'id5', set: 'D', kind: 'item', name: 'Đá Tuyết Tinh', title: 'Vật phẩm thuần thú', r: 'R', el: 'ice', atk: 300, hp: 400, factor: 1.0, quote: 'Tiến hoá ngay một linh thú Băng.' },
  { id: 'id6', set: 'D', kind: 'item', name: 'Lồng Đèn Gọi Hồn', title: 'Vật phẩm thuần thú', r: 'R', el: 'shadow', atk: 450, hp: 250, factor: 1.0, quote: 'Gọi về một linh thú đã bị hạ.' },
  { id: 'sd1', set: 'D', kind: 'scene', name: 'Đền Rừng Cổ', title: 'Bối cảnh', r: 'U', el: 'nature', atk: 0, hp: 0, factor: 1.0, quote: 'Linh thú Cỏ +200 HP mỗi lượt.' },
  { id: 'sd2', set: 'D', kind: 'scene', name: 'Lò Rèn Núi Lửa', title: 'Bối cảnh', r: 'U', el: 'fire', atk: 0, hp: 0, factor: 1.0, quote: 'Linh thú Lửa +300 ATK.' },
  { id: 'sd3', set: 'D', kind: 'scene', name: 'Hồ Hoa Đăng', title: 'Bối cảnh', r: 'R', el: 'water', atk: 0, hp: 0, factor: 1.0, quote: 'Mọi linh thú hồi 200 HP.' },
  { id: 'sd4', set: 'D', kind: 'scene', name: 'Cao Nguyên Sấm', title: 'Bối cảnh', r: 'C', el: 'storm', atk: 0, hp: 0, factor: 1.0, quote: 'Linh thú Sấm tấn công 2 lần.' },
];
const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

const COLLECTIONS = {
  A: { id: 'A', name: 'Học Viện Tinh Tú', sub: 'Fantasy Academy', accent: '#b48cff', accent2: '#ffcf6a', bg: 'linear-gradient(135deg,#1b1240,#3a1d6e 55%,#120a2a)' },
  B: { id: 'B', name: 'Neon Ronin',       sub: 'Cyber City',      accent: '#ff3fbf', accent2: '#40f0ff', bg: 'linear-gradient(135deg,#0a0f24,#26104a 55%,#06121c)' },
  C: { id: 'C', name: 'Lễ Hội Biển',      sub: 'Summer Festival', accent: '#18a7b5', accent2: '#ff9a3c', bg: 'linear-gradient(135deg,#0b3a4a,#13788a 55%,#062633)' },
  D: { id: 'D', name: 'Linh Thú',          sub: 'Spirit Beasts',  accent: '#4c9a4a', accent2: '#f0b840', bg: 'linear-gradient(135deg,#132a16,#2f6b2c 55%,#0e1f10)' },
};

// Mỗi loại pack có cách xếp thẻ cố định (slots theo thứ tự trong pack).
// 'C','U' = độ hiếm cố định; 'RARE' = ô hiếm (R/SR/SEC theo tỉ lệ rareOdds); 'HOLO' = SR trở lên.
const PACKS = {
  A_basic: {
    id: 'A_basic', set: 'A', name: 'Booster Tinh Tú', price: 60, cover: 'a01',
    slots: ['C', 'C', 'C', 'U', 'U', 'RARE'],
    layoutText: '6 thẻ · thẻ hiếm nằm CUỐI',
    rareOdds: { R: 0.85, SR: 0.12, SEC: 0.03 },
    style: 'violet',
  },
  A_gold: {
    id: 'A_gold', set: 'A', name: 'Booster Hoàng Kim', price: 120, cover: 'a02',
    slots: ['C', 'U', 'RARE', 'U', 'C'],
    layoutText: '5 thẻ · thẻ hiếm nằm GIỮA (lá 3)',
    rareOdds: { R: 0.62, SR: 0.30, SEC: 0.08 },
    style: 'gold',
  },
  B_basic: {
    id: 'B_basic', set: 'B', name: 'Booster Neon', price: 60, cover: 'b01',
    slots: ['C', 'C', 'U', 'C', 'U', 'RARE'],
    layoutText: '6 thẻ · thẻ hiếm nằm CUỐI',
    rareOdds: { R: 0.85, SR: 0.12, SEC: 0.03 },
    style: 'neon',
  },
  B_over: {
    id: 'B_over', set: 'B', name: 'Booster Overdrive', price: 140, cover: 'b02',
    slots: ['U', 'HOLO', 'C', 'U'],
    layoutText: '4 thẻ · chắc chắn SR+ ở lá 2',
    rareOdds: { SR: 0.86, SEC: 0.14 },
    style: 'cyan',
  },
};

PACKS.C_basic = {
  id: 'C_basic', set: 'C', name: 'Booster Biển Hè', price: 70, cover: 'c01',
  slots: ['C', 'C', 'U', 'C', 'U', 'RARE'],
  layoutText: '6 thẻ · thẻ hiếm nằm CUỐI',
  rareOdds: { R: 0.84, SR: 0.13, SEC: 0.03 },
  style: 'summer',
};
PACKS.C_sunset = {
  id: 'C_sunset', set: 'C', name: 'Booster Hoàng Hôn', price: 130, cover: 'c08',
  slots: ['U', 'C', 'RARE', 'C', 'U'],
  layoutText: '5 thẻ · thẻ hiếm nằm GIỮA (lá 3)',
  rareOdds: { R: 0.6, SR: 0.3, SEC: 0.1 },
  style: 'sunset',
};

PACKS.D_basic = {
  id: 'D_basic', set: 'D', name: 'Booster Linh Thú', price: 65, cover: 'd03',
  slots: ['C', 'C', 'U', 'C', 'U', 'RARE'],
  layoutText: '6 thẻ · thẻ hiếm nằm CUỐI',
  rareOdds: { R: 0.84, SR: 0.13, SEC: 0.03 },
  style: 'forest',
};
PACKS.D_legend = {
  id: 'D_legend', set: 'D', name: 'Booster Huyền Thoại', price: 150, cover: 'd18',
  slots: ['C', 'HOLO', 'U', 'C'],
  layoutText: '4 thẻ · chắc chắn SR+ ở lá 2',
  rareOdds: { SR: 0.85, SEC: 0.15 },
  style: 'gold',
};

const BOXES = {
  A_box: { id: 'A_box', set: 'A', name: 'Hộp Tinh Tú', pack: 'A_basic', count: 12, price: 600, guaranteeSR: 1, text: '12 Booster Tinh Tú · đảm bảo ≥1 SR' },
  D_box: { id: 'D_box', set: 'D', name: 'Hộp Linh Thú', pack: 'D_basic', count: 10, price: 560, guaranteeSR: 1, text: '10 Booster Linh Thú · đảm bảo ≥1 SR' },
  C_box: { id: 'C_box', set: 'C', name: 'Hộp Biển Hè', pack: 'C_basic', count: 10, price: 600, guaranteeSR: 1, text: '10 Booster Biển Hè · đảm bảo ≥1 SR' },
  B_box: { id: 'B_box', set: 'B', name: 'Hộp Neon',    pack: 'B_basic', count: 10, price: 520, guaranteeSR: 1, text: '10 Booster Neon · đảm bảo ≥1 SR' },
};

const NPC_NAMES = [
  'Minh Trí', 'Thu Hà', 'Quốc Bảo', 'Gia Hân', 'Đức Anh', 'Lan Chi', 'Hoàng Long', 'Bảo Ngọc',
  'Tuấn Kiệt', 'Khánh Vy', 'Phúc An', 'Mai Linh', 'Nhật Nam', 'Thảo My', 'Văn Toàn', 'Hải Yến',
  'xXDragonXx', 'CardKing99', 'WaifuHunter', 'HoloCollector', 'PackRipper', 'ShinyQueen', 'TCG_Dad', 'MintOnly',
];
const NPC_TYPES = {
  collector: { label: 'Nhà sưu tầm', buyMul: [0.95, 1.30], likesRare: 1.3 },
  bargain:   { label: 'Săn hàng rẻ', buyMul: [0.55, 0.85], likesRare: 0.9 },
  casual:    { label: 'Người chơi',  buyMul: [0.75, 1.05], likesRare: 1.0 },
  flipper:   { label: 'Con buôn',    buyMul: [0.65, 0.95], likesRare: 1.1 },
  fan:       { label: 'Fan cứng',    buyMul: [0.9, 1.45],  likesRare: 1.0 },
};

const START_MONEY = 300;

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
  { id: 'bs1', set: 'B', name: 'Akane',  title: 'Blood Moon',           r: 'SEC', el: 'blade', atk: 3800, hp: 2700, factor: 1.10, quote: 'Trăng máu đã lên.', full: true },
  { id: 'bs2', set: 'B', name: 'Yuki',   title: 'Sakura Hologram',      r: 'SEC', el: 'neon',  atk: 3300, hp: 3100, factor: 1.00, quote: 'Hoa anh đào không bao giờ tàn.', full: true },
];
const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

const COLLECTIONS = {
  A: { id: 'A', name: 'Học Viện Tinh Tú', sub: 'Fantasy Academy', accent: '#b48cff', accent2: '#ffcf6a', bg: 'linear-gradient(135deg,#1b1240,#3a1d6e 55%,#120a2a)' },
  B: { id: 'B', name: 'Neon Ronin',       sub: 'Cyber City',      accent: '#ff3fbf', accent2: '#40f0ff', bg: 'linear-gradient(135deg,#0a0f24,#26104a 55%,#06121c)' },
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

const BOXES = {
  A_box: { id: 'A_box', set: 'A', name: 'Hộp Tinh Tú', pack: 'A_basic', count: 12, price: 600, guaranteeSR: 1, text: '12 Booster Tinh Tú · đảm bảo ≥1 SR' },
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

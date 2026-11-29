// ===== Livestream mở pack =====
// Phòng live có bối cảnh tự chọn, khay đựng pack, người xem NPC bình luận theo diễn biến,
// tặng quà (ra xu), nhờ mở hộ pack, trả giá thẻ vừa ra, cược, thách xé kiểu khác.
'use strict';

const LIVE_SCENES = [
  { id: 'desk',  name: 'Bàn học',          desc: 'Đèn bàn vàng, mặt gỗ ấm',     props: ['🪴', '☕', '📚'] },
  { id: 'rgb',   name: 'Góc gaming',       desc: 'Đèn LED bảy màu, lót chuột to', props: ['🎧', '🕹️', '🥤'] },
  { id: 'shop',  name: 'Quầy tiệm thẻ',    desc: 'Tủ kính, kệ hộp chất đầy',     props: ['🔔', '🧾', '🪙'] },
  { id: 'beach', name: 'Bãi biển',         desc: 'Hoàng hôn, gió thổi bay pack', props: ['🥥', '🐚', '🕶️'] },
  { id: 'cafe',  name: 'Quán cà phê',      desc: 'Tường gạch, nhạc lofi',        props: ['☕', '🥐', '🌿'] },
  { id: 'night', name: 'Sân thượng đêm',   desc: 'Thành phố lên đèn, mì gói',    props: ['🌙', '🍜', '💡'] },
];
const LIVE_TITLES = [
  'Xé pack tới khi ra SEC hoặc tới khi hết tiền',
  'Tay đen cần người xin vía gấp',
  'Hôm nay không ra SR thì mai đi làm',
  'ASMR xé pack lúc nửa đêm, nói nhỏ thôi',
  'Đập hộp nhân phẩm, ai hên chia vía',
  'Mở pack chill, ai muốn nhờ mở hộ cứ comment',
  'Live mở pack, tiện bán luôn cái bàn',
  'Thử thách: ra lá C nào là ăn một muỗng ớt',
];
const LIVE_GIFTS = [
  { e: '❤️', n: 'Trái tim', v: 2 },
  { e: '🌹', n: 'Hoa hồng', v: 5 },
  { e: '🍦', n: 'Kem ốc quế', v: 20 },
  { e: '🧋', n: 'Trà sữa full topping', v: 50 },
  { e: '💎', n: 'Kim cương', v: 150 },
  { e: '🚀', n: 'Tên lửa', v: 500 },
];
const LIVE_NAMES = [
  'bé_na_2k9', 'chú_ba_bánh_mì', 'SEC_or_bust', 'tayden_official', 'ông_nội_tcg', 'ngủ_đi_con', 'hóng_drama',
  'lowkey_đại_gia', 'mèo_cam_béo', 'anh_shipper', 'cô_giáo_thảo', 'trùm_cuối', 'xin_vía_247', 'pack_cuối_tháng',
  'người_qua_đường', 'nghiện_xé', 'vợ_bắt_ngủ', 'thánh_soi', 'kèo_thơm', 'đi_ngang_thôi', 'út_bột', 'tèo_em',
];
// kiểu người xem: quyết định giọng bình luận và mức hào phóng
const LIVE_KINDS = ['fan', 'fan', 'fan', 'casual', 'casual', 'casual', 'hater', 'troll', 'troll', 'rich', 'buyer', 'buyer', 'newbie'];

// {n} tên thẻ vừa lật, {p} tên pack, {c} khách nhờ mở hộ
const LV = {
  idle: ['ad ơi mở đi chờ mỏi cổ', 'xin vía từ Cà Mau 🙏', 'hôm nay xé pack nào đây ad', 'ad ăn cơm chưa', 'vào xem ad tay đen tiếp nè',
    'nay có SEC không ad', 'live gì mà chưa xé gì hết vậy', 'mới vào, ai tóm tắt giùm', 'lấy pack Neon đi ad, nghe đồn đang ra SR',
    'cái khay nhìn sang ghê', 'bàn đẹp vậy ad, mua ở đâu', 'khoan mở, để em đi lấy bắp rang', 'mẹ em kêu đi ngủ mà em ở lại vì ad',
    'follow rồi đó, giờ xé đi', 'chọn pack bên trái đi ad, linh cảm', 'ad đếm pack đi cho tụi em ghen tị', 'ủa live mở pack hay live ngồi im'],
  choose: ['pack {p} hả, chọn hay đó', 'cái này em mở 10 pack ra 10 lá C', 'xin vía trước khi xé 🙏🙏', 'lắc lắc pack đi ad, lắc ra SR',
    'cân thử coi nặng không, pack nặng là có SR', 'nhìn pack này thấy mùi SEC', 'em đoán: C C U C U R', 'xé chậm thôi tim em yếu',
    'lật mặt sau xé cho may ad', 'xé từ góc đi cho nghệ', 'ad rửa tay chưa, rửa tay mới đỏ', 'pack này đẹp, xé tiếc ghê',
    'ai cược SR không, em cược C', 'thổi vào pack 3 cái đi ad', 'ad niệm chú đi'],
  client: ['pack của {c} nè mọi người, căng', '{c} ơi chuẩn bị tinh thần', 'nếu ra C thì lỗi của {c} nha, không phải ad',
    '{c} đang run tay kìa', 'ad xé cho {c} mà em hồi hộp hơn', 'xin vía cho {c} 🙏'],
  tear: ['nghe tiếng xé đã tai quá', 'ASMR đỉnh', 'chậm thôi chậm thôiii', 'tim đập mạnh rồi', '3… 2… 1…', 'ra đi ra điiii',
    'xé như xé phong bì lương', 'SEC SEC SEC', 'cầu trời cầu phật', 'nín thở', 'đừng ra C đừng ra C'],
  low: ['C. thôi xong', 'tạch', 'lá này em có 7 lá rồi', 'thùng rác xin chào', 'C mà cứ tưởng SR', 'ổn, còn lá sau',
    'lá {n} để lót ly được đó ad', 'giá trị cảm xúc thôi', 'ra {n} hoài vậy trời', 'bình tĩnh, chân ái ở lá cuối', 'đời không như là mơ',
    'em đoán đúng rồi, C', 'lá này bán 5 xu em lấy', '{n} lại là {n}', 'thôi lá sau', 'nhìn cũng… dễ thương', 'kèo này thơm… cho nhà phát hành'],
  R: ['ồ R kìa', 'cũng được đó ad', '{n} đẹp nha', 'ấm lên rồi đó', 'R thôi mà la gì', 'khởi động thôi', 'ra màu rồi mọi người ơi', 'có hy vọng'],
  SR: ['ỐI GIỜI ƠI SR', 'TAY ĐỎ', '{n} SR nè trời ơi', 'ad cho em xin', 'ăn mừng đi ad', 'em chuyển khoản liền', 'clip lại clip lại',
    'đổi tên kênh thành Tay Vàng đi', 'vía em đó nha, chia em nửa', 'em đứng dậy luôn rồi', 'cái gì lấp lánh vậy', 'đẹp xỉuuu'],
  SEC: ['SECCCCCCCC', 'CÁI GÌ VẬY', 'AAAAAAAAA', '{n} SEC!!! em run tay', 'khoan, replay', 'pack này bị search rồi đúng không 🤨',
    'ad nạp lần đầu à', 'mai em mua pack y chang', 'tối nay ad ngủ được không', 'kênh lên xu hướng rồi', 'em vừa đánh thức cả nhà',
    'chụp màn hình gửi group', 'NHÂN PHẨM'],
  god: ['GOD PACK??????', 'KHÔNG THỂ NÀO', 'em đứng dậy vỗ tay rồi', 'ad chắc chắn là nhân vật chính', '1/250 đó mọi người ơi',
    'fake 100%… à không thật kìa', 'ad mua vé số liền đi', 'lịch sử được viết lại', 'tối nay ad bao cả live ăn'],
  cut: ['KHÔNG, ad cắt trúng thẻ rồi 😭', 'cây kéo phản bội', 'ad tự huỷ hả', 'cắt luôn SR, mãi đỉnh', 'em quỳ', 'lần sau xé tay thôi ad',
    'tác phẩm nghệ thuật đương đại', 'giờ có 12 nửa lá thẻ', 'đỉnh cao của sự liều', 'clip này viral chắc luôn'],
  good: ['pack này lời to', 'GG ad', 'mở tiếp đi đang đỏ', 'xin vía lần 2', 'ad hôm nay hên quá', 'em follow vì pack này', 'mở tiếp mở tiếp'],
  bad: ['lỗ sấp mặt', 'tổng kết: C', 'mở tiếp gỡ đi ad', 'tiền mất tật mang', 'thôi đi ngủ ad ơi', 'không sao, mai lại nghèo tiếp',
    'pack này chỉ có cái vỏ đẹp', 'ad ổn không', 'gỡ đi gỡ điii'],
  hater: ['fake, edit', 'ad sửa F12 phải không', 'chán, out', 'pack này em mở ra SEC liền, ad gà', 'nói nhiều quá, xé đi', 'live này xem buồn ngủ',
    'tay đen thì nghỉ đi ad', 'ai còn xem không, tưởng mình em'],
  troll: ['ad có người yêu chưa', 'ai ăn bánh tráng trộn không', 'đang xem trong giờ học 🤫', '1 like = 1 lá SR', 'sau lưng ad có ma 👻',
    'test mic test mic', 'nhầm live, tưởng live bán cá', 'mọi người cho em hỏi đường ra chợ', 'em là ai đây là đâu', 'ad ơi bàn bị nghiêng',
    'cho em 1 lá C làm kỷ niệm', 'đói quá ad ơi'],
  join: ['vừa vào nè', 'chào mọi người', 'hello ad', 'ủa live rồi hả', 'đến muộn, có gì chưa', 'em từ group TCG qua'],
};
const LV_REPLY = [
  [/ch[aà]o|hello|\bhi\b|xin ch/i, ['chào ad 👋', 'hellooo', 'chào ad, xé đi', 'chào cả nhà']],
  [/c[aả]m [oơ]n|thank|tks|thanks/i, ['ad dễ thương ghê', 'ok ad', 'có gì đâu ad']],
  [/t[aặ]ng|qu[aà]|gift|donate/i, ['em nghèo, tặng tim thôi ❤️', 'tặng nè ad', 'để cuối tháng em tặng']],
  [/tay [dđ]en|xui|đen/i, ['đồng ý', 'xin vía người khác đi ad', 'tay đen nhưng lòng trắng', 'không sao đâu ad']],
  [/tay [dđ][oỏ]|h[eê]n|may/i, ['tự tin ghê', 'để xem', 'nói trước bước không qua đó ad']],
  [/follow|theo d[oõ]i|sub/i, ['follow rồi nè', 'bấm rồi ad', 'follow 2 lần được không']],
  [/mua|b[aá]n|gi[aá]/i, ['bán em đi', 'giá bao nhiêu ad', 'để em xem ví', 'ad bán rẻ em lấy']],
  [/sec|sr|hi[eế]m/i, ['SEC SEC SEC', 'chắc chắn có', 'mơ đi ad 😆', 'em tin ad']],
  [/ng[uủ]|m[eệ]t|bu[oồ]n/i, ['ngủ sớm đi ad', 'mở nốt pack này rồi ngủ', 'em cũng mệt']],
  [/\?\s*$/, ['không biết luôn', 'hỏi khó vậy', 'câu này để chị Google', 'em cũng muốn hỏi y chang', 'tuỳ ad']],
];
const LV_GENERIC = ['ad nói đúng', 'ủa vậy hả', 'haha', '+1', 'nghe hợp lý', 'ok ad', 'cái gì cũng được, xé đi', 'chuẩn', '😂😂', 'ad vui tính ghê'];

const Live = {
  on: false,

  data() {
    if (!State.live) State.live = { followers: 0, streams: 0, best: 0, earned: 0, scene: 'desk', title: '' };
    return State.live;
  },

  // phòng có chiều sâu: tường phía sau (hơi mờ), mặt bàn phối cảnh, đồ vật có bóng đổ, ánh sáng viền tối
  roomHTML(s, mini) {
    return `<div class="lv-room sc-${s.id}${mini ? ' mini' : ''}">
      <div class="lv-wall"></div>
      <div class="lv-deck"><div class="lv-table"></div></div>
      <div class="lv-props">${s.props.map((p, i) => `<span class="pr pr${i}"><i>${p}</i></span>`).join('')}</div>
      <div class="lv-light"></div></div>`;
  },

  // ---------------- màn chuẩn bị ----------------
  renderSetup(v) {
    const d = this.data();
    const n = State.packs.filter(p => !p.client).length;
    v.innerHTML = `<h2>Livestream mở pack</h2>
      <p class="sub">Phát trực tiếp cảnh xé pack. Người xem bình luận theo từng lá, tặng quà (ra xu), nhờ bạn mở hộ pack của họ, trả giá thẻ vừa ra, rủ cược và thách bạn xé kiểu khác.</p>
      <div class="lv-stat">
        <span><b>${fmt(d.followers)}</b> người theo dõi</span><span><b>${d.streams}</b> buổi live</span>
        <span><b>${fmt(d.best)}</b> người xem cao nhất</span><span><b>${fmt(d.earned)}</b> xu kiếm từ live</span>
      </div>
      <h3 class="lv-h">Chọn bối cảnh</h3>
      <div class="lv-scenes"></div>
      <h3 class="lv-h">Tiêu đề buổi live</h3>
      <div class="lv-title-row"><input id="lv-title" maxlength="80" placeholder="Tiêu đề…"><button class="btn" id="lv-dice" title="Gợi ý tiêu đề khác">Gợi ý</button></div>
      <p class="lv-note">${n ? `Khay sẽ bày sẵn <b>${n}</b> pack của bạn. Trong lúc live vẫn mua thêm được.` : 'Bạn chưa có pack nào. Cứ lên live rồi mua ngay trên khay, người xem sẽ bàn tán.'}</p>
      <button class="btn gold lv-go" id="lv-go"><span class="dot"></span>Bắt đầu live</button>`;
    const box = $('.lv-scenes', v);
    LIVE_SCENES.forEach(s => {
      const b = document.createElement('button');
      b.className = `lv-scene${d.scene === s.id ? ' on' : ''}`;
      b.innerHTML = `${this.roomHTML(s, true)}<b>${esc(s.name)}</b><small>${esc(s.desc)}</small>`;
      b.onclick = () => { d.scene = s.id; save(); $$('.lv-scene', box).forEach(x => x.classList.toggle('on', x === b)); };
      box.appendChild(b);
    });
    const ti = $('#lv-title', v);
    ti.value = d.title || pick(LIVE_TITLES);
    $('#lv-dice', v).onclick = () => { let t; do t = pick(LIVE_TITLES); while (t === ti.value); ti.value = t; };
    $('#lv-go', v).onclick = () => { d.title = ti.value.trim().slice(0, 80) || pick(LIVE_TITLES); save(); this.start(); };
  },

  // ---------------- vào live ----------------
  start() {
    const d = this.data();
    this.scene = LIVE_SCENES.find(s => s.id === d.scene) || LIVE_SCENES[0];
    Object.assign(this, {
      on: true, t0: Date.now(), hype: 8, viewers: 0, vTarget: 3, peak: 0, gifts: 0, sold: 0, fees: 0, betWin: 0, newFollow: 0,
      mood: 'idle', moodUntil: 0, chatAcc: 0, queue: [], offers: new Map(), clients: [], lastCard: null,
      pack: null, bet: null, dare: null, opens: 0, boxCount: 0, shipCount: 0, lastOffer: Date.now(), lastGiftAt: 0, best: null,
    });
    this.pool = this.makeViewers();
    const st = document.createElement('div');
    st.id = 'live-stage';
    st.innerHTML = `
      ${this.roomHTML(this.scene)}
      <div class="lv-top">
        <span class="lv-badge">LIVE</span>
        <span class="lv-view" title="Người đang xem">${ICONS.eye}<b>0</b></span>
        <span class="lv-time">00:00</span>
        <div class="lv-ttl"><b>${esc(d.title)}</b><small><span class="lv-fol">${fmt(d.followers)}</span> người theo dõi</small></div>
        <span class="lv-money"><span class="coin"></span><b>${fmt(State.money)}</b></span>
        <button class="btn sm lv-end" id="lv-end">Kết thúc</button>
      </div>
      <div class="lv-hype" title="Độ nóng của buổi live"><i></i></div>
      <div class="lv-main">
        <div class="lv-center" id="lv-center"><b>Chọn một pack trong khay để mở trên live</b><small>Người xem đang chờ…</small></div>
        <div class="lv-gifts"></div>
        <div class="lv-hearts"></div>
        <div class="lv-chat"><div class="lv-pin">📌 ${esc(d.title)}</div><div class="lv-msgs"></div></div>
      </div>
      <div class="lv-tray"><div class="lv-trayrow">
        <div class="lv-binbox" title="Thẻ bạn mở được trong buổi live"><div class="bx"><i class="bx-back"></i><i class="bx-cards"></i><i class="bx-front">THẺ</i></div><span class="lv-sn">Hộp thẻ</span><b class="lv-cnt">0</b></div>
        <div class="lv-tray-in"></div>
        <div class="lv-shipbox" title="Thẻ mở hộ sẽ gửi qua đây"><div class="bx"><i class="env"></i></div><span class="lv-sn">Gửi khách</span><b class="lv-cnt">0</b></div>
      </div></div>
      <form class="lv-input" autocomplete="off"><input maxlength="120" placeholder="Nói gì đó với người xem…"><button aria-label="Gửi">${ICONS.send}</button></form>`;
    document.body.appendChild(st);
    document.body.classList.add('living');
    this.st = st;
    this.msgs = $('.lv-msgs', st);
    this.chatEl = $('.lv-chat', st);
    this.giftEl = $('.lv-gifts', st);
    this.heartEl = $('.lv-hearts', st);
    $('#lv-end', st).onclick = () => this.end();
    $('.lv-input', st).addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('input', e.currentTarget), text = inp.value.trim();
      if (!text) return;
      inp.value = '';
      this.say({ me: true, name: 'Bạn' }, text);
      this.respond(text);
    });
    this.chatEl.addEventListener('click', e => {
      const b = e.target.closest('[data-offer]'); if (!b) return;
      this.answer(b.dataset.offer, b.dataset.ok === '1');
    });
    this.renderTray();
    this.sys(`Bạn đã bắt đầu phát trực tiếp · ${this.scene.name}`);
    setTimeout(() => this.burst('join', 3, 500), 700);
    this.lastTick = performance.now();
    this.timer = setInterval(() => this.tick(), 250);
    Sound.coin();
  },

  makeViewers() {
    const names = [...new Set([...NPC_NAMES, ...LIVE_NAMES])];
    return names.map(n => ({ name: n, hue: randi(0, 359), kind: pick(LIVE_KINDS) }));
  },
  someone(kind) {
    const list = kind ? this.pool.filter(v => v.kind === kind) : this.pool;
    return pick(list.length ? list : this.pool);
  },

  // ---------------- khay pack ----------------
  renderTray() {
    if (!this.st) return;
    const box = $('.lv-tray-in', this.st);
    box.innerHTML = '';
    const groups = new Map();
    State.packs.filter(p => !p.client).forEach(p => { if (!groups.has(p.type)) groups.set(p.type, []); groups.get(p.type).push(p); });
    const add = (type, label, n, fn, cls = '') => {
      const it = document.createElement('button');
      it.className = 'lv-slot ' + cls;
      it.appendChild(packImgEl(type));
      it.insertAdjacentHTML('beforeend', `<span class="lv-sn">${esc(label)}</span>${n > 1 ? `<b class="lv-cnt">×${n}</b>` : ''}`);
      it.onclick = fn;
      box.appendChild(it);
    };
    this.clients.forEach(cp => add(cp.type, 'của ' + cp.client.name, 1, () => this.openClient(cp), 'client'));
    groups.forEach((list, type) => add(type, PACKS[type].name, list.length, () => this.openPack(list[0].uid)));
    const buy = document.createElement('button');
    buy.className = 'lv-slot lv-buy';
    buy.innerHTML = `${ICONS.plus}<span class="lv-sn">Mua thêm</span>`;
    buy.onclick = () => this.buyMenu();
    box.appendChild(buy);
    $('.lv-shipbox', this.st).classList.toggle('show', !!(this.clients.length || this.shipCount || (this.pack && this.pack.client)));
    const c = $('#lv-center', this.st);
    if (c) c.querySelector('small').textContent = State.packs.filter(p => !p.client).length || this.clients.length ? 'Người xem đang chờ…' : 'Khay trống trơn. Bấm "Mua thêm" đi, chat đang cười kìa';
  },
  buyMenu() {
    const list = Object.values(PACKS).filter(P => !P.custom);
    const m = UI.modal(`<div class="cm-info narrow"><h3>Mua pack ngay trên live</h3><p class="sub">Có <b>${fmt(State.money)}</b> xu</p><div class="lv-buylist"></div></div>`);
    const box = $('.lv-buylist', m);
    list.forEach(P => {
      const r = document.createElement('button');
      r.className = 'lv-buyrow';
      r.appendChild(packImgEl(P.id));
      r.insertAdjacentHTML('beforeend', `<span><b>${esc(P.name)}</b><small>${esc(P.layoutText || '')}</small></span><em>${fmt(P.price)} xu</em>`);
      r.onclick = () => {
        if (State.money < P.price) { Sound.bad(); this.say(this.someone('hater'), 'ad hết tiền rồi kìa 🤣'); return toast('Không đủ xu.', 'warn'); }
        UI.buy('pack', P.id);
        this.renderTray();
        this.later(400, () => this.say(this.someone(), pick(['ad mua thêm kìa, giàu ghê', 'chốt đơn!', `${P.name} hả, chơi lớn`, 'đốt tiền vui ghê', 'ad nhớ để dành tiền ăn'])));
        this.addHype(2);
      };
      box.appendChild(r);
    });
  },

  openPack(uid) {
    if (!this.on || Opening.active) return;
    const p = State.packs.find(x => x.uid === uid); if (!p) return;
    Opening.start(uid);
  },
  openClient(cp) {
    if (!this.on || Opening.active) return;
    State.packs.push(cp);
    this.clients = this.clients.filter(x => x !== cp);
    Opening.start(cp.uid);
  },

  // ---------------- nối với màn xé pack ----------------
  // màn xé pack nằm ngay trên bàn live: nền trong suốt, kẹp giữa thanh trên và khay; chat, quà, tim vẫn ở phòng live
  attach() {
    const os = $('#open-stage');
    os.classList.add('lv-open');
    os.classList.remove('immersive');
    const top = $('.lv-hype', this.st).getBoundingClientRect().bottom, bot = $('.lv-tray', this.st).getBoundingClientRect().top;
    os.style.top = Math.round(top) + 'px';
    os.style.bottom = Math.max(0, Math.round(innerHeight - bot)) + 'px';
    this.st.classList.add('opening');
    this.dock = document.createElement('div');
    this.dock.className = 'lv-dock';
    this.dock.addEventListener('click', e => { const b = e.target.closest('[data-offer]'); if (b) this.answer(b.dataset.offer, b.dataset.ok === '1'); });
    os.appendChild(this.dock);
    this.renderTray();
  },
  detach() {
    const os = $('#open-stage');
    if (os) { os.style.top = ''; os.style.bottom = ''; }
    if (!this.st) return;
    this.st.classList.remove('opening');
    if (this.dock) { [...this.dock.children].forEach(el => { if (!el.classList.contains('gone')) this.msgs.appendChild(el); }); this.dock.remove(); this.dock = null; }
    this.scroll();
  },
  // xem hết thẻ: không hiện bảng kết quả, cả xấp bay vào hộp thẻ (hoặc hộp gửi khách) trên khay
  stash(cards, client, from, done) {
    const target = $(client ? '.lv-shipbox' : '.lv-binbox', this.st);
    if (!target) return done();
    if (client) target.classList.add('show');
    const tr = target.getBoundingClientRect();
    const cx = from.left + from.width / 2, cy = from.top + from.height / 2;
    const tx = tr.left + tr.width / 2 - cx, ty = tr.top + tr.height * 0.35 - cy;
    const n = cards.length;
    cards.forEach((inst, i) => {
      const el = cardEl(inst, { size: 'sm', tilt: false });
      el.classList.add('lv-flycard');
      el.style.left = cx + 'px'; el.style.top = cy + 'px';
      document.body.appendChild(el);
      const k = i - (n - 1) / 2, a = k * 8, dx = k * 30;
      const anim = el.animate([
        { transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${Math.abs(k) * 6}px)) rotate(${a}deg) scale(1)`, opacity: 1, offset: 0.28 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${Math.abs(k) * 6}px)) rotate(${a}deg) scale(1)`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) rotate(${a * 0.2}deg) scale(.16)`, opacity: 0.85 },
      ], { duration: 1250 + i * 80, easing: 'cubic-bezier(.55,0,.3,1)', fill: 'forwards' });
      anim.onfinish = () => el.remove();
    });
    setTimeout(() => Sound.flip(), 650);
    setTimeout(() => {
      if (client) this.shipCount += n; else this.boxCount += n;
      $('.lv-cnt', target).textContent = fmt(client ? this.shipCount : this.boxCount);
      target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump');
      Sound.coin();
      const val = cards.reduce((s, c) => s + instValue(c), 0);
      this.sys(client ? `Đã gửi ${n} thẻ cho ${client.name}` : `+${n} thẻ vào hộp · trị giá ${fmt(val)} xu`);
      done();
    }, 1250 + n * 80);
  },
  emit(ev, d = {}) {
    if (!this.on) return;
    if (ev === 'open') {
      this.attach();
      this.pack = { type: d.type, client: d.client || null, cards: [], tearKind: null };
      this.opens++;
      if (d.client) this.mood = 'client'; else this.setMood('choose', 6000);
      if (d.client) { this.sys(`Đang mở hộ pack của ${d.client.name}`); this.burst('client', 2, 700, { c: d.client.name }); }
      else this.burst('choose', 2, 900, { p: PACKS[d.type].name });
      this.addHype(3);
      // thỉnh thoảng có người rủ cược hoặc thách
      if (!d.client && Math.random() < 0.45) this.later(rand(1500, 3500), () => this.offerBet());
      else if (Math.random() < 0.5) this.later(rand(1200, 3000), () => this.offerDare());
    }
    if (ev === 'tear') {
      if (!this.pack) return;
      this.pack.tearKind = d.kind;
      this.offers.forEach((o, id) => { if (o.kind === 'bet') this.expire(id); }); // xé rồi thì hết nhận cược
      this.setMood('tear', 5000);
      this.burst('tear', 3, 350);
      this.addHype(5);
      const dr = this.dare;
      if (dr && !dr.done && dr.kind === d.kind) {
        dr.done = true;
        this.later(600, () => { this.say(dr.v, pick(['làm thật luôn kìa!', 'uy tín!', 'ad nghe lời ghê']) ); this.gift(dr.v, dr.gift, 1, true); });
      }
    }
    if (ev === 'god') { this.setMood('god', 12000); this.burst('god', 9, 220); this.addHype(80); this.later(1200, () => this.giftRain(4)); this.follow(randi(8, 20)); }
    if (ev === 'cut') { this.setMood('cut', 9000); this.burst('cut', 6, 260); this.addHype(25); this.follow(randi(1, 4)); }
    if (ev === 'card') this.onCard(d.inst, d.idx, d.total);
    if (ev === 'summary') this.onSummary(d.cards);
    if (ev === 'close') {
      const P = this.pack;
      if (Opening.client && !Opening.committed) { // đóng khi chưa xé pack mở hộ: trả lại khay
        const cp = State.packs.find(x => x.uid === Opening.packUid);
        if (cp) { State.packs = State.packs.filter(x => x !== cp); this.clients.push(cp); save(); }
      }
      this.offers.forEach((o, id) => { if (o.kind === 'bet') this.expire(id); });
      this.pack = null; this.bet = null; this.dare = null; this.mood = 'idle';
      this.detach();
      this.renderTray();
      if (P && !P.cards.length) this.later(600, () => this.say(this.someone(), pick(['ủa không xé nữa hả', 'ad sợ rồi kìa', 'đổi pack hả, khôn ghê'])));
    }
  },
  onCard(inst, idx, total) {
    const P = this.pack; if (!P || !inst) return;
    const c = CARD_BY_ID[inst.id], ord = RARITY[c.r].order;
    P.cards.push(inst);
    this.lastCard = c;
    if (inst.cut) { if (idx === 0) this.burst('cut', 2, 400); return; }
    const vars = { n: c.name };
    if (ord <= 1) { this.setMood('low', 3500); this.burst('low', Math.random() < 0.5 ? 1 : 2, 500, vars); }
    if (ord === 2) { this.setMood('R', 4000); this.burst('R', 2, 400, vars); this.addHype(7); }
    if (ord === 3) { this.setMood('SR', 7000); this.burst('SR', 6, 230, vars); this.addHype(22); this.later(900, () => this.giftRain(1)); this.follow(randi(1, 4)); }
    if (ord === 4) { this.setMood('SEC', 9000); this.burst('SEC', 9, 180, vars); this.addHype(42); this.later(800, () => this.giftRain(2)); this.follow(randi(4, 10)); }
    if (idx === total - 1 && ord <= 1 && total > 2) this.later(700, () => this.say(this.someone(), pick(['lá cuối mà C, đau', 'chân ái ở lá cuối… không phải hôm nay', 'cú lừa thế kỷ'])));
    // người xem trả giá thẻ vừa ra (chỉ thẻ của mình)
    if (!P.client && ord >= 2 && Math.random() < (ord >= 3 ? 0.85 : 0.4)) this.later(rand(900, 2200), () => this.offerBuy(inst));
  },
  onSummary(cards) {
    const P = this.pack; if (!P) return;
    const best = Math.max(...cards.map(i => i.cut ? -1 : RARITY[CARD_BY_ID[i.id].r].order));
    const val = cards.reduce((s, i) => s + instValue(i), 0), price = PACKS[P.type].price;
    const good = best >= 3 || val >= price * 1.2;
    this.setMood(good ? 'good' : 'bad', 8000);
    this.burst(good ? 'good' : 'bad', 3, 450);
    // kết quả cược
    const b = this.bet;
    if (b && b.on) {
      const won = b.side === 'none' ? best < 3 : best >= 3;   // side: người xem cược "không có SR"
      // bạn cầm cửa ngược với người xem
      if (!won) { addMoney(b.amt, null); this.betWin += b.amt; this.later(700, () => { this.sys(`Thắng cược với ${b.v.name}: +${fmt(b.amt)} xu`); this.say(b.v, pick(['thua rồi, chuyển nè 😤', 'ad hên thôi', 'lần sau em gỡ'])); }); }
      else { addMoney(-b.amt, null); this.betWin -= b.amt; this.later(700, () => { this.sys(`Thua cược với ${b.v.name}: -${fmt(b.amt)} xu`); this.say(b.v, pick(['ting ting, cảm ơn ad 😎', 'dễ như ăn kẹo', 'ai cược nữa không'])); }); }
    }
    // khách nhờ mở hộ phản ứng
    const cl = P.client;
    if (cl) {
      const v = this.pool.find(x => x.name === cl.name) || this.someone();
      if (best >= 3) this.later(900, () => { this.say(v, pick(['AD TAY VÀNG!!! cảm ơn ad', 'em khóc thật sự', 'mai em gửi thêm pack nữa', 'đúng là nhờ đúng người'])); this.gift(v, pick(LIVE_GIFTS.slice(3)), randi(1, 3), true); this.follow(randi(2, 5)); });
      else if (best === 2) this.later(900, () => this.say(v, pick(['cũng được, cảm ơn ad', 'tạm chấp nhận', 'R thôi nhưng vui'])));
      else this.later(900, () => { this.say(v, pick(['trả tiền công đây tay đen 😤', 'em biết ngay mà', 'lần sau em tự mở', 'ad ơi em mất ngủ rồi'])); this.say(this.someone(), pick(['tại vía của khách', 'ad vô can', 'unfollow vì thương khách'])); });
    }
    this.pack.done = true;
    // sau mỗi pack có khi có người nhờ mở hộ
    if (Math.random() < 0.55) this.later(rand(2500, 5000), () => this.offerClient());
  },

  // ---------------- lời mời trong chat ----------------
  offer(v, html, onYes, ttl = 22000, onNo, kind = '') {
    const id = 'o' + uid();
    const el = document.createElement('div');
    el.className = 'lv-msg lv-offer';
    el.innerHTML = `<i class="lv-av" style="--h:${v.hue}">${esc(v.name[0])}</i><div><b style="--h:${v.hue}">${esc(v.name)}</b> ${html}
      <div class="lv-ob"><button class="btn sm gold" data-offer="${id}" data-ok="1">Nhận</button><button class="btn sm ghost" data-offer="${id}" data-ok="0">Bỏ qua</button></div></div>`;
    if (this.dock && this.dock.isConnected) { this.dock.appendChild(el); while (this.dock.children.length > 2) this.dock.firstChild.remove(); }
    else this.push(el);
    const o = { el, onYes, onNo, v, kind, t: setTimeout(() => this.expire(id), ttl) };
    this.offers.set(id, o);
    Sound.pop ? Sound.pop() : Sound.flip();
  },
  expire(id) {
    const o = this.offers.get(id); if (!o) return;
    this.offers.delete(id); clearTimeout(o.t);
    o.el.classList.add('gone');
    $('.lv-ob', o.el).innerHTML = '<small>Hết hạn</small>';
    if (o.el.parentNode === this.dock) setTimeout(() => o.el.remove(), 1200);
  },
  answer(id, ok) {
    const o = this.offers.get(id); if (!o) return;
    this.offers.delete(id); clearTimeout(o.t);
    o.el.classList.add('gone');
    $('.lv-ob', o.el).innerHTML = `<small>${ok ? 'Đã nhận' : 'Đã bỏ qua'}</small>`;
    if (o.el.parentNode === this.dock) setTimeout(() => o.el.remove(), 1200);
    if (ok) o.onYes(); else if (o.onNo) o.onNo(); else this.later(500, () => this.say(o.v, pick(['thôi được', 'kiêu ghê', 'ok ad 🥲', 'buồn'])));
  },
  offerClient() {
    if (!this.on || this.clients.length >= 3) return;
    const v = this.someone(Math.random() < 0.5 ? 'rich' : null);
    const types = Object.values(PACKS).filter(P => !P.custom);
    const P = pick(types), fee = Math.round(P.price * rand(0.15, 0.45) / 5) * 5 + 10;
    this.lastOffer = Date.now();
    this.offer(v, `nhờ ad mở hộ 1 pack <b>${esc(P.name)}</b>, trả công <b class="gold">${fmt(fee)} xu</b>. Thẻ ra thì gửi lại em nha!`, () => {
      addMoney(fee, `Live: nhận mở hộ ${P.name} cho ${v.name} (+${fee} xu)`); this.fees += fee;
      const cp = { uid: uid(), type: P.id, client: { name: v.name, fee } };
      this.clients.push(cp); this.renderTray();
      this.later(500, () => this.say(v, pick(['em gửi pack lên khay rồi đó ad', 'xé nhẹ tay nha ad', 'tin ad 100%'])));
      this.later(1300, () => this.say(this.someone(), pick(['dịch vụ xé thuê uy tín', 'ad nhận job rồi kìa', 'nếu ra C là drama'])));
    });
  },
  offerBuy(inst) {
    if (!this.on || !State.cards.some(c => c.uid === inst.uid)) return;
    const c = CARD_BY_ID[inst.id], v = this.someone(pick(['buyer', 'rich', 'fan']));
    const mul = v.kind === 'rich' ? rand(1.2, 1.8) : v.kind === 'buyer' ? rand(0.7, 1.05) : rand(0.9, 1.35);
    const price = Math.max(10, Math.round(marketValue(inst.id) * mul / 5) * 5);
    this.offer(v, `trả <b class="gold">${fmt(price)} xu</b> cho lá <b>${esc(c.name)}</b> <span class="tag r-${c.r}">${c.r}</span> vừa ra`, () => {
      if (!State.cards.some(x => x.uid === inst.uid) || (typeof isListed === 'function' && isListed(inst.uid))) return toast('Thẻ này không còn để bán.', 'warn');
      State.cards = State.cards.filter(x => x.uid !== inst.uid);
      State.stats.sold++; State.stats.earned += price;
      addMoney(price, `Live: bán ${c.name} cho ${v.name} (+${price} xu)`);
      this.sold += price; Sound.coin();
      this.sys(`Đã bán ${c.name} cho ${v.name}`);
      this.later(500, () => this.say(v, pick(['ting ting, chuyển rồi nha', 'của em rồi hehe', 'ship nhanh nha ad'])));
      this.later(1100, () => this.say(this.someone(), pick(['bán rẻ vậy ad', 'chốt nhanh ghê', 'ad buôn giỏi'])));
    }, 20000, () => this.later(500, () => this.say(v, pick([`${fmt(Math.round(price * 1.15))} được không ad?`, 'ad giữ làm của để dành hả', 'tiếc ghê']))));
  },
  offerBet() {
    if (!this.on || !this.pack || this.pack.tearKind) return;
    const v = this.someone(pick(['hater', 'troll', 'rich'])), amt = pick([50, 80, 100, 150, 200]);
    this.offer(v, `cược <b class="gold">${fmt(amt)} xu</b> là pack này <b>không ra nổi SR</b>. Ad dám nhận không?`, () => {
      this.bet = { on: true, v, amt, side: 'none' };
      this.sys(`Đã nhận kèo: ra SR trở lên thì bạn thắng ${fmt(amt)} xu, không ra thì mất ${fmt(amt)} xu`);
      this.later(500, () => this.burstLines(['kèo thơm', 'ad liều quá', 'hóng hóng', 'cược luôn em 10 xu'], 2, 400));
      this.addHype(6);
    }, 15000, () => this.later(400, () => this.say(v, 'sợ rồi kìa 🐔')), 'bet');
  },
  offerDare() {
    if (!this.on || !this.pack || this.pack.tearKind) return;
    const v = this.someone(pick(['troll', 'fan', 'rich']));
    const dares = [
      { kind: 'back', text: 'lật mặt sau, bóc từ đường dán giữa đi ad' },
      { kind: 'corner', text: 'xé chéo từ góc đi ad' },
      { kind: 'tearV', text: 'xé dọc theo mép bên đi ad' },
      { kind: 'scissors', text: 'dùng kéo cắt đi ad, liều mới vui' },
    ];
    const dr = pick(dares), g = pick(LIVE_GIFTS.slice(2, 5));
    this.dare = { ...dr, v, gift: g, done: false };
    this.say(v, `${dr.text}, làm là em tặng ${g.e} ${g.n}!`);
  },

  // ---------------- quà tặng, tim, người theo dõi ----------------
  gift(v, g, n = 1, loud) {
    const val = g.v * n;
    State.money += val; this.gifts += val;
    updateHUD(); save();
    const b = document.createElement('div');
    b.className = 'lv-gift' + (g.v >= 150 ? ' big' : '');
    b.innerHTML = `<i class="lv-av" style="--h:${v.hue}">${esc(v.name[0])}</i><span><b>${esc(v.name)}</b><small>tặng ${esc(g.n)}</small></span><em>${g.e}</em><strong>×${n}</strong>`;
    this.giftEl.appendChild(b);
    while (this.giftEl.children.length > 3) this.giftEl.firstChild.remove();
    setTimeout(() => b.classList.add('out'), 2600);
    setTimeout(() => b.remove(), 3200);
    if (loud || g.v >= 50) this.sys(`${v.name} tặng ${g.e} ${g.n} ×${n} (+${fmt(val)} xu)`);
    if (g.v >= 150) { Sound.coin(); this.hearts(10); this.addHype(8); }
    else if (Sound.tick) Sound.tick();
  },
  giftRain(level) {
    const n = randi(2, 3 + level);
    for (let i = 0; i < n; i++) this.later(i * rand(350, 700), () => {
      const v = this.someone(Math.random() < 0.4 ? 'rich' : null);
      const g = LIVE_GIFTS[Math.min(LIVE_GIFTS.length - 1, randi(1, 2 + level))];
      this.gift(v, g, randi(1, g.v >= 150 ? 1 : 5));
    });
  },
  hearts(n) {
    for (let i = 0; i < n; i++) setTimeout(() => {
      if (!this.heartEl) return;
      const h = document.createElement('i');
      h.className = 'lv-heart';
      h.textContent = pick(['♥', '♥', '♥', '✦', '★']);
      h.style.setProperty('--h', randi(0, 359));
      h.style.setProperty('--x', rand(-30, 30) + 'px');
      h.style.setProperty('--d', rand(1.6, 2.6) + 's');
      this.heartEl.appendChild(h);
      setTimeout(() => h.remove(), 2700);
    }, i * 90);
  },
  follow(n) {
    const d = this.data();
    d.followers += n; this.newFollow += n;
    const f = this.st && $('.lv-fol', this.st); if (f) f.textContent = fmt(d.followers);
    if (n >= 3) this.sys(`+${n} người theo dõi mới`);
  },
  addHype(x) { this.hype = clamp(this.hype + x, 0, 100); },
  setMood(m, ms) { this.mood = m; this.moodUntil = Date.now() + ms; },

  // ---------------- chat ----------------
  fill(s, vars = {}) { return s.replace(/\{(\w)\}/g, (_, k) => vars[k] != null ? vars[k] : (k === 'n' && this.lastCard ? this.lastCard.name : k === 'p' && this.pack ? PACKS[this.pack.type].name : '')); },
  line(pool, vars) { return this.fill(pick(LV[pool]), vars); },
  say(v, text) {
    const el = document.createElement('div');
    el.className = 'lv-msg' + (v.me ? ' me' : '');
    el.innerHTML = v.me ? `<i class="lv-av me">B</i><div><b>Bạn</b> ${esc(text)}</div>`
      : `<i class="lv-av" style="--h:${v.hue}">${esc(v.name[0])}</i><div><b style="--h:${v.hue}">${esc(v.name)}</b> ${esc(text)}</div>`;
    this.push(el);
  },
  sys(text) {
    const el = document.createElement('div');
    el.className = 'lv-msg sys';
    el.textContent = text;
    this.push(el);
  },
  push(el) {
    if (!this.msgs) return;
    this.msgs.appendChild(el);
    const keep = 46;
    while (this.msgs.children.length > keep) {
      const f = this.msgs.firstChild;
      if (f.classList.contains('lv-offer') && !f.classList.contains('gone') && this.msgs.children.length < keep + 6) break;
      f.remove();
    }
    this.scroll();
  },
  scroll() { if (this.msgs) this.msgs.scrollTop = this.msgs.scrollHeight; },
  later(ms, fn) { this.queue.push({ at: Date.now() + ms, fn }); },
  burst(pool, n, gap, vars) {
    const used = new Set();
    for (let i = 0; i < n; i++) this.later(i * gap * rand(0.6, 1.4), () => {
      let s, k = 0; do s = this.line(pool, vars); while (used.has(s) && k++ < 6);
      used.add(s);
      this.say(this.someone(), s);
    });
    this.hearts(Math.min(12, n * 2));
  },
  burstLines(lines, n, gap) { for (let i = 0; i < n; i++) this.later(i * gap, () => this.say(this.someone(), pick(lines))); },
  respond(text) {
    let pool = null;
    for (const [re, lines] of LV_REPLY) if (re.test(text)) { pool = lines; break; }
    const n = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < n; i++) this.later(rand(700, 2200) + i * 900, () => {
      const v = this.someone();
      const s = pick(pool || LV_GENERIC);
      this.say(v, Math.random() < 0.3 ? `@Bạn ${s}` : s);
    });
    if (/follow|theo d[oõ]i/i.test(text)) this.later(1500, () => this.follow(randi(1, 3)));
    if (/t[aặ]ng|qu[aà]|donate/i.test(text) && Math.random() < 0.5) this.later(2500, () => this.gift(this.someone(), LIVE_GIFTS[randi(0, 2)], randi(1, 3)));
    this.addHype(1);
  },
  ambient() {
    let pool = this.mood;
    if (Date.now() > this.moodUntil && pool !== 'client') pool = Opening.active ? (this.pack && this.pack.tearKind ? 'tear' : 'choose') : 'idle';
    if (pool === 'client') pool = Math.random() < 0.4 ? 'client' : 'choose';
    const r = Math.random();
    if (r < 0.08) pool = 'troll'; else if (r < 0.13) pool = 'hater';
    const vars = this.pack && this.pack.client ? { c: this.pack.client.name } : {};
    if ((pool === 'client') && !vars.c) pool = 'choose';
    this.say(this.someone(pool === 'hater' ? 'hater' : pool === 'troll' ? 'troll' : null), this.line(pool, vars));
  },

  // ---------------- nhịp chính ----------------
  tick() {
    if (!this.on) return;
    const now = performance.now(), dt = Math.min(1, (now - this.lastTick) / 1000); this.lastTick = now;
    const t = Date.now();
    // việc hẹn giờ
    const due = this.queue.filter(q => q.at <= t);
    this.queue = this.queue.filter(q => q.at > t);
    due.forEach(q => { try { q.fn(); } catch (e) { /* bỏ qua */ } });
    // độ nóng nguội dần, số người xem đi theo
    this.hype = Math.max(0, this.hype - dt * (0.6 + this.hype * 0.012));
    const d = this.data(), mins = (t - this.t0) / 60000;
    this.vTarget = 3 + d.followers * 0.25 + this.hype * 2.2 + Math.min(20, mins * 3) + Math.sin(t / 7000) * 2;
    const before = this.viewers;
    this.viewers += (this.vTarget - this.viewers) * Math.min(1, dt * 0.8);
    const vi = Math.max(1, Math.round(this.viewers));
    this.peak = Math.max(this.peak, vi);
    if (Math.round(before) < vi && Math.random() < 0.06) this.later(200, () => this.say(this.someone(), this.line('join')));
    // chat chạy theo lượng người xem
    this.chatAcc += dt * Math.min(3.2, 0.3 + vi / 45);
    if (this.chatAcc >= 1) { this.chatAcc -= 1; if (this.queue.length < 4) this.ambient(); }
    // quà lẻ tẻ và tim
    if (Math.random() < dt * (0.01 + this.hype / 2200 + vi / 9000)) this.gift(this.someone(), LIVE_GIFTS[Math.random() < 0.8 ? randi(0, 2) : randi(3, 4)], randi(1, 3));
    if (Math.random() < dt * (0.4 + this.hype / 25)) this.hearts(1);
    // thỉnh thoảng có người nhờ mở hộ dù chưa mở gì
    if (!Opening.active && t - this.lastOffer > 25000 && Math.random() < dt * 0.04) this.offerClient();
    // cập nhật giao diện
    const sec = Math.floor((t - this.t0) / 1000);
    const ts = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    $$('.lv-view b').forEach(b => b.textContent = fmt(vi));
    const tm = $('.lv-time', this.st); if (tm) tm.textContent = ts;
    const mo = $('.lv-money b', this.st); if (mo) mo.textContent = fmt(State.money);
    const hy = $('.lv-hype i', this.st); if (hy) hy.style.width = this.hype + '%';
  },

  // ---------------- kết thúc ----------------
  end() {
    if (Opening.active && (Opening.phase === 'opened' || Opening.phase === 'falling')) return;
    if (Opening.active) Opening.close();
    const d = this.data();
    // pack mở hộ chưa mở: trả lại tiền công
    let refund = 0;
    this.clients.forEach(cp => { refund += cp.client.fee; });
    if (refund) addMoney(-refund, `Live: trả lại tiền công ${this.clients.length} pack chưa mở hộ (-${refund} xu)`);
    this.on = false;
    clearInterval(this.timer);
    this.offers.forEach(o => clearTimeout(o.t));
    const mins = Math.max(1, Math.round((Date.now() - this.t0) / 60000));
    const earned = this.gifts + this.sold + this.fees + this.betWin - refund;
    d.streams++; d.best = Math.max(d.best, this.peak); d.earned += Math.max(0, earned);
    pushLog(`Livestream ${mins} phút · ${this.peak} người xem cao nhất · ${earned >= 0 ? '+' : ''}${fmt(earned)} xu`);
    save();
    this.st.remove(); this.st = null; this.msgs = null;
    document.body.classList.remove('living');
    updateHUD();
    const row = (k, v) => `<div class="lv-sumrow"><span>${k}</span><b>${v}</b></div>`;
    UI.modal(`<div class="cm-info narrow lv-sum"><h3>Kết thúc buổi live</h3>
      ${row('Thời lượng', mins + ' phút')}${row('Người xem cao nhất', fmt(this.peak))}${row('Pack đã mở', this.opens)}
      ${row('Quà tặng', '+' + fmt(this.gifts) + ' xu')}${row('Bán thẻ trên live', '+' + fmt(this.sold) + ' xu')}
      ${row('Tiền công mở hộ', '+' + fmt(this.fees - refund) + ' xu')}${this.betWin ? row('Cược', (this.betWin > 0 ? '+' : '') + fmt(this.betWin) + ' xu') : ''}
      ${row('Người theo dõi mới', '+' + fmt(this.newFollow))}
      <div class="lv-sumtot">Tổng thu <b>${earned >= 0 ? '+' : ''}${fmt(earned)} xu</b></div>
      ${refund ? `<p class="sub">Đã trả lại ${fmt(refund)} xu tiền công cho pack mở hộ chưa kịp mở.</p>` : ''}
      <div class="sum-btns"><button class="btn gold" id="lv-ok">Xong</button></div></div>`);
    $('#lv-ok').onclick = () => UI.closeModal();
    if (UI.tab === 'live') UI.render();
  },
};

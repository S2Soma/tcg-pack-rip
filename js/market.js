// ===== Chợ kiểu mạng xã hội: bài đăng, bình luận, NPC trả giá / khen / chê / trò chuyện =====
'use strict';

// ---------------- tiện ích dữ liệu ----------------
function instByUid(u) { return State.cards.find(c => c.uid === u); }
function isListed(cardUid) {
  return (State.posts || []).some(p => p.by === 'me' && !p.ended && p.items.some(it => it.uids.includes(cardUid)));
}
function availableOf(cardId) { return State.cards.filter(c => c.id === cardId && !c.cut && !isListed(c.uid)); }
function quickSell(cardUid) {
  const inst = instByUid(cardUid);
  if (!inst || isListed(cardUid)) return;
  const v = inst.cut ? 0 : Math.max(1, Math.floor(marketValue(inst.id) * 0.4));
  State.cards = State.cards.filter(c => c.uid !== cardUid);
  if (v) { Sound.coin(); addMoney(v, `Bán nhanh ${CARD_BY_ID[inst.id].name} cho cửa hàng: ${v} xu`); }
  else { pushLog(`Vứt bỏ thẻ bị cắt ${CARD_BY_ID[inst.id].name}`); save(); }
}
const ago = t => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 45) return 'vừa xong';
  if (s < 3600) return Math.round(s / 60) + ' phút';
  if (s < 86400) return Math.round(s / 3600) + ' giờ';
  return Math.round(s / 86400) + ' ngày';
};
const fill = (tpl, o) => tpl.replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ''));
const nameOf = by => by === 'me' ? 'Bạn' : by.name;
const firstNum = text => {
  const m = String(text).replace(/\./g, '').match(/(\d+)\s*(k|xu)?/i);
  if (!m) return null;
  let n = +m[1];
  if (m[2] && m[2].toLowerCase() === 'k') n *= 1; // "60k" hiểu là 60 xu cho gọn
  return n > 0 ? n : null;
};

// ---------------- kho câu thoại ----------------
const L = {
  praise: [
    'Lá {card} này art đẹp xỉu luôn 😍', 'Trời ơi {card} bản này lên màu đỉnh thật', 'Holo nhìn ngoài chắc lấp lánh lắm nhỉ',
    'Shop giữ thẻ kỹ ghê, góc cạnh còn sắc nét', 'Waifu của tôi đây rồi!!', '{card} là chân ái, ai mua thì nhớ bọc sleeve nha',
    'Đẹp thế này mà bán á, tiếc ghê', 'Bộ này sưu tầm đủ là mãn nhãn lắm', 'Nhìn {card} mà muốn mở thêm 10 pack', 'Art này để làm hình nền cũng được luôn',
    'Ủa có ai thấy {card} giống crush mình không', 'Lá này hiếm thật, tuần rồi mở 20 pack chưa ra',
  ],
  critique: [
    'Giá này hơi chát nha shop 😅', 'Bên group kia đang bán {card} rẻ hơn đó', '{price} xu cho lá {rare} thì hơi ngáo giá',
    'Lá này đang xuống giá rồi bạn ơi', 'Art đẹp nhưng chỉ số hơi yếu, chơi không mạnh', 'Hình chụp hơi tối, không thấy rõ góc thẻ',
    'Giá này chờ vài hôm là có người bán rẻ hơn thôi', 'Thẻ phổ thông mà định giá như hàng hiếm vậy', 'Mình thấy {card} bản thường đẹp hơn bản này',
    'Hmm, {price} thì để mình nghĩ thêm', 'Shop fix nhẹ đi rồi mình hốt',
  ],
  question: [
    'Còn hàng không shop?', '{card} có bị trầy không bạn?', 'Có ship tận nơi không 😂', 'Mua 2 lá có bớt không shop?',
    'Lá này mới mở hay để lâu rồi?', 'Shop có nhận đổi không?', 'Có ảnh mặt sau không bạn?', 'Giá cuối bao nhiêu vậy shop?',
  ],
  banter: [
    'Hóng ai hốt lá này 👀', 'Hôm nay mở pack toàn ra thường, buồn ghê', 'Ví tôi đang khóc nhưng tay tôi vẫn muốn mua',
    'Lại một ngày lướt chợ không mua gì', 'Tag bạn thân vào cho nó ghen tị', 'Mình chỉ vào xem thôi, nghèo lắm',
    'Ai rủ mình mở box đi', 'Lá này mà vào deck của mình là bất bại',
  ],
  buyFull: [
    'Chốt {qty} lá {card} đúng giá {price} xu/lá nha shop!', 'Mình lấy {qty} lá {card}, {price}/lá không mặc cả 👍',
    'Inbox rồi nha, lấy {qty} × {card} giá {price}', 'Hốt liền {qty} lá {card} giá {price}, giữ giúp mình!',
  ],
  buyLow: [
    'Để mình {price} xu/lá cho {qty} lá {card} được không?', '{price}/lá thôi shop, mình lấy {qty} lá {card}',
    'Thương lượng xíu: {qty} lá {card} giá {price} nhé', 'Sinh viên nghèo, {price} xu cho {qty} lá {card} được không shop 🥺',
    'Mình trả {price}/lá, lấy {qty} lá {card}, chuyển khoản liền', 'Giá thị trường tầm {price} thôi, mình lấy {qty} lá {card}',
  ],
  trade: [
    'Đổi lá {their} của mình lấy 1 {card} không shop?', 'Mình có {their}, đổi 1 lá {card} nhé?',
    'Trade {their} lấy {card} được không, lá mình còn mới tinh', '{their} đổi {card}, công bằng chứ?',
  ],
  agree: ['Ok {price} thì chốt nha shop, bấm chốt đơn giúp mình!', 'Được luôn, {price} xu/lá nhé!', 'Deal! {price} là đẹp', 'Ok shop dễ thương ghê, {price} chốt'],
  counter: ['Cao quá shop ơi, {price} là hết cỡ rồi', 'Mình lên {price} thôi được không?', '{price} nha shop, thêm nữa là ví mình rỗng', 'Chia đôi đi shop, {price} chốt'],
  leave: ['Thôi giá đó mình chịu, chúc shop bán đắt hàng', 'Vậy mình đi xem chỗ khác, cảm ơn shop', 'Huhu cao quá, để dịp khác nha', 'Ok shop giữ giá thì thôi, mình rút'],
  confirm: ['Vậy chốt nha, shop bấm "Chốt đơn" giúp mình', 'Tuyệt, shop bấm chốt là mình chuyển xu liền', 'Ok chốt! Đợi shop xác nhận nè'],
  declined: ['Tiếc ghê 😢', 'Ok shop, không sao', 'Buồn nhưng mình hiểu', 'Vậy thôi, hẹn shop lần sau'],
  chatBack: [
    'Haha cảm ơn shop nha', 'Shop vui tính ghê', 'Ok để mình suy nghĩ thêm', 'Thật hả, vậy hay quá', 'Shop trả lời nhanh ghê 👍',
    'Hiểu rồi nè', 'Uầy vậy để mình xin ý kiến ví tiền', 'Hihi', 'Đúng chuẩn shop uy tín',
  ],
  answerStock: ['À còn thì tốt, để mình tính', 'Ok còn là được, chút mình chốt'],
  thanks: ['Cảm ơn shop, thẻ đẹp lắm ❤', 'Nhận rồi nha, lá đẹp hơn trong hình!', 'Uy tín, lần sau ủng hộ tiếp', 'Đã nhận, 5 sao cho shop'],
  // NPC bán hàng
  postCaption: [
    'Dọn kho cuối tuần, pass lại giá hữu nghị 🎴', 'Mở box dư mấy lá, ai cần ib nha', 'Cần xu mở pack mới, bán gấp!',
    'Pass lại vài lá đẹp, thẻ mới mở bọc sleeve ngay', 'Hàng tuyển, ai sưu tầm bộ này vào xem', 'Thanh lý giá mềm, ưu tiên người chốt nhanh',
    'Ai đang thiếu lá nào trong bộ thì ghé nha', 'Bán bớt bộ sưu tập để mua box mới',
  ],
  sellerReply: ['Còn nha bạn, chốt liền đi', 'Lá còn mới lắm bạn ơi', 'Bạn bấm mua là có liền nha', 'Giá này là hữu nghị rồi đó', 'Cảm ơn bạn đã ghé 😊'],
  sellerAgree: ['Ok {price} cho bạn đó, bấm mua nhé', 'Thôi được, {price} xu bán cho bạn', 'Bạn khéo mặc cả ghê, {price} chốt'],
  sellerCounter: ['{price} thấp quá, {counter} thì mình bán', 'Không được đâu, {counter} là giá chót', 'Fix cho bạn còn {counter} thôi nha'],
  sellerThanks: ['Cảm ơn bạn đã ủng hộ ❤', 'Lá đó về đúng chủ rồi!', 'Chúc bạn chơi vui nha'],
};
const RARE_WORD = { C: 'thường', U: 'không thường', R: 'hiếm', SR: 'siêu hiếm', SEC: 'bí mật' };

// ---------------- bộ máy chợ ----------------
const Social = {
  timer: null,
  start() {
    State.posts = State.posts || [];
    State.posts.forEach(p => p.comments.forEach(c => { if (c.pending) delete c.pending; }));
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 3000);
    if (!State.posts.some(p => p.by !== 'me' && !p.ended)) for (let i = 0; i < 3; i++) this.npcPost(Date.now() - randi(2, 40) * 60000, true);
  },
  myActive() { return State.posts.filter(p => p.by === 'me' && !p.ended); },
  post(id) { return State.posts.find(p => p.id === id); },

  // người chơi đăng bài
  create(items, caption, trade) {
    const p = { id: uid(), by: 'me', t: Date.now(), caption: caption.trim(), trade: !!trade, likes: 0, liked: false, comments: [], ended: false, open: true, unread: 0,
      items: items.map(it => ({ cid: it.cid, price: Math.max(1, Math.round(it.price)), qty: it.uids.length, left: it.uids.length, uids: it.uids.slice() })) };
    State.posts.unshift(p);
    pushLog(`Đăng bài bán ${p.items.map(i => i.qty + '× ' + CARD_BY_ID[i.cid].name).join(', ')}`);
    save();
    return p;
  },
  remove(p) {
    p.ended = true; p.removed = true;
    p.items.forEach(it => { it.uids = []; });
    State.posts = State.posts.filter(x => x !== p);
    save();
  },

  npcPost(t = Date.now(), silent) {
    const npc = npcGen();
    const n = randi(1, 3);
    const pool = CARDS.filter(c => !c.custom);
    const items = [];
    for (let i = 0; i < n; i++) {
      const c = pool.splice(randi(0, pool.length - 1), 1)[0];
      const V = marketValue(c.id);
      const price = Math.max(2, Math.round(V * rand(0.82, 1.35)));
      items.push({ cid: c.id, price, min: Math.max(1, Math.round(price * rand(0.72, 0.92))), qty: randi(1, c.r === 'C' ? 4 : 2), left: 0, uids: [] });
      items[i].left = items[i].qty;
    }
    const p = { id: uid(), by: npc, t, caption: pick(L.postCaption), trade: false, likes: randi(0, 25), liked: false, comments: [], ended: false, open: false, unread: 0, items, life: Math.max(t, Date.now()) + randi(8, 16) * 60000 };
    // vài bình luận sẵn cho sinh động
    for (let i = 0; i < randi(0, 3); i++) p.comments.push(this.ambient(p, t + i * 30000));
    State.posts.unshift(p);
    State.posts.sort((a, b) => b.t - a.t);
    if (!silent) Feed.newPostArrived(p);
    return p;
  },
  ambient(p, t = Date.now()) {
    const it = pick(p.items), c = CARD_BY_ID[it.cid];
    const kind = pick(['praise', 'praise', 'critique', 'question', 'banter']);
    const used = new Set(p.comments.map(x => x.text));
    let text = '';
    for (let i = 0; i < 6; i++) { text = fill(pick(L[kind]), { card: c.name, price: it.price, rare: RARE_WORD[c.r] }); if (!used.has(text)) break; }
    return { id: uid(), t, by: npcGen(), kind: 'chat', text };
  },

  tick() {
    const now = Date.now();
    // bài của NPC hết hạn / bài mới
    State.posts.forEach(p => { if (p.by !== 'me' && !p.ended && p.life && now > p.life) { p.ended = true; Feed.refreshPost(p); } });
    if (Math.random() < 0.06 && State.posts.filter(p => p.by !== 'me' && !p.ended).length < 10) this.npcPost();
    // tương tác trên bài người chơi
    this.myActive().forEach(p => {
      if (Math.random() < 0.08) { p.likes++; Feed.updateStats(p); }
      const openDeals = p.comments.filter(c => (c.kind === 'buy' || c.kind === 'trade') && c.status === 'open').length;
      const heat = 0.16 + p.items.reduce((s, it) => s + (it.left ? 0.05 * clamp(1.6 - it.price / marketValue(it.cid), 0, 1.4) : 0), 0);
      if (Math.random() > heat) return;
      const r = Math.random();
      if (r < 0.42 && openDeals < 6) this.npcBuy(p);
      else if (r < 0.52 && p.trade && openDeals < 6) this.npcTrade(p);
      else this.addComment(p, this.ambient(p));
    });
    // NPC rút đề nghị cũ
    this.myActive().forEach(p => p.comments.forEach(c => {
      if ((c.kind === 'buy' || c.kind === 'trade') && c.status === 'open' && now - c.t > 5 * 60000 && Math.random() < 0.02) {
        c.status = 'expired'; Feed.refreshComment(p, c);
        this.addComment(p, { id: uid(), t: now, by: c.by, kind: 'chat', text: pick(L.leave), replyTo: c.id });
      }
    }));
    // bình luận dạo trên bài NPC
    State.posts.forEach(p => { if (p.by !== 'me' && !p.ended && Math.random() < 0.03) this.addComment(p, this.ambient(p)); });
    if (UI.tab === 'market') Feed.tickTimes();
  },

  npcBuy(p) {
    const items = p.items.filter(it => it.left > 0);
    if (!items.length) return;
    const it = pick(items), c = CARD_BY_ID[it.cid];
    const npc = npcGen(), T = NPC_TYPES[npc.type], V = marketValue(it.cid);
    const will = V * rand(T.buyMul[0], T.buyMul[1]) * (RARITY[c.r].order >= 2 ? T.likesRare : 1);
    const maxWill = Math.round(will * rand(1.02, 1.2));
    const qty = it.left > 1 && Math.random() < 0.35 ? randi(2, it.left) : 1;
    let price, tpl;
    if (will >= it.price) { price = it.price; tpl = L.buyFull; }
    else if (will >= it.price * 0.45) { price = Math.max(1, Math.round(will)); tpl = L.buyLow; }
    else { this.addComment(p, { id: uid(), t: Date.now(), by: npc, kind: 'chat', text: fill(pick(L.critique), { card: c.name, price: it.price, rare: RARE_WORD[c.r] }) }); return; }
    this.addComment(p, { id: uid(), t: Date.now(), by: npc, kind: 'buy', status: 'open', offer: { idx: p.items.indexOf(it), qty, price, maxWill: Math.max(maxWill, price), haggle: 0 },
      text: fill(pick(tpl), { card: c.name, price, qty }) });
  },
  npcTrade(p) {
    const items = p.items.filter(it => it.left > 0);
    if (!items.length) return;
    const it = pick(items), mine = CARD_BY_ID[it.cid], V = marketValue(it.cid);
    const cands = CARDS.filter(c => !c.custom && c.id !== it.cid && marketValue(c.id) > V * 0.4 && marketValue(c.id) < V * 2.6);
    if (!cands.length) return;
    const theirs = pick(cands), VX = marketValue(theirs.id);
    const cash = Math.abs(VX - V) <= Math.max(4, V * 0.15) ? 0 : VX < V ? Math.round((V - VX) * rand(0.5, 1)) : -Math.round((VX - V) * rand(0.6, 1));
    let text = fill(pick(L.trade), { their: theirs.name, card: mine.name });
    if (cash > 0) text += ` Mình bù thêm ${cash} xu.`;
    if (cash < 0) text += ` Lá mình giá cao hơn, bạn bù ${-cash} xu nha.`;
    this.addComment(p, { id: uid(), t: Date.now(), by: npcGen(), kind: 'trade', status: 'open', offer: { idx: p.items.indexOf(it), card: theirs.id, cash }, text });
  },

  addComment(p, c) {
    p.comments.push(c);
    if (p.by === 'me' && c.by !== 'me' && (c.kind === 'buy' || c.kind === 'trade')) {
      p.unread = (p.unread || 0) + 1;
      if (!(UI.tab === 'market' && p.open)) {
        Sound.pop();
        if (UI.tab !== 'market') toast(`<b>${esc(c.by.name)}</b> ${c.kind === 'buy' ? 'muốn mua' : 'muốn đổi'} thẻ trong bài của bạn`, 'info');
      }
    }
    save(); updateHUD();
    Feed.commentAdded(p, c);
  },

  // ----- người chơi bình luận / trả lời -----
  playerComment(p, text, replyTo) {
    text = text.trim(); if (!text) return;
    const c = { id: uid(), t: Date.now(), by: 'me', kind: 'chat', text, replyTo: replyTo ? replyTo.id : null };
    this.addComment(p, c);
    const target = replyTo && replyTo.by !== 'me' ? replyTo : null;
    setTimeout(() => this.npcRespond(p, text, target, c), randi(1200, 3200));
  },
  npcRespond(p, text, target, mine) {
    if (!State.posts.includes(p)) return;
    const n = firstNum(text);
    const low = text.toLowerCase();
    const yes = /(ok|oke|chốt|đồng ý|được|deal|duyệt)/.test(low);
    const no = /(không|ko|k bán|thôi|no\b|hông)/.test(low) && !yes;
    const say = (by, txt, extra = {}) => this.addComment(p, { id: uid(), t: Date.now(), by, kind: 'chat', text: txt, replyTo: mine ? mine.id : null, ...extra });

    if (p.by !== 'me') {
      // bài NPC: chủ bài trả lời người chơi
      const seller = p.by;
      const it = p.items.find(i => low.includes(CARD_BY_ID[i.cid].name.toLowerCase()) && i.left > 0) || p.items.find(i => i.left > 0);
      if (!it) return say(seller, 'Hết hàng rồi bạn ơi 😢');
      if (n) {
        if (n >= it.min) return say(seller, fill(pick(L.sellerAgree), { price: n }), { kind: 'sell', status: 'open', offer: { idx: p.items.indexOf(it), price: Math.min(n, it.price), qty: 1 } });
        const counter = Math.max(it.min, Math.round((n + it.price) / 2));
        return say(seller, fill(pick(L.sellerCounter), { price: n, counter }), { kind: 'sell', status: 'open', offer: { idx: p.items.indexOf(it), price: counter, qty: 1 } });
      }
      if (/còn/.test(low)) return say(seller, `Còn ${it.left} lá ${CARD_BY_ID[it.cid].name} nha bạn`);
      return say(seller, pick(L.sellerReply));
    }
    // bài của người chơi: NPC được trả lời phản hồi
    if (!target) return; // bình luận chung: không ai bắt buộc trả lời
    const npc = target.by;
    const deal = [...p.comments].reverse().find(c => c.by !== 'me' && c.by.name === npc.name && c.kind === 'buy' && c.status === 'open');
    if (deal) {
      const o = deal.offer, it = p.items[o.idx];
      if (n) {
        if (n <= o.price) { o.price = n; Feed.refreshComment(p, deal); return say(npc, fill(pick(L.agree), { price: n })); }
        if (n <= o.maxWill) { o.price = n; Feed.refreshComment(p, deal); return say(npc, fill(pick(L.agree), { price: n })); }
        o.haggle++;
        if (o.haggle >= 3 || Math.random() < 0.25) { deal.status = 'declined'; Feed.refreshComment(p, deal); return say(npc, pick(L.leave)); }
        const mid = Math.round(Math.min(o.maxWill, (o.price + n) / 2));
        o.price = Math.max(o.price, mid); Feed.refreshComment(p, deal);
        return say(npc, fill(pick(L.counter), { price: o.price }));
      }
      if (yes) return say(npc, pick(L.confirm));
      if (no) { deal.status = 'declined'; Feed.refreshComment(p, deal); return say(npc, pick(L.declined)); }
      return say(npc, pick(L.chatBack));
    }
    // NPC chỉ bình luận chơi: có thể chuyển thành mua
    const it = p.items.find(i => i.left > 0);
    if (n && it) {
      const V = marketValue(it.cid), maxWill = Math.round(V * rand(0.8, 1.35));
      if (n <= maxWill) {
        return this.addComment(p, { id: uid(), t: Date.now(), by: npc, kind: 'buy', status: 'open', replyTo: mine.id, offer: { idx: p.items.indexOf(it), qty: 1, price: n, maxWill, haggle: 0 },
          text: fill(pick(L.agree), { price: n }) });
      }
      return say(npc, `${n} hơi cao với mình, ${Math.round(maxWill * 0.9)} thì mình lấy 1 lá ${CARD_BY_ID[it.cid].name}`);
    }
    if (/còn/.test(low) && it && Math.random() < 0.6) return this.npcBuyFrom(p, npc, mine);
    return say(npc, pick(L.chatBack));
  },
  npcBuyFrom(p, npc, target) {
    const it = p.items.find(i => i.left > 0); if (!it) return;
    const price = Math.round(it.price * rand(0.8, 1));
    this.addComment(p, { id: uid(), t: Date.now(), by: npc, kind: 'buy', status: 'open', replyTo: target.id, offer: { idx: p.items.indexOf(it), qty: 1, price, maxWill: Math.round(price * 1.1), haggle: 0 },
      text: fill(pick(L.buyLow), { qty: 1, card: CARD_BY_ID[it.cid].name, price }) });
  },

  // ----- chốt đơn -----
  accept(p, c) {
    if (c.status !== 'open') return;
    const o = c.offer, it = p.items[o.idx];
    if (c.kind === 'buy') {
      if (it.left < o.qty) return toast('Không đủ số lượng trong bài.', 'warn');
      const sell = it.uids.splice(0, o.qty);
      State.cards = State.cards.filter(x => !sell.includes(x.uid));
      it.left -= o.qty;
      const total = o.price * o.qty;
      c.status = 'done';
      State.stats.sold += o.qty; State.stats.earned += total;
      Sound.coin();
      addMoney(total, `Bán ${o.qty}× ${CARD_BY_ID[it.cid].name} cho ${c.by.name}: ${total} xu`);
      this.addComment(p, { id: uid(), t: Date.now(), by: 'sys', kind: 'sys', replyTo: c.id, text: `Đã chốt đơn với ${c.by.name}: ${o.qty} × ${CARD_BY_ID[it.cid].name} = ${fmt(total)} xu` });
      setTimeout(() => this.addComment(p, { id: uid(), t: Date.now(), by: c.by, kind: 'chat', text: pick(L.thanks), replyTo: c.id }), 1500);
    } else if (c.kind === 'trade') {
      if (it.left < 1) return toast('Lá này đã hết.', 'warn');
      if (o.cash < 0 && State.money < -o.cash) return toast('Không đủ xu để bù.', 'warn');
      const give = it.uids.splice(0, 1);
      State.cards = State.cards.filter(x => !give.includes(x.uid));
      it.left -= 1;
      const got = { uid: uid(), id: o.card, cut: null, got: Date.now(), from: c.by.name };
      State.cards.push(got);
      State.stats.traded++;
      c.status = 'done';
      if (o.cash) addMoney(o.cash);
      Sound.rare();
      this.addComment(p, { id: uid(), t: Date.now(), by: 'sys', kind: 'sys', replyTo: c.id, text: `Đã đổi 1 ${CARD_BY_ID[it.cid].name} lấy ${CARD_BY_ID[o.card].name} với ${c.by.name}${o.cash ? ` (${o.cash > 0 ? '+' : ''}${o.cash} xu)` : ''}` });
      pushLog(`Đổi ${CARD_BY_ID[it.cid].name} lấy ${CARD_BY_ID[o.card].name} với ${c.by.name}`);
    } else if (c.kind === 'sell') {
      this.buy(p, o.idx, o.price, c);
      return;
    }
    if (p.items.every(i => i.left <= 0)) { p.ended = true; p.soldOut = true; }
    // các đề nghị không còn đủ hàng thì đóng lại
    p.comments.forEach(x => { if ((x.kind === 'buy' || x.kind === 'trade') && x.status === 'open' && p.items[x.offer.idx].left < (x.offer.qty || 1)) { x.status = 'expired'; Feed.refreshComment(p, x); } });
    Feed.refreshComment(p, c); Feed.refreshPost(p);
    save(); updateHUD();
  },
  decline(p, c) {
    if (c.status !== 'open') return;
    c.status = 'declined';
    Feed.refreshComment(p, c);
    if (Math.random() < 0.6) setTimeout(() => this.addComment(p, { id: uid(), t: Date.now(), by: c.by, kind: 'chat', text: pick(L.declined), replyTo: c.id }), 1200);
    save(); updateHUD();
  },
  // người chơi mua từ bài NPC
  buy(p, idx, price, dealComment) {
    const it = p.items[idx];
    if (!it || it.left <= 0) return toast('Lá này đã bán hết.', 'warn');
    if (State.money < price) { Sound.bad(); return toast(`Không đủ xu! Cần ${fmt(price)} xu.`, 'warn'); }
    State.money -= price;
    it.left--;
    State.cards.push({ uid: uid(), id: it.cid, cut: null, got: Date.now(), from: p.by.name });
    if (dealComment) { dealComment.status = 'done'; Feed.refreshComment(p, dealComment); }
    Sound.coin(); updateHUD();
    pushLog(`Mua ${CARD_BY_ID[it.cid].name} của ${p.by.name}: ${price} xu`);
    const sys = { id: uid(), t: Date.now(), by: 'sys', kind: 'sys', replyTo: dealComment ? dealComment.id : null, text: `Bạn đã mua 1 × ${CARD_BY_ID[it.cid].name} giá ${fmt(price)} xu` };
    this.addComment(p, sys);
    setTimeout(() => this.addComment(p, { id: uid(), t: Date.now(), by: p.by, kind: 'chat', text: pick(L.sellerThanks), replyTo: sys.id }), 1200);
    if (p.items.every(i => i.left <= 0)) { p.ended = true; p.soldOut = true; }
    Feed.refreshPost(p);
    save();
  },
  unreadTotal() { return (State.posts || []).reduce((s, p) => s + (p.by === 'me' ? p.unread || 0 : 0), 0); },
};

function npcGen() {
  const typeKey = pick(Object.keys(NPC_TYPES));
  return { name: pick(NPC_NAMES), type: typeKey, hue: randi(0, 359) };
}

// ---------------- giao diện feed (cập nhật từng phần, không vẽ lại cả trang) ----------------
const Feed = {
  filter: 'all',
  pendingNew: 0,
  root() { return UI.tab === 'market' ? $('#feed') : null; },

  render(v) {
    v.innerHTML = `
      <div class="feed-wrap">
        <div class="feed-head"><h2>Chợ</h2><p class="sub">Đăng bài bán thẻ, người chơi khác sẽ vào bình luận, trả giá, khen chê. Bạn trả lời họ như mạng xã hội thật.</p></div>
        <div class="composer-bar" id="composer-bar"><span class="av me">B</span><button class="cb-input">Hôm nay bán thẻ gì?</button><button class="btn gold" id="cb-add">${ICONS.plus}<span>Đăng</span></button></div>
        <div class="feed-tabs">
          <button data-f="all">Tất cả</button><button data-f="me">Bài của tôi</button><button data-f="npc">Đang bán</button>
        </div>
        <button class="new-pill" id="new-pill" hidden></button>
        <div id="feed" class="feed"></div>
      </div>`;
    $('#cb-add', v).onclick = () => Composer.open();
    $('.cb-input', v).onclick = () => Composer.open();
    $$('.feed-tabs button', v).forEach(b => { b.classList.toggle('on', b.dataset.f === this.filter); b.onclick = () => { this.filter = b.dataset.f; this.render(v); }; });
    $('#new-pill', v).onclick = () => { this.pendingNew = 0; this.render(v); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    this.pendingNew = 0;
    const feed = $('#feed', v);
    const list = State.posts.filter(p => this.filter === 'all' || (this.filter === 'me' ? p.by === 'me' : p.by !== 'me'));
    if (!list.length) feed.innerHTML = `<div class="empty">${this.filter === 'me' ? 'Bạn chưa có bài đăng nào.' : 'Chưa có bài nào.'}</div>`;
    list.forEach(p => feed.appendChild(this.postEl(p)));
  },

  postEl(p) {
    const el = document.createElement('article');
    el.className = 'post' + (p.open ? ' open' : '') + (p.ended ? ' ended' : '');
    el.dataset.id = p.id;
    const mine = p.by === 'me';
    const who = mine ? '<span class="av me">B</span>' : `<span class="av" style="--h:${p.by.hue}">${esc(p.by.name[0])}</span>`;
    el.innerHTML = `
      <header class="p-head">${who}
        <div class="p-who"><b>${esc(nameOf(p.by))}</b><small><time data-t="${p.t}">${ago(p.t)}</time> · ${mine ? (p.trade ? 'Bán & nhận đổi' : 'Bán') : esc(NPC_TYPES[p.by.type].label)}</small></div>
        <span class="p-state"></span>
        ${mine ? `<button class="icon-btn p-del" title="Gỡ bài">${ICONS.close}</button>` : ''}
      </header>
      ${p.caption ? `<p class="p-cap">${esc(p.caption)}</p>` : ''}
      <div class="p-items"></div>
      <div class="p-stats"></div>
      <div class="p-actions">
        <button class="pa-like">${ICONS.heart}<span>Thích</span></button>
        <button class="pa-cmt">${ICONS.comment}<span>Bình luận</span></button>
      </div>
      <div class="p-comments">
        <div class="c-preview"></div>
        <button type="button" class="c-hide">${ICONS.chevUp}<span>Ẩn bình luận</span></button>
        <div class="c-list"></div>
        <button type="button" class="c-hide c-hide-b">${ICONS.chevUp}<span>Ẩn bình luận</span></button>
        <form class="c-form" autocomplete="off"><span class="av me sm">B</span><div class="c-input-wrap"><input class="c-input" maxlength="200" placeholder="Viết bình luận…"></div><button class="c-send" aria-label="Gửi">${ICONS.send}</button></form>
      </div>`;
    this.fillItems(el, p);
    this.fillState(el, p);
    this.updateStats(p, el);
    this.fillComments(el, p);
    // sự kiện
    el.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('.p-del')) return UI.confirm('Gỡ bài này? Các thẻ chưa bán sẽ trở về bộ sưu tập.', () => { Social.remove(p); el.remove(); updateHUD(); });
      if (t.closest('.pa-like')) { p.liked = !p.liked; p.likes += p.liked ? 1 : -1; this.updateStats(p); save(); return; }
      if (t.closest('.c-hide') || (p.open && (t.closest('.pa-cmt') || t.closest('.p-stats .c-more')))) { this.collapse(el, p); return; }
      if (t.closest('.pa-cmt') || t.closest('.c-more')) { this.setOpen(p, true); if (t.closest('.pa-cmt')) $('.c-input', el).focus({ preventScroll: true }); return; }
      const buyB = t.closest('[data-buy]'); if (buyB) return Social.buy(p, +buyB.dataset.buy, p.items[+buyB.dataset.buy].price);
      const act = t.closest('[data-act]');
      const more = t.closest('.more-replies');
      if (more) { this.expanded.add(more.dataset.root); const th = more.closest('.thread'); const root = p.comments.find(x => x.id === more.dataset.root); if (th && root) keepScroll(el, () => th.replaceWith(this.threadEl(p, root))); return; }
      if (act) {
        const c = p.comments.find(x => x.id === act.closest('.cmt').dataset.id);
        if (!c) return;
        if (act.dataset.act === 'ok') Social.accept(p, c);
        if (act.dataset.act === 'no') Social.decline(p, c);
        if (act.dataset.act === 'reply') this.replyTo(el, p, c);
        return;
      }
      if (t.closest('.c-form, .p-comments, button, input, a')) return;
      this.setOpen(p, !p.open);
    });
    $('.c-form', el).addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('.c-input', el), text = inp.value;
      if (!text.trim()) return;
      inp.value = '';
      if (!p.open) this.setOpen(p, true);
      Social.playerComment(p, text, null);
    });
    return el;
  },
  fillItems(el, p) {
    const box = $('.p-items', el);
    box.innerHTML = '';
    p.items.forEach((it, i) => {
      const c = CARD_BY_ID[it.cid];
      const d = document.createElement('div');
      d.className = 'p-item' + (it.left <= 0 ? ' sold' : '');
      d.appendChild(cardEl({ uid: '', id: it.cid, cut: null }, { size: 'sm' }));
      d.insertAdjacentHTML('beforeend', `<div class="pi-info"><b>${esc(c.name)}</b> <span class="tag r-${c.r}">${c.r}</span>
        <div class="pi-price">${fmt(it.price)} xu<small>/lá</small></div>
        <small class="pi-left">${it.left > 0 ? `còn ${it.left}/${it.qty}` : 'đã hết'}</small>
        ${p.by !== 'me' && it.left > 0 && !p.ended ? `<button class="btn sm gold" data-buy="${i}">Mua</button>` : ''}</div>`);
      box.appendChild(d);
    });
  },
  fillState(el, p) {
    const s = $('.p-state', el);
    s.textContent = p.soldOut ? 'Đã bán hết' : p.ended ? 'Đã kết thúc' : '';
    el.classList.toggle('ended', !!p.ended);
  },
  updateStats(p, el) {
    el = el || this.el(p); if (!el) return;
    const n = p.comments.filter(c => c.kind !== 'sys').length;
    const sold = p.items.reduce((s, it) => s + (it.qty - it.left), 0);
    $('.p-stats', el).innerHTML = `<span>${ICONS.heartFill} ${p.likes}</span><span class="c-more">${n} bình luận</span>${sold ? `<span>Đã bán ${sold}</span>` : ''}`;
    $('.pa-like', el).classList.toggle('on', !!p.liked);
  },
  el(p) { const r = this.root(); return r && r.querySelector(`.post[data-id="${p.id}"]`); },

  // ----- luồng bình luận kiểu mạng xã hội: bình luận gốc + trả lời thụt vào bên dưới -----
  expanded: new Set(),
  isDeal(c) { return (c.kind === 'buy' || c.kind === 'trade' || c.kind === 'sell') && c.status === 'open'; },
  rootOf(p, c) {
    let cur = c;
    for (let i = 0; i < 12 && cur.replyTo; i++) { const par = p.comments.find(x => x.id === cur.replyTo); if (!par) break; cur = par; }
    return cur;
  },
  // gốc: đề nghị mua/đổi đang mở lên đầu (mới nhất trước), còn lại theo thời gian
  roots(p) {
    const roots = p.comments.filter(c => this.rootOf(p, c) === c);
    return [...roots.filter(c => this.isDeal(c)).sort((a, b) => b.t - a.t), ...roots.filter(c => !this.isDeal(c))];
  },
  repliesOf(p, root) { return p.comments.filter(c => c !== root && this.rootOf(p, c) === root).sort((a, b) => a.t - b.t); },
  threadEl(p, root) {
    const th = document.createElement('div');
    th.className = 'thread'; th.dataset.root = root.id;
    th.appendChild(this.cmtEl(p, root));
    const reps = this.repliesOf(p, root);
    const box = document.createElement('div');
    box.className = 'replies';
    let show = reps;
    if (reps.length > 3 && !this.expanded.has(root.id)) {
      show = reps.slice(-2);
      box.insertAdjacentHTML('beforeend', `<button class="more-replies" data-root="${root.id}">${ICONS.reply}<span>Xem thêm ${reps.length - 2} phản hồi</span></button>`);
    }
    show.forEach(c => box.appendChild(this.cmtEl(p, c, false, root)));
    th.appendChild(box);
    return th;
  },
  fillComments(el, p) {
    const list = $('.c-list', el), prev = $('.c-preview', el);
    list.innerHTML = ''; prev.innerHTML = '';
    if (p.open) {
      this.roots(p).forEach(r => list.appendChild(this.threadEl(p, r)));
      if (p.by === 'me') { p.unread = 0; updateHUD(); }
    } else {
      const top = this.roots(p)[0];
      if (top) prev.appendChild(this.cmtEl(p, top, true));
      const n = p.comments.filter(c => c.kind !== 'sys').length;
      if (n > 1) prev.insertAdjacentHTML('beforeend', `<button class="c-more">Xem tất cả ${n} bình luận${p.unread ? ` · <b>${p.unread} đề nghị mới</b>` : ''}</button>`);
    }
  },
  // thu gọn bình luận; nếu đầu bài đã trôi khỏi màn hình thì kéo về đầu bài để không bị lạc chỗ
  collapse(el, p) {
    this.setOpen(p, false);
    const r = el.getBoundingClientRect(), top = (document.querySelector('#hud') || {}).offsetHeight || 0;
    if (r.top < top) window.scrollBy({ top: r.top - top - 8 });
  },
  setOpen(p, open) {
    p.open = open;
    const el = this.el(p); if (!el) return;
    el.classList.toggle('open', open);
    keepScroll(el, () => this.fillComments(el, p));
  },
  cmtEl(p, c, compact, root) {
    const d = document.createElement('div');
    d.dataset.id = c.id;
    const deal = c.kind === 'buy' || c.kind === 'trade' || c.kind === 'sell';
    const isReply = !!root || (!compact && this.rootOf(p, c) !== c);
    d.className = `cmt k-${c.kind}${deal ? ' deal s-' + c.status : ''}${c.by === 'me' ? ' mine' : ''}${compact ? ' compact' : ''}${isReply ? ' reply' : ''}`;
    if (c.kind === 'sys') { d.innerHTML = `<div class="sys">${ICONS.check}<span>${esc(c.text)}</span></div>`; return d; }
    const who = c.by === 'me' ? '<span class="av me sm">B</span>' : `<span class="av sm" style="--h:${c.by.hue}">${esc(c.by.name[0])}</span>`;
    // trả lời một phản hồi (không phải bình luận gốc) thì hiện @tên như Facebook
    const par = c.replyTo ? p.comments.find(x => x.id === c.replyTo) : null;
    const rt = isReply ? (root || this.rootOf(p, c)) : null;
    const mention = par && par !== rt && par.by !== 'sys' ? `<span class="c-mention">@${esc(nameOf(par.by))}</span> ` : '';
    let dealBox = '';
    if (deal) {
      const o = c.offer, it = p.items[o.idx], card = CARD_BY_ID[it.cid];
      let line = '';
      if (c.kind === 'buy') line = `Mua <b>${o.qty} × ${esc(card.name)}</b> · <b class="gold">${fmt(o.price)} xu/lá</b> = ${fmt(o.price * o.qty)} xu ${o.price >= it.price ? '<span class="good">đúng giá</span>' : `<small>(bạn đặt ${fmt(it.price)})</small>`}`;
      if (c.kind === 'trade') { const tc = CARD_BY_ID[o.card]; line = `Đổi 1 <b>${esc(card.name)}</b> lấy <b>${esc(tc.name)}</b> <span class="tag r-${tc.r}">${tc.r}</span> <small>(${fmt(marketValue(tc.id))} xu)</small>${o.cash > 0 ? ` <span class="good">+${o.cash} xu</span>` : o.cash < 0 ? ` <span class="bad">bạn bù ${-o.cash} xu</span>` : ''}`; }
      if (c.kind === 'sell') line = `Bán cho bạn 1 × <b>${esc(card.name)}</b> giá <b class="gold">${fmt(o.price)} xu</b>`;
      const st = { open: '', done: 'Đã chốt', declined: 'Đã từ chối', expired: 'Hết hiệu lực' }[c.status] || '';
      const btns = c.status === 'open' && !compact
        ? (c.kind === 'sell' ? `<button class="btn sm gold" data-act="ok">Mua giá này</button>` : `<button class="btn sm gold" data-act="ok">${c.kind === 'buy' ? 'Chốt đơn' : 'Đồng ý đổi'}</button><button class="btn sm" data-act="reply">Mặc cả</button><button class="btn sm ghost" data-act="no">Từ chối</button>`)
        : '';
      dealBox = `<div class="deal-box"><div class="deal-line">${line}</div>${st ? `<span class="deal-st">${st}</span>` : ''}${btns ? `<div class="deal-btns">${btns}</div>` : ''}</div>`;
    }
    d.innerHTML = `${who}<div class="c-body"><div class="bubble"><b class="c-name">${esc(nameOf(c.by))}</b><p>${mention}${esc(c.text)}</p>${dealBox}</div>
      ${compact ? '' : `<div class="c-meta"><time data-t="${c.t}">${ago(c.t)}</time><button data-act="reply">Trả lời</button></div>`}</div>`;
    return d;
  },
  // ô trả lời hiện ngay dưới luồng của bình luận đó (như Facebook)
  replyTo(el, p, c) {
    if (!p.open) this.setOpen(p, true);
    const root = this.rootOf(p, c);
    const th = el.querySelector(`.thread[data-root="${root.id}"]`);
    if (!th) return;
    el.querySelectorAll('.r-form').forEach(f => f.remove());
    const f = document.createElement('form');
    f.className = 'r-form'; f.autocomplete = 'off';
    const who = c.by === 'me' ? '' : nameOf(c.by);
    f.innerHTML = `<span class="av me sm">B</span><div class="c-input-wrap"><div class="r-to">Trả lời <b>${esc(nameOf(c.by))}</b> <button type="button" class="r-cancel">Huỷ</button></div>
      <input class="c-input" maxlength="200" placeholder="${c.kind === 'buy' ? 'Nhập giá bạn muốn (vd: 80) hoặc trả lời…' : 'Viết phản hồi…'}"></div><button class="c-send" aria-label="Gửi">${ICONS.send}</button>`;
    $('.replies', th).appendChild(f);
    const inp = $('input', f);
    inp.focus({ preventScroll: true });
    f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    $('.r-cancel', f).onclick = () => f.remove();
    f.addEventListener('submit', e => {
      e.preventDefault();
      const text = inp.value.trim(); if (!text) return;
      f.remove();
      Social.playerComment(p, text, c);
    });
    void who;
  },

  // ----- cập nhật trực tiếp -----
  commentAdded(p, c) {
    const el = this.el(p); if (!el) return;
    this.updateStats(p, el);
    if (!p.open) { keepScroll(el, () => this.fillComments(el, p)); return; }
    const list = $('.c-list', el);
    const root = this.rootOf(p, c);
    keepScroll(el, () => {
      if (root === c) {
        const th = this.threadEl(p, c);
        th.firstChild.classList.add('fresh');
        if (this.isDeal(c)) list.insertBefore(th, list.firstChild); // đề nghị mua/đổi hiện lên đầu
        else list.appendChild(th);
      } else {
        const th = list.querySelector(`.thread[data-root="${root.id}"]`);
        if (!th) { this.fillComments(el, p); return; }
        const node = this.cmtEl(p, c, false, root);
        node.classList.add('fresh');
        const box = $('.replies', th), form = $('.r-form', box);
        if (form) box.insertBefore(node, form); else box.appendChild(node);
      }
    });
    if (p.by === 'me' && c.by !== 'me') { p.unread = 0; updateHUD(); }
  },
  refreshComment(p, c) {
    const el = this.el(p); if (!el) return;
    const old = el.querySelector(`.cmt[data-id="${c.id}"]`);
    if (!old) return;
    const root = this.rootOf(p, c);
    keepScroll(el, () => old.replaceWith(this.cmtEl(p, c, old.classList.contains('compact'), root !== c ? root : undefined)));
  },
  refreshPost(p) {
    const el = this.el(p); if (!el) return;
    keepScroll(el, () => { this.fillItems(el, p); this.fillState(el, p); this.updateStats(p, el); });
  },
  newPostArrived(p) {
    const pill = this.root() && $('#new-pill');
    if (!pill || this.filter === 'me') return;
    this.pendingNew++;
    pill.hidden = false; pill.textContent = `↑ ${this.pendingNew} bài mới`;
  },
  tickTimes() { const r = this.root(); if (r) $$('time[data-t]', r).forEach(t => t.textContent = ago(+t.dataset.t)); },
};

// Giữ nguyên vị trí đọc khi chèn/xoá nội dung phía trên (không nhảy màn hình)
function keepScroll(scope, fn) {
  // neo vào bình luận (hoặc bài) đầu tiên đang nằm trong màn hình
  const vis = n => { const r = n.getBoundingClientRect(); return r.top >= 56 && r.top < innerHeight; };
  const cmts = [...document.querySelectorAll('#feed .cmt')], posts = [...document.querySelectorAll('#feed .post')];
  const anchor = cmts.find(vis) || posts.find(vis) || posts.find(n => n.getBoundingClientRect().bottom > 70);
  const top = anchor ? anchor.getBoundingClientRect().top : 0;
  fn();
  if (anchor && anchor.isConnected) {
    const d = anchor.getBoundingClientRect().top - top;
    if (Math.abs(d) > 1) window.scrollBy(0, d);
  }
}

// ---------------- soạn bài đăng ----------------
const Composer = {
  open(presetId) {
    const sel = new Map(); // cid -> {qty, price}
    const avail = () => {
      const m = new Map();
      State.cards.forEach(c => { if (!c.cut && !isListed(c.uid)) m.set(c.id, (m.get(c.id) || 0) + 1); });
      return m;
    };
    const A = avail();
    if (presetId && A.get(presetId)) sel.set(presetId, { qty: 1, price: marketValue(presetId) });
    const ideas = ['Pass lại giá hữu nghị, ai cần ib nha', 'Dọn bộ sưu tập, thẻ mới mở bọc sleeve ngay', 'Cần xu mở box, bán nhanh!', 'Hàng đẹp giá mềm, chốt nhanh có quà', 'Lá này đẹp nhưng trùng nên nhượng lại'];
    const m = UI.modal(`<div class="composer">
      <h3>Tạo bài đăng</h3>
      <div class="cp-sec"><div class="cp-label">1. Chọn thẻ muốn bán</div><div class="cp-pick"></div></div>
      <div class="cp-sec"><div class="cp-label">2. Số lượng và giá mỗi lá</div><div class="cp-sel"></div></div>
      <div class="cp-sec"><div class="cp-label">3. Viết caption</div>
        <textarea class="cp-cap" maxlength="280" rows="3" placeholder="Giới thiệu thẻ của bạn…"></textarea>
        <div class="cp-ideas">${ideas.map(t => `<button type="button">${esc(t)}</button>`).join('')}</div>
        <label class="switch sm"><input type="checkbox" class="cp-trade"><span></span><em>Nhận trao đổi thẻ</em></label>
      </div>
      <div class="sum-btns"><button class="btn ghost cp-cancel">Huỷ</button><button class="btn gold cp-post">Đăng bài</button></div>
    </div>`);
    const pickBox = $('.cp-pick', m), selBox = $('.cp-sel', m);
    const drawPick = () => {
      pickBox.innerHTML = '';
      const ids = [...A.keys()].sort((a, b) => marketValue(b) - marketValue(a));
      if (!ids.length) { pickBox.innerHTML = '<div class="empty sm">Bạn chưa có thẻ nguyên vẹn nào để bán. Mở thêm pack nhé!</div>'; return; }
      ids.forEach(id => {
        const c = CARD_BY_ID[id];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cp-card' + (sel.has(id) ? ' on' : '');
        b.style.backgroundImage = `url('${cardArt(id)}')`;
        b.innerHTML = `<span class="tag r-${c.r}">${c.r}</span><b>×${A.get(id)}</b><em>${esc(c.name)}</em>`;
        b.onclick = () => { if (sel.has(id)) sel.delete(id); else sel.set(id, { qty: 1, price: marketValue(id) }); drawPick(); drawSel(); };
        pickBox.appendChild(b);
      });
    };
    const drawSel = () => {
      selBox.innerHTML = sel.size ? '' : '<div class="cp-hint">Chạm vào thẻ ở trên để thêm vào bài.</div>';
      sel.forEach((s, id) => {
        const c = CARD_BY_ID[id], max = A.get(id);
        const row = document.createElement('div');
        row.className = 'cp-row';
        row.innerHTML = `<div class="thumb r-${c.r}" style="background-image:url('${cardArt(id)}')"></div>
          <div class="cp-nm"><b>${esc(c.name)}</b><small>Giá gợi ý ${fmt(marketValue(id))} xu</small></div>
          <div class="stepper"><button type="button" data-d="-1">−</button><span>${s.qty}</span><button type="button" data-d="1">+</button></div>
          <label class="cp-price"><input type="number" min="1" value="${s.price}"><small>xu/lá</small></label>
          <button type="button" class="icon-btn cp-x">${ICONS.close}</button>`;
        row.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { s.qty = clamp(s.qty + +b.dataset.d, 1, max); drawSel(); });
        $('input', row).oninput = e => { s.price = Math.max(1, Math.round(+e.target.value || 1)); };
        $('.cp-x', row).onclick = () => { sel.delete(id); drawPick(); drawSel(); };
        selBox.appendChild(row);
      });
    };
    drawPick(); drawSel();
    $$('.cp-ideas button', m).forEach(b => b.onclick = () => { $('.cp-cap', m).value = b.textContent; });
    $('.cp-cancel', m).onclick = () => UI.closeModal();
    $('.cp-post', m).onclick = () => {
      if (!sel.size) return toast('Chọn ít nhất 1 thẻ để đăng.', 'warn');
      const items = [];
      sel.forEach((s, id) => items.push({ cid: id, price: s.price, uids: availableOf(id).slice(0, s.qty).map(c => c.uid) }));
      const cap = $('.cp-cap', m).value || pick(ideas);
      const p = Social.create(items, cap, $('.cp-trade', m).checked);
      UI.closeModal();
      toast('Đã đăng bài. Chờ người mua vào bình luận nhé!', 'ok');
      if (UI.tab !== 'market') UI.go('market');
      else { Feed.filter = Feed.filter === 'npc' ? 'all' : Feed.filter; UI.render(); }
      window.scrollTo({ top: 0 });
      return p;
    };
  },
};

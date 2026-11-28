// ===== Chợ: đăng bán, trao đổi, NPC trả giá / đề xuất đổi =====
'use strict';

const BUY_LINES = [
  'Lá này đẹp quá, mình trả {p} xu nhé!', 'Còn không bạn? {p} xu chốt luôn.', '{p} xu được không, mình đang gom bộ này.',
  'Giá hơi chát, mình xin {p} xu thôi.', 'Mình lấy với giá {p} xu, giao dịch nhanh.', 'Cho mình xin giá {p} xu nha 🙏',
];
const BUYNOW_LINES = ['Chốt đúng giá {p} xu, không mặc cả!', 'OK giá {p} xu, mình lấy luôn!', 'Đúng giá đẹp, mình mua ngay {p} xu.'];
const TRADE_LINES = [
  'Đổi lá {c} của mình lấy lá này nhé?', 'Mình có {c}, đổi không bạn?', 'Lá {c} đổi lá của bạn, công bằng chứ?',
];

function isListed(cardUid) { return State.listings.some(l => l.cardUid === cardUid); }
function instByUid(u) { return State.cards.find(c => c.uid === u); }
function tradeableCards() { return State.cards.filter(c => !c.cut && !isListed(c.uid)); }

function createListing(cardUid, kind, opts) {
  const inst = instByUid(cardUid);
  if (!inst || inst.cut || isListed(cardUid)) return;
  const l = { uid: uid(), cardUid, kind, created: Date.now(), offers: [] };
  if (kind === 'sell') l.price = Math.max(1, Math.round(opts.price));
  else l.want = opts.want || { mode: 'any' };
  State.listings.push(l);
  pushLog(`Đăng ${kind === 'sell' ? 'bán' : 'trao đổi'} ${CARD_BY_ID[inst.id].name}${kind === 'sell' ? ' giá ' + l.price + ' xu' : ''}`);
  save(); updateHUD();
}
function removeListing(luid) {
  State.listings = State.listings.filter(l => l.uid !== luid);
  save(); updateHUD();
}

function npcGen() {
  const typeKey = pick(Object.keys(NPC_TYPES));
  const name = pick(NPC_NAMES);
  const hue = randi(0, 359);
  return { name, type: typeKey, hue };
}

// ---- NPC tick ----
const Market = {
  timer: null,
  start() {
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 2200);
  },
  tick() {
    const now = Date.now();
    let changed = false;
    let toasted = false;
    State.listings.forEach(l => {
      // hết hạn
      const before = l.offers.length;
      l.offers = l.offers.filter(o => o.exp > now);
      if (l.offers.length !== before) changed = true;
      if (l.offers.length >= 4) return;
      const inst = instByUid(l.cardUid);
      if (!inst) return;
      const o = l.kind === 'sell' ? this.trySell(l, inst) : this.tryTrade(l, inst);
      if (o) {
        o.id = uid(); o.t = now; o.exp = now + randi(28, 50) * 1000;
        l.offers.push(o); changed = true;
        const c = CARD_BY_ID[inst.id];
        if (toasted || (UI.tab === 'market' && !Opening.active)) return;
        toasted = true;
        Sound.pop();
        toast(`<b>${esc(o.npc.name)}</b> ${l.kind === 'sell' ? 'trả giá' : 'đề xuất đổi'} cho <b>${esc(c.name)}</b>`, 'info');
      }
    });
    if (changed) { save(); updateHUD(); if (UI.tab === 'market' && !UI.modalOpen) UI.renderMarketListings(); }
    else if (UI.tab === 'market') UI.updateOfferTimers();
  },
  trySell(l, inst) {
    const V = marketValue(inst.id);
    const ratio = l.price / V;
    const c = CARD_BY_ID[inst.id];
    const interest = 0.16 * clamp(1.7 - ratio, 0.04, 1.3) * (c.r === 'C' ? 0.8 : 1.15);
    if (Math.random() > interest) return null;
    const npc = npcGen();
    const T = NPC_TYPES[npc.type];
    let will = V * rand(T.buyMul[0], T.buyMul[1]) * (RARITY[c.r].order >= 2 ? T.likesRare : 1);
    const maxWill = will * rand(1.0, 1.18);
    if (will >= l.price) {
      return { npc, kind: 'buy', price: l.price, maxWill, msg: pick(BUYNOW_LINES).replace('{p}', fmt(l.price)) };
    }
    if (will < l.price * 0.45) return null;
    const p = Math.max(1, Math.round(will));
    return { npc, kind: 'buy', price: p, maxWill, msg: pick(BUY_LINES).replace('{p}', fmt(p)) };
  },
  tryTrade(l, inst) {
    if (Math.random() > 0.2) return null;
    const npc = npcGen();
    const mine = CARD_BY_ID[inst.id];
    const V = marketValue(inst.id);
    const w = l.want || { mode: 'any' };
    let candidates = CARDS.filter(c => c.id !== inst.id);
    // NPC có thẻ đúng yêu cầu?
    if (w.mode === 'card') {
      if (Math.random() < 0.45) candidates = [CARD_BY_ID[w.id]];
    } else if (w.mode === 'rarity') {
      const minO = RARITY[w.r].order;
      if (Math.random() < 0.6) candidates = candidates.filter(c => RARITY[c.r].order >= minO);
    } else if (w.mode === 'set') {
      candidates = candidates.filter(c => c.set === w.set);
    }
    // ưu tiên thẻ có giá trị gần
    candidates = candidates.filter(c => { const v = marketValue(c.id); return v >= V * 0.3 && v <= V * 3.5; });
    if (!candidates.length) candidates = CARDS.filter(c => c.id !== inst.id && Math.abs(RARITY[c.r].order - RARITY[mine.r].order) <= 1);
    if (!candidates.length) return null;
    const theirs = pick(candidates);
    const VX = marketValue(theirs.id);
    const matches = (w.mode === 'card' && theirs.id === w.id) || (w.mode === 'rarity' && RARITY[theirs.r].order >= RARITY[w.r].order) || (w.mode === 'set' && theirs.set === w.set) || w.mode === 'any';
    const o = { npc, kind: 'trade', card: theirs.id, cash: 0, extra: null, matches };
    const diff = VX - V;
    if (Math.abs(diff) <= Math.max(4, V * 0.15) || (matches && Math.abs(diff) <= V * 0.25)) {
      o.msg = w.mode === 'any' ? pick(TRADE_LINES).replace('{c}', theirs.name) : `Mình có đúng lá bạn cần (${theirs.name}). Đổi ngay luôn!`;
      return o;
    }
    if (diff < 0) {
      // thẻ NPC rẻ hơn → bù tiền
      o.cash = Math.round(-diff * rand(0.55, 1.0));
      o.msg = `Đổi lá ${theirs.name} + mình bù thêm ${fmt(o.cash)} xu nhé?`;
      if (o.cash < 2) o.cash = 0, o.msg = pick(TRADE_LINES).replace('{c}', theirs.name);
      return o;
    }
    // thẻ NPC đắt hơn → đòi điều kiện
    const pool = tradeableCards().filter(c => c.uid !== inst.uid);
    if (pool.length && Math.random() < 0.5) {
      // đòi thêm một thẻ cụ thể của người chơi
      const need = diff;
      const sorted = pool.slice().sort((a, b) => Math.abs(marketValue(a.id) - need) - Math.abs(marketValue(b.id) - need));
      const ex = sorted[0];
      o.extra = ex.uid; o.extraId = ex.id;
      o.msg = `Lá ${theirs.name} giá cao hơn. Đổi được nếu bạn gửi kèm lá ${CARD_BY_ID[ex.id].name} (${RARITY[CARD_BY_ID[ex.id].r].short}).`;
      return o;
    }
    o.cash = -Math.round(diff * rand(0.7, 1.05));
    o.msg = `Mình đổi lá ${theirs.name}, nhưng bạn bù thêm ${fmt(-o.cash)} xu nha.`;
    return o;
  },

  accept(luid, oid) {
    const l = State.listings.find(x => x.uid === luid);
    if (!l) return;
    const o = l.offers.find(x => x.id === oid);
    if (!o) return;
    const inst = instByUid(l.cardUid);
    if (!inst) { removeListing(luid); return; }
    const c = CARD_BY_ID[inst.id];
    if (o.kind === 'buy') {
      State.cards = State.cards.filter(x => x.uid !== inst.uid);
      removeListing(luid);
      State.stats.sold++; State.stats.earned += o.price;
      Sound.coin();
      addMoney(o.price, `Bán ${c.name} cho ${o.npc.name} giá ${o.price} xu`);
      toast(`Đã bán <b>${esc(c.name)}</b> cho ${esc(o.npc.name)}: +${fmt(o.price)} xu`, 'gold');
    } else {
      if (o.cash < 0 && State.money < -o.cash) return toast('Không đủ xu để bù.', 'warn');
      if (o.extra) {
        const ex = instByUid(o.extra);
        if (!ex || ex.cut || isListed(ex.uid)) return toast('Thẻ kèm theo không còn khả dụng.', 'warn');
        State.cards = State.cards.filter(x => x.uid !== ex.uid);
      }
      State.cards = State.cards.filter(x => x.uid !== inst.uid);
      const got = { uid: uid(), id: o.card, cut: null, got: Date.now(), from: o.npc.name };
      State.cards.push(got);
      removeListing(luid);
      State.stats.traded++;
      if (o.cash) addMoney(o.cash);
      pushLog(`Đổi ${c.name} lấy ${CARD_BY_ID[o.card].name} với ${o.npc.name}${o.cash ? ` (${o.cash > 0 ? '+' : ''}${o.cash} xu)` : ''}`);
      Sound.rare();
      save();
      UI.showGot(got);
    }
    UI.render();
  },
  decline(luid, oid) {
    const l = State.listings.find(x => x.uid === luid);
    if (!l) return;
    l.offers = l.offers.filter(x => x.id !== oid);
    save(); updateHUD(); UI.renderMarketListings();
  },
  // mặc cả: người chơi đưa giá mới
  counter(luid, oid, price) {
    const l = State.listings.find(x => x.uid === luid);
    const o = l && l.offers.find(x => x.id === oid);
    if (!o) return;
    price = Math.round(price);
    if (price <= o.price) { o.price = price; o.msg = `Ok, ${fmt(price)} xu chốt!`; }
    else if (price <= o.maxWill) {
      o.price = price; o.msg = pick([`Thôi được, ${fmt(price)} xu nhé.`, `Bạn khéo mặc cả ghê, ${fmt(price)} xu ok!`]);
      o.countered = true;
    } else if (Math.random() < 0.5 && !o.countered) {
      const mid = Math.round((o.price + Math.min(price, o.maxWill)) / 2);
      o.price = Math.max(o.price, mid); o.msg = `Cao quá, mình lên ${fmt(o.price)} xu là hết cỡ.`; o.countered = true;
    } else {
      l.offers = l.offers.filter(x => x.id !== oid);
      toast(`${esc(o.npc.name)} đã bỏ đi vì giá quá cao.`, 'warn');
      save(); UI.renderMarketListings();
      return;
    }
    o.exp = Date.now() + 30000;
    save(); UI.renderMarketListings();
  },
};

function quickSell(cardUid) {
  const inst = instByUid(cardUid);
  if (!inst || isListed(cardUid)) return;
  const v = inst.cut ? 0 : Math.max(1, Math.floor(marketValue(inst.id) * 0.4));
  State.cards = State.cards.filter(c => c.uid !== cardUid);
  if (v) { Sound.coin(); addMoney(v, `Bán nhanh ${CARD_BY_ID[inst.id].name} cho cửa hàng: ${v} xu`); }
  else { pushLog(`Vứt bỏ thẻ bị cắt ${CARD_BY_ID[inst.id].name}`); save(); }
}

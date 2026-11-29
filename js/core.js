// ===== Core: state, save, helpers, card rendering, sound =====
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => Math.round(n).toLocaleString('vi-VN');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// ---- icon nét mảnh (SVG inline, không dùng font icon) ----
const _svg = p => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICONS = {
  close: _svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  flip: _svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'),
  scissors: _svg('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.6 7.6L20 18M8.6 16.4L20 6"/>'),
  skip: _svg('<path d="M5 5l8 7-8 7z"/><path d="M13 5l6 7-6 7"/>'),
  shop: _svg('<path d="M4 7h16l-1.5 11a2 2 0 0 1-2 1.7H7.5a2 2 0 0 1-2-1.7z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>'),
  pack: _svg('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 6.5h12M6 17.5h12"/>'),
  binder: _svg('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>'),
  market: _svg('<path d="M7 7h11l-3-3M17 17H6l3 3"/>'),
  stats: _svg('<path d="M5 20V10M12 20V4M19 20v-7"/>'),
  sun: _svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: _svg('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  sound: _svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>'),
  mute: _svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  download: _svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  reply: _svg('<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 6 6v1"/>'),
  expand: _svg('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>'),
  shrink: _svg('<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>'),
  chevUp: _svg('<path d="M6 15l6-6 6 6"/>'),
  eye: _svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  live: _svg('<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/><circle cx="7.5" cy="10" r="1.2" fill="currentColor"/>'),
  help: _svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>'),
  plus: _svg('<path d="M12 5v14M5 12h14"/>'),
  heart: _svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  heartFill: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  comment: _svg('<path d="M4 5h16v11H9l-5 4z"/>'),
  send: _svg('<path d="M4 12l16-8-6 16-3-7z"/>'),
  check: _svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  reset: _svg('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>'),
};

const SAVE_KEY = 'tcg_pack_game_v1';

const State = {
  money: START_MONEY,
  packs: [],        // [{uid, type, forceSR}]
  boxes: [],        // [{uid, type}]
  cards: [],        // [{uid, id, cut:null|{y,a}, got:ts}]
  listings: [],
  posts: [],        // bài đăng chợ (xem market.js)
  log: [],
  stats: { opened: 0, cutPacks: 0, sold: 0, earned: 0, traded: 0 },
  settings: { rareLast: true, sound: true, openMode: 'tearH', theme: '' },
};

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(State)); } catch (e) { /* storage có thể bị chặn */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (typeof d !== 'object' || !d) return false;
    Object.assign(State, d);
    State.settings = Object.assign({ rareLast: true, sound: true, openMode: 'tearH' }, d.settings || {});
    State.stats = Object.assign({ opened: 0, cutPacks: 0, sold: 0, earned: 0, traded: 0 }, d.stats || {});
    // làm sạch dữ liệu không hợp lệ
    State.cards = (State.cards || []).filter(c => CARD_BY_ID[c.id]);
    State.packs = (State.packs || []).filter(p => PACKS[p.type]);
    State.boxes = (State.boxes || []).filter(b => BOXES[b.type]);
    State.listings = [];
    State.posts = (State.posts || []).filter(p => p && Array.isArray(p.items) && p.items.every(it => CARD_BY_ID[it.cid]));
    State.posts.forEach(p => p.items.forEach(it => { it.uids = (it.uids || []).filter(u => State.cards.some(c => c.uid === u)); }));
    return true;
  } catch (e) { return false; }
}
function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  location.reload();
}

// ---- giá trị thẻ ----
function marketValue(cardId) {
  const c = CARD_BY_ID[cardId];
  return Math.round(RARITY[c.r].base * c.factor);
}
function instValue(inst) {
  if (inst.cut) return 0;
  return marketValue(inst.id);
}

// ---- tiền ----
function addMoney(n, why) {
  State.money = Math.max(0, Math.round(State.money + n));
  if (why) pushLog(why);
  updateHUD();
  if (n > 0) floatText('+' + fmt(n) + ' xu', '#ffd84a');
  save();
}
function pushLog(msg) {
  State.log.unshift({ t: Date.now(), msg });
  State.log = State.log.slice(0, 60);
}

// ---- toast ----
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.innerHTML = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), 3200);
  setTimeout(() => el.remove(), 3800);
}
function floatText(text, color) {
  const el = document.createElement('div');
  el.className = 'float-text';
  el.textContent = text;
  el.style.color = color;
  const hud = $('#money');
  const r = hud.getBoundingClientRect();
  el.style.left = (r.left + r.width / 2) + 'px';
  el.style.top = (r.bottom + 4) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function updateHUD() {
  $('#money-val').textContent = fmt(State.money);
  const pc = State.packs.length + State.boxes.length;
  $('#nav-open .badge').textContent = pc || '';
  const offers = typeof Social !== 'undefined' ? Social.unreadTotal() : 0;
  $('#nav-market .badge').textContent = offers || '';
}

// ---- Card rendering ----
// opts: {size:'md'|'sm'|'lg', tilt:true, back:false}
function cardEl(inst, opts = {}) {
  const c = CARD_BY_ID[inst.id];
  const R = RARITY[c.r];
  const E = ELEMENTS[c.el];
  const wrap = document.createElement('div');
  wrap.className = `card r-${c.r} set-${c.set} k-${c.kind || 'char'} ${opts.size ? 'sz-' + opts.size : ''} ${c.full ? 'full' : ''} ${inst.cut ? 'is-cut' : ''}`;
  wrap.dataset.uid = inst.uid || '';
  const art = cardArt(c.id);
  const stars = '★'.repeat(R.order + 1);
  const face = `
    <div class="card-face">
      <div class="art" style="background-image:url('${art}')"></div>
      <div class="frame"></div>
      <div class="top-bar">
        <span class="el" style="--elc:${E.color}" title="${E.name}">${E.icon}</span>
        <span class="nm">${esc(c.name)}</span>
        <span class="rr">${R.short}</span>
      </div>
      <div class="info">
        <div class="ttl">${esc(c.title)}</div>
        <div class="qt">${c.quote ? `“${esc(c.quote)}”` : ""}</div>
        <div class="st">${c.kind === 'item' ? `<span>ATK <b>+${c.atk}</b></span><span class="stars">${stars}</span><span>HP <b>+${c.hp}</b></span>`
          : c.kind === 'scene' ? `<span class="kind-lb">Bối cảnh</span><span class="stars">${stars}</span>`
          : `<span>ATK <b>${c.atk}</b></span><span class="stars">${stars}</span><span>HP <b>${c.hp}</b></span>`}</div>
        <div class="foot"><span>${COLLECTIONS[c.set].name}</span><span>${c.custom ? '#' + (parseInt(c.id.split('_').pop(), 36) + 1) : c.id.toUpperCase()}</span></div>
      </div>
      <div class="holo"></div>
      <div class="glare"></div>
    </div>`;
  wrap.innerHTML = `<div class="card-inner">${face}<div class="card-back set-${c.set}" style="--cb1:${COLLECTIONS[c.set].accent || '#c9a24a'};--cb2:${COLLECTIONS[c.set].accent2 || '#f3e2a8'}"><div class="cb-logo">${COLLECTIONS[c.set].name}</div></div></div>`;
  if (inst.cut) applyCut(wrap, inst.cut);
  if (opts.tilt !== false) attachTilt(wrap);
  return wrap;
}

// ảnh của thẻ: thẻ tự tạo dùng ảnh nhúng sẵn, thẻ gốc dùng file trong assets
function cardArt(id) { const c = CARD_BY_ID[id]; return (c && c.img) || `assets/cards/${id}.webp`; }

// Thẻ bị kéo cắt: tách 2 mảnh theo đường cắt
function applyCut(wrap, cut) {
  const face = wrap.querySelector('.card-face');
  const y = cut.y * 100; // % chiều cao thẻ
  const dy = Math.tan(cut.a || 0) * 50; // độ nghiêng (theo % rộng)
  const y1 = clamp(y - dy, 2, 98), y2 = clamp(y + dy, 2, 98);
  const top = face.cloneNode(true);
  top.classList.add('cut-piece', 'cut-top');
  top.style.clipPath = `polygon(0 0,100% 0,100% ${y2}%,0 ${y1}%)`;
  face.classList.add('cut-piece', 'cut-bot');
  face.style.clipPath = `polygon(0 ${y1}%,100% ${y2}%,100% 100%,0 100%)`;
  face.parentNode.insertBefore(top, face);
  const line = document.createElement('div');
  line.className = 'cut-badge';
  line.textContent = 'ĐÃ BỊ CẮT';
  wrap.querySelector('.card-inner').appendChild(line);
}

// Nghiêng 3D theo chuột + hiệu ứng holo
function attachTilt(el) {
  let raf = 0;
  const move = e => {
    const r = el.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1);
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      el.style.setProperty('--rx', ((0.5 - py) * 18).toFixed(2) + 'deg');
      el.style.setProperty('--ry', ((px - 0.5) * 22).toFixed(2) + 'deg');
      el.style.setProperty('--px', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--py', (py * 100).toFixed(1) + '%');
      el.classList.add('tilting');
    });
  };
  const leave = () => {
    cancelAnimationFrame(raf);
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    el.classList.remove('tilting');
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
}

// ---- ảnh pack / hộp 3D (render WebGL 1 lần rồi cache) ----
function packImgEl(type, cls = '') {
  const im = document.createElement('img');
  im.className = 'pack-img ' + cls; im.alt = PACKS[type].name; im.draggable = false;
  PackArt.packImg(type).then(src => { if (src) im.src = src; });
  return im;
}
function boxImgEl(type, cls = '') {
  const im = document.createElement('img');
  im.className = 'box-img ' + cls; im.alt = BOXES[type].name; im.draggable = false;
  PackArt.boxImg(type).then(src => { if (src) im.src = src; });
  return im;
}

// ---- Âm thanh tổng hợp (WebAudio, không file ngoài) ----
const Sound = (() => {
  let ctx = null;
  const ac = () => {
    if (!State.settings.sound) return null;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    return ctx;
  };
  function noise(dur, f1, f2, vol = 0.25, q = 1) {
    const a = ac(); if (!a) return;
    const n = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, n, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * (Math.random() < 0.3 ? 1 : 0.4);
    const src = a.createBufferSource(); src.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f1, a.currentTime);
    bp.frequency.linearRampToValueAtTime(f2, a.currentTime + dur);
    const g = a.createGain(); g.gain.value = vol;
    src.connect(bp).connect(g).connect(a.destination); src.start();
  }
  function tone(freq, dur, type = 'sine', vol = 0.15, slide = 0) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, a.currentTime + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  }
  // âm thanh ghi âm thật: giải mã base64 → AudioBuffer (không cần tải file, chạy được cả file://)
  const bufs = {};
  function sample(name, vol = 0.9, rate = 1) {
    const a = ac(); if (!a || typeof SFX_DATA === 'undefined' || !SFX_DATA[name]) return false;
    const play = b => {
      const s = a.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
      const g = a.createGain(); g.gain.value = vol;
      s.connect(g).connect(a.destination); s.start();
    };
    if (bufs[name] instanceof AudioBuffer) { play(bufs[name]); return true; }
    if (!bufs[name]) {
      const bin = atob(SFX_DATA[name]), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      bufs[name] = a.decodeAudioData(u8.buffer).then(b => (bufs[name] = b)).catch(() => (bufs[name] = null));
    }
    if (bufs[name] && bufs[name].then) bufs[name].then(b => b && play(b));
    return true;
  }
  return {
    // vuốt thẻ: tiếng thật, đổi cao độ nhẹ mỗi lần cho tự nhiên
    swipe: (strength = 1) => { if (!sample('swipe', 0.26 + 0.14 * Math.min(1, strength), 0.94 + Math.random() * 0.12)) noise(0.12, 3000, 6000, 0.15, 0.7); },
    god: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.5 - i * 0.04, 'triangle', 0.07), i * 90)); setTimeout(() => noise(0.9, 5000, 9000, 0.06, 0.4), 500); },
    tear: () => noise(0.07, 2500, 4000, 0.12, 0.8),
    rip: () => noise(0.35, 1800, 5200, 0.3, 0.6),
    snip: () => { noise(0.05, 6000, 7000, 0.35, 4); setTimeout(() => noise(0.05, 5000, 6500, 0.3, 4), 70); },
    flip: () => noise(0.08, 900, 1600, 0.15, 1),
    coin: () => { tone(988, 0.08, 'square', 0.06); setTimeout(() => tone(1319, 0.25, 'square', 0.06), 80); },
    rare: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 90)),
    secret: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.13), i * 80)),
    bad: () => tone(220, 0.4, 'sawtooth', 0.08, 0.5),
    pop: () => tone(660, 0.06, 'sine', 0.1, 1.5),
  };
})();

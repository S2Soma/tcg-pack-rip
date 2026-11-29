// ===== Mở pack 3D (WebGL): xé ngang, xé dọc, bóc từ sau lưng, kéo cắt =====
'use strict';

// ---- sinh nội dung pack theo cách xếp cố định ----
function rollRarity(odds, onlySR) {
  let entries = Object.entries(odds);
  if (onlySR) entries = entries.filter(([k]) => k === 'SR' || k === 'SEC');
  const tot = entries.reduce((s, [, v]) => s + v, 0);
  let x = Math.random() * tot;
  for (const [k, v] of entries) { x -= v; if (x <= 0) return k; }
  return entries[entries.length - 1][0];
}
// God pack: hiếm gặp, mọi thẻ trong pack đều là SR hoặc SEC (ít nhất 1 SEC)
function godChance(type) { const P = PACKS[type]; return P.god ?? (P.slots.includes('HOLO') ? 1 / 150 : 1 / 250); }
function generatePack(type, forceSR, god) {
  const P = PACKS[type];
  const used = new Set();
  const out = [];
  const secAt = Math.floor(Math.random() * P.slots.length);
  P.slots.forEach((slot, i) => {
    let r = slot;
    if (god) r = i === secAt || Math.random() < 0.25 ? 'SEC' : 'SR';
    else if (slot === 'RARE') r = rollRarity(P.rareOdds, forceSR);
    else if (slot === 'HOLO') r = rollRarity(P.rareOdds, true);
    let pool = CARDS.filter(c => c.set === P.set && c.r === r);
    if (!pool.length) { // pack tự tạo có thể thiếu một độ hiếm: lấy độ hiếm gần nhất
      const all = CARDS.filter(c => c.set === P.set), o = RARITY[r].order;
      const d = Math.min(...all.map(c => Math.abs(RARITY[c.r].order - o)));
      pool = all.filter(c => Math.abs(RARITY[c.r].order - o) === d);
    }
    const fresh = pool.filter(c => !used.has(c.id));
    if (fresh.length) pool = fresh;
    const c = pick(pool);
    used.add(c.id);
    out.push({ uid: uid(), id: c.id, cut: null, got: Date.now() });
  });
  return out;
}
function rareLastOrder(list) {
  let best = 0;
  list.forEach((c, i) => { if (RARITY[CARD_BY_ID[c.id].r].order >= RARITY[CARD_BY_ID[list[best].id].r].order) best = i; });
  const arr = list.slice();
  const [b] = arr.splice(best, 1);
  arr.push(b);
  return arr;
}

const liveEmit = (ev, d) => { if (typeof Live !== 'undefined' && Live.on) Live.emit(ev, d); };
const FOV = 0.52;
const TEAR_Y = 0.105, TEAR_X = 0.87;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const nearFace = a => Math.round(a / Math.PI) * Math.PI;
// lò xo tắt dần: k độ cứng, c giảm chấn (đơn vị giây)
const Spr = (x = 0) => ({ x, v: 0, t: x });
function spring(s, k, c, dt) { s.v += ((s.t - s.x) * k - s.v * c) * dt; s.x += s.v * dt; }
const buzz = ms => { try { if (State.settings.haptic !== false && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (_) {} };

const Opening = {
  active: false,

  // ?godpack trên URL: pack mở tiếp theo chắc chắn là god pack (để xem thử hiệu ứng)
  takeTestGod() {
    if (!/[?&]godpack\b/.test(location.search)) return false;
    history.replaceState(null, '', location.pathname); return true;
  },
  ensureGL() {
    if (this.R || !GLR.supported) return !!this.R;
    try {
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'os-gl';
      this.R = new GLR(this.canvas);
      this.meshF = this.R.mesh(packGeom(1));
      this.meshB = this.R.mesh(packGeom(-1));
    } catch (e) { this.R = null; }
    return !!this.R;
  },

  start(packUid) {
    const p = State.packs.find(x => x.uid === packUid);
    if (!p) return;
    Object.assign(this, {
      active: true, packUid, type: p.type, forceSR: !!p.forceSR, client: p.client || null, god: !!p.god || Math.random() < godChance(p.type) || Opening.takeTestGod(),
      phase: 'idle', tear: null, cards: null, committed: false, cutInfo: null, gest: null, scissors: false,
      rot: 0, rotTarget: 0, tiltX: 0, hoverX: 0, hoverY: 0, tgtHX: 0, tgtHY: 0, bob: 0,
      flyStart: 0, fallStart: 0, enterStart: performance.now(), nudgeT: 0,
      ph: { rot: Spr(0), tilt: Spr(0), px: Spr(0), py: Spr(0), bx: Spr(0), by: Spr(0), tw: Spr(0), dent: Spr(0), flap: Spr(0), puff: Spr(0) },
      dentAt: [0, 0], dentFace: 1, lastT: 0, gyro: null, fall: null, _entKick: false,
    });
    const st = $('#open-stage');
    st.className = 'show';
    st.innerHTML = `
      <div class="os-top">
        <button class="icon-btn" id="os-close" aria-label="Đóng">${ICONS.close}</button>
        <div class="os-title"><b>${esc(PACKS[p.type].name)}</b><small>${esc(PACKS[p.type].layoutText)}</small></div>
        <button class="icon-btn" id="os-full" aria-label="Toàn màn hình" title="Toàn màn hình">${ICONS.expand}</button>
        <label class="switch sm" title="Sau khi xé, đưa thẻ hiếm nhất về cuối"><input type="checkbox" id="os-rarelast" ${State.settings.rareLast ? 'checked' : ''}><span></span><em>Hiếm cuối</em></label>
      </div>
      <div class="os-scene" id="os-scene">
        <svg class="os-svg" id="os-svg"><line id="os-cutline" x1="0" y1="0" x2="0" y2="0"/></svg>
        <div class="os-hint" id="os-hint"></div>
      </div>
      <div class="os-bottom" id="os-bottom">
        <button class="tool" id="os-flip">${ICONS.flip}<span>Lật</span></button>
        <button class="tool" id="os-scissors">${ICONS.scissors}<span>Kéo</span></button>
        <button class="tool" id="os-help">${ICONS.help}<span>Cách xé</span></button>
      </div>
      <div class="rv-row" id="rv-row"></div>`;
    document.body.classList.add('opening');
    this.scene = $('#os-scene');
    $('#os-close').onclick = () => this.close();
    $('#os-rarelast').onchange = e => { State.settings.rareLast = e.target.checked; save(); };
    $('#os-flip').onclick = () => { if (!this.tear && this.phase === 'idle') { this.rotTarget += Math.PI; Sound.flip(); this.hint(); } };
    $('#os-scissors').onclick = () => {
      if (this.tear || this.phase !== 'idle') return;
      this.scissors = !this.scissors;
      $('#os-scissors').classList.toggle('on', this.scissors);
      this.scene.classList.toggle('scissors', this.scissors);
      this.hint();
    };

    $('#os-help').onclick = () => showTearGuide();
    liveEmit('open', { type: p.type, client: p.client });
    $('#os-full').onclick = () => this.immersive(!st.classList.contains('immersive'));
    if (State.settings.immersive && !(typeof Live !== 'undefined' && Live.on)) this.immersive(true, true);
    this.startGyro();

    if (!this.ensureGL()) {
      this.cards = this.makeCards(); this.commit();
      this.phase = 'done';
      Reveal.prepare(this.cards, this.type, this.scene, 250, false, null);
      Reveal.settle(); Reveal.begin();
      return;
    }
    this.scene.insertBefore(this.canvas, this.scene.firstChild);
    this.canvas.style.display = '';
    this.hint();
    this.bind();
    PackArt.need(this.type).then(() => {
      this.texF = this.R.texture(() => PackArt.front(this.type), 'f' + this.type);
      this.texB = this.R.texture(() => PackArt.back(this.type), 'b' + this.type);
      cancelAnimationFrame(this.raf);
      const loop = now => { if (!this.active) return; this.render(now); if (this.phase !== 'done') this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop);
    });
  },

  close() {
    if (this.phase === 'opened' || this.phase === 'falling') return;
    liveEmit('close');
    this.active = false;
    cancelAnimationFrame(this.raf);
    if (this._unbind) { this._unbind(); this._unbind = null; }
    Reveal.reset();
    this.stopGyro();
    this.exitFull();
    const st = $('#open-stage');
    st.className = ''; st.innerHTML = '';
    document.body.classList.remove('opening');
    UI.render();
  },

  // ---- toàn màn hình: ẩn thanh trình duyệt (nếu được) và phóng to pack ----
  immersive(on, auto) {
    const st = $('#open-stage'); if (!st) return;
    st.classList.toggle('immersive', on);
    const b = $('#os-full'); if (b) { b.innerHTML = on ? ICONS.shrink : ICONS.expand; b.title = on ? 'Thoát toàn màn hình' : 'Toàn màn hình'; }
    if (!auto) { State.settings.immersive = on; save(); }
    const req = st.requestFullscreen || st.webkitRequestFullscreen;
    if (on && req && !(document.fullscreenElement || document.webkitFullscreenElement)) {
      try { const r = req.call(st, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } catch (_) {}
      if (!this._fsH) {
        this._fsH = () => { if (!(document.fullscreenElement || document.webkitFullscreenElement) && this._wasFs) { this._wasFs = false; st.classList.remove('immersive'); const bb = $('#os-full'); if (bb) bb.innerHTML = ICONS.expand; } else if (document.fullscreenElement || document.webkitFullscreenElement) this._wasFs = true; };
        document.addEventListener('fullscreenchange', this._fsH); document.addEventListener('webkitfullscreenchange', this._fsH);
      }
    } else if (!on) this.exitFull();
  },
  exitFull() {
    this._wasFs = false;
    if (this._fsH) { document.removeEventListener('fullscreenchange', this._fsH); document.removeEventListener('webkitfullscreenchange', this._fsH); this._fsH = null; }
    const ex = document.exitFullscreen || document.webkitExitFullscreen;
    if ((document.fullscreenElement || document.webkitFullscreenElement) && ex) { try { const r = ex.call(document); if (r && r.catch) r.catch(() => {}); } catch (_) {} }
  },
  // nghiêng điện thoại thì pack nghiêng theo và mép xé rủ theo trọng lực (máy không cần xin quyền)
  startGyro() {
    if (typeof DeviceOrientationEvent === 'undefined' || DeviceOrientationEvent.requestPermission) return;
    let base = null;
    this._gyroH = e => {
      if (e.beta == null) return;
      if (!base) base = [e.beta, e.gamma];
      this.gyro = [clamp((e.beta - base[0]) / 40, -1, 1), clamp((e.gamma - base[1]) / 40, -1, 1)];
    };
    window.addEventListener('deviceorientation', this._gyroH);
  },
  stopGyro() { if (this._gyroH) window.removeEventListener('deviceorientation', this._gyroH); this._gyroH = null; this.gyro = null; },

  flipped() { return Math.cos(this.rotTarget) < 0; },
  facing() { return Math.abs(this.rot - this.rotTarget) < 0.3 && Math.abs(this.rotTarget - nearFace(this.rotTarget)) < 0.01; },

  hint() {
    const h = $('#os-hint'); if (!h) return;
    if (this.phase !== 'idle') { h.textContent = ''; return; }
    if (this.scissors) h.textContent = 'Kéo một đường cắt ngang qua pack. Cắt ở mép răng cưa thì an toàn, cắt vào thân pack thì cắt luôn cả thẻ.';
    else if (this.tear) h.textContent = 'Kéo tiếp để xé hết.';
    else if (this.flipped()) h.textContent = 'Mặt sau · kéo từ đường dán giữa sang một bên để bóc · vẫn xé được mép và góc như mặt trước';
    else h.textContent = 'Vuốt ngang để xoay, vuốt mạnh để lật · xé bằng cách kéo từ mép/góc vào trong (bấm "Cách xé" để xem)';
  },

  // ---- toạ độ ----
  cam() {
    const c = this.canvas, w = c.clientWidth || 1, h = c.clientHeight || 1, asp = w / h;
    const imm = this.scene && this.scene.parentNode && (this.scene.parentNode.classList.contains('immersive') || this.scene.parentNode.classList.contains('lv-open'));
    let visH = PACK_H / (imm ? 0.8 : 0.66);
    const wf = imm ? 1.42 : 1.75;
    if (visH * asp < PACK_W * wf) visH = PACK_W * wf / asp;
    const D = visH / (2 * Math.tan(FOV / 2));
    return { w, h, asp, D, ppu: h / visH };
  },
  rel(e) {
    const r = this.canvas.getBoundingClientRect(), k = this.cam();
    let u = ((e.clientX - r.left - r.width / 2) / k.ppu) / PACK_W + 0.5;
    const v = ((e.clientY - r.top - r.height / 2) / k.ppu) / PACK_H + 0.5;
    if (this.flipped()) u = 1 - u;
    return { u, v };
  },

  bind() {
    const sc = this.scene;
    const move = e => {
      if (this.phase !== 'idle') return;
      if (this.gest) return this.onMove(e);
      if (e.pointerType === 'mouse') {
        const r = sc.getBoundingClientRect();
        this.tgtHY = ((e.clientX - r.left) / r.width - 0.5) * 0.45;
        this.tgtHX = ((e.clientY - r.top) / r.height - 0.5) * 0.3;
      }
    };
    const down = e => {
      if (this.phase !== 'idle' || e.button > 0) return;
      this.onDown(e);
      try { sc.setPointerCapture(e.pointerId); } catch (_) {}
    };
    const up = e => { if (this.gest) this.onUp(e); };
    const leave = () => { this.tgtHX = 0; this.tgtHY = 0; };
    sc.addEventListener('pointermove', move);
    sc.addEventListener('pointerdown', down);
    sc.addEventListener('pointerup', up);
    sc.addEventListener('pointercancel', up);
    sc.addEventListener('pointerleave', leave);
    this._unbind = () => {
      sc.removeEventListener('pointermove', move); sc.removeEventListener('pointerdown', down);
      sc.removeEventListener('pointerup', up); sc.removeEventListener('pointercancel', up); sc.removeEventListener('pointerleave', leave);
    };
  },

  onDown(e) {
    const { u, v } = this.rel(e);
    this.gest = { kind: 'pending', x: e.clientX, y: e.clientY, u0: u, v0: v, rot0: this.rotTarget, lx: e.clientX, lt: performance.now(), vx: 0 };
    this.press(u, v);
    if (this.scissors) {
      if (!this.facing()) { this.gest = null; return toast('Chờ pack quay thẳng rồi hãy cắt.', 'warn'); }
      const r = this.scene.getBoundingClientRect();
      this.gest.kind = 'cut';
      this.cut = { x1: e.clientX - r.left, y1: e.clientY - r.top, sx: e.clientX, sy: e.clientY };
      const ln = $('#os-cutline');
      ['x1', 'x2'].forEach(a => ln.setAttribute(a, this.cut.x1));
      ['y1', 'y2'].forEach(a => ln.setAttribute(a, this.cut.y1));
      $('#os-svg').classList.add('drawing');
      return;
    }
    if (this.tear) {
      // tiếp tục vết xé đang dở
      this.gest.kind = 'tear';
      if (this.tear.kind === 'back') this.tear.su = u - this.tear.side * this.tear.p * 0.5;
    }
  },

  // ngón tay ấn vào túi: lõm xuống dưới tay, buông ra thì nảy lại
  press(u, v) {
    const ph = this.ph, on = u > 0.03 && u < 0.97 && v > 0.04 && v < 0.96 && !this.scissors;
    if (!on) { ph.dent.t = 0; return; }
    this.dentAt = [(u - 0.5) * PACK_W, (0.5 - v) * PACK_H];
    this.dentFace = this.flipped() ? -1 : 1;
    ph.dent.t = 0.55;
  },
  classify(e) {
    const g = this.gest;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) < 10) return;
    const { u, v } = this.rel(e);
    const du = u - g.u0, dv = v - g.v0, u0 = g.u0, v0 = g.v0;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    const horiz = ax > ay * 1.7, vert = ay > ax * 1.7, diag = !horiz && !vert;
    g.kind = 'rotate';
    if (!this.facing()) return;
    const nearL = u0 < 0.2 && u0 > -0.6, nearR = u0 > 0.8 && u0 < 1.6;
    const nearT = v0 < 0.18 && v0 > -0.4, nearB = v0 > 0.82 && v0 < 1.4;
    if (horiz) {
      const inTop = x => x > -0.09 && x < 0.15, inBot = x => x > 0.85 && x < 1.09;
      const top = inTop(v0) && inTop(v), bot = inBot(v0) && inBot(v);
      const inward = (u0 < 0.5 && du > 0) || (u0 > 0.5 && du < 0);
      if ((top || bot) && (nearL || nearR) && inward) {
        this.tear = { kind: 'tearH', dir: u0 < 0.5 ? 1 : -1, bottom: bot && !top, p: 0 };
      } else if (this.flipped() && Math.abs(u0 - 0.5) < 0.16 && v0 > 0.08 && v0 < 0.92) {
        this.tear = { kind: 'back', side: du > 0 ? 1 : -1, p: 0, su: u0 };
      }
    } else if (vert) {
      if ((nearL || nearR) && ((nearT && dv > 0) || (nearB && dv < 0))) {
        this.tear = { kind: 'tearV', side: nearR ? 1 : -1, fromBottom: nearB && dv < 0, p: 0 };
      }
    } else if (diag && (nearL || nearR) && (nearT || nearB)) {
      const cu = nearL ? 0 : 1, cv = nearT ? 0 : 1;
      const inward = (cu === 0 ? du > 0 : du < 0) && (cv === 0 ? dv > 0 : dv < 0);
      if (inward) this.tear = { kind: 'corner', cu, cv, p: 0 };
    }
    if (this.tear) { g.kind = 'tear'; this.rotTarget = nearFace(this.rotTarget); this.hint(); }
  },

  onMove(e) {
    const g = this.gest;
    if (g.kind === 'cut') {
      const r = this.scene.getBoundingClientRect(), ln = $('#os-cutline');
      ln.setAttribute('x2', e.clientX - r.left); ln.setAttribute('y2', e.clientY - r.top);
      return;
    }
    if (g.kind === 'pending') this.classify(e);
    if (g.kind === 'rotate') {
      const k = this.cam();
      const now = performance.now();
      g.vx = (e.clientX - g.lx) / Math.max(1, now - g.lt); g.lx = e.clientX; g.lt = now;
      this.rotTarget = g.rot0 + (e.clientX - g.x) / (k.ppu * PACK_W * 1.2) * Math.PI;
      this.tiltX = clamp((e.clientY - g.y) / (k.ppu * 3), -0.35, 0.35);
      this.ph.px.t = clamp((e.clientX - g.x) / k.ppu * 0.12, -0.2, 0.2);
      this.ph.py.t = clamp(-(e.clientY - g.y) / k.ppu * 0.1, -0.16, 0.16);
      const { u, v } = this.rel(e);
      if (this.ph.dent.t > 0) { if (u > 0.03 && u < 0.97 && v > 0.04 && v < 0.96) this.dentAt = [(u - 0.5) * PACK_W, (0.5 - v) * PACK_H]; else this.ph.dent.t = 0; }
      return;
    }
    if (g.kind === 'tear') this.tearDrag(e);
  },

  onUp() {
    const g = this.gest; this.gest = null;
    const ph = this.ph;
    ph.dent.t = 0; ph.px.t = 0; ph.py.t = 0;
    if (!g) return;
    if (g.kind === 'tear' && this.phase === 'idle') { ph.flap.v -= 5; ph.by.v += 1.5; } // buông tay giữa chừng: mép xé rơi lại, túi rung nhẹ
    if (g.kind === 'cut') { $('#os-svg').classList.remove('drawing'); this.finishCut(); return; }
    if (g.kind === 'rotate') {
      const k = this.cam();
      const w = g.vx / (k.ppu * PACK_W * 1.2) * Math.PI; // rad / ms
      const fresh = performance.now() - g.lt < 80;
      const base = nearFace(g.rot0);
      if (fresh && Math.abs(w) > 0.004) this.rotTarget = base + Math.sign(w) * Math.PI; // vuốt mạnh: lật 1 mặt theo hướng vuốt
      else this.rotTarget = clamp(nearFace(this.rotTarget), base - Math.PI, base + Math.PI);
      this.tiltX = 0;
      if (Math.abs(this.rotTarget - nearFace(g.rot0)) > 0.1) Sound.flip();
      setTimeout(() => this.hint(), 50);
    }
  },

  tearDrag(e) {
    const t = this.tear; if (!t) return;
    const { u, v } = this.rel(e);
    let raw = 0;
    if (t.kind === 'tearH') raw = t.dir > 0 ? u : 1 - u;
    else if (t.kind === 'tearV') raw = t.fromBottom ? 1 - v : v;
    else if (t.kind === 'corner') raw = ((t.cu ? 1 - u : u) * PACK_W + (t.cv ? 1 - v : v) * PACK_H) / 0.95;
    else if (t.kind === 'back') raw = (t.side > 0 ? u - t.su : t.su - u) / 0.5;
    raw = clamp(raw, 0, 1);
    const g = this.gest, k = this.cam(), ph = this.ph;
    if (g) { // tay kéo thì túi bị kéo theo một chút
      ph.px.t = clamp((e.clientX - g.x) / k.ppu * 0.06, -0.09, 0.09);
      ph.py.t = clamp(-(e.clientY - g.y) / k.ppu * 0.06, -0.09, 0.09);
      ph.dent.t = 0.3; this.dentAt = [(clamp(u, 0, 1) - 0.5) * PACK_W, (0.5 - clamp(v, 0, 1)) * PACK_H]; this.dentFace = this.flipped() ? -1 : 1;
    }
    if (raw > t.p) {
      const np = Math.min(raw, t.p + 0.18);
      ph.flap.v += (np - t.p) * 26;           // mỗi lần giật mép xé lại đung đưa
      ph.tw.v += (np - t.p) * (Math.random() - 0.5) * 6;
      if (np - (t.lastSnd || 0) > 0.04) { Sound.tear(); buzz(6); t.lastSnd = np; }
      if (t.p === 0) this.beginTear();
      t.p = np;
    }
    if (t.p >= (t.kind === 'back' ? 0.9 : 0.97)) this.complete();
  },

  makeCards() {
    let cards = generatePack(this.type, this.forceSR, this.god);
    if (State.settings.rareLast) cards = rareLastOrder(cards);
    return cards;
  },
  beginTear() {
    if (this.cards) return;
    this.cards = this.makeCards();
    $('#os-bottom').classList.add('locked');
    if (this.god) this.godFx();
    Reveal.prepare(this.cards, this.type, this.scene, 0.86 * PACK_W * this.cam().ppu, this.flipped(), this.canvas);
    if (this.god && Reveal.stack) Reveal.stack.classList.add('god');
    liveEmit('tear', { kind: this.tear && this.tear.kind });
  },

  // hiệu ứng god pack: ánh vàng sau túi, chữ GOD PACK, tia sáng, nhạc, rung
  godFx() {
    const sc = this.scene; sc.classList.add('god');
    const fx = document.createElement('div');
    fx.className = 'god-fx';
    let rays = '';
    for (let i = 0; i < 14; i++) rays += `<i style="--a:${i * 360 / 14}deg;--d:${(i % 4) * 0.12}s"></i>`;
    fx.innerHTML = `<div class="god-rays">${rays}</div><div class="god-txt"><b>GOD PACK</b><small>Toàn bộ thẻ trong pack đều siêu hiếm</small></div>`;
    sc.appendChild(fx);
    Sound.god(); buzz([30, 50, 30, 50, 80]);
    liveEmit('god');
    this.ph.by.v += 4; this.ph.puff.v += 1.2;
    setTimeout(() => fx.classList.add('out'), 2300);
    setTimeout(() => fx.remove(), 3000);
  },
  finishCut() {
    const c = this.cut, ln = $('#os-cutline');
    const reset = () => { ln.setAttribute('x2', c.x1); ln.setAttribute('y2', c.y1); };
    const r = this.scene.getBoundingClientRect();
    const bx = +ln.getAttribute('x2') + r.left, by = +ln.getAttribute('y2') + r.top;
    if (Math.hypot(bx - c.sx, by - c.sy) < 20) return reset();
    const A = this.rel({ clientX: c.sx, clientY: c.sy }), B = this.rel({ clientX: bx, clientY: by });
    let ang = Math.atan2((B.v - A.v) * PACK_H, (B.u - A.u) * PACK_W);
    if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    if (Math.abs(ang) > 0.6) { reset(); return toast('Đường cắt phải gần nằm ngang.', 'warn'); }
    if (Math.min(A.u, B.u) > 0.06 || Math.max(A.u, B.u) < 0.94) { reset(); return toast('Kéo đường cắt đi qua hết chiều ngang của pack.', 'warn'); }
    const slope = (B.v - A.v) / (B.u - A.u);
    const vL = A.v + slope * (0 - A.u), vR = A.v + slope * (1 - A.u), mid = (vL + vR) / 2;
    if (mid < 0 || mid > 1) { reset(); return toast('Đường cắt nằm ngoài pack.', 'warn'); }
    Sound.snip();
    setTimeout(reset, 200);
    const safe = mid < 0.1 || mid > 0.9;
    this.tear = { kind: 'scissors', a: vL, b: vR - vL, top: !(mid > 0.9), p: 1 };
    this.cutInfo = safe ? null : { y: clamp((mid - 0.1) / 0.8, 0.05, 0.95), a: clamp(ang, -0.5, 0.5) };
    this.beginTear();
    if (this.cutInfo) { this.cards.forEach(x => x.cut = { ...this.cutInfo }); Reveal.applyCuts(); liveEmit('cut'); }
    State.stats.cutPacks++;
    this.complete(true);
  },

  commit() {
    if (this.committed) return;
    this.committed = true;
    State.packs = State.packs.filter(p => p.uid !== this.packUid);
    if (this.client) { // pack mở hộ trên live: thẻ gửi lại cho khách
      State.stats.opened++;
      pushLog(`Live: mở hộ ${PACKS[this.type].name} cho ${this.client.name}${this.god ? ' (GOD PACK!)' : ''}`);
      save(); updateHUD(); return;
    }
    State.cards.push(...this.cards);
    State.stats.opened++;
    if (this.god) State.stats.godPacks = (State.stats.godPacks || 0) + 1;
    pushLog(`${this.god ? '★ GOD PACK · ' : ''}Mở ${PACKS[this.type].name}${this.cutInfo ? ' (cắt trúng thẻ!)' : ''}`);
    save(); updateHUD();
  },

  complete(fromCut) {
    if (this.phase !== 'idle') return;
    this.phase = 'opened'; this.gest = null;
    if (!fromCut) Sound.rip();
    buzz(fromCut ? 12 : 22);
    const ph = this.ph; // giật mạnh lúc rách hẳn: túi nảy, mép xé văng ra
    ph.by.v += 3.2; ph.bx.v -= 2.4; ph.tw.v += (Math.random() - 0.5) * 3; ph.flap.v += 7; ph.dent.t = 0; ph.px.t = 0; ph.py.t = 0;
    this.commit();
    if (this.cutInfo) setTimeout(() => { Sound.bad(); toast('✂ Đường cắt đi xuyên qua thẻ! Tất cả thẻ trong pack bị cắt và mất giá trị.', 'bad'); }, 450);
    this.hint();
    this.flyStart = performance.now();
    const t = this.tear;
    const screenSide = t.kind === 'tearV' ? t.side * (this.flipped() ? -1 : 1) : 0;
    setTimeout(() => Reveal.rise(t.kind, { bottom: t.bottom, side: screenSide }), 260);
    setTimeout(() => {
      this.phase = 'falling'; this.fallStart = performance.now(); Sound.flip(); Reveal.settle();
      // vỏ rơi theo trọng lực, xoay và phấp phới như màng nhựa
      this.fall = { y: 0, vy: 0.6, x: 0, vx: (Math.random() - 0.5) * 0.8 + this.ph.px.v * 0.3, rz: 0, wz: (Math.random() - 0.5) * 2.2, rx: 0, wx: 1.1 + Math.random() * 0.6 };
    }, 760);
    setTimeout(() => {
      this.phase = 'done';
      this.canvas.style.display = 'none';
      Reveal.begin();
    }, 1650);
  },

  // ===================== render =====================
  render(now) {
    const R = this.R, k = this.cam();
    R.resize();
    const eye = [0, 0, k.D];
    R.begin(M4.persp(FOV, k.asp, 0.1, 60), M4.lookAt(eye, [0, 0, 0], [0, 1, 0]), eye);
    const g = this.gest, ph = this.ph;
    const dt = clamp((now - (this.lastT || now)) / 1000, 0, 1 / 30) || 1 / 60; this.lastT = now;
    const dragRot = g && g.kind === 'rotate';
    // xoay: lúc kéo bám sát tay, buông ra thì vào mặt có nảy nhẹ
    ph.rot.t = this.rotTarget;
    const steps = 2, h = dt / steps;
    const calm = this.tear || (g && g.kind !== 'pending');
    this.hoverY += ((calm ? 0 : this.tgtHY) - this.hoverY) * 0.08;
    this.hoverX += ((calm ? 0 : this.tgtHX) - this.hoverX) * 0.08;
    if (!dragRot) this.tiltX *= 0.85;
    const gy = this.gyro && !calm ? this.gyro : [0, 0];
    ph.tilt.t = this.tiltX + gy[0] * 0.25;
    // lực quán tính làm túi cong và xoắn: xoay nhanh thì hai mép bị gió "đẩy" về sau
    const fallT = this.phase === 'falling' ? (now - this.fallStart) / 1000 : 0;
    ph.bx.t = clamp(-ph.rot.v * 0.03, -0.32, 0.32) + (fallT ? Math.sin(fallT * 15) * 0.22 : 0);
    ph.by.t = clamp(ph.py.v * 0.35 - ph.tilt.v * 0.05, -0.2, 0.2) + (fallT ? Math.cos(fallT * 11) * 0.08 : 0);
    ph.tw.t = clamp(-ph.px.v * 0.5, -0.3, 0.3) + gy[1] * 0.06;
    ph.puff.t = ph.dent.x * -0.04;
    // mép xé: lò xo con lắc, nghiêng máy thì rủ theo
    ph.flap.t = gy[0] * 0.2;
    for (let i = 0; i < steps; i++) {
      spring(ph.rot, dragRot ? 900 : 120, dragRot ? 60 : 11, h);
      spring(ph.tilt, 160, 13, h);
      spring(ph.px, dragRot ? 420 : 150, dragRot ? 40 : 10, h);
      spring(ph.py, dragRot ? 420 : 150, dragRot ? 40 : 10, h);
      spring(ph.bx, 240, 7, h);
      spring(ph.by, 260, 7.5, h);
      spring(ph.tw, 190, 6.5, h);
      spring(ph.dent, 340, 13, h);
      spring(ph.flap, 70, 4.2, h);
      spring(ph.puff, 200, 12, h);
    }
    this.rot = ph.rot.x;
    const bobT = calm ? 0 : Math.sin(now / 650) * 0.025;
    this.bob += (bobT - this.bob) * 0.1;
    const ent = clamp((now - this.enterStart) / 700, 0, 1);
    if (ent < 1 && !this._entKick) { this._entKick = true; }
    if (ent >= 1 && this._entKick === true) { this._entKick = 2; ph.by.v -= 2.2; ph.py.v -= 0.4; } // vừa rơi vào chỗ: nảy một cái
    let y = this.bob - (1 - easeOut(ent)) * 1.2 + ph.py.x, x = ph.px.x, rx = 0, rz = 0, alpha = 1;
    if (this.phase === 'falling' && this.fall) {
      const F = this.fall;
      F.vy -= 9.8 * 0.9 * dt; F.vy *= 1 - 0.6 * dt;       // trọng lực + sức cản không khí của màng nhựa
      F.y += F.vy * dt; F.x += F.vx * dt; F.rz += F.wz * dt; F.rx += F.wx * dt;
      F.vx += Math.sin(fallT * 6) * 0.9 * dt;              // bị gió lắc qua lại
      y += F.y; x += F.x; rx = F.rx; rz = F.rz;
      alpha = 1 - clamp((fallT - 0.5) / 0.35, 0, 1);
    }
    const M = M4.chain(M4.T(x, y, 0), M4.RZ(rz), M4.RY(this.rot + this.hoverY + gy[1] * 0.3), M4.RX(ph.tilt.x + this.hoverX + rx));
    const def = [ph.bx.x, ph.by.x, ph.tw.x, ph.puff.x];
    const dent = Math.abs(ph.dent.x) > 0.004 ? [this.dentAt[0], this.dentAt[1], ph.dent.x * this.dentFace, 0.16] : null;
    const fw = ph.flap.x;
    const t = this.tear;
    const fly = this.flyStart ? clamp((now - this.flyStart) / 750, 0, 1) : 0;
    const pa = alpha * (1 - fly * fly);
    let clip = null, onlyBack = false, onlyFront = false, PM = null;
    if (t && t.p > 0) {
      const W = PACK_W, H = PACK_H, kp = t.p;
      if (t.kind === 'tearH') {
        const b = t.bottom ? 1 : 0, sgn = b ? -1 : 1;
        clip = [1, 0, TEAR_Y, kp, t.dir, b];
        const hu = t.dir > 0 ? kp : 1 - kp, ang = (t.dir > 0 ? -1 : 1) * sgn * kp * 0.38;
        const h = [(hu - 0.5) * W, sgn * (0.5 - TEAR_Y) * H, 0];
        PM = M4.chain(M, M4.T(t.dir > 0 ? -fly * 1.3 : fly * 1.3, sgn * fly * 1.8, fly * 0.9), M4.T(...h),
          M4.RZ(ang * (1 + fly * 2.5)), M4.RX(sgn * (kp * 0.5 + fly + fw * 0.35)), M4.T(-h[0], -h[1], -h[2]));
      } else if (t.kind === 'tearV') {
        const s = t.side, fb = t.fromBottom ? 1 : 0, sg = fb ? -1 : 1;
        clip = [2, 0, TEAR_X, kp, s, fb];
        const hx = s > 0 ? TEAR_X - 0.5 : 0.5 - TEAR_X;
        const h = [hx * W, sg * (0.5 - kp) * H, 0];
        PM = M4.chain(M, M4.T(s * fly * 1.8, sg * fly * 0.4, fly * 0.8), M4.T(...h), M4.RZ(-s * sg * (kp * 0.3 + fly * 0.8 + fw * 0.2)), M4.RY(-s * (kp * 0.6 + fw * 0.3)), M4.T(-h[0], -h[1], -h[2]));
      } else if (t.kind === 'corner') {
        const D = kp * 0.75;
        clip = [5, 0, t.cu, t.cv, D, 0];
        const sx = t.cu ? -1 : 1, sy = t.cv ? -1 : 1;             // hướng vào trong theo u, v
        const n = [sx / Math.SQRT2, -sy / Math.SQRT2, 0];          // hướng vào trong (trục y hướng lên)
        const C = [(t.cu - 0.5) * W, (0.5 - t.cv) * H, 0];
        const h = [C[0] + n[0] * D / Math.SQRT2, C[1] + n[1] * D / Math.SQRT2, 0];
        const axis = [-n[1], n[0], 0];
        PM = M4.chain(M, M4.T(-n[0] * fly * 1.6, -n[1] * fly * 1.6, fly * 0.9), M4.T(...h), M4.RA(axis, kp * 1.1 + fly * 1.5 + fw * 0.35), M4.T(-h[0], -h[1], -h[2]));
      } else if (t.kind === 'back') {
        onlyBack = true;
        const s = t.side;
        clip = [3, 0, s, 0, 0, 0];
        const hx = s * W / 2;
        PM = M4.chain(M, M4.T(hx, 0, 0), M4.RY(-s * (kp * 2.3 + fly * 0.8 + fw * 0.25)), M4.T(-hx, 0, 0));
      } else if (t.kind === 'scissors') {
        clip = [4, 0, t.a, t.b, t.top ? 1 : 0, 0];
        PM = t.top ? M4.chain(M, M4.T(0.25 * fly, fly * 2.4, fly * 0.6), M4.RZ(-fly * 0.7))
          : M4.chain(M, M4.T(-0.15 * fly, -fly * 2.8, 0.2 * fly), M4.RZ(fly * 0.5));
      }
    }
    const fo = { cull: true, foil: 0.75, alpha, def, dent };
    const bo = { cull: true, foil: 0.4, alpha, mirror: true, def, dent };
    if (clip) {
      R.draw(this.meshF, this.texF, M, onlyBack ? fo : { ...fo, clip });
      R.draw(this.meshB, this.texB, M, onlyFront ? bo : { ...bo, clip });
      const pc = clip.slice(); pc[1] = 1;
      if (pa > 0.01) {
        const inner = [0.78, 0.78, 0.84]; // mặt trong vỏ foil màu bạc
        if (!onlyBack) R.draw(this.meshF, this.texF, PM, { ...fo, cull: false, inner, alpha: pa, clip: pc });
        R.draw(this.meshB, this.texB, PM, { ...bo, cull: false, inner, alpha: pa, clip: pc });
      }
    } else {
      R.draw(this.meshF, this.texF, M, fo);
      R.draw(this.meshB, this.texB, M, bo);
    }
  },
};

// ===================== Xem thẻ: vuốt theo mọi hướng =====================
const Reveal = {
  stack: null,
  reset() {
    this.active = false; this.anim = false; this.drag = null;
    if (this.keyH) document.removeEventListener('keydown', this.keyH);
    if (this.resizeH) window.removeEventListener('resize', this.resizeH);
    this.keyH = null; this.resizeH = null;
    this.stack = null;
  },
  prepare(cards, type, scene, cardPx, faceDown, beforeEl) {
    this.reset();
    this.cards = cards; this.type = type; this.idx = 0; this.scene = scene;
    const s = cardPx / 250;
    const st = document.createElement('div');
    st.className = 'rv-stack';
    st.style.transform = `translate(-50%,-50%) scale(${s})`;
    this.baseScale = s;
    cards.forEach((c, i) => {
      const el = cardEl(c, { size: 'lg', tilt: false });
      if (faceDown) el.classList.add('face-down');
      el.style.zIndex = 100 - i;
      el.style.setProperty('--i', i);
      st.appendChild(el);
    });
    if (beforeEl) scene.insertBefore(st, beforeEl); else scene.appendChild(st);
    this.stack = st;
  },
  applyCuts() {
    if (!this.stack) return;
    [...this.stack.children].forEach((el, i) => { if (!el.classList.contains('is-cut')) { el.classList.add('is-cut'); applyCut(el, this.cards[i].cut); } });
  },
  rise(kind, o = {}) {
    if (!this.stack || kind === 'back' || kind === 'scissors') return;
    const s = this.baseScale;
    this.stack.style.transition = 'transform .45s cubic-bezier(.2,.8,.3,1)';
    let tr = 'translate(-50%,-61%)';
    if (kind === 'tearH' && o.bottom) tr = 'translate(-50%,-39%)';
    if (kind === 'tearV') tr = o.side > 0 ? 'translate(-38%,-50%)' : 'translate(-62%,-50%)';
    if (kind === 'corner') return;
    this.stack.style.transform = `${tr} scale(${s})`;
  },
  // thẻ phủ gần kín màn hình (nhất là trên điện thoại)
  fitScale() {
    const r = this.scene.getBoundingClientRect();
    const w = Math.min(r.width * 0.86, (r.height - 24) / 1.4, 470);
    return Math.max(0.6, w / 250);
  },
  settle() {
    if (!this.stack) return;
    this.stack.style.transition = 'transform .85s cubic-bezier(.3,1.2,.5,1)';
    this.stack.style.transform = `translate(-50%,-50%) scale(${this.fitScale()})`;
  },
  begin() {
    const st = this.stack;
    if (!st) return;
    this.active = true;
    st.classList.add('live');
    $('#open-stage').classList.add('revealing');
    const down = [...st.querySelectorAll('.face-down')];
    if (down.length) { Sound.flip(); down.forEach(el => el.classList.remove('face-down')); }
    $('#os-bottom').classList.remove('locked');
    $('#os-bottom').innerHTML = `<div class="rv-count" id="rv-count"></div><button class="tool" id="rv-skip">${ICONS.skip}<span>Xem hết</span></button>`;
    $('#rv-skip').onclick = () => this.skipAll();
    this.count();
    this.bindSwipe();
    this.resizeH = () => { if (this.stack && this.active) { this.stack.style.transition = 'none'; this.stack.style.transform = `translate(-50%,-50%) scale(${this.fitScale()})`; } };
    window.addEventListener('resize', this.resizeH);
    $('#os-hint').textContent = 'Vuốt thẻ theo hướng bất kỳ để xem lá tiếp theo';
    setTimeout(() => this.onTop(), down.length ? 500 : 50);
  },
  count() {
    const el = $('#rv-count'); if (!el) return;
    const n = this.cards.length, i = Math.min(this.idx + 1, n);
    el.innerHTML = `<b>${i}</b> / ${n}` + this.cards.map((c, j) => `<i class="${j < this.idx ? 'seen' : j === this.idx ? 'cur' : ''}"></i>`).join('');
  },
  topEl() { return this.stack && this.stack.querySelector('.card:not(.gone)'); },
  bindSwipe() {
    const st = this.stack;
    const scale = () => this.fitScale();
    st.addEventListener('pointerdown', e => {
      if (!this.active || this.anim) return;
      const el = this.topEl(); if (!el) return;
      this.drag = { x: e.clientX, y: e.clientY, el, dx: 0, dy: 0, vx: 0, vy: 0, lx: e.clientX, ly: e.clientY, lt: performance.now() };
      el.style.transition = 'none';
      const nxt = el.nextElementSibling, ni = this.cards[this.idx + 1];
      if (nxt && ni && !ni.cut && RARITY[CARD_BY_ID[ni.id].r].order >= 3) nxt.classList.add('peek-glow');
      try { st.setPointerCapture(e.pointerId); } catch (_) {}
    });
    st.addEventListener('pointermove', e => {
      const d = this.drag; if (!d) return;
      const s = scale();
      d.dx = e.clientX - d.x; d.dy = e.clientY - d.y;
      const now = performance.now(), dt = Math.max(1, now - d.lt);
      d.vx = (e.clientX - d.lx) / dt; d.vy = (e.clientY - d.ly) / dt; d.lx = e.clientX; d.ly = e.clientY; d.lt = now;
      // stack đang scale, chia lại để thẻ bám đúng ngón tay
      d.el.style.transform = `translate(${d.dx / s}px, ${d.dy / s}px) rotate(${d.dx * 0.03}deg)`;
      this.tiltCard(d.el, e, d.dx, d.dy);
    });
    const up = () => {
      const d = this.drag; if (!d) return;
      this.drag = null;
      const dist = Math.hypot(d.dx, d.dy), speed = Math.hypot(d.vx, d.vy);
      const fresh = performance.now() - d.lt < 90;
      if (dist < 6) return this.fling(d.el, 0, -1);
      if (dist > 80 || (fresh && speed > 0.5)) {
        const vx = fresh && speed > 0.5 ? d.vx : d.dx, vy = fresh && speed > 0.5 ? d.vy : d.dy;
        const l = Math.hypot(vx, vy) || 1;
        this.fling(d.el, vx / l, vy / l, d.dx, d.dy);
      } else { d.el.style.transition = 'transform .35s cubic-bezier(.3,1.4,.5,1)'; d.el.style.transform = ''; this.untilt(d.el); }
    };
    st.addEventListener('pointerup', up);
    st.addEventListener('pointercancel', up);
    // rê chuột trên thẻ (máy tính) cũng nghiêng để ngắm ánh holo
    st.addEventListener('pointermove', e => { if (!this.drag && this.active && e.pointerType === 'mouse') { const el = this.topEl(); if (el) this.tiltCard(el, e, 0, 0); } });
    st.addEventListener('pointerleave', () => { if (!this.drag) { const el = this.topEl(); if (el) this.untilt(el); } });
    const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Space: [0, -1] };
    this.keyH = e => {
      const k = keys[e.code];
      if (!k || !this.active) return;
      e.preventDefault();
      const el = this.topEl(); if (el && !this.anim && !this.drag) this.fling(el, k[0], k[1]);
    };
    document.addEventListener('keydown', this.keyH);
  },
  // nghiêng 3D: kéo theo hướng nào thẻ quay theo hướng đó + vị trí ngón tay trên thẻ
  tiltCard(el, e, dx, dy) {
    const r = el.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1), py = clamp((e.clientY - r.top) / r.height, 0, 1);
    const ry = clamp(dx * 0.16 + (px - 0.5) * 26, -38, 38);
    const rx = clamp(-dy * 0.12 + (0.5 - py) * 22, -34, 34);
    el.style.setProperty('--ry', ry.toFixed(1) + 'deg');
    el.style.setProperty('--rx', rx.toFixed(1) + 'deg');
    el.style.setProperty('--px', clamp(50 + ry * 1.3, 0, 100).toFixed(1) + '%');
    el.style.setProperty('--py', clamp(50 - rx * 1.3, 0, 100).toFixed(1) + '%');
    el.classList.add('tilting');
  },
  untilt(el) {
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    el.classList.remove('tilting');
  },
  // bay theo hướng (nx, ny) – vector đơn vị
  fling(el, nx, ny, dx = 0, dy = 0) {
    this.anim = true;
    Sound.swipe(Math.min(1, Math.hypot(dx, dy) / 200 + 0.4));
    el.classList.add('gone');
    const s = this.fitScale(), far = Math.max(window.innerWidth, window.innerHeight) * 1.1 / s;
    el.style.transition = 'transform .45s cubic-bezier(.25,.6,.35,1), opacity .45s';
    el.style.transform = `translate(${dx / s + nx * far}px, ${dy / s + ny * far}px) rotate(${nx * 28 + (ny < 0 ? -4 : 4)}deg) scale(.9)`;
    el.style.opacity = '0';
    const inst = this.cards[this.idx];
    setTimeout(() => {
      el.remove();
      const mini = cardEl(inst, { size: 'xs' });
      mini.classList.add('pop-in');
      $('#rv-row').appendChild(mini);
      this.idx++;
      this.anim = false;
      this.count();
      if (this.idx >= this.cards.length) this.summary(); else this.onTop();
    }, 280);
  },
  onTop() {
    const el = this.topEl(); if (!el) return;
    liveEmit('card', { inst: this.cards[this.idx], idx: this.idx, total: this.cards.length });
    el.classList.remove('peek-glow');
    const inst = this.cards[this.idx], c = CARD_BY_ID[inst.id];
    if (inst.cut) return;
    const ord = RARITY[c.r].order;
    if (ord >= 2) {
      el.classList.add('pulse');
      const b = document.createElement('div');
      b.className = 'burst b-' + c.r;
      this.scene.insertBefore(b, this.stack);
      setTimeout(() => b.remove(), 1600);
    }
    if (ord === 2) Sound.rare();
    if (ord >= 3) {
      ord === 4 ? Sound.secret() : Sound.rare();
      for (let i = 0; i < (ord === 4 ? 46 : 26); i++) {
        const s = document.createElement('i');
        s.className = 'spark';
        s.style.setProperty('--dx', rand(-380, 380) + 'px');
        s.style.setProperty('--dy', rand(-320, 260) + 'px');
        s.style.setProperty('--d', rand(0.7, 1.5) + 's');
        s.style.background = ord === 4 ? pick(['#ffe27a', '#fff3c4', '#ffb840']) : pick(['#d9a8ff', '#8fd3ff', '#ff9ce6', '#fff']);
        this.scene.appendChild(s);
        setTimeout(() => s.remove(), 1600);
      }
      if (ord === 4) { const f = document.createElement('div'); f.className = 'flash'; document.body.appendChild(f); setTimeout(() => f.remove(), 1200); }
      toast(`${ord === 4 ? 'BÍ MẬT' : 'SIÊU HIẾM'} · <b>${esc(c.name)}</b> – ${esc(c.title)}`, ord === 4 ? 'gold' : 'holo');
    }
  },
  skipAll() {
    if (this.anim || !this.active) return;
    const rest = this.cards.slice(this.idx);
    [...this.stack.querySelectorAll('.card')].forEach(e => e.remove());
    rest.forEach(inst => { const m = cardEl(inst, { size: 'xs' }); m.classList.add('pop-in'); $('#rv-row').appendChild(m); });
    if (rest.some(i => RARITY[CARD_BY_ID[i.id].r].order >= 3 && !i.cut)) Sound.rare();
    this.idx = this.cards.length;
    this.summary();
  },
  summary() {
    this.active = false;
    if (typeof Live !== 'undefined' && Live.on) { // đang live: không hiện bảng kết quả, thẻ bay vào hộp trên bàn
      $('#os-bottom').innerHTML = ''; $('#os-hint').textContent = '';
      $('#rv-row').innerHTML = '';
      liveEmit('summary', { cards: this.cards });
      Live.stash(this.cards, Opening.client, this.scene.getBoundingClientRect(), () => Opening.close());
      return;
    }
    $('#open-stage').classList.add('summary');
    $('#os-bottom').innerHTML = '';
    $('#os-hint').textContent = '';
    const type = this.type;
    const total = this.cards.reduce((s, c) => s + instValue(c), 0);
    const cut = this.cards.some(c => c.cut);
    const sameLeft = State.packs.filter(p => p.type === type);
    const anyLeft = State.packs.length;
    const live = typeof Live !== 'undefined' && Live.on;
    const box = document.createElement('div');
    box.className = 'rv-summary';
    box.innerHTML = `
      <div class="sum-head${Opening.god ? ' god' : ''}"><span>${Opening.god ? '★ God pack ★' : 'Kết quả'}</span><b>${esc(PACKS[type].name)}</b></div>
      <div class="sum-cards"></div>
      <div class="sum-val">Tổng giá trị <b>${fmt(total)} xu</b> <small>· giá pack ${PACKS[type].price} xu</small></div>
      ${cut ? '<div class="sum-cut">Các thẻ đã bị cắt – không thể bán hay trao đổi.</div>' : ''}
      ${Opening.client ? `<div class="sum-cut">Thẻ trong pack này đã gửi lại cho <b>${esc(Opening.client.name)}</b>.</div>` : ''}
      ${live ? `<div class="sum-btns"><button class="btn gold" id="sum-live">Về bàn live</button></div>` : `<div class="sum-btns">
        ${sameLeft.length ? `<button class="btn gold" id="sum-again">Mở tiếp (${sameLeft.length})</button>` : ''}
        ${!sameLeft.length && anyLeft ? `<button class="btn gold" id="sum-other">Mở pack khác (${anyLeft})</button>` : ''}
        ${!anyLeft ? `<button class="btn gold" id="sum-shop">Mua thêm pack</button>` : ''}
        <button class="btn" id="sum-market">Bán / đổi</button>
        <button class="btn ghost" id="sum-close">Về kho</button>
      </div>`}`;
    const grid = $('.sum-cards', box);
    this.cards.forEach(inst => {
      const w = document.createElement('div'); w.className = 'sum-card';
      w.appendChild(cardEl(inst, { size: 'xs' }));
      w.insertAdjacentHTML('beforeend', `<small>${inst.cut ? '0' : fmt(instValue(inst))} xu</small>`);
      grid.appendChild(w);
    });
    $('#open-stage').appendChild(box);
    liveEmit('summary', { cards: this.cards });
    if (live) { $('#sum-live').onclick = () => Opening.close(); return; }
    const go = tab => { Opening.close(); UI.go(tab); };
    $('#sum-again') && ($('#sum-again').onclick = () => { Opening.close(); Opening.start(sameLeft[0].uid); });
    $('#sum-other') && ($('#sum-other').onclick = () => go('open'));
    $('#sum-shop') && ($('#sum-shop').onclick = () => go('shop'));
    $('#sum-market').onclick = () => go('market');
    $('#sum-close').onclick = () => go('open');
  },
};

// ===================== Mở hộp 3D =====================
const BoxOpen = {
  ensureGL() {
    if (this.R || !GLR.supported) return !!this.R;
    try { this.canvas = document.createElement('canvas'); this.canvas.className = 'box-gl'; this.R = new GLR(this.canvas); } catch (e) { this.R = null; }
    return !!this.R;
  },
};
function openBox(boxUid) {
  const b = State.boxes.find(x => x.uid === boxUid);
  if (!b) return;
  const B = BOXES[b.type];
  const ov = document.createElement('div');
  ov.className = 'box-overlay';
  ov.innerHTML = `<div class="box-title">${esc(B.name)} <small>${esc(B.text)}</small></div>
    <div class="box-stage"></div>
    <div class="box-hint">Bấm vào hộp (hoặc kéo nắp lên) để mở</div>
    <div class="box-count"></div>
    <button class="btn ghost box-x">✕ Đóng</button>`;
  document.body.appendChild(ov);
  const stage = $('.box-stage', ov);
  const newPacks = [];
  let opened = false, openStart = 0, alive = true, raf = 0, mx = 0, my = 0, cx = 0, cy = 0, shown = 0;
  const close = () => { alive = false; cancelAnimationFrame(raf); ov.remove(); UI.render(); };
  $('.box-x', ov).onclick = close;
  const slots = BoxScene.packSlots(b.type);
  const doOpen = () => {
    if (opened) return;
    opened = true; openStart = performance.now();
    Sound.rip();
    $('.box-hint', ov).textContent = '';
    const sr = randi(0, B.count - 1);
    for (let i = 0; i < B.count; i++) newPacks.push({ uid: uid(), type: B.pack, forceSR: i === sr && B.guaranteeSR > 0 });
    State.boxes = State.boxes.filter(x => x.uid !== boxUid);
    State.packs.push(...newPacks);
    pushLog(`Mở ${B.name}: nhận ${B.count} pack`);
    save(); updateHUD();
    setTimeout(() => {
      if (!alive) return;
      const btn = document.createElement('div');
      btn.className = 'box-btns';
      btn.innerHTML = `<button class="btn gold">Mở pack ngay</button><button class="btn ghost">Cất vào kho</button>`;
      ov.appendChild(btn);
      const [a, c] = btn.querySelectorAll('button');
      a.onclick = () => { close(); Opening.start(newPacks[0].uid); };
      c.onclick = close;
    }, 800 + B.count * 140 + 700);
  };
  if (!BoxOpen.ensureGL()) {
    stage.innerHTML = '<div class="empty">Trình duyệt không hỗ trợ WebGL – hộp được mở ngay.</div>';
    doOpen();
    return;
  }
  const R = BoxOpen.R;
  stage.appendChild(BoxOpen.canvas);
  let dragY = null;
  stage.onpointermove = e => {
    const r = stage.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5;
    if (dragY !== null && e.clientY < dragY - 40) { dragY = null; doOpen(); }
  };
  stage.onpointerdown = e => { dragY = e.clientY; };
  stage.onpointerup = () => { if (dragY !== null) { dragY = null; doOpen(); } };
  PackArt.load().then(() => {
    const loop = now => {
      if (!alive) return;
      R.resize();
      const c = R.canvas, asp = c.clientWidth / Math.max(1, c.clientHeight);
      cx += (mx - cx) * 0.08; cy += (my - cy) * 0.08;
      const eye = [cx * 2.2, 1.9 - cy * 0.8, 3.7];
      R.begin(M4.persp(0.62 / Math.min(1, asp / 1.2), asp, 0.1, 50), M4.lookAt(eye, [0, 0.15, 0], [0, 1, 0]), eye);
      let open = 0;
      const packs = slots.map(s => ({ ...s }));
      if (opened) {
        open = easeOut(clamp((now - openStart) / 900, 0, 1));
        let count = 0;
        packs.forEach((p, i) => {
          const k = clamp((now - (openStart + 800 + i * 140)) / 650, 0, 1);
          if (k > 0) {
            const e = easeOut(k);
            p.y += e * 1.5; p.z += e * 1.1; p.x *= 1 - e * 0.4; p.rx = -0.12 + e * 0.3; p.ry = Math.sin(i) * 0.4 * e;
            p.alpha = 1 - clamp((k - 0.7) / 0.3, 0, 1);
          }
          if (k >= 1) count++;
        });
        if (count !== shown) { shown = count; Sound.pop(); $('.box-count', ov).textContent = `+${count} pack ${PACKS[B.pack].name}`; }
      }
      const bob = opened ? 0 : Math.sin(now / 600) * 0.02;
      BoxScene.drawBox(R, b.type, open, M4.chain(M4.T(0, bob - 0.1, 0), M4.RY(-0.25)), packs);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  });
}

// ===================== Bảng hướng dẫn các cách xé =====================
function showTearGuide() {
  const pk = '<rect x="22" y="8" width="36" height="58" rx="3" class="g-pack"/><path d="M22 14h36M22 60h36" class="g-crimp"/>';
  const ar = (d, extra = '') => `<svg viewBox="0 0 80 74" class="g-svg">${pk}${extra}<path d="${d}" pathLength="60" class="g-arrow" marker-end="url(#g-head)"/><defs><marker id="g-head" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="g-head"/></marker></defs></svg>`;
  const items = [
    ['Xé ngang mép trên', 'Đặt ngón tay ngoài mép trái (hoặc phải), kéo ngang qua dải răng cưa trên.', ar('M6 11H62')],
    ['Xé ngang mép dưới', 'Giống trên nhưng kéo qua dải răng cưa dưới.', ar('M74 63H18')],
    ['Xé dọc mép bên', 'Đặt ở góc trên (hoặc góc dưới) của cạnh trái/phải rồi kéo dọc theo cạnh.', ar('M54 2V62')],
    ['Xé góc', 'Bắt đầu ngoài một góc pack, kéo chéo vào giữa để xé rời góc đó.', ar('M8 2L36 30')],
    ['Bóc sau lưng', 'Vuốt mạnh để lật pack, rồi kéo từ đường dán ở giữa sang một bên.', ar('M40 37H66', '<path d="M40 14V60" class="g-seam"/>')],
    ['Dùng kéo', 'Bấm nút Kéo rồi vẽ đường cắt ngang. Cắt ở mép thì an toàn, cắt vào thân là cắt luôn thẻ.', ar('M4 40H76', '<path d="M4 40H76" class="g-cut"/>')],
    ['Xoay / lật', 'Vuốt ngang ở chỗ khác để xoay pack theo tay, vuốt nhanh để lật mặt.', ar('M14 70C30 76 50 76 66 70')],
  ];
  const m = UI.modal(`<div class="guide"><h3>Các cách mở pack</h3><div class="g-list">${items.map(([t, d, svg]) => `<div class="g-item">${svg}<div><b>${t}</b><p>${d}</p></div></div>`).join('')}</div></div>`);
  m.classList.add('over-stage');
}

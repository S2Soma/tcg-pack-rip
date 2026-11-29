// ===== Pack tự tạo: tải ảnh lên → tạo thẻ + pack; xuất / nhập / chia sẻ; pack cộng đồng =====
// Ảnh được thu nhỏ và mã hoá lại bằng canvas (JPEG) rồi lưu trong IndexedDB của trình duyệt.
'use strict';

const CUSTOM_FORMAT = 'packrip-pack';
const MAX_CARDS = 60;
const RARS = ['C', 'U', 'R', 'SR', 'SEC'];

const CustomDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open('packrip', 1); } catch (e) { return rej(e); }
      r.onupgradeneeded = () => r.result.createObjectStore('sets', { keyPath: 'id' });
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async all() {
    const db = await this.open();
    return new Promise((res, rej) => { const q = db.transaction('sets').objectStore('sets').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); });
  },
  async put(set) {
    const db = await this.open();
    return new Promise((res, rej) => { const t = db.transaction('sets', 'readwrite'); t.objectStore('sets').put(set); t.oncomplete = res; t.onerror = () => rej(t.error); });
  },
  async del(id) {
    const db = await this.open();
    return new Promise((res, rej) => { const t = db.transaction('sets', 'readwrite'); t.objectStore('sets').delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  },
};

// thu nhỏ + mã hoá lại ảnh: chỉ giữ điểm ảnh (loại bỏ mọi dữ liệu lạ trong file gốc)
function processImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    let url = null;
    if (src instanceof Blob) { url = URL.createObjectURL(src); im.src = url; } else im.src = src;
    im.onload = () => {
      const portrait = im.height / im.width > 1.25;
      const W = 640, H = portrait ? 896 : 640;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      const s = Math.max(W / im.width, H / im.height);
      const sw = W / s, sh = H / s;
      x.drawImage(im, (im.width - sw) / 2, (im.height - sh) * (portrait ? 0.3 : 0.25), sw, sh, 0, 0, W, H);
      if (url) URL.revokeObjectURL(url);
      res({ img: c.toDataURL('image/jpeg', 0.84), full: portrait });
    };
    im.onerror = () => { if (url) URL.revokeObjectURL(url); rej(new Error('Ảnh không đọc được')); };
  });
}
const cleanName = (s, n = 28) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const nameFromFile = f => cleanName(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\b(gemini generated image|image|img|photoroom)\b/gi, '').replace(/\s+/g, ' ')) || 'Thẻ mới';

const Custom = {
  sets: [],
  async init() {
    try { this.sets = await CustomDB.all(); } catch (e) { this.sets = []; }
    this.sets.forEach(s => this.register(s));
  },
  register(set) {
    const sid = set.id;
    COLLECTIONS[sid] = { id: sid, name: set.name, sub: set.author ? 'Pack của ' + set.author : 'Pack tự tạo', accent: set.accent || '#7a8a99', custom: true };
    set.cards.forEach((c, i) => {
      const R = RARITY[c.r] ? c.r : 'C';
      const base = { C: 1000, U: 1500, R: 2100, SR: 2800, SEC: 3400 }[R];
      const card = {
        id: c.id, set: sid, name: c.name, title: c.title || 'Thẻ tự tạo', r: R, el: c.el || ['star', 'fire', 'ice', 'nature', 'light', 'shadow', 'neon', 'water'][(i * 7 + sid.charCodeAt(1)) % 8],
        atk: c.atk || base + (i * 137) % 400, hp: c.hp || base + (i * 211) % 400, factor: 1, quote: c.quote || '', img: c.img, full: !!c.full, custom: true,
      };
      const old = CARDS.findIndex(x => x.id === c.id);
      if (old >= 0) CARDS[old] = card; else CARDS.push(card);
      CARD_BY_ID[c.id] = card;
    });
    const n = set.cards.length;
    const slots = n >= 6 ? ['C', 'C', 'U', 'C', 'U', 'RARE'] : n >= 2 ? [...Array(n - 1)].map((_, i) => i % 2 ? 'U' : 'C').concat('RARE') : ['RARE'];
    PACKS[sid + '_p'] = {
      id: sid + '_p', set: sid, name: set.packName || set.name, price: set.price || 50, cover: set.cards[0].id,
      slots, layoutText: `${slots.length} thẻ · thẻ hiếm nằm CUỐI`, rareOdds: { R: 0.75, SR: 0.2, SEC: 0.05 }, style: set.style || 'mono', custom: true,
    };
  },
  unregister(set) {
    set.cards.forEach(c => { delete CARD_BY_ID[c.id]; const i = CARDS.findIndex(x => x.id === c.id); if (i >= 0) CARDS.splice(i, 1); });
    delete PACKS[set.id + '_p']; delete COLLECTIONS[set.id];
  },
  // độ hiếm tự động: ảnh dọc → Bí mật, ảnh đầu → Siêu hiếm, còn lại chia C/U/R
  autoRarity(list) {
    list.forEach((c, i) => {
      if (c.full) c.r = 'SEC';
      else if (i === 0) c.r = 'SR';
      else c.r = ['C', 'C', 'U', 'C', 'R', 'U', 'C', 'U', 'C', 'R'][(i - 1) % 10];
    });
    if (list.length > 1 && !list.some(c => c.r === 'C')) list[list.length - 1].r = 'C';
  },
  async save(draft) {
    const sid = draft.id || ('X' + uid().slice(0, 6));
    const set = {
      id: sid, name: cleanName(draft.name, 30) || 'Pack của tôi', packName: cleanName(draft.name, 30) || 'Pack của tôi', author: cleanName(draft.author || '', 20),
      price: clamp(Math.round(draft.price || 50), 10, 500), style: draft.style || pick(['mono', 'violet', 'neon', 'summer', 'sunset', 'gold', 'cyan']),
      accent: pick(['#7a5cff', '#e8654c', '#18a7b5', '#c8432b', '#b8861c', '#2c8f6c']),
      created: Date.now(),
      cards: draft.cards.map((c, i) => ({ id: sid + '_' + i.toString(36), name: cleanName(c.name) || 'Thẻ ' + (i + 1), title: cleanName(c.title, 30), r: RARITY[c.r] ? c.r : 'C', img: c.img, full: !!c.full, quote: cleanName(c.quote, 60) })),
    };
    if (draft.id) { const old = this.sets.find(s => s.id === draft.id); if (old) this.unregister(old); this.sets = this.sets.filter(s => s.id !== draft.id); }
    await CustomDB.put(set);
    this.sets.push(set);
    this.register(set);
    PackArt.forget(set.id + '_p');
    return set;
  },
  async remove(set) {
    await CustomDB.del(set.id);
    this.sets = this.sets.filter(s => s !== set);
    State.packs = State.packs.filter(p => PACKS[p.type] && PACKS[p.type].set !== set.id);
    State.cards = State.cards.filter(c => !(CARD_BY_ID[c.id] && CARD_BY_ID[c.id].set === set.id));
    State.posts = (State.posts || []).filter(p => !p.items.some(it => CARD_BY_ID[it.cid] && CARD_BY_ID[it.cid].set === set.id));
    this.unregister(set);
    save();
  },

  // ---------- xuất / chia sẻ ----------
  fileOf(set) {
    const data = { format: CUSTOM_FORMAT, v: 1, name: set.name, author: set.author || '', price: set.price,
      cards: set.cards.map(c => ({ name: c.name, title: c.title, r: c.r, img: c.img, full: c.full, quote: c.quote })) };
    const slug = set.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'pack';
    return new File([JSON.stringify(data)], `${slug}.packrip.json`, { type: 'application/json' });
  },
  async share(set) {
    const f = this.fileOf(set);
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], title: set.name, text: `Pack "${set.name}" cho Pack Rip TCG. Mở game → Cửa hàng → Nhập pack để thêm.` });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    this.download(f);
    toast('Đã tải file pack về máy. Gửi file này cho bạn bè để họ nhập vào game.', 'ok');
  },
  download(f) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  },
  submitCommunity(set) {
    this.download(this.fileOf(set));
    const body = `Tên pack: ${set.name}\nTác giả: ${set.author || ''}\nSố thẻ: ${set.cards.length}\n\nĐính kèm file .packrip.json vừa tải về (kéo thả vào ô này).\n\nTôi xác nhận ảnh trong pack là của tôi hoặc tôi có quyền chia sẻ, không có nội dung khiêu dâm hay vi phạm.`;
    const url = `https://github.com/S2Soma/tcg-pack-rip/issues/new?labels=community-pack&title=${encodeURIComponent('Pack cộng đồng: ' + set.name)}&body=${encodeURIComponent(body)}`;
    window.open(url, '_blank', 'noopener');
  },

  // ---------- nhập ----------
  async importText(text, source) {
    let d;
    try { d = JSON.parse(text); } catch (e) { throw new Error('File không đúng định dạng pack.'); }
    if (!d || d.format !== CUSTOM_FORMAT || !Array.isArray(d.cards) || !d.cards.length) throw new Error('File không phải pack của Pack Rip.');
    if (d.cards.length > MAX_CARDS) throw new Error(`Pack có quá nhiều thẻ (tối đa ${MAX_CARDS}).`);
    const cards = [];
    for (const c of d.cards) {
      if (typeof c.img !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(c.img) || c.img.length > 2_000_000) throw new Error('Ảnh trong pack không hợp lệ.');
      const p = await processImage(c.img); // mã hoá lại ảnh
      cards.push({ name: c.name, title: c.title, r: c.r, img: p.img, full: p.full, quote: c.quote });
    }
    const set = await this.save({ name: d.name, author: d.author, price: d.price, cards });
    set.source = source || 'file';
    await CustomDB.put(set);
    return set;
  },
  pickImport() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      if (f.size > 40 * 1024 * 1024) return toast('File quá lớn.', 'warn');
      try { const s = await this.importText(await f.text(), 'file'); toast(`Đã thêm pack <b>${esc(s.name)}</b> (${s.cards.length} thẻ)`, 'ok'); UI.go('shop'); }
      catch (e) { toast(esc(e.message), 'bad'); }
    };
    inp.click();
  },

  // ---------- pack cộng đồng (thư mục community/ trên GitHub Pages) ----------
  community: null,
  async loadCommunity() {
    if (this.community) return this.community;
    if (location.protocol === 'file:') return (this.community = []);
    try {
      const r = await fetch('community/index.json', { cache: 'no-cache' });
      const j = await r.json();
      this.community = Array.isArray(j.packs) ? j.packs.filter(p => p && typeof p.file === 'string' && /^[a-z0-9-]+\.packrip\.json$/.test(p.file)) : [];
    } catch (e) { this.community = []; }
    return this.community;
  },
  async addCommunity(p) {
    const r = await fetch('community/' + p.file, { cache: 'no-cache' });
    if (!r.ok) throw new Error('Không tải được pack.');
    return this.importText(await r.text(), 'community:' + p.file);
  },
};

// ---------- màn tạo pack (2 bước: chọn ảnh → Tạo pack) ----------
const Creator = {
  pickFiles(existing) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
    inp.onchange = () => { if (inp.files.length) this.open([...inp.files], existing); };
    inp.click();
  },
  async open(files, existing) {
    const imgs = files.filter(f => /^image\//.test(f.type)).slice(0, MAX_CARDS);
    if (!imgs.length && !existing) return toast('Hãy chọn file ảnh (jpg, png, webp).', 'warn');
    const draft = existing
      ? { id: existing.id, name: existing.name, author: existing.author, price: existing.price, style: existing.style, cards: existing.cards.map(c => ({ ...c })) }
      : { name: '', author: State.settings.author || '', price: 50, cards: [] };
    const m = UI.modal(`<div class="creator">
      <h3>${existing ? 'Sửa pack' : 'Tạo pack của bạn'}</h3>
      <div class="cr-top">
        <label>Tên pack<input class="cr-name" maxlength="30" placeholder="Pack của tôi"></label>
        <label class="cr-small">Giá<input class="cr-price" type="number" min="10" max="500"></label>
        <label class="cr-small">Tác giả<input class="cr-author" maxlength="20" placeholder="Tên bạn"></label>
      </div>
      <p class="cr-tip">Độ hiếm đã được chia tự động (ảnh dọc → Bí mật, ảnh đầu → Siêu hiếm). Chạm vào nhãn độ hiếm để đổi, chạm vào tên để sửa.</p>
      <div class="cr-grid"></div>
      <div class="cr-bar"><button class="btn cr-more">${ICONS.plus}<span>Thêm ảnh</span></button><span class="cr-count"></span><button class="btn gold cr-save">${existing ? 'Lưu pack' : 'Tạo pack'}</button></div>
    </div>`);
    $('.cr-name', m).value = draft.name;
    $('.cr-price', m).value = draft.price;
    $('.cr-author', m).value = draft.author;
    const grid = $('.cr-grid', m);
    const draw = () => {
      grid.innerHTML = '';
      draft.cards.forEach((c, i) => {
        const d = document.createElement('div');
        d.className = 'cr-card' + (c.full ? ' full' : '');
        d.innerHTML = `<div class="cr-img" style="background-image:url('${c.img}')"></div>
          <button class="cr-r tag r-${c.r}" title="Đổi độ hiếm">${c.r}</button>
          <button class="cr-x" title="Bỏ ảnh">${ICONS.close}</button>
          <input class="cr-nm" maxlength="28" value="${esc(c.name)}">`;
        $('.cr-r', d).onclick = () => { c.r = RARS[(RARS.indexOf(c.r) + 1) % RARS.length]; draw(); };
        $('.cr-x', d).onclick = () => { draft.cards.splice(i, 1); draw(); };
        $('.cr-nm', d).oninput = e => { c.name = e.target.value; };
        grid.appendChild(d);
      });
      $('.cr-count', m).textContent = `${draft.cards.length} thẻ`;
    };
    const addFiles = async fs => {
      const start = draft.cards.length;
      for (const f of fs) {
        if (draft.cards.length >= MAX_CARDS) break;
        try { const p = await processImage(f); draft.cards.push({ name: nameFromFile(f), r: 'C', img: p.img, full: p.full }); } catch (e) { /* bỏ qua ảnh lỗi */ }
      }
      if (!existing || start === 0) Custom.autoRarity(draft.cards);
      else draft.cards.slice(start).forEach(c => { c.r = c.full ? 'SEC' : 'C'; });
      draw();
    };
    draw();
    if (imgs.length) await addFiles(imgs);
    $('.cr-more', m).onclick = () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
      inp.onchange = () => addFiles([...inp.files]); inp.click();
    };
    $('.cr-save', m).onclick = async () => {
      if (!draft.cards.length) return toast('Pack cần ít nhất 1 ảnh.', 'warn');
      draft.name = $('.cr-name', m).value || 'Pack của tôi';
      draft.price = +$('.cr-price', m).value || 50;
      draft.author = $('.cr-author', m).value;
      State.settings.author = cleanName(draft.author, 20); save();
      const btn = $('.cr-save', m); btn.disabled = true; btn.textContent = 'Đang lưu…';
      try {
        const set = await Custom.save(draft);
        UI.closeModal();
        if (!existing) { State.packs.push({ uid: uid(), type: set.id + '_p' }); save(); }
        toast(existing ? 'Đã lưu pack.' : `Đã tạo <b>${esc(set.name)}</b>. Tặng bạn 1 pack để mở thử trong mục Mở pack!`, 'ok');
        UI.go('shop');
      } catch (e) {
        btn.disabled = false; btn.textContent = 'Tạo pack';
        toast('Không lưu được: trình duyệt hết dung lượng hoặc chặn lưu trữ.', 'bad');
      }
    };
  },
  // kéo thả ảnh / file pack thẳng vào cửa hàng
  bindDrop() {
    const over = e => { if (UI.tab === 'shop' && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); document.body.classList.add('drop-on'); } };
    document.addEventListener('dragover', over);
    document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drop-on'); });
    document.addEventListener('drop', async e => {
      document.body.classList.remove('drop-on');
      if (UI.tab !== 'shop' || !e.dataTransfer.files.length) return;
      e.preventDefault();
      const fs = [...e.dataTransfer.files];
      const pack = fs.find(f => /\.json$/i.test(f.name));
      if (pack) { try { const s = await Custom.importText(await pack.text(), 'file'); toast(`Đã thêm pack <b>${esc(s.name)}</b>`, 'ok'); UI.go('shop'); } catch (er) { toast(esc(er.message), 'bad'); } return; }
      this.open(fs);
    });
  },
};

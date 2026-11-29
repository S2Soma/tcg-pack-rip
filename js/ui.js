// ===== UI: điều hướng, cửa hàng, kho pack, bộ sưu tập, chợ =====
'use strict';

const UI = {
  tab: 'shop',
  modalOpen: false,

  init() {
    $$('#nav button').forEach(b => b.onclick = () => this.go(b.dataset.tab));
    $$('[data-icon]').forEach(i => i.innerHTML = ICONS[i.dataset.icon] || '');
    $('#btn-sound').onclick = () => { State.settings.sound = !State.settings.sound; save(); this.syncSound(); };
    $('#btn-reset').innerHTML = ICONS.reset;
    $('#btn-reset').onclick = () => this.confirm('Chơi lại từ đầu? Toàn bộ thẻ, pack và tiền sẽ bị xóa.', resetGame);
    $('#money-add').onclick = () => { State.money += 1000; save(); updateHUD(); Sound.coin ? Sound.coin() : null; floatText('+1.000', 'var(--gold)'); };
    $('#btn-theme').onclick = () => { State.settings.theme = this.theme() === 'dark' ? 'light' : 'dark'; save(); this.applyTheme(); };
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.applyTheme()); } catch (e) {}
    this.applyTheme();
    this.syncSound();
    this.go(this.tab);
  },
  syncSound() { $('#btn-sound').innerHTML = State.settings.sound ? ICONS.sound : ICONS.mute; },
  theme() {
    if (State.settings.theme) return State.settings.theme;
    try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; }
  },
  applyTheme() {
    const t = this.theme();
    document.documentElement.dataset.theme = t;
    $('#btn-theme').innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = t === 'dark' ? '#141311' : '#f3efe6';
  },
  go(tab) {
    this.tab = tab;
    $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    this.render();
  },
  render() {
    updateHUD();
    const v = $('#view');
    v.innerHTML = '';
    v.className = 'view v-' + this.tab;
    ({ shop: () => this.renderShop(v), open: () => this.renderInventory(v), binder: () => this.renderBinder(v), market: () => Feed.render(v), live: () => Live.renderSetup(v), log: () => this.renderLog(v) }[this.tab])();
  },

  // ---------------- Cửa hàng ----------------
  renderShop(v) {
    v.innerHTML = `<h2>Cửa hàng</h2><p class="sub">Mua pack lẻ hoặc cả hộp. Mỗi loại pack có cách xếp thẻ cố định. Bấm “Danh sách thẻ” để xem trước các lá có thể ra.</p>`;
    Object.values(COLLECTIONS).filter(C => !C.custom).forEach(C => {
      const sec = document.createElement('section');
      sec.className = 'shop-set';
      const n = CARDS.filter(c => c.set === C.id).length;
      sec.innerHTML = `<div class="set-head" style="--set:${C.accent}"><b>${esc(C.name)}</b><small>${esc(C.sub)}</small><button class="btn sm set-list">${ICONS.binder}<span>Danh sách thẻ (${n})</span></button></div><div class="shop-row"></div>`;
      $('.set-list', sec).onclick = () => showCardList(C.id);
      const row = $('.shop-row', sec);
      Object.values(PACKS).filter(p => p.set === C.id).forEach(P => {
        const it = document.createElement('div');
        it.className = 'shop-item';
        const odds = Object.entries(P.rareOdds).map(([k, x]) => `${k} ${Math.round(x * 100)}%`).join(' · ');
        it.innerHTML = `<div class="shop-pack"></div>
          <div class="si-name">${esc(P.name)}</div>
          <div class="si-desc">${esc(P.layoutText)}</div>
          <div class="si-odds">Ô hiếm: ${odds}</div>
          <div class="si-slots">${P.slots.map(s => `<i class="slot s-${s}">${s === 'RARE' ? '★' : s === 'HOLO' ? '✦' : s}</i>`).join('')}</div>
          <button class="link-btn see">Xem thẻ có thể ra</button>
          <button class="btn gold buy">Mua · ${fmt(P.price)} xu</button>`;
        $('.shop-pack', it).appendChild(packImgEl(P.id));
        $('.see', it).onclick = () => showCardList(C.id, P.id);
        $('.buy', it).onclick = () => this.buy('pack', P.id);
        row.appendChild(it);
      });
      Object.values(BOXES).filter(b => b.set === C.id).forEach(B => {
        const it = document.createElement('div');
        it.className = 'shop-item box';
        it.innerHTML = `<div class="shop-box"></div>
          <div class="si-name">${esc(B.name)}</div>
          <div class="si-desc">${esc(B.text)}</div>
          <div class="si-odds">Lẻ: ${fmt(PACKS[B.pack].price * B.count)} xu → tiết kiệm ${fmt(PACKS[B.pack].price * B.count - B.price)} xu</div>
          <button class="btn gold buy">Mua hộp · ${fmt(B.price)} xu</button>`;
        $('.shop-box', it).appendChild(boxImgEl(B.id));
        $('.buy', it).onclick = () => this.buy('box', B.id);
        row.appendChild(it);
      });
      v.appendChild(sec);
    });
    this.renderCustomShop(v);
  },
  // ---------- pack tự tạo + pack cộng đồng ----------
  renderCustomShop(v) {
    const sec = document.createElement('section');
    sec.className = 'shop-set custom-set';
    sec.innerHTML = `<div class="set-head" style="--set:var(--ink)"><b>Pack tự tạo</b><small>Tải ảnh lên là có pack riêng · kéo thả ảnh vào đây cũng được</small>
        <button class="btn sm imp">${ICONS.download}<span>Nhập pack</span></button></div>
      <div class="shop-row"></div>`;
    const row = $('.shop-row', sec);
    const make = document.createElement('button');
    make.className = 'shop-item make-pack';
    make.innerHTML = `<div class="mk-plus">${ICONS.plus}</div><div class="si-name">Tạo pack mới</div><div class="si-desc">Chọn ảnh từ máy (chọn nhiều ảnh cùng lúc). Độ hiếm được chia tự động.</div>`;
    make.onclick = () => Creator.pickFiles();
    row.appendChild(make);
    Custom.sets.slice().sort((a, b) => b.created - a.created).forEach(set => {
      const P = PACKS[set.id + '_p'];
      const it = document.createElement('div');
      it.className = 'shop-item';
      it.innerHTML = `<div class="shop-pack"></div>
        <div class="si-name">${esc(set.name)}</div>
        <div class="si-desc">${set.cards.length} thẻ${set.author ? ' · ' + esc(set.author) : ''}${set.source && set.source.startsWith('community') ? ' · cộng đồng' : ''}</div>
        <div class="cp-acts">
          <button class="link-btn see">Danh sách</button><button class="link-btn shr">Chia sẻ</button><button class="link-btn edit">Sửa</button><button class="link-btn del">Xoá</button>
        </div>
        <button class="btn gold buy">Mua · ${fmt(P.price)} xu</button>`;
      $('.shop-pack', it).appendChild(packImgEl(P.id));
      $('.see', it).onclick = () => showCardList(set.id, P.id);
      $('.shr', it).onclick = () => this.shareMenu(set);
      $('.edit', it).onclick = () => Creator.open([], set);
      $('.del', it).onclick = () => this.confirm(`Xoá pack "${set.name}"? Các thẻ đã mở từ pack này cũng sẽ mất.`, async () => { await Custom.remove(set); this.render(); });
      $('.buy', it).onclick = () => this.buy('pack', P.id);
      row.appendChild(it);
    });
    $('.imp', sec).onclick = () => Custom.pickImport();
    v.appendChild(sec);
    // pack cộng đồng
    Custom.loadCommunity().then(list => {
      if (!list.length || this.tab !== 'shop') return;
      const cs = document.createElement('section');
      cs.className = 'shop-set';
      cs.innerHTML = `<div class="set-head"><b>Pack cộng đồng</b><small>Do người chơi khác chia sẻ</small></div><div class="shop-row"></div>`;
      list.forEach(p => {
        const have = Custom.sets.some(s => s.source === 'community:' + p.file);
        const it = document.createElement('div');
        it.className = 'shop-item';
        it.innerHTML = `<div class="si-name">${esc(cleanName(p.name, 30))}</div><div class="si-desc">${esc(cleanName(p.author || '', 20))}${p.count ? ' · ' + (+p.count) + ' thẻ' : ''}</div>
          <button class="btn ${have ? '' : 'gold'} add" ${have ? 'disabled' : ''}>${have ? 'Đã thêm' : 'Thêm vào game'}</button>`;
        $('.add', it).onclick = async e => {
          e.target.disabled = true; e.target.textContent = 'Đang tải…';
          try { const s = await Custom.addCommunity(p); toast(`Đã thêm <b>${esc(s.name)}</b>`, 'ok'); this.render(); }
          catch (er) { e.target.disabled = false; e.target.textContent = 'Thêm vào game'; toast(esc(er.message), 'bad'); }
        };
        $('.shop-row', cs).appendChild(it);
      });
      v.appendChild(cs);
    });
  },
  shareMenu(set) {
    const m = this.modal(`<div class="cm-info narrow"><h3>Chia sẻ "${esc(set.name)}"</h3>
      <div class="share-opts">
        <button class="share-opt" data-a="file">${ICONS.send}<div><b>Gửi file pack</b><small>Qua Zalo, Messenger, email… Người nhận mở game → Cửa hàng → Nhập pack (hoặc kéo thả file vào).</small></div></button>
        <button class="share-opt" data-a="com">${ICONS.market}<div><b>Gửi lên Pack cộng đồng</b><small>Tải file về rồi mở trang GitHub để đính kèm. Sau khi được duyệt, mọi người chơi đều thấy pack trong cửa hàng.</small></div></button>
      </div></div>`);
    $('[data-a=file]', m).onclick = () => { this.closeModal(); Custom.share(set); };
    $('[data-a=com]', m).onclick = () => { this.closeModal(); Custom.submitCommunity(set); };
  },
  buy(kind, id) {
    const price = kind === 'pack' ? PACKS[id].price : BOXES[id].price;
    const name = kind === 'pack' ? PACKS[id].name : BOXES[id].name;
    if (State.money < price) { Sound.bad(); return toast(`Không đủ xu! Cần ${fmt(price)} xu. Hãy bán bớt thẻ ở Chợ.`, 'warn'); }
    State.money -= price;
    if (kind === 'pack') State.packs.push({ uid: uid(), type: id });
    else State.boxes.push({ uid: uid(), type: id });
    pushLog(`Mua ${name} (-${price} xu)`);
    save(); updateHUD(); Sound.coin();
    toast(`Đã mua <b>${esc(name)}</b>. Vào “Mở pack” để mở!`, 'ok');
  },

  // ---------------- Kho pack ----------------
  renderInventory(v) {
    v.innerHTML = `<h2>Kho pack của bạn</h2>
      <div class="inv-opts">
        <label class="switch"><input type="checkbox" id="inv-rl" ${State.settings.rareLast ? 'checked' : ''}><span></span> Sau khi xé, đảo thẻ hiếm về cuối</label>
      </div>`;
    $('#inv-rl', v).onchange = e => { State.settings.rareLast = e.target.checked; save(); };
    if (!State.packs.length && !State.boxes.length) {
      v.insertAdjacentHTML('beforeend', `<div class="empty">Bạn chưa có pack nào.<br><button class="btn gold" id="go-shop">Đến cửa hàng</button></div>`);
      $('#go-shop').onclick = () => this.go('shop');
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'inv-grid';
    const boxGroups = groupBy(State.boxes, b => b.type);
    Object.entries(boxGroups).forEach(([type, list]) => {
      const B = BOXES[type];
      const it = document.createElement('div');
      it.className = 'inv-item';
      it.innerHTML = `<div class="shop-box"></div>
        <div class="si-name">${esc(B.name)} <span class="cnt">×${list.length}</span></div>
        <button class="btn gold">Mở hộp</button>`;
      $('.shop-box', it).appendChild(boxImgEl(type));
      $('.shop-box', it).onclick = () => openBox(list[0].uid);
      $('button', it).onclick = () => openBox(list[0].uid);
      grid.appendChild(it);
    });
    const packGroups = groupBy(State.packs, p => p.type);
    Object.entries(packGroups).forEach(([type, list]) => {
      const P = PACKS[type];
      const it = document.createElement('div');
      it.className = 'inv-item';
      it.innerHTML = `<div class="shop-pack"></div><div class="si-name">${esc(P.name)} <span class="cnt">×${list.length}</span></div><div class="si-desc">${esc(P.layoutText)}</div><button class="btn gold">Mở pack</button>`;
      $('.shop-pack', it).appendChild(packImgEl(type));
      $('button', it).onclick = () => Opening.start(list[0].uid);
      $('.shop-pack', it).onclick = () => Opening.start(list[0].uid);
      grid.appendChild(it);
    });
    v.appendChild(grid);
  },

  // ---------------- Bộ sưu tập ----------------
  renderBinder(v) {
    v.innerHTML = `<h2>Bộ sưu tập</h2>`;
    const owned = groupBy(State.cards, c => c.id);
    Object.values(COLLECTIONS).forEach(C => {
      const list = CARDS.filter(c => c.set === C.id);
      const have = list.filter(c => (owned[c.id] || []).some(i => !i.cut)).length;
      const sec = document.createElement('section');
      sec.className = 'binder-set';
      sec.innerHTML = `<div class="set-head" style="--set:${C.accent}"><b>${esc(C.name)}</b><small>${have}/${list.length} lá nguyên vẹn</small><div class="prog"><i style="width:${have / list.length * 100}%"></i></div><button class="btn sm set-list">Xem tất cả</button></div><div class="binder-grid"></div>`;
      $('.set-list', sec).onclick = () => showCardList(C.id);
      const g = $('.binder-grid', sec);
      list.forEach(c => {
        const insts = owned[c.id] || [];
        const good = insts.filter(i => !i.cut);
        const slot = document.createElement('div');
        slot.className = 'b-slot';
        if (insts.length) {
          const show = good[0] || insts[0];
          const el = cardEl(show, { size: 'sm' });
          slot.appendChild(el);
          slot.insertAdjacentHTML('beforeend', `<div class="b-cnt">${good.length ? '×' + good.length : ''}${insts.length - good.length ? ` <span class="cutn">✂${insts.length - good.length}</span>` : ''}</div><div class="b-val">${fmt(marketValue(c.id))} xu</div>`);
          slot.onclick = () => this.cardModal(show.uid);
        } else {
          slot.innerHTML = `<div class="card sz-sm unknown r-${c.r}"><div class="unk"><b>?</b><span>${RARITY[c.r].short}</span><small>${c.id.toUpperCase()}</small></div></div><div class="b-val">${fmt(marketValue(c.id))} xu</div>`;
        }
        g.appendChild(slot);
      });
      v.appendChild(sec);
    });
  },

  cardModal(cardUid) {
    const inst = instByUid(cardUid);
    if (!inst) return;
    const c = CARD_BY_ID[inst.id];
    const all = State.cards.filter(x => x.id === inst.id);
    const m = this.modal(`<div class="cm">
      <div class="cm-card"></div>
      <div class="cm-info">
        <h3>${esc(c.name)} <small>${esc(c.title)}</small></h3>
        <div class="tag r-${c.r}">${RARITY[c.r].name}</div>
        <p>Giá thị trường: <b>${fmt(marketValue(c.id))} xu</b></p>
        <p>Bạn có ${all.length} lá (${all.filter(x => x.cut).length} lá bị cắt).</p>
        ${(() => { const cr = typeof creditOf === 'function' && creditOf(c.id); return cr ? `<p class="cm-credit">Ảnh: ${esc(cr.author)} · ${esc(cr.license)} · <a href="${esc(cr.url)}" target="_blank" rel="noopener noreferrer">nguồn Wikimedia Commons</a></p>` : ''; })()}
        <div class="cm-list"></div>
      </div></div>`);
    $('.cm-card', m).appendChild(cardEl(inst, { size: 'xl' }));
    const lst = $('.cm-list', m);
    all.forEach(x => {
      const row = document.createElement('div');
      row.className = 'cm-row';
      const listed = isListed(x.uid);
      row.innerHTML = `<span>${x.cut ? '✂ Bị cắt (0 xu)' : listed ? 'Đang đăng bán' : '✓ Nguyên vẹn'}${x.from ? ` · từ ${esc(x.from)}` : ''}</span>
        <span class="acts">${!x.cut && !listed ? '<button class="btn sm gold" data-a="sell">Đăng bán</button>' : ''}
        ${!listed ? `<button class="btn sm ghost" data-a="quick">${x.cut ? 'Vứt bỏ' : 'Bán nhanh ' + Math.floor(marketValue(x.id) * 0.4) + ' xu'}</button>` : ''}</span>`;
      row.onclick = e => {
        const a = e.target.dataset.a; if (!a) return;
        this.closeModal();
        if (a === 'sell') Composer.open(x.id);
        if (a === 'quick') { quickSell(x.uid); this.render(); }
      };
      lst.appendChild(row);
    });
  },

  // ---------------- Nhật ký ----------------
  renderLog(v) {
    const s = State.stats;
    const total = State.cards.reduce((a, c) => a + instValue(c), 0);
    v.innerHTML = `<h2>Thống kê</h2><p class="sub">Hành trình mở pack của bạn.</p>
      <div class="stats">
        <div><b>${fmt(s.opened)}</b><span>pack đã mở</span></div>
        <div><b>${fmt(State.cards.length)}</b><span>thẻ đang có</span></div>
        <div><b>${fmt(total)}</b><span>xu – giá trị bộ sưu tập</span></div>
        <div><b>${fmt(s.sold)}</b><span>thẻ đã bán</span></div>
        <div><b>${fmt(s.earned)}</b><span>xu thu từ bán thẻ</span></div>
        <div><b>${fmt(s.traded)}</b><span>lần trao đổi</span></div>
        <div><b>${fmt(s.cutPacks)}</b><span>pack mở bằng kéo</span></div>
      </div>
      <h3>Nhật ký</h3><div class="log">${State.log.map(l => `<div><time>${new Date(l.t).toLocaleTimeString('vi-VN')}</time> ${esc(l.msg)}</div>`).join('') || '<div class="empty sm">Chưa có hoạt động.</div>'}</div>`;
  },

  // ---------------- modal ----------------
  modal(html) {
    this.closeModal();
    const ov = document.createElement('div');
    ov.className = 'modal-ov';
    ov.innerHTML = `<div class="modal"><button class="m-x">✕</button>${html}</div>`;
    ov.onclick = e => { if (e.target === ov || e.target.classList.contains('m-x')) this.closeModal(); };
    document.body.appendChild(ov);
    this.modalOpen = true;
    return ov;
  },
  closeModal() {
    $$('.modal-ov').forEach(m => m.remove());
    this.modalOpen = false;
  },
  confirm(msg, fn) {
    const m = this.modal(`<div class="cm-info narrow"><h3>Xác nhận</h3><p>${esc(msg)}</p><div class="sum-btns"><button class="btn gold" id="cf-ok">Đồng ý</button><button class="btn ghost" id="cf-no">Hủy</button></div></div>`);
    $('#cf-ok', m).onclick = () => { this.closeModal(); fn(); };
    $('#cf-no', m).onclick = () => this.closeModal();
  },
};

// ---------- xem danh sách thẻ của một bộ (và tỉ lệ của pack) ----------
function showCardList(setId, packId) {
  const C = COLLECTIONS[setId], P = packId && PACKS[packId];
  const cards = CARDS.filter(c => c.set === setId);
  const owned = {};
  State.cards.forEach(x => { if (!x.cut) owned[x.id] = (owned[x.id] || 0) + 1; });
  const have = cards.filter(c => owned[c.id]).length;
  const kinds = [...new Set(cards.map(c => c.kind || 'char'))];
  const KN = { char: 'Nhân vật', item: 'Trang bị', scene: 'Bối cảnh' };
  let odds = '';
  if (P) {
    const nR = P.slots.filter(s => s === 'RARE' || s === 'HOLO').length;
    odds = `<div class="cl-odds"><b>${esc(P.name)}</b> · ${P.slots.length} thẻ/pack · ô hiếm: ${Object.entries(P.rareOdds).map(([k, x]) => `<span class="tag r-${k}">${k}</span> ${Math.round(x * 100)}%`).join(' ')}${nR > 1 ? ` (×${nR})` : ''}</div>`;
  }
  const m = UI.modal(`<div class="card-list">
    <h3>${esc(C.name)} <small>${have}/${cards.length} lá đã có</small></h3>${odds}
    <div class="cl-filter">
      <button class="on" data-r="">Tất cả</button>${['SEC', 'SR', 'R', 'U', 'C'].filter(r => cards.some(c => c.r === r)).map(r => `<button data-r="${r}">${RARITY[r].name}</button>`).join('')}
      ${kinds.length > 1 ? kinds.map(k => `<button data-k="${k}">${KN[k]}</button>`).join('') : ''}
      <button data-own="0">Chưa có</button>
    </div>
    <div class="cl-grid"></div></div>`);
  const grid = $('.cl-grid', m);
  let f = { r: '', k: '', own: null };
  const draw = () => {
    grid.innerHTML = '';
    cards.filter(c => (!f.r || c.r === f.r) && (!f.k || (c.kind || 'char') === f.k) && (f.own === null || !owned[c.id]))
      .sort((a, b) => RARITY[b.r].order - RARITY[a.r].order)
      .forEach(c => {
        const d = document.createElement('div');
        d.className = 'cl-item' + (owned[c.id] ? ' own' : '');
        d.appendChild(cardEl({ uid: '', id: c.id, cut: null }, { size: 'sm' }));
        d.insertAdjacentHTML('beforeend', `<div class="cl-meta"><span>${fmt(marketValue(c.id))} xu</span>${owned[c.id] ? `<b>✓ ×${owned[c.id]}</b>` : '<em>chưa có</em>'}</div>`);
        grid.appendChild(d);
      });
    if (!grid.children.length) grid.innerHTML = '<div class="empty sm">Không có lá nào.</div>';
  };
  $$('.cl-filter button', m).forEach(b => b.onclick = () => {
    if ('r' in b.dataset) f.r = b.dataset.r;
    if (b.dataset.k) f.k = f.k === b.dataset.k ? '' : b.dataset.k;
    if (b.dataset.own) f.own = f.own === null ? 0 : null;
    if (b.dataset.r === '') { f = { r: '', k: '', own: null }; }
    $$('.cl-filter button', m).forEach(x => x.classList.toggle('on', ('r' in x.dataset && x.dataset.r === f.r && !f.k && f.own === null) || (x.dataset.r && x.dataset.r === f.r) || (x.dataset.k && x.dataset.k === f.k) || (x.dataset.own && f.own !== null)));
    draw();
  });
  draw();
}

function wantText(w) {
  if (!w || w.mode === 'any') return 'mọi đề xuất';
  if (w.mode === 'set') return 'thẻ bộ ' + COLLECTIONS[w.set].name;
  if (w.mode === 'rarity') return RARITY[w.r].name + ' trở lên';
  if (w.mode === 'card') return CARD_BY_ID[w.id].name + ' – ' + CARD_BY_ID[w.id].title;
  return '';
}
function groupBy(arr, fn) { return arr.reduce((m, x) => ((m[fn(x)] = m[fn(x)] || []).push(x), m), {}); }

// ---- khởi động ----
window.addEventListener('DOMContentLoaded', async () => {
  await Custom.init(); // nạp pack tự tạo trước để bản lưu nhận ra các thẻ đó
  const had = load();
  if (!had) {
    // quà khởi đầu
    State.packs.push({ uid: uid(), type: 'A_basic' }, { uid: uid(), type: 'B_basic' });
    pushLog('Chào mừng! Bạn nhận 300 xu và 2 pack khởi đầu.');
    save();
  }
  UI.init();
  Social.start();
  Creator.bindDrop();
  if (!had) setTimeout(() => toast('Quà tân thủ: 2 pack miễn phí trong mục <b>Mở pack</b>.', 'gold'), 600);
});

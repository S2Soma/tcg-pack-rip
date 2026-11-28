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
    ({ shop: () => this.renderShop(v), open: () => this.renderInventory(v), binder: () => this.renderBinder(v), market: () => this.renderMarket(v), log: () => this.renderLog(v) }[this.tab])();
  },

  // ---------------- Cửa hàng ----------------
  renderShop(v) {
    v.innerHTML = `<h2>Cửa hàng</h2><p class="sub">Mua pack lẻ hoặc cả hộp. Mỗi loại pack có cách xếp thẻ cố định.</p>`;
    Object.values(COLLECTIONS).forEach(C => {
      const sec = document.createElement('section');
      sec.className = 'shop-set';
      sec.innerHTML = `<div class="set-head" style="--set:${C.accent}"><b>${esc(C.name)}</b><small>${esc(C.sub)}</small></div><div class="shop-row"></div>`;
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
          <button class="btn gold buy">Mua · ${fmt(P.price)} xu</button>`;
        $('.shop-pack', it).appendChild(packImgEl(P.id));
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
      sec.innerHTML = `<div class="set-head" style="--set:${C.accent}"><b>${esc(C.name)}</b><small>${have}/${list.length} lá nguyên vẹn</small><div class="prog"><i style="width:${have / list.length * 100}%"></i></div></div><div class="binder-grid"></div>`;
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
        <div class="cm-list"></div>
      </div></div>`);
    $('.cm-card', m).appendChild(cardEl(inst, { size: 'xl' }));
    const lst = $('.cm-list', m);
    all.forEach(x => {
      const row = document.createElement('div');
      row.className = 'cm-row';
      const listed = isListed(x.uid);
      row.innerHTML = `<span>${x.cut ? '✂ Bị cắt (0 xu)' : listed ? '📢 Đang đăng' : '✓ Nguyên vẹn'}${x.from ? ` · từ ${esc(x.from)}` : ''}</span>
        <span class="acts">${!x.cut && !listed ? '<button class="btn sm" data-a="sell">Bán</button><button class="btn sm" data-a="trade">Đổi</button>' : ''}
        ${!listed ? `<button class="btn sm ghost" data-a="quick">${x.cut ? 'Vứt bỏ' : 'Bán nhanh ' + Math.floor(marketValue(x.id) * 0.4) + ' xu'}</button>` : ''}</span>`;
      row.onclick = e => {
        const a = e.target.dataset.a; if (!a) return;
        this.closeModal();
        if (a === 'sell') this.sellModal(x.uid);
        if (a === 'trade') this.tradeModal(x.uid);
        if (a === 'quick') { quickSell(x.uid); this.render(); }
      };
      lst.appendChild(row);
    });
  },

  // ---------------- Chợ ----------------
  renderMarket(v) {
    v.innerHTML = `<h2>Chợ giao dịch</h2><p class="sub">Đăng bán hoặc trao đổi thẻ nguyên vẹn. Người chơi NPC sẽ ghé vào trả giá hoặc đề xuất đổi – bạn quyết định chốt hay không.</p>
      <div class="mk-cols"><div class="mk-left"><h3>Thẻ của bạn</h3><div class="mk-filter">
        <select id="mk-sort"><option value="val">Giá trị cao → thấp</option><option value="new">Mới nhận</option><option value="set">Theo bộ</option></select>
      </div><div class="mk-mine"></div></div>
      <div class="mk-right"><h3>Tin đăng của bạn</h3><div class="mk-listings"></div></div></div>`;
    $('#mk-sort', v).value = this.mkSort || 'val';
    $('#mk-sort', v).onchange = e => { this.mkSort = e.target.value; this.renderMine(); };
    this.renderMine();
    this.renderMarketListings();
  },
  renderMine() {
    const box = $('.mk-mine');
    if (!box) return;
    let list = State.cards.filter(c => !isListed(c.uid));
    const s = this.mkSort || 'val';
    if (s === 'val') list.sort((a, b) => instValue(b) - instValue(a));
    if (s === 'new') list.sort((a, b) => (b.got || 0) - (a.got || 0));
    if (s === 'set') list.sort((a, b) => a.id.localeCompare(b.id));
    if (!list.length) { box.innerHTML = '<div class="empty sm">Không có thẻ nào để đăng. Mở thêm pack nhé!</div>'; return; }
    box.innerHTML = '';
    list.forEach(inst => {
      const c = CARD_BY_ID[inst.id];
      const row = document.createElement('div');
      row.className = 'mk-row' + (inst.cut ? ' cut' : '');
      row.innerHTML = `<div class="thumb r-${c.r}" style="background-image:url('assets/cards/${c.id}.webp')">${inst.cut ? '<i>✂</i>' : ''}</div>
        <div class="mk-nm"><b>${esc(c.name)}</b> <span class="tag r-${c.r}">${c.r}</span><small>${esc(c.title)}</small></div>
        <div class="mk-v">${inst.cut ? '<s>' + fmt(marketValue(c.id)) + '</s> 0' : fmt(marketValue(c.id))} xu</div>
        <div class="acts">${inst.cut ? '<button class="btn sm ghost" data-a="quick">Vứt bỏ</button>' : `<button class="btn sm gold" data-a="sell">Bán</button><button class="btn sm" data-a="trade">Đổi</button><button class="btn sm ghost" data-a="quick" title="Bán ngay cho cửa hàng 40% giá">⚡${Math.floor(marketValue(c.id) * 0.4)}</button>`}</div>`;
      row.onclick = e => {
        const a = e.target.dataset.a;
        if (!a) { this.cardModal(inst.uid); return; }
        if (a === 'sell') this.sellModal(inst.uid);
        if (a === 'trade') this.tradeModal(inst.uid);
        if (a === 'quick') { quickSell(inst.uid); this.renderMine(); }
      };
      box.appendChild(row);
    });
  },
  renderMarketListings() {
    const box = $('.mk-listings');
    if (!box) return;
    if (!State.listings.length) { box.innerHTML = '<div class="empty sm">Chưa có tin đăng nào. Chọn “Bán” hoặc “Đổi” ở cột bên trái.</div>'; return; }
    box.innerHTML = '';
    State.listings.slice().reverse().forEach(l => {
      const inst = instByUid(l.cardUid);
      if (!inst) return;
      const c = CARD_BY_ID[inst.id];
      const V = marketValue(c.id);
      const el = document.createElement('div');
      el.className = 'listing ' + l.kind;
      const wantTxt = l.kind === 'trade' ? wantText(l.want) : '';
      el.innerHTML = `<div class="l-head">
          <div class="thumb r-${c.r}" style="background-image:url('assets/cards/${c.id}.webp')"></div>
          <div class="l-info"><b>${esc(c.name)}</b> <span class="tag r-${c.r}">${c.r}</span><br>
          ${l.kind === 'sell' ? `<span class="l-kind sell">BÁN</span> giá <b>${fmt(l.price)} xu</b> <small>(thị trường ${fmt(V)})</small>` : `<span class="l-kind trade">ĐỔI</span> muốn: <b>${esc(wantTxt)}</b>`}</div>
          <div class="l-acts">${l.kind === 'sell' ? '<button class="btn sm ghost" data-a="edit">Sửa giá</button>' : ''}<button class="btn sm ghost" data-a="del">Gỡ tin</button></div>
        </div>
        <div class="offers">${l.offers.length ? '' : `<div class="waiting"><i></i><i></i><i></i> Đang chờ người mua ghé xem...</div>`}</div>`;
      $('.l-acts', el).onclick = e => {
        const a = e.target.dataset.a;
        if (a === 'del') { removeListing(l.uid); this.renderMarket($('#view')); }
        if (a === 'edit') this.sellModal(inst.uid, l);
      };
      const offs = $('.offers', el);
      l.offers.forEach(o => offs.appendChild(this.offerEl(l, o)));
      box.appendChild(el);
    });
  },
  offerEl(l, o) {
    const el = document.createElement('div');
    el.className = 'offer';
    el.dataset.exp = o.exp; el.dataset.t = o.t;
    const T = NPC_TYPES[o.npc.type];
    let deal = '';
    if (o.kind === 'buy') deal = `<div class="deal">Trả <b>${fmt(o.price)} xu</b>${o.price >= l.price ? ' <span class="good">= giá bạn đặt</span>' : ''}</div>`;
    else {
      const tc = CARD_BY_ID[o.card];
      deal = `<div class="deal trade-deal">
        <div class="thumb sm r-${tc.r}" style="background-image:url('assets/cards/${tc.id}.webp')"></div>
        <div>Đưa: <b>${esc(tc.name)}</b> <span class="tag r-${tc.r}">${tc.r}</span> <small>(${fmt(marketValue(tc.id))} xu)</small>
        ${o.cash > 0 ? `<br><span class="good">+ họ bù ${fmt(o.cash)} xu</span>` : ''}${o.cash < 0 ? `<br><span class="bad">bạn bù ${fmt(-o.cash)} xu</span>` : ''}
        ${o.extra ? `<br><span class="bad">+ bạn gửi kèm ${esc(CARD_BY_ID[o.extraId].name)} (${CARD_BY_ID[o.extraId].r})</span>` : ''}
        ${o.matches && !o.cash && !o.extra ? '<br><span class="good">✓ Đúng yêu cầu – đổi ngay</span>' : ''}</div></div>`;
    }
    el.innerHTML = `<div class="npc"><span class="av" style="--h:${o.npc.hue}">${esc(o.npc.name[0])}</span><div><b>${esc(o.npc.name)}</b><small>${T.label}</small></div></div>
      <div class="msg">“${esc(o.msg)}”</div>${deal}
      <div class="o-acts"><button class="btn sm gold" data-a="ok">${o.kind === 'buy' ? 'Chốt đơn' : 'Đồng ý đổi'}</button>${o.kind === 'buy' && o.price < l.price ? '<button class="btn sm" data-a="counter">Mặc cả</button>' : ''}<button class="btn sm ghost" data-a="no">Từ chối</button></div>
      <div class="timer"><i></i></div>`;
    el.onclick = e => {
      const a = e.target.dataset.a;
      if (a === 'ok') Market.accept(l.uid, o.id);
      if (a === 'no') Market.decline(l.uid, o.id);
      if (a === 'counter') this.counterModal(l, o);
    };
    this.setTimer(el);
    return el;
  },
  setTimer(el) {
    const exp = +el.dataset.exp, t = +el.dataset.t;
    const left = Math.max(0, exp - Date.now());
    const tot = Math.max(1, exp - t);
    const bar = $('.timer i', el);
    if (bar) bar.style.width = (left / tot * 100) + '%';
  },
  updateOfferTimers() { $$('.offer').forEach(el => this.setTimer(el)); },

  sellModal(cardUid, listing) {
    const inst = instByUid(cardUid);
    const c = CARD_BY_ID[inst.id];
    const V = marketValue(c.id);
    const cur = listing ? listing.price : V;
    const m = this.modal(`<div class="cm"><div class="cm-card"></div><div class="cm-info">
      <h3>${listing ? 'Sửa giá' : 'Đăng bán'}: ${esc(c.name)}</h3>
      <p>Giá mặc định (thị trường): <b>${fmt(V)} xu</b></p>
      <label class="price-in">Giá bán <input type="number" id="sl-price" min="1" step="1" value="${cur}"> xu</label>
      <input type="range" id="sl-range" min="${Math.max(1, Math.round(V * 0.3))}" max="${Math.round(V * 3)}" value="${cur}">
      <div class="sl-quick"><button data-m="0.8">-20%</button><button data-m="1">Mặc định</button><button data-m="1.2">+20%</button><button data-m="1.5">+50%</button><button data-m="2">×2</button></div>
      <p class="sl-hint" id="sl-hint"></p>
      <div class="sum-btns"><button class="btn gold" id="sl-ok">${listing ? 'Lưu giá' : 'Đăng bán'}</button><button class="btn ghost" id="sl-cancel">Hủy</button></div>
    </div></div>`);
    $('.cm-card', m).appendChild(cardEl(inst, { size: 'lg' }));
    const pin = $('#sl-price', m), rng = $('#sl-range', m);
    const hint = () => {
      const r = (+pin.value || 0) / V;
      $('#sl-hint', m).textContent = r <= 0.85 ? 'Giá rẻ – người mua sẽ đến rất nhanh.' : r <= 1.1 ? 'Giá hợp lý – sẽ có nhiều người trả giá.' : r <= 1.5 ? 'Giá cao – chỉ nhà sưu tầm và fan cứng chịu mua.' : 'Giá rất cao – hiếm ai chịu trả, bạn có thể phải chờ lâu.';
    };
    pin.oninput = () => { rng.value = pin.value; hint(); };
    rng.oninput = () => { pin.value = rng.value; hint(); };
    $$('.sl-quick button', m).forEach(b => b.onclick = () => { pin.value = Math.max(1, Math.round(V * +b.dataset.m)); rng.value = pin.value; hint(); });
    hint();
    $('#sl-cancel', m).onclick = () => this.closeModal();
    $('#sl-ok', m).onclick = () => {
      const p = Math.round(+pin.value);
      if (!(p >= 1)) return toast('Giá không hợp lệ.', 'warn');
      if (listing) { listing.price = p; listing.offers = listing.offers.filter(o => o.kind !== 'buy' || o.price <= p); save(); }
      else createListing(cardUid, 'sell', { price: p });
      this.closeModal();
      if (this.tab !== 'market') this.go('market'); else this.render();
    };
  },
  tradeModal(cardUid) {
    const inst = instByUid(cardUid);
    const c = CARD_BY_ID[inst.id];
    const opts = CARDS.filter(x => x.id !== c.id).map(x => `<option value="${x.id}">${esc(x.name)} – ${esc(x.title)} (${x.r})</option>`).join('');
    const m = this.modal(`<div class="cm"><div class="cm-card"></div><div class="cm-info">
      <h3>Đăng trao đổi: ${esc(c.name)}</h3>
      <p>Giá trị: <b>${fmt(marketValue(c.id))} xu</b>. NPC sẽ đề xuất thẻ của họ, có thể kèm điều kiện.</p>
      <label class="radio"><input type="radio" name="tw" value="any" checked> Nhận mọi đề xuất</label>
      <label class="radio"><input type="radio" name="tw" value="set"> Chỉ thẻ thuộc bộ <select id="tw-set">${Object.values(COLLECTIONS).map(C => `<option value="${C.id}">${esc(C.name)}</option>`).join('')}</select></label>
      <label class="radio"><input type="radio" name="tw" value="rarity"> Độ hiếm từ <select id="tw-r">${['U', 'R', 'SR', 'SEC'].map(r => `<option value="${r}">${RARITY[r].name} (${r})</option>`).join('')}</select> trở lên</label>
      <label class="radio"><input type="radio" name="tw" value="card"> Đúng lá <select id="tw-card">${opts}</select></label>
      <div class="sum-btns"><button class="btn gold" id="tw-ok">Đăng trao đổi</button><button class="btn ghost" id="tw-cancel">Hủy</button></div>
    </div></div>`);
    $('.cm-card', m).appendChild(cardEl(inst, { size: 'lg' }));
    $('#tw-cancel', m).onclick = () => this.closeModal();
    $('#tw-ok', m).onclick = () => {
      const mode = $('input[name=tw]:checked', m).value;
      const want = { mode };
      if (mode === 'set') want.set = $('#tw-set', m).value;
      if (mode === 'rarity') want.r = $('#tw-r', m).value;
      if (mode === 'card') want.id = $('#tw-card', m).value;
      createListing(cardUid, 'trade', { want });
      this.closeModal();
      if (this.tab !== 'market') this.go('market'); else this.render();
    };
  },
  counterModal(l, o) {
    const m = this.modal(`<div class="cm-info narrow"><h3>Mặc cả với ${esc(o.npc.name)}</h3>
      <p>Họ trả <b>${fmt(o.price)} xu</b>, bạn đặt <b>${fmt(l.price)} xu</b>.</p>
      <label class="price-in">Giá đề nghị <input type="number" id="ct-p" value="${Math.round((o.price + l.price) / 2)}"> xu</label>
      <div class="sum-btns"><button class="btn gold" id="ct-ok">Gửi</button><button class="btn ghost" id="ct-no">Hủy</button></div></div>`);
    $('#ct-no', m).onclick = () => this.closeModal();
    $('#ct-ok', m).onclick = () => { const p = +$('#ct-p', m).value; this.closeModal(); if (p > 0) Market.counter(l.uid, o.id, p); };
  },
  showGot(inst) {
    const c = CARD_BY_ID[inst.id];
    const m = this.modal(`<div class="cm got"><div class="cm-card"></div><div class="cm-info"><h3>Đổi thành công!</h3><p>Bạn nhận được <b>${esc(c.name)}</b> – ${esc(c.title)} từ ${esc(inst.from)}.</p><button class="btn gold" id="got-ok">Tuyệt!</button></div></div>`);
    $('.cm-card', m).appendChild(cardEl(inst, { size: 'lg' }));
    $('#got-ok', m).onclick = () => this.closeModal();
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
    if (this.modalOpen) { this.modalOpen = false; if (this.tab === 'market') this.renderMarketListings(); }
  },
  confirm(msg, fn) {
    const m = this.modal(`<div class="cm-info narrow"><h3>Xác nhận</h3><p>${esc(msg)}</p><div class="sum-btns"><button class="btn gold" id="cf-ok">Đồng ý</button><button class="btn ghost" id="cf-no">Hủy</button></div></div>`);
    $('#cf-ok', m).onclick = () => { this.closeModal(); fn(); };
    $('#cf-no', m).onclick = () => this.closeModal();
  },
};

function wantText(w) {
  if (!w || w.mode === 'any') return 'mọi đề xuất';
  if (w.mode === 'set') return 'thẻ bộ ' + COLLECTIONS[w.set].name;
  if (w.mode === 'rarity') return RARITY[w.r].name + ' trở lên';
  if (w.mode === 'card') return CARD_BY_ID[w.id].name + ' – ' + CARD_BY_ID[w.id].title;
  return '';
}
function groupBy(arr, fn) { return arr.reduce((m, x) => ((m[fn(x)] = m[fn(x)] || []).push(x), m), {}); }

// ---- khởi động ----
window.addEventListener('DOMContentLoaded', () => {
  const had = load();
  if (!had) {
    // quà khởi đầu
    State.packs.push({ uid: uid(), type: 'A_basic' }, { uid: uid(), type: 'B_basic' });
    pushLog('Chào mừng! Bạn nhận 300 xu và 2 pack khởi đầu.');
    save();
  }
  UI.init();
  Market.start();
  if (!had) setTimeout(() => toast('Quà tân thủ: 2 pack miễn phí trong mục <b>Mở pack</b>.', 'gold'), 600);
});

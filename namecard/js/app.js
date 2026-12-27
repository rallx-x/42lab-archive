(() => {
  const $ = s => document.querySelector(s);
  const cv = $('#cv'), ctx = cv.getContext('2d');

  const DEFAULT = {
    showLv: true, lv: '30',
    sns: '',
    titlePrefix: '', titleSuffix: '', titleJoin: ' ',
    bandPreset: 'basic', bandColor: '#ffffff',
    name: '',
    intro: '',
    headLeftKr: '최애 인형', headLeftEn: 'FAVORITE',
    headRightKr: '메모', headRightEn: 'MEMO',
    memo: '', memoTag: '',
    dolls: [0, 1, 2].map(() => ({ name: '', lv: '', stars: 0, bar: '', icon: 'heart', cls: 'none', gold: false, hidden: false })),
    showSync: true, syncLabel: '의식 동기화', syncDate: '',
    version: 'OASIS CLOUD OPERATING SYSTEM VER 2.0.0.18',
    artAlignX: 0.5, artAlignY: 0.5, leftFade: true,
    portraitAnim: false, frameMs: 400, versionBox: true, versionColor: '#ffffff', versionAlpha: 0.95, fullScreen: true,
    images: {},          // slot → { src: 'cat' | 'upload', id }
    layoutOverride: ''
  };

  // 그림 칸: 칸 이름 → 공식 목록 (catalog.json 의 키)
  const SLOTS = {
    portrait: { label: '프로필 이미지', lists: ['portraits', 'dolls'] },
    frame: { label: '프로필 액자', lists: ['frames'] },
    band: { label: '칭호 배경', lists: ['bands'] },
    art: { label: '프로필 카드 이미지', lists: ['cards'] },
    illust: { label: '스티커 (공식 인형 일러스트)', lists: ['illusts'], layer: true },
    doll0: { label: '그림', lists: ['dolls', 'portraits'] },
    doll1: { label: '그림', lists: ['dolls', 'portraits'] },
    doll2: { label: '그림', lists: ['dolls', 'portraits'] }
  };
  const LIST_NAMES = { portraits: '아이콘', dolls: '인형', frames: '액자', bands: '칭호 배경', cards: '프로필 카드', illusts: '인형 일러스트' };

  let S = merge(clone(DEFAULT), Store.loadSettings() || {});
  if (S.frameMs === 250) S.frameMs = 400;
  // 예전 「인형 일러스트」 한 장 → 일러스트 겹 목록으로
  if (!Array.isArray(S.layers)) {
    S.layers = [];
    const o = S.images?.illust;
    if (o) S.layers.push({ uid: 'old', src: o.src, id: o.id, x: S.illX ?? 0.78, y: S.illY || 0, zoom: S.illZoom ?? 1.05, flip: !!S.illFlip });
    if (S.images) delete S.images.illust;
  }
  let selLayer = S.layers[S.layers.length - 1]?.uid || null;   // 예전 기본값 → 게임에서 잰 값 (영상: 한 칸 약 0.41초)
  let L = layout();
  let CAT = { portraits: [], frames: [], bands: [], cards: [], dolls: [], titles: { prefix: [], suffix: [] } };
  const IMG = {};
  let REF = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(a, b) {
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], b[k]);
      else a[k] = b[k];
    }
    return a;
  }
  function layout() {
    const base = clone(window.LAYOUT_DEFAULT);
    if (!S.layoutOverride.trim()) return base;
    try { return merge(base, JSON.parse(S.layoutOverride)); } catch { return base; }
  }

  // ───────── 그리기 ─────────
  let raf = 0, curFrame = 0, animTimer = 0;
  function redraw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const A = renderCard.area(L, S);
      cv.width = A.w; cv.height = A.h;
      renderCard(ctx, L, S, IMG, 1, curFrame);
      if (REF) drawRef();
      drawSelection();
      syncDragUI();
    });
    syncAnim();
  }
  // 움직이는 아이콘이면 미리보기도 네 칸을 돌림
  function syncAnim() {
    const want = IMG.portraitSheet ? Math.max(40, +S.frameMs || 400) : 0;
    if (animTimer && animTimer.ms === want) return;
    if (animTimer) clearInterval(animTimer.id);
    animTimer = 0;
    if (want) animTimer = { ms: want, id: setInterval(() => { curFrame = (curFrame + 1) % 4; redraw(); }, want) };
    $('#animSave').hidden = !want;
  }
  function drawRef() {
    const full = $('#refFull').checked;
    ctx.save();
    ctx.globalAlpha = +$('#refAlpha').value / 100;
    if ($('#refDiff').checked) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'difference'; }
    if (full) {
      const k = 1920 / REF.width;
      const A = renderCard.area(L, S);
      ctx.drawImage(REF, -A.x, -A.y, REF.width * k, REF.height * k);
    } else ctx.drawImage(REF, 0, 0, cv.width, cv.height);
    ctx.restore();
  }
  let saveT = 0;
  function changed() {
    clearTimeout(saveT);
    saveT = setTimeout(() => Store.saveSettings(S), 300);
    redraw();
  }

  // ───────── 그림 불러오기 ─────────
  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => res(im);
      im.onerror = () => rej(new Error('그림을 못 불러옴: ' + src));
      im.src = src;
    });
  }
  function catItem(slot, id) {
    for (const list of SLOTS[slot].lists) {
      const it = (CAT[list] || []).find(x => x.id === id);
      if (it) return it;
    }
    return null;
  }
  async function refreshSlot(slot) {
    const sel = S.images[slot];
    delete IMG[slot];
    if (slot === 'art') IMG.artBanner = false;
    if (slot === 'portrait') IMG.portraitSheet = false;
    try {
      if (sel?.src === 'upload') {
        const blob = await Store.getBlob('img:' + slot);
        if (blob) IMG[slot] = await createImageBitmap(blob);
        if (slot === 'portrait') IMG.portraitSheet = !!S.portraitAnim;
      } else if (sel?.src === 'cat') {
        const it = catItem(slot, sel.id);
        // 원본(src)이 없으면 미리보기(thumb)로 대신. 움직이는 아이콘은 2×2 시트(sheet)
        if (it) IMG[slot] = await loadImage((slot === 'portrait' && it.sheet) || it.src || it.thumb);
        if (slot === 'portrait') IMG.portraitSheet = !!it?.sheet;
        if (slot === 'art') IMG.artBanner = !!it;
      }
    } catch (e) { status(e.message); }
    updateThumb(slot);
    redraw();
    if (slot === 'art' && form.childElementCount && formArtMode !== !!IMG.artBanner) buildForm();
  }

  // ───────── 일러스트 겹 ─────────
  IMG.layers = {};
  async function loadLayer(ly) {
    try {
      if (ly.src === 'upload') {
        let blob = await Store.getBlob('layer:' + ly.uid);
        if (!blob && ly.uid === 'old') blob = await Store.getBlob('img:illust');   // 예전 첨부
        if (blob) IMG.layers[ly.uid] = await createImageBitmap(blob);
      } else {
        const it = (CAT.illusts || []).find(x => x.id === ly.id);
        if (it) IMG.layers[ly.uid] = await loadImage(it.src || it.thumb);
      }
    } catch (e) { status(e.message); }
  }
  async function loadLayers() {
    if (!Array.isArray(S.layers)) S.layers = [];
    IMG.layers = {};
    await Promise.all(S.layers.map(loadLayer));
    if (!S.layers.some(l => l.uid === selLayer)) selLayer = S.layers[S.layers.length - 1]?.uid || null;
    if (form.childElementCount) buildForm();
    redraw();
  }
  const newUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // 새로 넣은 그림: 판 오른쪽 절반에 들어가는 크기로 시작
  function fitNew(ly) {
    const im = IMG.layers[ly.uid], p = L.panel; if (!im) return;
    const w = im.width * p.h * ly.zoom / im.height;
    if (w > p.w * 0.5) ly.zoom = +(p.w * 0.5 * im.height / (im.width * p.h)).toFixed(3);
  }
  async function addLayer(ly) {
    ly = { uid: newUid(), x: 0.78, y: 0, zoom: 1.05, flip: false, ...ly };
    S.layers.push(ly); selLayer = ly.uid;
    await loadLayer(ly); fitNew(ly);
    Store.saveSettings(S);
    buildForm(); redraw();
  }
  function curLayer() { return S.layers.find(l => l.uid === selLayer) || null; }

  // ───────── 공식 목록 (assets/catalog.json) ─────────
  async function loadCatalog() {
    try {
      const r = await fetch('assets/catalog.json', { cache: 'no-cache' });
      if (!r.ok) return;
      const j = await r.json();
      const base = j.base || 'assets/';
      for (const k of Object.keys(LIST_NAMES)) {
        const abs = u => !u ? null : /^(https?:|data:|\/)/.test(u) ? u : base + u;
        CAT[k] = (j[k] || []).map(it => ({ ...it, src: abs(it.src), thumb: abs(it.thumb), sheet: abs(it.sheet) }));
      }
      CAT.titles = j.titles || CAT.titles;
      CAT.titlesEn = j.titles_en || null;
    } catch { /* 목록 없음 → 첨부만 */ }
    // 인형 전신 일러스트 (42lab-illust 에서 바로 불러옴, 목록은 assets/illust_list.json)
    try {
      const r = await fetch('assets/illust_list.json', { cache: 'no-cache' });
      if (r.ok) CAT.illusts = (await r.json()).map(it => ({ ...it, name: it.doll ? `${it.doll} · ${it.name}` : it.name }));
    } catch { /* 없음 */ }
  }

  // ───────── 입력 칸 만들기 ─────────
  const form = $('#form');
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (v === true) el.setAttribute(k, '');
      else if (v !== false && v != null) el.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  }
  function getPath(path) { return path.split('.').reduce((o, k) => o?.[k], S); }
  function setPath(path, v) {
    const ks = path.split('.'); const last = ks.pop();
    ks.reduce((o, k) => o[k], S)[last] = v;
  }
  function field(label, input, sub) {
    return h('label', { class: 'field' }, h('span', {}, label), sub ? h('div', {}, input, h('div', { class: 'sub' }, sub)) : input);
  }
  function inText(path, attrs = {}) {
    const el = h('input', { type: 'text', ...attrs });
    el.value = getPath(path) ?? '';
    el.addEventListener('input', () => { setPath(path, el.value); changed(); });
    return el;
  }
  function inNum(path, attrs = {}) {
    const el = h('input', { type: 'number', ...attrs });
    el.value = getPath(path) ?? '';
    el.addEventListener('input', () => { setPath(path, el.value === '' ? '' : +el.value); changed(); });
    return el;
  }
  function inArea(path, attrs = {}) {
    const el = h('textarea', attrs);
    el.value = getPath(path) ?? '';
    el.addEventListener('input', () => { setPath(path, el.value); changed(); });
    return el;
  }
  // 꾸밈 단추가 붙은 글 칸 (소개글 · 메모): 고른 글자를 기호로 감쌈
  function richArea(path, attrs = {}) {
    const el = inArea(path, attrs);
    const wrap = mk => () => {
      const a = el.selectionStart, b = el.selectionEnd, v = el.value, sel = v.slice(a, b) || '글자';
      el.value = v.slice(0, a) + mk + sel + mk + v.slice(b);
      el.setSelectionRange(a + mk.length, a + mk.length + sel.length); el.focus();
      el.dispatchEvent(new Event('input'));
    };
    const btn = (label, mk, title, style) => h('button', { type: 'button', class: 'small', title, style, onclick: wrap(mk) }, label);
    return h('div', {},
      h('div', { class: 'row', style: 'margin:0 0 4px' },
        btn('B', '**', '굵게  **글자**', 'font-weight:900'), btn('I', '*', '기울임  *글자*', 'font-style:italic'),
        btn('S', '--', '가운데 줄  --글자--', 'text-decoration:line-through'), btn('U', '__', '밑줄  __글자__', 'text-decoration:underline'),
        h('span', { class: 'sub' }, '**굵게** *기울임* --가운데 줄-- __밑줄__')),
      el);
  }
  function inCheck(path, label) {
    const el = h('input', { type: 'checkbox' });
    el.checked = !!getPath(path);
    el.addEventListener('change', () => { setPath(path, el.checked); changed(); });
    return h('label', {}, el, ' ' + label);
  }
  function inSelect(path, options, onChange) {
    const el = h('select', {}, options.map(([v, t]) => h('option', { value: v }, t)));
    el.value = getPath(path) ?? options[0][0];
    el.addEventListener('change', () => { setPath(path, el.value); onChange?.(el.value); changed(); });
    return el;
  }
  function inColor(path, def = '#ffffff') {
    const el = h('input', { type: 'color', title: '글자색' });
    el.value = getPath(path) || def;
    el.addEventListener('dblclick', () => { el.value = def; setPath(path, def); changed(); });
    el.addEventListener('input', () => { setPath(path, el.value); changed(); });
    return el;
  }

  const thumbs = {};
  function updateThumb(slot) {
    const t = thumbs[slot]; if (!t) return;
    t.replaceChildren();
    const im = IMG[slot];
    if (!im) { t.append(h('span', { class: 'none' }, '없음')); return; }
    const c = h('canvas', { width: 40, height: 40 });
    const g = c.getContext('2d');
    const s = Math.max(40 / im.width, 40 / im.height);
    g.drawImage(im, (40 - im.width * s) / 2, (40 - im.height * s) / 2, im.width * s, im.height * s);
    t.append(c);
  }
  function imgPicker(slot) {
    const def = SLOTS[slot];
    const sel = h('select', {});
    const fill = () => {
      sel.replaceChildren(h('option', { value: '' }, '— 없음 —'), h('option', { value: '@upload' }, '📎 내 그림 첨부'));
      for (const list of def.lists) {
        const items = CAT[list] || [];
        if (!items.length) continue;
        sel.append(h('optgroup', { label: `공식 ${LIST_NAMES[list]} (${items.length})` },
          items.map(it => h('option', { value: it.id }, it.name || it.id))));
      }
      const cur = S.images[slot];
      sel.value = cur?.src === 'upload' ? '@upload' : cur?.src === 'cat' ? cur.id : '';
    };
    fill();
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    const thumb = h('span', {}); thumbs[slot] = thumb;
    sel.addEventListener('change', async () => {
      if (sel.value === '@upload') { file.click(); return; }
      if (!sel.value) delete S.images[slot];
      else {
        S.images[slot] = { src: 'cat', id: sel.value };
        const it = catItem(slot, sel.value);
        if (slot === 'band' && it?.color) { S.bandColor = it.color; bandColorInput.value = it.color; }
        // 최애 인형: 얼굴을 고르면 이름 · 레벨 · 별 · 직군 자동 기입 (아래 막대 = 전투 능력치는 비워 둠)
        const m = slot.match(/^doll(\d)$/);
        if (m && it?.doll) {
          const d = S.dolls[+m[1]];
          Object.assign(d, { name: it.doll.name, lv: '70', stars: 5, cls: String(it.doll.career || 'none'), bar: '' });
          Store.saveSettings(S);
          buildForm();
        }
      }
      Store.saveSettings(S);
      refreshSlot(slot);
    });
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) { fill(); return; }
      await Store.putBlob('img:' + slot, f);
      S.images[slot] = { src: 'upload' };
      Store.saveSettings(S);
      file.value = '';
      refreshSlot(slot);
    });
    const re = h('button', { class: 'small', type: 'button', onclick: () => file.click() }, '첨부');
    const choose = (id) => { sel.value = id; sel.dispatchEvent(new Event('change')); };
    const grid = h('button', { class: 'small', type: 'button', onclick: () => openGrid(slot, choose) }, '그림으로 고르기');
    const hasCat = def.lists.some(l => (CAT[l] || []).length);
    return h('div', { class: 'img-field' }, thumb, sel, hasCat ? grid : null, re, file);
  }

  // 그림 목록 창 (썸네일 격자)
  function openGrid(slot, choose) {
    const def = SLOTS[slot];
    const items = def.lists.flatMap(l => (CAT[l] || []).map(it => ({ ...it, list: l })));
    const wide = items.length && items[0].list === 'bands' ? 'wide' : items[0]?.list === 'cards' ? 'card' : '';
    const cur = S.images[slot]?.src === 'cat' ? S.images[slot].id : null;
    const q = h('input', { type: 'search', placeholder: '이름 · 번호로 찾기' });
    const groups = [...new Set(items.map(it => it.group).filter(Boolean))];
    const gsel = h('select', {}, h('option', { value: '' }, '전체 분류'), groups.map(g => h('option', { value: g }, g)));
    const box = h('div', { class: 'grid ' + wide });
    const close = () => dlg.remove();
    const draw = () => {
      const t = q.value.trim().toLowerCase();
      box.replaceChildren(...items
        .filter(it => !gsel.value || it.group === gsel.value)
        .filter(it => !t || (it.name + ' ' + it.id).toLowerCase().includes(t))
        .map(it => h('button', { type: 'button', class: 'cell' + (it.id === cur ? ' on' : ''), title: [it.name, it.group, it.get, it.id].filter(Boolean).join("\n"),
          onclick: () => { choose(it.id); close(); } },
          h('img', { src: it.thumb || it.src, loading: 'lazy', alt: '' }),
          it.list === 'cards' && !it.src ? h('em', { title: '원본 그림이 아직 없어서 카드에는 미리보기가 흐리게 들어감' }, '원본 없음') : null,
          h('span', {}, it.name === it.id ? it.id.replace(/^(ICON_Item_|UsertHeadFrame_|UserInfo_)/, '') : it.name))));
    };
    q.addEventListener('input', draw);
    gsel.addEventListener('change', draw);
    const dlg = h('div', { class: 'modal', onclick: e => { if (e.target === dlg) close(); } },
      h('div', { class: 'modal-box' },
        h('div', { class: 'row' }, h('b', {}, def.label), q, groups.length > 1 ? gsel : null, h('span', { class: 'sub' }, `${items.length}개`),
          h('button', { type: 'button', style: 'margin-left:auto', onclick: close }, '닫기')),
        box));
    document.body.append(dlg);
    draw(); q.focus();
    const onKey = e => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
  }

  // 첨부한 그림이 2×2 네 칸 시트면 체크 (공식 움직이는 아이콘은 자동)
  function animCheck() {
    const el = h('input', { type: 'checkbox' });
    el.checked = !!S.portraitAnim;
    el.addEventListener('change', () => { S.portraitAnim = el.checked; Store.saveSettings(S); refreshSlot('portrait'); });
    return h('label', { title: '첨부한 그림이 2×2 네 칸일 때' }, el, ' 첨부 그림이 네 칸');
  }

  // 커미션주 표기: ⓒ 는 카드에 자동으로 붙음 → 입력 칸에서는 앞의 ⓒ · © · (c) 를 빼고 받음
  const stripC = v => v.replace(/^\s*(ⓒ|©|\(c\))\s*/i, '');
  function creditInput() {
    const el = h('input', { type: 'text', placeholder: '아이디 (ⓒ 없이, 비우면 X)', autocomplete: 'off' });
    el.value = stripC(S.version || '');
    el.addEventListener('input', () => {
      const v = stripC(el.value);
      if (v !== el.value) el.value = v;
      S.version = v; changed();
    });
    return h('div', { class: 'row', style: 'flex-wrap:nowrap;margin:0;flex:1' }, h('span', { class: 'sub', style: 'font-size:14px' }, 'ⓒ'), el);
  }

  // 트위터 아이디: @ 는 카드에 자동으로 붙음 → 입력 칸에서는 @ · 공백을 빼고 받음
  function snsInput() {
    const el = h('input', { type: 'text', placeholder: '아이디 (@ 없이)', spellcheck: 'false', autocomplete: 'off' });
    el.value = (S.sns || '').replace(/^@+/, '');
    el.addEventListener('input', () => {
      const v = el.value.replace(/[@\s]/g, '');
      if (v !== el.value) el.value = v;
      S.sns = v; changed();
    });
    return h('div', { class: 'row', style: 'flex-wrap:nowrap;margin:0' }, h('span', { class: 'sub', style: 'font-size:14px' }, '@'), el);
  }

  let bandColorInput;
  function titleInput(path, list, placeholder) {
    const id = 'dl-' + path;
    const dl = h('datalist', { id }, (CAT.titles?.[list] || []).map(t => h('option', { value: t })));
    const el = inText(path, { list: id, placeholder });
    return h('div', {}, el, dl);
  }

  // 일러스트 겹 목록 + 고른 겹의 세부 조정 (툴바)
  function layerFieldset() {
    const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
    file.addEventListener('change', async () => {
      for (const f of file.files) {
        const uid = newUid();
        await Store.putBlob('layer:' + uid, f);
        S.layers.push({ uid, src: 'upload', name: f.name.replace(/\.[^.]+$/, ''), x: 0.78, y: 0, zoom: 1.05, flip: false });
        selLayer = uid;
        await loadLayer(S.layers[S.layers.length - 1]); fitNew(S.layers[S.layers.length - 1]);
      }
      file.value = ''; Store.saveSettings(S); buildForm(); redraw();
    });
    const list = h('div', { class: 'layers' });
    // 위에 있는 겹이 목록 위로
    [...S.layers].reverse().forEach(ly => {
      const i = S.layers.indexOf(ly);
      const im = IMG.layers[ly.uid];
      const th = h('canvas', { width: 36, height: 36 });
      if (im) { const g = th.getContext('2d'), k = Math.min(36 / im.width, 36 / im.height); g.drawImage(im, (36 - im.width * k) / 2, (36 - im.height * k) / 2, im.width * k, im.height * k); }
      const label = ly.src === 'upload' ? (ly.name || '첨부 그림') : ((CAT.illusts || []).find(x => x.id === ly.id)?.name || ly.id);
      const act = (fn) => (e) => { e.stopPropagation(); fn(); Store.saveSettings(S); buildForm(); redraw(); };
      list.append(h('div', { class: 'layer' + (ly.uid === selLayer ? ' on' : ''), onclick: () => { selLayer = ly.uid; buildForm(); redraw(); } },
        th, h('span', { class: 'lname' }, label),
        h('button', { type: 'button', class: 'small', title: '숨기기 / 보이기', onclick: act(() => { ly.hidden = !ly.hidden; }) }, ly.hidden ? '🙈' : '👁'),
        h('button', { type: 'button', class: 'small', title: '앞으로', disabled: i === S.layers.length - 1, onclick: act(() => { S.layers.splice(i, 1); S.layers.splice(i + 1, 0, ly); }) }, '▲'),
        h('button', { type: 'button', class: 'small', title: '뒤로', disabled: i === 0, onclick: act(() => { S.layers.splice(i, 1); S.layers.splice(i - 1, 0, ly); }) }, '▼'),
        h('button', { type: 'button', class: 'small', title: '복제', onclick: act(() => { const c = { ...ly, uid: newUid(), x: (ly.x ?? 0.78) - 0.03 }; S.layers.splice(i + 1, 0, c); IMG.layers[c.uid] = IMG.layers[ly.uid]; selLayer = c.uid; if (ly.src === 'upload') Store.getBlob('layer:' + ly.uid).then(b => b && Store.putBlob('layer:' + c.uid, b)); }) }, '⧉'),
        h('button', { type: 'button', class: 'small', title: '지우기', onclick: act(() => { S.layers.splice(i, 1); if (ly.src === 'upload') Store.delBlob('layer:' + ly.uid); if (selLayer === ly.uid) selLayer = S.layers[S.layers.length - 1]?.uid || null; }) }, '✕')));
    });
    const ly = curLayer();
    const lr = (key, min, max, step, def) => {
      const el = h('input', { type: 'range', min, max, step, 'data-layer-key': key }); el.value = ly[key] ?? def;
      el.addEventListener('input', () => { ly[key] = +el.value; changed(); });
      el.addEventListener('dblclick', () => { el.value = def; ly[key] = def; changed(); });
      return el;
    };
    return h('fieldset', {}, h('legend', {}, '스티커 (명함 맨 위에 붙이기, 여러 장)'),
      h('div', { class: 'row', style: 'margin:0 0 8px' },
        h('button', { type: 'button', onclick: () => openGrid('illust', id => addLayer({ src: 'cat', id })) }, '＋ 공식 인형 일러스트'),
        h('button', { type: 'button', onclick: () => file.click() }, '＋ 내 그림 첨부 (여러 장)'), file),
      S.layers.length ? list : h('div', { class: 'sub' }, '아직 없어요. 위 단추로 추가하세요. 스티커는 명함의 맨 위에 붙어요 (글 상자 · 칭호 위, 판 밖도 가능).'),
      ly ? h('div', { class: 'layer-tools' },
        h('div', { class: 'sub' }, '고른 스티커 세부 조정 (두 번 누르면 처음 값). 명함 위에서 끌기 · 모서리 · 휠 · 두 손가락으로도 돼요'),
        field('좌우', lr('x', -0.3, 1.3, 0.001, 0.78)),
        field('위아래', lr('y', -900, 900, 1, 0)),
        field('크기', lr('zoom', 0.02, 4, 0.01, 1.05)),
        field('', (() => { const el = h('input', { type: 'checkbox' }); el.checked = !!ly.flip; el.addEventListener('change', () => { ly.flip = el.checked; changed(); }); return h('label', {}, el, ' 좌우 뒤집기'); })())) : null);
  }

  // ───────── 칭호 고르기 (게임처럼 앞말 | 뒷말 두 줄 목록) ─────────
  const pick = a => a.length ? a[Math.floor(Math.random() * a.length)] : '';
  // 칭호 목록: 한국어(kr 서버) / English(글로벌 서버) — 같은 순서(같은 칭호 id 순)
  const titleList = lang => (lang === 'en' && CAT.titlesEn) ? CAT.titlesEn : (CAT.titles || { prefix: [], suffix: [] });
  function randomTitle() {
    const T = titleList(S.titleLang);
    S.titlePrefix = pick(T.prefix || []);
    S.titleSuffix = pick(T.suffix || []);
  }
  function titleRow() {
    const cur = [S.titlePrefix, S.titleSuffix].filter(Boolean).join(S.titleJoin ?? ' ') || '(없음)';
    return h('div', { class: 'row', style: 'margin:0' },
      h('b', { class: 'title-now' }, cur),
      h('button', { type: 'button', class: 'small', onclick: openTitlePicker }, '칭호 고르기'),
      h('button', { type: 'button', class: 'small', title: '앞말 · 뒷말 무작위', onclick: () => { randomTitle(); changed(); buildForm(); } }, '🎲 무작위'));
  }
  // 미리보기: 명함을 그려서 칭호 띠 부분만 잘라 보여 줌
  function titlePreview(canvas, tmp) {
    const off = document.createElement('canvas');
    off.width = 1920; off.height = 1080;
    renderCard(off.getContext('2d'), L, { ...S, ...tmp, fullScreen: true }, IMG, 1, 0);
    const g = canvas.getContext('2d');
    g.fillStyle = '#f1f1f1'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(off, 250, 178, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  }
  function openTitlePicker() {
    const tmp = { titlePrefix: S.titlePrefix || '', titleSuffix: S.titleSuffix || '', titleLang: S.titleLang || 'ko', titleJoin: S.titleJoin ?? ' ' };
    const T = () => titleList(tmp.titleLang);
    const pv = h('canvas', { width: 900, height: 50, class: 'title-pv' });
    const q = h('input', { type: 'search', placeholder: '칭호 찾기' });
    const colP = h('div', { class: 'tcol' }), colS = h('div', { class: 'tcol' });
    const close = () => dlg.remove();
    // 직접 입력: 「✏ 직접 입력」 을 골라야만 칸에 쓸 수 있음 (앞말 · 뒷말 따로)
    const custom = {
      titlePrefix: !!S.titlePrefix && !(T().prefix || []).includes(S.titlePrefix),
      titleSuffix: !!S.titleSuffix && !(T().suffix || []).includes(S.titleSuffix)
    };
    const inputs = {};
    for (const key of ['titlePrefix', 'titleSuffix']) {
      const el = h('input', { type: 'text', class: 'tcustom', placeholder: key === 'titlePrefix' ? '앞말 직접 입력' : '뒷말 직접 입력', maxlength: 30 });
      el.value = custom[key] ? tmp[key] : '';
      el.addEventListener('input', () => { tmp[key] = el.value; titlePreview(pv, tmp); });
      inputs[key] = el;
    }
    const fill = (col, list, key) => {
      const t = q.value.trim();
      const el = inputs[key];
      el.disabled = !custom[key];
      col.replaceChildren(
        h('div', { class: 'titem-custom' + (custom[key] ? ' on' : '') },
          h('button', { type: 'button', class: 'titem' + (custom[key] ? ' on' : ''), onclick: () => { custom[key] = true; tmp[key] = el.value; draw(); el.focus(); } }, '✏ 직접 입력'),
          el),
        h('button', { type: 'button', class: 'titem' + (!custom[key] && !tmp[key] ? ' on' : ''), onclick: () => { custom[key] = false; tmp[key] = ''; draw(); } }, '(없음)'),
        ...list.filter(x => !t || x.includes(t)).map(x =>
          h('button', { type: 'button', class: 'titem' + (!custom[key] && x === tmp[key] ? ' on' : ''), onclick: () => { custom[key] = false; tmp[key] = x; draw(); } }, x)));
    };
    const draw = () => {
      fill(colP, T().prefix || [], 'titlePrefix');
      fill(colS, T().suffix || [], 'titleSuffix');
      langBtns.forEach(b => b.classList.toggle('on', b.dataset.lang === tmp.titleLang));
      titlePreview(pv, tmp);
      colP.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
      colS.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    };
    q.addEventListener('input', draw);
    const setLang = lang => {
      if (lang === tmp.titleLang) return;
      const from = T(), to = titleList(lang);
      for (const [key, side] of [['titlePrefix', 'prefix'], ['titleSuffix', 'suffix']]) {
        if (custom[key]) continue;
        const i = (from[side] || []).indexOf(tmp[key]);
        tmp[key] = i >= 0 ? (to[side] || [])[i] || '' : '';
      }
      tmp.titleLang = lang;
      if (lang === 'en') tmp.titleJoin = ' ';   // 영어는 띄어 씀
      draw();
    };
    const langBtns = CAT.titlesEn ? [['ko', '한국어'], ['en', 'English']].map(([l, t]) =>
      h('button', { type: 'button', class: 'small lang', 'data-lang': l, onclick: () => setLang(l) }, t)) : [];
    const dlg = h('div', { class: 'modal', onclick: e => { if (e.target === dlg) close(); } },
      h('div', { class: 'modal-box' },
        h('div', { class: 'row' }, h('b', {}, '칭호'), ...langBtns, q,
          h('button', { type: 'button', onclick: () => { tmp.titlePrefix = ''; tmp.titleSuffix = ''; custom.titlePrefix = custom.titleSuffix = false; draw(); } }, '선택 해제'),
          h('button', { type: 'button', style: 'margin-left:auto', onclick: close }, '닫기')),
        pv,
        h('div', { class: 'tcols' }, colP, colS),
        h('div', { class: 'row', style: 'justify-content:flex-end;margin-top:10px' },
          h('button', { type: 'button', onclick: () => { tmp.titlePrefix = pick(T().prefix || []); tmp.titleSuffix = pick(T().suffix || []); custom.titlePrefix = custom.titleSuffix = false; draw(); } }, '🎲 무작위'),
          h('button', { type: 'button', class: 'primary', onclick: () => { Object.assign(S, tmp); changed(); buildForm(); close(); } }, '✔ 적용'))));
    document.body.append(dlg);
    draw();
    const onKey = e => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
  }

  // ───────── 탭 ─────────
  const TABS = [
    ['프로필', ['프로필', '칭호']],
    ['글', ['소개글', '오른쪽 칸', '아래 오른쪽']],
    ['최애 인형', ['왼쪽 칸']],
    ['배경', ['프로필 카드 이미지']],
    ['스티커', ['스티커']],
    ['고급', []]
  ];
  let curTab = (localStorage.getItem('namecard.tab') || '프로필').replace('일러스트', '스티커');
  function organizeTabs() {
    const kids = [...form.children];
    const bar = h('div', { class: 'tabs' });
    const panes = {};
    for (const [name] of TABS) panes[name] = h('div', { class: 'tab-pane', 'data-tab': name });
    for (const el of kids) {
      const lg = el.querySelector(':scope > legend')?.textContent || '';
      // 가장 길게 맞는 이름으로 (「프로필」 과 「프로필 카드 이미지」 구분)
      let t = '고급', best = 0;
      for (const [name, keys] of TABS) for (const k of keys) if (lg.startsWith(k) && k.length > best) { t = name; best = k.length; }
      panes[t].append(el);
    }
    const show = name => {
      curTab = name; localStorage.setItem('namecard.tab', name);
      for (const b of bar.children) b.classList.toggle('on', b.dataset.tab === name);
      for (const [n, pane] of Object.entries(panes)) pane.hidden = n !== name;
      redraw();   // 탭에 따라 명함 위에서 움직일 대상 · 선택 표시가 바뀜
    };
    for (const [name] of TABS) bar.append(h('button', { type: 'button', 'data-tab': name, onclick: () => show(name) }, name));
    form.replaceChildren(bar, ...Object.values(panes));
    // 고급 탭은 접어 둔 칸을 펼쳐서
    panes['고급'].querySelectorAll(':scope > details').forEach(d => (d.open = true));
    show(TABS.some(([n]) => n === curTab) ? curTab : '프로필');
  }

  let formArtMode = null;
  function buildForm() {
    buildFormInner();
    organizeTabs();
  }
  function buildFormInner() {
    formArtMode = S.images.art?.src === 'cat';
    form.replaceChildren();
    bandColorInput = inColor('bandColor');

    form.append(h('fieldset', {}, h('legend', {}, '프로필'),
      field('프로필 이미지', imgPicker('portrait')),
      field('움직이는 아이콘', h('div', { class: 'row' },
        animCheck(),
        h('span', { class: 'sub' }, '한 칸'), inNum('frameMs', { min: 40, step: 10, style: 'width:80px' }), h('span', { class: 'sub' }, 'ms'))),
      field('프로필 액자', imgPicker('frame'), '액자 그림이 없으면 기본 테두리'),
      field('이름', inText('name')),
      field('LV', h('div', { class: 'row' }, inCheck('showLv', '보이기'), inText('lv', { style: 'width:80px' }))),
      field('트위터 아이디', snsInput())
    ));

    form.append(h('fieldset', {}, h('legend', {}, '칭호'),
      field('칭호', titleRow()),

      field('사이 띄우기', inSelect('titleJoin', [[' ', '띄움'], ['', '붙임']])),
      field('칭호 배경', imgPicker('band')),
      field('그림 없을 때', inSelect('bandPreset', [['basic', '기본 (회색)'], ['snow', '갓 멎은 첫눈 (비슷하게)']])),
      field('글자색', bandColorInput)
    ));

    form.append(h('fieldset', {}, h('legend', {}, '소개글 (안내사항)'),
      richArea('intro', { rows: 4, placeholder: '여러 줄 가능. 칸을 넘으면 잘림' }),
      field('글자 크기', inNum('introSize', { placeholder: String(L.intro.size) })),
      field('줄 간격', inNum('introLineH', { placeholder: String(L.intro.lineH) }))
    ));

    const dolls = h('fieldset', {}, h('legend', {}, '왼쪽 칸 (원래 조력 인형)'),
      field('제목', h('div', { class: 'row' }, inText('headLeftKr', { style: 'width:120px' }), inText('headLeftEn', { style: 'width:120px' }))));
    S.dolls.forEach((d, i) => {
      dolls.append(h('div', { class: 'doll' },
        h('div', { class: 'row' }, h('b', {}, `${i + 1}번`), inCheck(`dolls.${i}.hidden`, '숨기기'), inCheck(`dolls.${i}.gold`, '서약 (금색 테두리)')),
        field('그림', imgPicker('doll' + i)),
        field('이름', inText(`dolls.${i}.name`)),
        field('LV · 별', h('div', { class: 'row' },
          inText(`dolls.${i}.lv`, { style: 'width:70px', placeholder: '비우면 X' }),
          inNum(`dolls.${i}.stars`, { min: 0, max: 6, style: 'width:60px' }))),
        field('아래 막대', h('div', { class: 'row' },
          inSelect(`dolls.${i}.icon`, [['heart', '♥'], ['bolt', '⚡'], ['none', '아이콘 없음']]),
          inText(`dolls.${i}.bar`, { style: 'width:150px', placeholder: '비우면 막대 X' }))),
        field('직군 마크', inSelect(`dolls.${i}.cls`, [['none', '없음'], ['1', '수위'], ['2', '사수'], ['3', '전사'], ['4', '해결사'], ['5', '치료사']]))
      ));
    });
    form.append(dolls);

    form.append(h('fieldset', {}, h('legend', {}, '오른쪽 칸 (원래 클라우드 이정표)'),
      field('제목', h('div', { class: 'row' }, inText('headRightKr', { style: 'width:150px' }), inText('headRightEn', { style: 'width:150px' }))),
      richArea('memo', { rows: 6, placeholder: '메모 (여러 줄)' }),
      field('작은 꼬리표', inText('memoTag', { placeholder: '예: NOTICE (비우면 X)' })),
      field('글자 크기', inNum('memoSize', { placeholder: String(L.memo.size) })),
      field('줄 간격', inNum('memoLineH', { placeholder: String(L.memo.lineH) }))
    ));

    const range = (key, min, max, step, def) => {
      const el = h('input', { type: 'range', min, max, step, 'data-key': key }); el.value = S[key] ?? def;
      el.addEventListener('input', () => { S[key] = +el.value; changed(); });
      el.addEventListener('dblclick', () => { el.value = def; S[key] = def; changed(); });
      return el;
    };
    const official = S.images.art?.src === 'cat';
    form.append(h('fieldset', {}, h('legend', {}, '프로필 카드 이미지'),
      field('그림', imgPicker('art'), '공식 명함 그림 또는 내 그림 첨부'),
      field('', inCheck('leftFade', '왼쪽 번짐 유지 (게임처럼 글 상자 쪽은 판 색)')),
      official
        ? h('div', { class: 'sub' }, '공식 명함 그림은 게임과 같은 위치에 고정돼요.')
        : h('div', {},
            h('div', { class: 'sub' }, '그림 위치 · 크기 (두 번 누르면 처음 위치로). 크면 판에 빈 곳이 안 생기게 막고, 줄이면 자유롭게'),
            field('좌우 옮기기', range('artShiftX', -1500, 1500, 1, 0)),
            field('위아래 옮기기', range('artShiftY', -1500, 1500, 1, 0)),
            field('확대', range('artZoom', 0.05, 3, 0.01, 1)))
    ));

    form.append(layerFieldset());

    form.append(h('fieldset', {}, h('legend', {}, '아래 오른쪽'),
      field('날짜 띠', h('div', { class: 'row' }, inCheck('showSync', '보이기'), inText('syncLabel', { style: 'width:120px' }), inColor('syncLabelColor', '#ffffff'))),
      field('날짜', h('div', { class: 'row', style: 'flex-wrap:nowrap' }, inText('syncDate', { placeholder: '2022-11-23' }), inColor('syncDateColor', '#c9c9c9'))),
      field('커미션주 표기', h('div', { class: 'row', style: 'flex-wrap:nowrap' }, creditInput(), inColor('versionColor', '#ffffff'))),
      field('표기 진하기', range('versionAlpha', 0.1, 1, 0.01, 0.55)),
      field('표기 상자', h('div', { class: 'row', style: 'flex-wrap:nowrap' }, inCheck('versionBox', '보이기'), inColor('versionBoxHex', '#323232'))),
      field('상자 진하기', range('versionBoxAlpha', 0, 1, 0.01, 0.55)),
      field('저작권 막대 진하기', range('copyrightAlpha', 0, 1, 0.01, 0.7))
    ));

    const fontRow = (key, label) => {
      const f = h('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2', hidden: true });
      f.addEventListener('change', async () => {
        if (!f.files[0]) return;
        await Store.putBlob('font:' + key, f.files[0]);
        await applyFont(key); f.value = '';
      });
      return field(label, h('div', { class: 'row' },
        h('button', { class: 'small', type: 'button', onclick: () => f.click() }, '글꼴 파일'),
        h('button', { class: 'small', type: 'button', onclick: async () => { await Store.delBlob('font:' + key); location.reload(); } }, '되돌리기'), f));
    };
    const lay = inArea('layoutOverride', { class: 'code', spellcheck: 'false', placeholder: '{ "name": { "size": 56 } }' });
    lay.addEventListener('input', () => { L = layout(); });
    form.append(h('details', {}, h('summary', {}, '고급: 글꼴 · 레이아웃 조정'),
      h('fieldset', {}, h('legend', {}, '글꼴 (게임에서 뽑은 파일)'),
        fontRow('kr', '한글'), fontRow('num', '숫자 · 영문'), fontRow('band', '칭호')),
      h('fieldset', {}, h('legend', {}, '레이아웃 덮어쓰기 (JSON)'),
        h('div', { class: 'sub' }, '게임 화면 1920×1080 좌표. js/layout.js 의 값 중 바꿀 것만 적기.'), lay)
    ));
  }

  async function applyFont(key) {
    const blob = await Store.getBlob('font:' + key);
    if (!blob) return;
    const name = { kr: 'NC Kr', num: 'NC Num', band: 'NC Band' }[key];
    try {
      const ff = new FontFace(name, await blob.arrayBuffer());
      await ff.load(); document.fonts.add(ff); redraw();
    } catch (e) { status('글꼴을 못 읽음: ' + e.message); }
  }

  // ───────── 저장 · 불러오기 ─────────
  function status(msg) { $('#status').textContent = msg; if (msg) setTimeout(() => { if ($('#status').textContent === msg) $('#status').textContent = ''; }, 4000); }

  // 저장 범위 (전체 화면 / 명함 판만) · 크기 글자
  function syncExportUI() {
    $('#exportMode').value = S.fullScreen === false ? 'panel' : 'full';
    const A = renderCard.area(L, S);
    for (const o of $('#exportScale').options) {
      const k = +o.value;
      o.textContent = `${k === 1 ? '원래 크기' : Math.round(k * 100) + '%'} ${Math.round(A.w * k)}×${Math.round(A.h * k)}`;
    }
  }
  $('#exportMode').addEventListener('change', () => { S.fullScreen = $('#exportMode').value === 'full'; syncExportUI(); changed(); });
  syncExportUI();

  $('#btnSave').addEventListener('click', () => {
    const k = +$('#exportScale').value;
    const out = document.createElement('canvas');
    const A = renderCard.area(L, S);
    out.width = Math.round(A.w * k); out.height = Math.round(A.h * k);
    renderCard(out.getContext('2d'), L, S, IMG, k, 0);
    try {
      out.toBlob(b => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = `namecard-${new Date().toISOString().slice(0, 10)}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'image/png');
    } catch (e) { status('저장 실패 (다른 사이트 그림이 막힘): ' + e.message); }
  });
  // ───────── 움직이는 명함 저장 (GIF · MP4) ─────────
  function download(blob, ext) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `namecard-${new Date().toISOString().slice(0, 10)}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function frameCanvas(k, f) {
    const out = document.createElement('canvas');
    const A = renderCard.area(L, S);
    out.width = Math.round(A.w * k); out.height = Math.round(A.h * k);
    renderCard(out.getContext('2d', { willReadFrequently: true }), L, S, IMG, k, f);
    return out;
  }
  $('#btnGif').addEventListener('click', async () => {
    status('GIF 만드는 중…');
    try {
      const { GIFEncoder, quantize, applyPalette } = await import('./vendor/gifenc.esm.js');
      const k = +$('#exportScale').value, delay = Math.max(40, +S.frameMs || 400);
      const frames = [0, 1, 2, 3].map(f => frameCanvas(k, f));
      const W = frames[0].width, H = frames[0].height;
      const data = frames.map(c => c.getContext('2d').getImageData(0, 0, W, H).data);
      // 바뀌는 곳(프로필 아이콘) 상자 — 두 번째 칸부터는 여기만 넣고 나머지는 투명 → 파일이 작아짐
      const F = L.frame, P = renderCard.area(L, S);
      const bx0 = Math.max(0, Math.floor((F.x - P.x) * k)), by0 = Math.max(0, Math.floor((F.y - P.y) * k));
      const bx1 = Math.min(W, Math.ceil((F.x + F.w - P.x) * k)), by1 = Math.min(H, Math.ceil((F.y + F.h - P.y) * k));
      // 색표: 첫 칸 전체 + 다른 칸의 아이콘 부분을 같이 보고 255색 (256번째는 투명용)
      const parts = [data[0]];
      for (let f = 1; f < 4; f++) {
        const a = new Uint8ClampedArray((bx1 - bx0) * (by1 - by0) * 4); let o = 0;
        for (let y = by0; y < by1; y++) { a.set(data[f].subarray((y * W + bx0) * 4, (y * W + bx1) * 4), o); o += (bx1 - bx0) * 4; }
        parts.push(a);
      }
      const all = new Uint8ClampedArray(parts.reduce((n, a) => n + a.length, 0)); let o = 0;
      for (const a of parts) { all.set(a, o); o += a.length; }
      const palette = quantize(all, 255); palette.push([0, 0, 0]);
      const T = palette.length - 1;
      const gif = GIFEncoder();
      data.forEach((d, f) => {
        const idx = applyPalette(d, palette.slice(0, T));
        if (f === 0) gif.writeFrame(idx, W, H, { palette, delay, repeat: 0 });
        else {
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if (x < bx0 || x >= bx1 || y < by0 || y >= by1) idx[y * W + x] = T;
          }
          gif.writeFrame(idx, W, H, { delay, transparent: true, transparentIndex: T, dispose: 1 });
        }
      });
      gif.finish();
      const blob = new Blob([gif.bytes()], { type: 'image/gif' });
      download(blob, 'gif');
      status(`GIF 저장 (${(blob.size / 1048576).toFixed(1)}MB)`);
    } catch (e) { status('GIF 실패: ' + e.message); }
  });
  $('#btnVideo').addEventListener('click', async () => {
    const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const type = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!type) { status('이 브라우저는 동영상 저장을 못 함 (GIF 를 쓰세요)'); return; }
    const k = +$('#exportScale').value, ms = Math.max(40, +S.frameMs || 400), loops = Math.max(1, Math.ceil(6000 / (ms * 4)));
    const out = document.createElement('canvas');
    const A = renderCard.area(L, S);
    out.width = Math.round(A.w * k / 2) * 2; out.height = Math.round(A.h * k / 2) * 2;   // 동영상은 짝수 크기
    const oc = out.getContext('2d');
    const stream = out.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 });
    const chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(r => (rec.onstop = r));
    const frames = [0, 1, 2, 3].map(f => frameCanvas(k, f));
    status(`동영상 녹화 중… (${(loops * 4 * ms / 1000).toFixed(1)}초)`);
    rec.start();
    // 1/30초마다 다시 그려서 고른 30fps 로 (같은 그림이어도 다시 그려야 프레임이 나옴)
    const total = loops * 4 * ms, t0 = performance.now();
    for (let t = 0; t < total; t = performance.now() - t0) {
      oc.drawImage(frames[Math.floor(t / ms) % 4], 0, 0, out.width, out.height);
      await new Promise(r => setTimeout(r, 1000 / 30));
    }
    rec.stop(); await done;
    const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: type.split(';')[0] });
    download(blob, ext);
    status(`${ext.toUpperCase()} 저장 (${(blob.size / 1048576).toFixed(1)}MB)` + (ext === 'webm' ? ' — 트위터는 MP4 만 받으니 변환 필요' : ''));
  });

  $('#btnExportJson').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
    a.download = 'namecard-settings.json'; a.click();
  });
  $('#importJson').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      S = merge(clone(DEFAULT), JSON.parse(await f.text()));
      Store.saveSettings(S); L = layout(); buildForm();
      await Promise.all(Object.keys(SLOTS).filter(k => !SLOTS[k].layer).map(refreshSlot)); await loadLayers();
      status('불러옴 (첨부 그림은 이 브라우저에 있던 것만)');
    } catch (err) { status('설정 파일이 이상함: ' + err.message); }
    e.target.value = '';
  });
  $('#btnReset').addEventListener('click', async () => {
    if (!confirm('입력한 내용과 첨부한 그림 · 글꼴을 모두 지울까요?')) return;
    Store.clearSettings(); await Store.clearBlobs(); location.reload();
  });

  // 맞추기 모드
  $('#refFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    REF = await createImageBitmap(f);
    $('#refFull').checked = Math.abs(REF.width / REF.height - 16 / 9) < 0.02;
    redraw();
  });
  for (const id of ['#refAlpha', '#refDiff', '#refFull']) $(id).addEventListener('input', redraw);
  $('#refClear').addEventListener('click', () => { REF = null; redraw(); });
  // ───────── 명함 위에서 직접: 끌어 옮기기 · 모서리로 크기 · 휠 / 두 손가락으로 확대 ─────────
  // 대상은 지금 탭으로 정함: 「배경」 탭 = 카드 그림(첨부한 것만, 공식 명함 그림은 고정), 「일러스트」 탭 = 고른 일러스트
  function dragTarget() {
    if (curTab === '배경') return IMG.art && !IMG.artBanner && IMG._art ? 'art' : null;
    if (curTab === '스티커') return S.layers.length ? 'layer' : null;
    return null;
  }
  function targetBox() {
    const t = dragTarget();
    if (t === 'art') return IMG._art;
    if (t === 'layer') return IMG._boxes?.[selLayer] || null;
    return null;
  }
  function syncDragUI() {
    const t = dragTarget(), hint = $('#dragHint');
    cv.classList.toggle('can-drag', !!t);   // 끌 게 있을 때만 폰 화면 스크롤을 막음
    hint.textContent = t === 'art' ? '배경 그림: 끌어서 옮기기 · 모서리를 끌거나 휠 · 두 손가락으로 크기'
      : t === 'layer' ? '스티커: 눌러서 고르기 · 끌어서 옮기기 · 모서리를 끌거나 휠 · 두 손가락으로 크기'
      : curTab === '배경' && IMG.artBanner ? '공식 명함 그림은 게임 위치에 고정돼요 (내 그림을 첨부하면 옮길 수 있어요)'
      : curTab === '배경' || curTab === '스티커' ? '그림을 넣으면 명함 위에서 직접 옮길 수 있어요' : '';
    hint.hidden = !hint.textContent;
  }
  // 미리보기에만: 고른 것 테두리 + 모서리 손잡이 (저장 그림에는 안 들어감)
  const HANDLE = 14;
  function drawSelection() {
    const b = targetBox(); if (!b) return;
    const A = renderCard.area(L, S), sc = cv.width / A.w;
    ctx.save(); ctx.translate(-A.x * sc, -A.y * sc); ctx.scale(sc, sc);
    ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeStyle = '#f08a24';
    ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#f08a24';
    for (const [x, y] of corners(b)) { ctx.fillRect(x - HANDLE / 2, y - HANDLE / 2, HANDLE, HANDLE); ctx.strokeRect(x - HANDLE / 2, y - HANDLE / 2, HANDLE, HANDLE); }
    ctx.restore();
  }
  // 손잡이는 판 안에 보이는 부분의 모서리에 (그림이 판보다 커도 잡을 수 있게)
  const corners = b0 => {
    const p = renderCard.area(L, S);
    const x0 = Math.max(b0.x, p.x), y0 = Math.max(b0.y, p.y), x1 = Math.min(b0.x + b0.w, p.x + p.w), y1 = Math.min(b0.y + b0.h, p.y + p.h);
    if (x1 <= x0 || y1 <= y0) return [];
    return [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
  };
  function toGame(e) {
    const r = cv.getBoundingClientRect(), A = renderCard.area(L, S);
    return { x: (e.clientX - r.left) * cv.width / r.width + A.x, y: (e.clientY - r.top) * cv.height / r.height + A.y };
  }
  function moveBy(dx, dy) {
    const t = dragTarget(), p = L.panel;
    if (t === 'art' && IMG._art) {
      const a = IMG._art;
      S.artShiftX = Math.round(a.x - a.minX + dx);
      S.artShiftY = Math.round(a.y - a.cy0 + dy);
      IMG._art = { ...a, x: a.x + dx, y: a.y + dy };   // 다음 움직임 기준 (그린 뒤 다시 맞춰짐)
    } else if (t === 'layer') {
      const ly = curLayer(); if (!ly) return;
      ly.x = (ly.x ?? 0.78) + dx / p.w;
      ly.y = (ly.y || 0) + dy;
      const b = IMG._boxes?.[ly.uid]; if (b) IMG._boxes[ly.uid] = { ...b, x: b.x + dx, y: b.y + dy };
    }
  }
  function zoomAt(f, gx, gy) {
    const t = dragTarget(), p = L.panel;
    if (t === 'art' && IMG._art) {
      const z0 = S.artZoom || 1, z1 = Math.min(6, Math.max(0.005, z0 * f)), k = z1 / z0;
      if (k === 1) return;
      const a = IMG._art, w1 = a.w * k, h1 = a.h * k;
      const x1 = gx - (gx - a.x) * k, y1 = gy - (gy - a.y) * k;   // 손가락 · 커서 아래 점이 그대로
      const minX1 = p.x + p.w - w1, cy01 = p.y + (p.h - h1) / 2;
      S.artZoom = z1; S.artShiftX = Math.round(x1 - minX1); S.artShiftY = Math.round(y1 - cy01);
      IMG._art = { x: x1, y: y1, w: w1, h: h1, minX: minX1, cy0: cy01 };
    } else if (t === 'layer') {
      const ly = curLayer(); if (!ly) return;
      const z0 = ly.zoom ?? 1.05, z1 = Math.min(8, Math.max(0.005, z0 * f)), k = z1 / z0;
      const cx = p.x + p.w * (ly.x ?? 0.78), cy = p.y + p.h / 2 + (ly.y || 0);
      ly.zoom = z1;
      ly.x = (gx + (cx - gx) * k - p.x) / p.w;
      ly.y = gy + (cy - gy) * k - p.y - p.h / 2;
      const b = IMG._boxes?.[ly.uid];
      if (b) IMG._boxes[ly.uid] = { x: gx - (gx - b.x) * k, y: gy - (gy - b.y) * k, w: b.w * k, h: b.h * k };
    }
  }
  function syncSliders() {
    document.querySelectorAll('input[type=range][data-key]').forEach(el => { if (S[el.dataset.key] != null) el.value = S[el.dataset.key]; });
    const ly = curLayer();
    if (ly) document.querySelectorAll('input[type=range][data-layer-key]').forEach(el => { if (ly[el.dataset.layerKey] != null) el.value = ly[el.dataset.layerKey]; });
  }
  // 스티커 탭: 누른 곳의 맨 위 스티커를 고름 (불투명한 곳 기준이 아니라 상자 기준)
  function pickLayerAt(g) {
    for (let i = S.layers.length - 1; i >= 0; i--) {
      const b = IMG._boxes?.[S.layers[i].uid];
      if (b && g.x >= b.x && g.x <= b.x + b.w && g.y >= b.y && g.y <= b.y + b.h) return S.layers[i].uid;
    }
    return null;
  }
  let resize = null;
  const ptrs = new Map();
  let pinch = null;
  cv.addEventListener('pointerdown', e => {
    if (!dragTarget()) return;
    const g = toGame(e);
    if (ptrs.size === 0) {
      // 모서리 손잡이 → 크기 조절 (가운데 기준)
      const b = targetBox(), r = cv.getBoundingClientRect(), tol = HANDLE * 1.6 * Math.max(1, renderCard.area(L, S).w / r.width / 1.5);
      const hit = b && corners(b).find(([x, y]) => Math.abs(g.x - x) < tol && Math.abs(g.y - y) < tol);
      if (hit) resize = { cx: b.x + b.w / 2, cy: b.y + b.h / 2, d: Math.hypot(g.x - (b.x + b.w / 2), g.y - (b.y + b.h / 2)) };
      else if (dragTarget() === 'layer') {
        const uid = pickLayerAt(g);
        if (uid && uid !== selLayer) { selLayer = uid; buildForm(); }
        if (!uid) { redraw(); return; }   // 빈 곳을 누르면 아무것도 안 움직임
      }
    }
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, g);
    if (ptrs.size === 2) {
      resize = null;
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
    }
    cv.classList.add('dragging');
  });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId), cur = toGame(e);
    ptrs.set(e.pointerId, cur);
    if (ptrs.size === 1 && resize) {
      const d = Math.hypot(cur.x - resize.cx, cur.y - resize.cy);
      if (resize.d > 4) zoomAt(d / resize.d, resize.cx, resize.cy);
      resize.d = d;
    } else if (ptrs.size === 1) moveBy(cur.x - prev.x, cur.y - prev.y);
    else if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.d > 0) zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.d = d;
    }
    changed();
  });
  const endPtr = e => {
    if (!ptrs.delete(e.pointerId)) return;
    if (ptrs.size < 2) pinch = null;
    if (!ptrs.size) { resize = null; cv.classList.remove('dragging'); syncSliders(); }
  };
  cv.addEventListener('pointerup', endPtr);
  cv.addEventListener('pointercancel', endPtr);
  cv.addEventListener('wheel', e => {
    if (!dragTarget()) return;
    e.preventDefault();
    const g = toGame(e);
    zoomAt(Math.exp(-e.deltaY * 0.0015), g.x, g.y);
    changed(); syncSliders();
  }, { passive: false });

  cv.addEventListener('click', e => {
    if (!document.querySelector('.overlay-box')?.open) return;   // 좌표 · 색 보기는 맞추기 모드에서만
    const r = cv.getBoundingClientRect();
    const x = Math.round((e.clientX - r.left) * cv.width / r.width), y = Math.round((e.clientY - r.top) * cv.height / r.height);
    const p = ctx.getImageData(x, y, 1, 1).data;
    const A = renderCard.area(L, S);
    $('#pick').textContent = `게임 좌표 x${x + A.x}, y${y + A.y} · rgb(${p[0]},${p[1]},${p[2]})`;
  });

  // ───────── 시작 ─────────
  (async () => {
    await loadCatalog();
    // 명함 UI 조각 (게임 그림)
    await Promise.all([['uiVow', 'assets/namecard/ui/vow_frame.png'],
      ['uiBg', 'assets/namecard/ui/userinfo_bg.webp'], ['uiExiles', 'assets/namecard/ui/exiles_logo.png'], ['uiFooter', 'assets/namecard/ui/footer_left.png'],
      ...[1, 2, 3, 4, 5].map(n => ['uiCareer' + n, `assets/namecard/ui/career_${n}.png`])]
      .map(async ([k, u]) => { try { IMG[k] = await loadImage(u); } catch { /* 없으면 대신 그림 */ } }));
    buildForm();
    redraw();
    await Promise.all(['kr', 'num', 'band'].map(applyFont));
    await Promise.all(Object.keys(SLOTS).filter(k => !SLOTS[k].layer).map(refreshSlot)); await loadLayers();
    try {
      await Promise.all([
        document.fonts.load('500 30px "Noto Sans KR"', '가'), document.fonts.load('700 30px "Noto Sans KR"', '가'),
        document.fonts.load('900 30px "Noto Sans KR"', '가'), document.fonts.load('300 30px "Oswald"', '0'), document.fonts.load('300 30px "Mohave"', '0'), document.fonts.load('400 30px "Mohave"', '0')
      ]);
    } catch { /* 글꼴 못 받으면 기본 글꼴로 */ }
    redraw();
  })();
})();

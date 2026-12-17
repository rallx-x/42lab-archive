// 프사 확인 · 고치기 (16LAB review 페이지를 설정만 바꿔 쓰게 만든 판)
// ───── 설정 ───────────────────────────────────────────────
const CFG = {
  CHAR_BASE: '../char/',          // 전신(스탠딩) 그림 주소. 파일 = CHAR_BASE + <스탠딩 이름> + '.webp'  (Cloudflare 주소도 됨)
  PORTRAITS: '../portraits/',     // 지금 프사 폴더. 파일 = PORTRAITS + <프사 이름> + '.webp'
  USAGE: './usage.json',          // make_targets.py 의 usage.json [{pic, src, name, units}]
  FACES: './faces.json',          // faces.py 의 기록 {프사: [x, y, 한 변, 방식, 스탠딩]}  ('card' 방식이면 카드 표시)
  FIX: './face_fix.json',         // 이미 고친 값 (있으면 불러옴)
  KEY: 'portraitKit.faceFix.v2',  // v2: 기본 모습으로 원본을 바꾼 뒤 (예전 값은 face_fix.json 에서 불러옴)     // 브라우저 저장 이름 (사이트마다 다르게)
};
// ─────────────────────────────────────────────────────────
(() => {
const $ = s => document.querySelector(s);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const enc = s => encodeURIComponent(s);
let faces = {}, base = {}, items = [], fixes = {};
try { fixes = JSON.parse(localStorage.getItem(CFG.KEY) || '{}'); } catch { fixes = {}; }
const saveFixes = () => { localStorage.setItem(CFG.KEY, JSON.stringify(fixes)); $('#nfix').textContent = Object.keys(fixes).length; };
const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);

Promise.all([get(CFG.USAGE), get(CFG.FACES), get(CFG.FIX)]).then(([usage, f, fx]) => {
  faces = f || {};
  base = fx || {};
  items = (usage || Object.keys(faces).map(k => ({ pic: k, src: faces[k][4] || k, name: k, units: 0 })))
    .filter(o => faces[o.pic] || base[o.pic]);
  saveFixes(); draw();
});
const how = pic => (faces[pic] || [])[3] || '';
const srcOf = o => (faces[o.pic] || [])[4] || o.src || o.pic;
const current = pic => fixes[pic] || base[pic] || faces[pic];

function draw() {
  const q = $('#q').value.trim().toLowerCase(), g = $('#onlyGuess').checked, fx = $('#onlyFixed').checked, hc = $('#hideCard').checked, lim = +$('#limit').value;
  const list = items.slice(0, lim).filter(o => (!q || o.pic.toLowerCase().includes(q) || String(o.name).toLowerCase().includes(q))
    && (!g || how(o.pic) === 'guess') && (!fx || fixes[o.pic] || base[o.pic]) && (!hc || how(o.pic) !== 'card' || fixes[o.pic] || base[o.pic]));
  $('#count').textContent = list.length + '개';
  const grid = $('#grid'); grid.replaceChildren();
  for (const o of list) {
    const c = el('div', 'card'); c.title = o.pic + ' ← ' + srcOf(o) + (o.units ? ' · 대사 ' + o.units : '');
    const fixed = fixes[o.pic] || base[o.pic], h = how(o.pic);
    c.append(el('span', 'tag ' + (fixed ? 'fixed' : 'is-' + h), fixed ? '고침' : h === 'guess' ? '어림' : h === 'card' ? '카드' : '인식'));
    if (fixed) c.append(previewDiv(srcOf(o), current(o.pic), 84));
    else { const img = el('img'); img.loading = 'lazy'; img.src = CFG.PORTRAITS + enc(o.pic) + '.webp'; c.append(img); }
    c.append(el('div', 'nm', o.name || o.pic), el('div', 'pic', o.pic));
    c.onclick = () => openEdit(o);
    grid.append(c);
  }
}
function previewDiv(src, v, size) {
  const d = el('div', 'preview'); d.style.width = d.style.height = size + 'px'; d.style.margin = '2px auto 6px';
  const img = new Image(); img.src = CFG.CHAR_BASE + enc(src) + '.webp'; img.onload = () => paint(d, img, v, size);
  return d;
}
function paint(d, img, [cx, cy, side], size) {
  const k = size / side;
  d.style.backgroundImage = `url("${img.src}")`;
  d.style.backgroundSize = `${img.naturalWidth * k}px ${img.naturalHeight * k}px`;
  d.style.backgroundPosition = `${-(cx - side / 2) * k}px ${-(cy - side / 2) * k}px`;
}
let ed = null;
function openEdit(o) {
  const img = $('#full');
  let v = current(o.pic);
  ed = { o, v: v && how(o.pic) !== 'card' ? [...v].slice(0, 3) : null };
  $('#editTitle').textContent = (o.name || o.pic) + ' · ' + o.pic + ' ← ' + srcOf(o);
  $('#meta').textContent = faces[o.pic] ? '자동: ' + faces[o.pic].slice(0, 4).join(', ') : '';
  img.onload = () => {
    if (!ed.v) ed.v = [Math.round(img.naturalWidth / 2), Math.round(img.naturalHeight * 0.15), Math.round(img.naturalHeight * 0.18)];
    $('#size').max = Math.max(img.naturalWidth, img.naturalHeight); place();
  };
  img.src = CFG.CHAR_BASE + enc(srcOf(o)) + '.webp';
  $('#edit').showModal();
}
function geom() {
  const st = $('#stage').getBoundingClientRect(), img = $('#full');
  const s = Math.min(st.width / img.naturalWidth, st.height / img.naturalHeight);
  return { s, ox: (st.width - img.naturalWidth * s) / 2, oy: (st.height - img.naturalHeight * s) / 2, st };
}
function place() {
  if (!ed || !ed.v || !$('#full').naturalWidth) return;
  const { s, ox, oy } = geom(), [cx, cy, side] = ed.v, b = $('#box');
  b.style.left = (ox + (cx - side / 2) * s) + 'px'; b.style.top = (oy + (cy - side / 2) * s) + 'px';
  b.style.width = b.style.height = side * s + 'px';
  $('#size').value = side;
  paint($('#preview'), $('#full'), ed.v, 160);
}
let drag = null;
$('#box').addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, v: [...ed.v] }; e.target.setPointerCapture(e.pointerId); });
$('#box').addEventListener('pointermove', e => {
  if (!drag) return; const { s } = geom();
  ed.v[0] = Math.round(drag.v[0] + (e.clientX - drag.x) / s); ed.v[1] = Math.round(drag.v[1] + (e.clientY - drag.y) / s); place();
});
$('#box').addEventListener('pointerup', () => { drag = null; });
$('#stage').addEventListener('pointerdown', e => {
  if (e.target.id === 'box') return; const { s, ox, oy, st } = geom();
  ed.v[0] = Math.round((e.clientX - st.left - ox) / s); ed.v[1] = Math.round((e.clientY - st.top - oy) / s); place();
});
$('#stage').addEventListener('wheel', e => { e.preventDefault(); ed.v[2] = Math.max(40, Math.round(ed.v[2] * (e.deltaY > 0 ? 1.06 : 0.94))); place(); }, { passive: false });
$('#size').oninput = e => { ed.v[2] = +e.target.value; place(); };
$('#save').onclick = () => { fixes[ed.o.pic] = ed.v.slice(0, 3); saveFixes(); $('#edit').close(); draw(); };
$('#reset').onclick = () => { delete fixes[ed.o.pic]; const f = faces[ed.o.pic]; if (f && f[3] !== 'card') ed.v = f.slice(0, 3); saveFixes(); place(); draw(); };
$('#close').onclick = () => $('#edit').close();
$('#edit').addEventListener('click', e => { if (e.target === $('#edit')) $('#edit').close(); });
addEventListener('resize', place);
$('#copy').onclick = async () => {
  const all = { ...base, ...fixes }, text = JSON.stringify(all, null, 1);
  try { await navigator.clipboard.writeText(text); $('#copy').textContent = '복사했어요 (' + Object.keys(all).length + ')'; }
  catch { prompt('아래 내용을 face_fix.json 에 붙여 넣으세요', text); }
  setTimeout(() => { $('#copy').replaceChildren('고친 것 복사 (', Object.assign(el('span'), { id: 'nfix', textContent: Object.keys(fixes).length }), ')'); }, 2000);
};
for (const id of ['#q', '#onlyGuess', '#onlyFixed', '#hideCard', '#limit']) $(id).addEventListener('input', draw);
})();

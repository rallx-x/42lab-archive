// 뉴럴 클라우드 계산기 — 작전능력 / 최대 성능 / 육성 (화면 1차본)
// 계산 엔진: ../../src (검증 실측 7건 오차 0) · 화면 틀: vendor/chara (pnc-chara 렌더러)
import { assemble, armaReplace } from '../../src/assemble.js';
import { algorithmBonus } from '../../src/algorithm.js';
import { fightingPower, attrPower } from '../../src/power.js';
import { maxState, ewMax } from '../../src/maxstate.js';
import * as GR from '../../src/growth.js';
import { levelProgression, potentialTable } from '../../src/progression.js';
import { encodeBuild, decodeBuild, packLoadout, unpackLoadout } from '../../src/buildcode.js';

const $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d');
const L = window.LAYOUT_DEFAULT, IMG = {};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = n => (n ?? 0).toLocaleString('ko-KR');
const PCT = new Set([7, 9, 10, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
const fmtStat = (id, v) => PCT.has(+id) || +id > 200 ? (v / 10).toFixed(1).replace(/\.0$/, '') + '%' : fmt(v);
const attrIcon = id => { const n = V.N?.attrIcons?.[id]; return n ? h('img', { class: 'ai', src: `vendor/attri/${n}.webp`, alt: '', onerror: e => e.target.remove() }) : null; };
const STAT_ROWS = [2, 3, 26, 4, 27, 5, 9, 10, 12, 28, 7, 15, 23, 14, 24, 19, 20, 21];
const QUAL = { 1: '하양', 3: '파랑', 4: '보라', 5: '주황' };
const GRADE = { b: '파랑', p: '보라', o: '주황' };
const KEY = 'pnc-dps.calc.v1';

// ───────── 상태 ─────────
const DEF = () => ({
  tab: 'codex', region: 'all', heroId: '1001',
  cur: { rank: 10, level: 60, potential: 5, skills: [10, 10, 5], friendship: 15, armaLevel: 0 },
  tgt: { rank: 10, level: 70, potential: 6, skills: [10, 10, 5], friendship: 20, armaLevel: 30 },
  ew: { preset: 'max', mine: {} },
  algo: { efficiency: 11, cls: {} },
  ill: { idx: 0, dx: 0, dy: 0, zoom: 100 },
  custom: { on: false, name: '', nameEn: '', credit: '', career: '', tag: '', tag2: '', stars: '', power: '', company: '', growth: ['', '', '', '', ''], ill: { x: 993, y: 581, zoom: 100 }, sk: [{ zoom: 100, name: '', cat: '' }, { zoom: 100, name: '', cat: '' }, { zoom: 100, name: '', cat: '' }] }
});
let St = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || 'null') || {});
const save = () => localStorage.setItem(KEY, JSON.stringify(St));

// ───────── 데이터 ─────────
let D = {}, V = {};   // D = 계산 데이터(지역별), V = 화면 데이터(pnc-chara · 이름 · 일러스트)
const j = p => fetch(p).then(r => r.ok ? r.json() : null);
async function loadRegion(r) {
  const b = `../data/${r}/`;
  const [G, A, EW, HP, AR, AL, GC] = await Promise.all(['hero_growth', 'attribute', 'ew_buildings', 'hero_power', 'arma', 'algorithm', 'growth_cost'].map(n => j(b + n + '.json')));
  D = { G, A, EW, HP, AR, AL, GC }; CLS = null;
}
async function loadView() {
  const [N, IL, AM, CX, dolls, sets, space, growth, SI, RC, IP] = await Promise.all([
    j('../data/all/names_ko.json'), j('../data/all/illust.json'), j('../data/all/algo_main.json'), j('../data/all/algo_codex.json'),
    j('vendor/chara/data/dolls.json'), j('vendor/chara/data/algo_sets.json'), j('vendor/chara/data/algo_space.json'), j('vendor/chara/data/growth.json'), j('../data/all/skill_icons.json'), j('../data/all/recommend.json'), j('../data/all/illust_pos.json')]);
  V = { N, IL, AM, CX, dolls: dolls.dolls, sets: sets.sets, space, growth, SI, RC, IP: IP?.pos || {}, IPG: IP?.game || {} };
  await localizeView();
}
const loadImg = (src, cors) => new Promise(res => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
// 스킬 아이콘: 색 입히기(픽셀 읽기)에 CORS 가 필요 → 먼저 crossOrigin 으로, 막히면 그냥
const loadSkillIcon = async ic => { const src = V.SI.base + encodeURIComponent(ic) + '.webp'; return (await loadImg(src, true)) || (await loadImg(src, false)); };
async function loadUI() {
  const P = 'vendor/chara/';
  const list = [['bgGrad', 'ui/bg_grad.png'], ['oathIcon', 'ui/oath_icon.png'], ['talentDia', 'ui/talent.png'], ['boxPlain', 'ui/box_plain.png'], ['boxMind', 'ui/box_mind.png'], ['boxLv', 'ui/box_lv.png'], ['boxPlus', 'ui/box_plus.png'],
    ...['task', 'skin', 'archive', 'fav_on', 'fav_off', 'eye', 'pen'].map(n => ['btn_' + n, `ui/btn_${n}.png`]), ['oathText', 'ui/oath_text.png'], ['oathMemOpen', 'ui/oath_memory_open.png'], ['oathMemNew', 'ui/oath_memory_new.png'],
    ...['42lab', 'alternatives', 'cybermedia', 'entropy', 'purifier', 'svarog', 'uas', 'ultilife'].map(k => ['company:' + k, `company/${k}.webp`])];
  for (let i = 1; i <= 5; i++) list.push(['career' + i, `ui/career_${i}.png`]);
  for (const n of ['bg', 'base_1', 'base_2', 'base_3', 'fr_1', 'fr_2', 'fr_3', 'fr_arma']) list.push(['sk:' + n, `ui/skill/${n}.png`]);
  const man = await j(P + 'ui/manifest.json').catch(() => null);
  for (const n of man?.slots || []) list.push(['ui:' + n, `ui/${n}.png`]);
  await Promise.all(list.map(async ([k, s]) => { IMG[k] = await loadImg(P + s, false); }));
  if (IMG['ui:bg']) IMG.bgGrad = IMG['ui:bg'];
}

// ───────── 언어 ─────────
// 화면 글: js/i18n.js (window.L · 자동 번역). 게임 이름: data/i18n/names_<언어>.json 을 한국어 위에 덮음 (없는 이름은 한국어)
const UI_LANG = window.UI_LANG || 'ko', TR = s => (window.L ? window.L(s) : s);
const LBL = () => { const o = {}; for (const [k, v] of Object.entries(LABELS)) o[k] = Array.isArray(v) ? v.map(TR) : TR(v); if (UI_LANG === 'en') o.combat = 'Combat'; return o; };   // 캔버스 칸이 좁아 영어는 짧게
async function localizeView() {
  if (UI_LANG === 'ko') return;
  const T = await j(`../data/i18n/names_${UI_LANG}.json`); if (!T) return;
  const KO = V.N, N = {}; for (const k of Object.keys(KO)) N[k] = (KO[k] && typeof KO[k] === 'object' && !Array.isArray(KO[k])) ? { ...KO[k] } : KO[k];
  for (const [k, v] of Object.entries(T)) if (v && typeof v === 'object' && N[k] && typeof N[k] === 'object') for (const [id, x] of Object.entries(v)) N[k][id] = (x && typeof x === 'object' && typeof N[k][id] === 'object') ? { ...N[k][id], ...x } : (x ?? N[k][id]);
  V.N = N;
  // 데이터에 박혀 있는 한국어 이름 → 번역 (화면 자동 번역에 넣음)
  const pairs = {}; for (const sec of ['careers', 'tags', 'areas', 'attributes', 'heroes']) for (const [id, ko] of Object.entries(KO[sec] || {})) if (T[sec]?.[id]) pairs[ko] = T[sec][id];
  for (const [k, v] of Object.entries(T.basicNames || {})) if (!(k in pairs)) pairs[k] = v;
  window.I18N_ADD?.(pairs);
  // 알고리즘 도감 · 주 옵션 표 · 일러스트 이름
  for (const st of V.CX.sets) { const x = T.suits?.[st.id]; if (!x) continue; if (x.name) st.name = x.name; for (const e of st.effects) if (x[e.num + '세트']) e.text = x[e.num + '세트']; }
  if (T.areas) V.CX.areas = { ...V.CX.areas, ...T.areas };
  for (const a of V.CX.algorithms) { if (T.algorithms?.[a.id]) a.name = T.algorithms[a.id]; else if (!a.suit && T.basicNames?.[a.name]) a.name = T.basicNames[a.name]; }
  for (const sb of V.CX.subs) if (N.attributes[sb.attr]) sb.name = N.attributes[sb.attr];
  for (const rows of Object.values(V.AM.areas)) for (const m of rows) if (T.attributes?.[m.attr]) m.name = T.attributes[m.attr];
  for (const list of Object.values(V.IL.heroes)) for (const x of list) if (T.illust?.[x.img]) x.name = T.illust[x.img];
}

// ───────── 계산 ─────────
const hero = () => D.HP.heroes[St.heroId];
const growthH = () => D.G.heroes[St.heroId];
const hasArma = () => !!D.AR.heroes[St.heroId];
const startRank = () => (D.GC.heroes[St.heroId] || {}).startRank || 6;
const ultMax = rank => rank < 6 ? 0 : D.GC.ranks[rank - 1].ultMax;
function ewLevels() {
  const c = growthH().career;
  if (St.ew.preset === 'none') return {};
  if (St.ew.preset === 'max') return ewMax(D.EW, c);
  return St.ew.mine;
}
// 알고리즘: 직군별 배치 St.algo.cls[직군키] = [공격성, 안정성, 특이성]
//   구역 = { opt: 공통 옵션 {main 주 옵션, g 주 등급, s1 · s2 부 옵션(affix), sq 부 등급}, list: [{ suit, piece, size, opt: 이 알고리즘만 따로 | null }] }
//   칸 자리는 목록 순서로 자동 배치 (2칸 먼저 위아래, 1칸은 남은 칸). 인형은 자기 직군 배치 중 열린 칸만 계산
let CLS = null;
function classes() {
  if (CLS) return CLS;
  const by = {};
  for (const [id, gh] of Object.entries(D.G.heroes)) {
    const m = gh.stars[9].space.map((v, i) => v + gh.potential[gh.potential.length - 1].space[i]), k = gh.career + '|' + m.join('');
    (by[k] ??= { career: gh.career, shape: m, heroes: [] }).heroes.push(String(id));
  }
  const out = [];
  for (const c of [...new Set(Object.values(by).map(x => x.career))].sort((a, b) => a - b))
    Object.values(by).filter(x => x.career === c).sort((a, b) => b.heroes.length - a.heroes.length).forEach((x, i) => out.push({
      key: i ? c + '-' + x.shape.join('') : String(c), career: c, shape: x.shape, heroes: x.heroes,
      name: V.N.careers[c] + (i ? ` (${x.heroes.map(id => V.N.heroes[id] || id).join(' · ')})` : '') }));
  return CLS = out;
}
const clsOf = key => classes().find(c => c.key === key) || classes()[0];
const classKey = id => classes().find(c => c.heroes.includes(String(id)))?.key || classes()[0].key;
const DEF_OPT = () => ({ main: '', g: 'o', s1: '', s2: '', sq: 5 });
const loadout = key => ((St.algo.cls ??= {})[key] ??= [0, 1, 2].map(() => ({ opt: DEF_OPT(), list: [] })));
const PAIRS = [[0, 0], [0, 1], [2, 0]];                              // 2칸(세로) 자리의 윗칸
function place(list, max) {
  const shape = CELLS.slice(0, max), inS = new Set(shape.map(c => c + '')), used = new Set(), pos = list.map(() => null);
  const order = list.map((_, i) => i).sort((a, b) => list[b].size - list[a].size || a - b);
  for (const i of order) {
    if (+list[i].size === 2) { const p = PAIRS.find(([r, c]) => [[r, c], [r + 1, c]].every(q => inS.has(q + '') && !used.has(q + ''))); if (p) { pos[i] = p; used.add(p + ''); used.add([p[0] + 1, p[1]] + ''); } }
    else { const p = shape.find(c => !used.has(c + '')); if (p) { pos[i] = p; used.add(p + ''); } }
  }
  return pos;
}
const optOf = (zone, x, z) => { const o = { ...zone.opt, ...(x.opt || {}) }; if (z != null && o.main && !(V.AM.areas[z + 1] || []).some(m => String(m.attr) === String(o.main))) o.main = ''; return o; };
const subVal = (a, sq) => { const af = D.AL.affix[a]; return af ? af.nums[(af.quality[sq] || af.quality[5]) - 1] : 0; };
function itemOf(z, zone, x) {   // 계산 엔진 입력
  const o = optOf(zone, x, z), r = (V.AM.areas[z + 1] || []).find(m => String(m.attr) === String(o.main)), mv = r ? (r.v[o.g + x.size] ?? 0) : 0;
  return { main: o.main && mv ? [+o.main, mv] : [], mv, o, suit: x.suit ? +x.suit : 0, piece: x.piece || 0,
    subs: [o.s1, o.s2].slice(0, +x.size === 1 ? 1 : 2).filter(Boolean).map(a => ({ affix: a, quality: o.sq, level: 1 })) };
}
// 배치 펼치기: s 가 있으면 그 인형의 열린 칸 기준(ok), 없으면 직군 전체 열림
function placed(key, s, L = loadout(key)) {
  const cl = clsOf(key), sp = s ? algoSpace(s.rank, s.potential) : null, out = [];
  L.forEach((zone, z) => {
    const pos = place(zone.list, cl.shape[z]), open = sp ? openCells(z, sp.open[z], sp.max[z]) : new Set(CELLS.slice(0, cl.shape[z]).map(c => c + ''));
    zone.list.forEach((x, i) => { const p = pos[i]; out.push({ z, i, x, zone, p, it: itemOf(z, zone, x), ok: !!p && open.has(p + '') && (+x.size === 1 || open.has([p[0] + 1, p[1]] + '')) }); });
  });
  return out;
}
const bonusOf = list => algorithmBonus(D.AL, { items: list.filter(e => e.ok).map(e => e.it), efficiency: St.algo.efficiency });
function algoBonusNow(s = shown()) { return bonusOf(placed(classKey(St.heroId), s)); }
function inputOf(s, { algo = true, ew = true, L = null } = {}) {
  return { heroId: St.heroId, rank: s.rank, level: s.level, potential: s.potential, friendship: s.friendship,
    ewLevels: ew ? ewLevels() : {}, arma: D.AR, armaLevel: hasArma() ? s.armaLevel : 0, bonus: L ? bonusOf(placed(classKey(St.heroId), s, L)) : algo ? algoBonusNow(s) : {} };
}
function evaluate(s, opt) {
  const inp = inputOf(s, opt), t = assemble(D.G, D.A, D.EW, inp);
  const levels = {}; hero().skills.forEach((k, i) => { if (i > 0) levels[k.id] = [null, s.skills[0], s.skills[1], s.skills[2]][i] || 1; });
  const replace = armaReplace(D.AR, St.heroId, inp.armaLevel);
  const p = fightingPower({ tab: t, hero: hero(), levels, rank: s.rank, replace });
  return { tab: t, power: p, replace };
}
function maxOf() {
  const m = maxState(D.G, D.EW, D.AR, St.heroId, {});
  return { rank: 10, level: 70, potential: m.input.potential, skills: [10, 10, 5], friendship: 20, armaLevel: m.armaLevel };
}
function capOf(s) {   // 현재 조건(성급 · 돌파 · 전자대항 · 알고리즘)은 그대로, 나머지를 그 조건의 최대로
  const lvCap = (s.potential + 1) * 10, sk = lvCap >= 60 ? 10 : lvCap >= 50 ? 7 : lvCap >= 40 ? 4 : 1;   // 스킬 Lv 올리기 조건: 인형 Lv 40 / 50 / 60 (hero_skill_level.level_limit)
  return { ...s, level: lvCap, skills: [sk, sk, ultMax(s.rank)], friendship: Math.max(s.friendship, 15), armaLevel: hasArma() ? 30 : 0 };
}
const shown = () => St.tab === 'max' ? maxOf() : St.cur;

// ───────── 게임 화면 상태 (pnc-chara 렌더러 입력) ─────────
const LABELS = { combat: '작전능력', mind: '마인드 확장', friend: '친밀도', arma: '무장각인', locked: '미해금', talent: '재능', breakthrough: '돌파', algo: '알고리즘',
  growth: ['공격 성장', '연산 성장', '체력 성장', '물방 성장', '산방 성장'], oathDo: '서약하기', oathView: '서약 보기', oathMemory: '소중한 추억', oathMenu: ['전속 칭호', '애칭 설정', '추가 버프'] };
const COMPANY = { '42LAB': '42lab', '얼터너티브': 'alternatives', '사이버 미디어': 'cybermedia', '엔트로피': 'entropy', '정화자': 'purifier', '스바로그 중공업': 'svarog', '유니버셜 애니씽 서비스': 'uas', '얼티 라이프': 'ultilife', '특수 슈타인즈게이트': 'alternatives' };
const GRADE_P = { C: 36, B: 52, A: 76, S: 100 };
function armaOrder() {   // 각인 단계마다 새로 강화되는 칸 (P 패시브 · A 자동)
  const aw = D.AR.heroes[St.heroId]; if (!aw) return '';
  const sk = hero().skills, idx = id => sk.findIndex(x => String(x.id) === String(id));
  let prev = {}, out = '';
  for (const st of aw.steps) { const k = Object.keys(st.replace).find(k => prev[k] !== st.replace[k]); out += idx(k) === 1 ? 'P' : 'A'; prev = st.replace; }
  return out;
}
function buildS(s, ev) {
  const N = V.N, h = hero(), gh = growthH(), dv = V.dolls.find(d => String(d.id) === St.heroId) || {};
  const stars = s.rank / 2, lv = s.level, talent = s.potential, lvCap = (talent + 1) * 10;
  const tagIds = (dv.tags || []);
  const steps = hasArma() ? clamp(Math.ceil(s.armaLevel / 10), 0, 3) : 0, seq = armaOrder().slice(0, steps);
  const skIdx = [1, 2, 3], skNames = skIdx.map(i => N.skills[String(ev.replace[h.skills[i].id] || h.skills[i].id)] || N.skills[String(h.skills[i].id)] || '');
  const ultLocked = s.rank < 6;
  const skIcon = i => { const id = h.skills[skIdx[i]].id; return V.SI?.skills[String(ev.replace[id] || id)] || V.SI?.skills[String(id)]; };
  for (const i of [0, 1, 2]) { const ic = skIcon(i)?.icon; if (ic && IMG['skill:' + ic] === undefined) { IMG['skill:' + ic] = null; loadSkillIcon(ic).then(im => { IMG['skill:' + ic] = im; if (im) redraw(); }); } }
  const S = {
    dollId: +St.heroId, name: N.heroes[St.heroId] || h.name_en, nameEn: (h.name_en || '').toUpperCase(), career: gh.career,
    tag: (V.N.tags[String((tagIds[0]))] || TR(dv.tag || '')), tag2: '', stars, barColor: 'auto', combatValue: String(ev.power.total),
    mind: { max: s.rank === 10, cur: 0, total: 0 }, friendLv: s.friendship, arma: { show: hasArma(), lv: s.armaLevel, order: armaOrder() },
    talent, lv, lvCap, lvOrange: true, lvBox: lv >= 70 ? 'max' : lv % 10 === 0 && lv === lvCap ? 'break' : 'xp', xpHave: '', xpNeed: String(D.GC.levelExp[lv - 1] || ''),
    oath: { show: true, done: s.friendship > 15, menu: false, memory: '' }, topBtns: { show: true, eye: true, fav: true },
    growthAuto: true, growth: [],
    algo: {}, skills: [0, 1, 2].map(i => ({ name: skNames[i], type: [2, 1, 3][i], cat: skIcon(i)?.cat || (dv.skills?.[i]?.cat) || 1, icon: skIcon(i)?.icon,
      lv: i === 2 && ultLocked ? 'LV.0' : (s.skills[i] >= (i === 2 ? 5 : 10) ? 'MAX' : 'LV.' + s.skills[i]),
      enh: i === 0 ? (seq.match(/P/g) || []).length : i === 1 ? (seq.match(/A/g) || []).length : 0, locked: i === 2 && ultLocked })),
    bg: { base: 'grid', grid: true, logo: { company: COMPANY[dv.company] || '42lab', x: 1400, y: 517, size: 788, alpha: 0.68 } },
    layers: [], labels: LBL(), credit: '', copyright: TR('© Sunborn Network Technology Co., Ltd. / MICA Team  |  제작 @Sueyoiwife'.replace('  |  ', ' · ')).replace(' · 제작', '  |  제작').replace(' · 制作', '  |  制作').replace(' · Made by', '  |  Made by').replace(' · 製作', '  |  製作')
  };
  if (!S.mind.max) { const need = D.GC.ranks[s.rank - 1]?.frag || 0; S.mind.cur = 0; S.mind.total = need; }
  // 성장 등급 (pnc-chara growth.json: 성급별 성장치 → 등급)
  const G = V.growth, rows = G?.dolls?.[St.heroId];
  S.growth = rows ? rows[clamp(s.rank, 1, 10) - 1].map((x, i) => { const a = G.attrs[i]; const g = x >= a.S ? 'S' : x >= a.A ? 'A' : x >= a.B ? 'B' : 'C'; return { g, p: clamp(Math.round(x / a.limit * 100), 8, 100) }; }) : LABELS.growth.map(() => ({ g: 'C', p: 36 }));   // 막대 길이 = 성장치 ÷ 상한 (게임 화면과 같음: 스에요이 연산 3760/4900 = 77%)
  S.algo = algoView(s, gh.career, talent);
  // 공식 일러스트 겹
  const ill = (V.IL.heroes[St.heroId] || [])[St.ill.idx];
  if (ill && IMG['ill:' + ill.img]) {
    const im = IMG['ill:' + ill.img], P = illPos(ill.img);   // 게임 값(HeroList)이 있으면 그대로, 없으면 공통 기본. 「일러스트 위치」로 스킨마다 조정
    S.layers = [{ uid: 'ill:' + ill.img, src: 'official', x: P.x, y: P.y, scale: illScale(ill.img, im) * P.zoom / 100, alpha: 1 }];
    IMG['layer:ill:' + ill.img] = im;
  }
  // 커스텀: 이름 · 일러스트 · 스킬 그림 · 커미션주
  const C = St.custom;
  if (C?.on) {
    if (C.name) S.name = C.name; if (C.nameEn) S.nameEn = C.nameEn.toUpperCase(); S.credit = C.credit || '';
    if (C.career) S.career = +C.career; if (C.tag) S.tag = C.tag; S.tag2 = C.tag2 || (C.tag ? '' : S.tag2); if (C.stars) S.stars = +C.stars / 2;
    if (C.power !== '' && C.power != null) S.combatValue = String(C.power); if (C.company) S.bg.logo.company = C.company;
    (C.growth || []).forEach((g, i) => { if (g) S.growth[i] = { g, p: GRADE_P[g] }; });
    S.skills.forEach((sk, i) => { const o = C.sk[i] || {}; if (o.name) sk.name = o.name; if (o.cat) sk.cat = +o.cat; if (o.name || o.cat || IMG['skillUp:c' + i]) sk.enh = 0; });
    const ci = IMG['layer:custom'];
    if (ci) S.layers = [{ uid: 'custom', src: 'upload', x: C.ill.x, y: C.ill.y, scale: 1817 / ci.height * C.ill.zoom / 100, alpha: 1 }];
    S.skills.forEach((sk, i) => { if (IMG['skillUp:c' + i]) { sk.up = 'c' + i; sk.upScale = (C.sk[i]?.zoom || 100) / 100; } });
  }
  return S;
}
// 알고리즘 칸 수: 인형별 config (hero_star · hero_potential 의 algorithm_space) — 임호텝 · 벨라도나(치료사 예외)도 자동
function algoSpace(rank, pot) {
  const gh = growthH(), add = (a, b) => a.map((v, i) => v + b[i]);
  return { open: add(gh.stars[rank - 1].space, gh.potential[pot].space), max: add(gh.stars[9].space, gh.potential[gh.potential.length - 1].space) };
}
// 구역 판 2열 × 4줄: 최대 칸 4 = A · 5 = B · 6 = C (직군별 모양 그림과 같음)
const CELLS = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [3, 0]];      // 열리는 순서 (왼1-2 → 오1-2 → 왼3 → 왼4) — 순서는 추정
const shapeCells = max => CELLS.slice(0, max);
function openCells(z, open, max) {   // 구역 z 의 열린 칸 집합 'r,c'
  const inShape = shapeCells(max); return new Set(inShape.slice(0, open).map(c => c + ''));
}
// 알고리즘 고리 · 세트 칸 (pnc-chara deriveAlgo · deriveSets 와 같은 규칙)
function algoView(s, career, talent) {
  const ZONE = [1, 2, 3].map(z => V.CX.areas[z] || ''), { open, max } = algoSpace(s.rank, talent);
  const eq = placed(classKey(St.heroId), s).filter(x => x.ok), filled = [0, 0, 0]; for (const x of eq) filled[x.z] += +x.x.size;
  const n = max, per = 21.3, arcs = n.map(v => v > 0 ? v * per + 2 : 0);
  const used = n.filter(v => v > 0).length, gap = used ? Math.max(0, (360 - arcs.reduce((a, b) => a + b, 0)) / used) : 0;
  let a = 175 + gap / 2; const labels = { tl: '', tr: '', bl: '', br: '' };
  const zones = n.map((v, i) => {
    if (!v) return { start: a, end: a, slots: 0, filled: 0 };
    const z = { start: a, end: a + arcs[i], slots: v, locked: v - open[i], filled: Math.min(filled[i], open[i]) };
    const m = (a + arcs[i] / 2) * Math.PI / 180, top = Math.sin(m) < 0, left = Math.cos(m) < 0, k = (top ? 't' : 'b') + (left ? 'l' : 'r');
    if (!labels[k]) labels[k] = left ? ZONE[i] + '-' : '-' + ZONE[i];
    a += arcs[i] + gap; return z;
  });
  const bySuit = {}; for (const { x } of eq) if (x.suit) (bySuit[x.suit] ??= new Set()).add(x.piece);
  const list = Object.entries(bySuit).map(([id, set]) => { const d = V.sets.find(x => String(x.id) === id); return d ? { name: setOf(id)?.name || d.name, n: Math.min(set.size, d.max), max: d.max, id: +id } : null; })
    .filter(Boolean).sort((x, y) => (y.n === y.max) - (x.n === x.max) || y.n - x.n || y.id - x.id);
  const sets = {}; ['tr', 'br', 'bl'].forEach((k, i) => { const it = list[i]; sets[k] = it ? { name: it.name, count: `${it.n}/${it.max}` } : { name: '', count: '' }; });
  return { zones, labels, sets, open, max, equip: [] };
}

// ───────── 그리기 ─────────
let raf = 0;
function redraw() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const s = shown(), ev = evaluate(s);
    const ill = (V.IL.heroes[St.heroId] || [])[St.ill.idx];
    if (ill && IMG['ill:' + ill.img] === undefined) { IMG['ill:' + ill.img] = null; loadImg(V.IL.base + ill.img + '.webp', true).then(im => im || loadImg(V.IL.base + ill.img + '.webp', false)).then(im => { IMG['ill:' + ill.img] = im; redraw(); }); }
    const S = buildS(s, ev);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1920, 1080);
    window.renderChara(ctx, L, S, IMG);
    $('#stageFoot').textContent = St.tab === 'max' ? '최대 성능: 5★ · Lv70 · 재능돌파 6 · 스킬 MAX · 서약 · 각인 30 · 전자대항 해당 직군 MAX (알고리즘은 입력값)' : St.tab === 'growth' ? '화면은 현재 상태. 오른쪽에 목표까지의 재화.' : '화면 숫자 = 입력한 현재 상태의 계산값';
    side(s, ev);
  });
}
function changed() {
  save();
  const cx = St.tab === 'codex' || St.tab === 'build'; $('#codex').hidden = !cx; $('#layout').hidden = cx; $('#stageBar').hidden = cx;
  if (St.tab === 'build') { buildTab(); return; }
  if (cx) { codex(); return; }
  buildForm(); customPanel(); $('#btnCustom').classList.toggle('on', !!St.custom?.on); $('#btnIll').classList.toggle('on', !!St.illEdit); redraw();
}

// ───────── 왼쪽 입력 ─────────
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v;
    else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const row = (label, ...c) => h('div', { class: 'row' }, h('span', {}, label), h('div', { class: 'pair' }, ...c));
const num = (v, min, max, on) => h('input', { type: 'number', value: v, min, max, onchange: e => on(clamp(Math.round(+e.target.value || 0), min, max)) });
const seg = (opts, cur, on) => h('div', { class: 'seg' }, opts.map(([v, t]) => h('button', { class: String(v) === String(cur) ? 'on' : '', onclick: () => on(v) }, t)));
function sel(opts, cur, on) { const s = h('select', { onchange: e => on(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(cur) }, t))); return s; }

function stateForm(s, title, editable = true) {
  const box = h('div', {}, h('h2', {}, title));
  const sr = startRank(), ranks = []; for (let r = sr; r <= 10; r++) ranks.push([r, (r / 2) + '★']);
  const fix = () => { s.rank = clamp(s.rank, sr, 10); s.potential = clamp(s.potential, Math.max(0, Math.ceil(s.level / 10) - 1), 6); s.level = clamp(s.level, 1, (s.potential + 1) * 10); s.skills[2] = clamp(s.skills[2], 0, ultMax(s.rank)); if (s.friendship > 15) s.oath = true; };
  fix();
  box.append(
    row('성급', seg(ranks, s.rank, v => { s.rank = +v; fix(); changed(); })),
    row('레벨', num(s.level, 1, 70, v => { s.level = v; s.potential = Math.max(s.potential, Math.ceil(v / 10) - 1); fix(); changed(); }), h('span', { class: 'hint' }, '/ ' + (s.potential + 1) * 10)),
    row('재능돌파', seg([0, 1, 2, 3, 4, 5, 6].map(v => [v, v]), s.potential, v => { s.potential = +v; s.level = Math.max(s.level, 1); fix(); changed(); })),
    row('스킬', h('span', { class: 'hint' }, '패시브'), num(s.skills[0], 1, 10, v => { s.skills[0] = v; changed(); }), h('span', { class: 'hint' }, '자동'), num(s.skills[1], 1, 10, v => { s.skills[1] = v; changed(); })),
    row('궁극기', s.rank < 6 ? h('span', { class: 'hint' }, '3★부터 해금') : num(s.skills[2], 1, ultMax(s.rank), v => { s.skills[2] = v; changed(); }), h('span', { class: 'hint' }, s.rank >= 6 ? '최대 ' + ultMax(s.rank) + (hero().skills[3].comat ? ' · 작전능력 반영' : ' · 작전능력 무관') : '')),
    row('친밀도', num(s.friendship, 1, 20, v => { s.friendship = v; changed(); }), h('span', { class: 'hint' }, s.friendship > 15 ? '서약' : '16+ = 서약')),
    hasArma() ? row('무장각인', num(s.armaLevel, 0, 30, v => { s.armaLevel = v; changed(); }), h('span', { class: 'hint' }, (V.N.arma?.[St.heroId] || '') + ' · 단계 ' + Math.ceil(s.armaLevel / 10))) : row('무장각인', h('span', { class: 'hint' }, '없음'))
  );
  return box;
}
function ewForm() {
  const box = h('div', {}, h('h2', {}, '전자대항 (계정 설정)'));
  const c = growthH().career, nodes = D.EW.buildings.filter(b => b.effects.some(e => e.logic === 6 && e.target === c)).sort((a, b) => a.effects[0].values.length - b.effects[0].values.length || a.id - b.id);
  box.append(row('적용', seg([['none', '없음'], ['max', '전부 MAX'], ['mine', '내 계정']], St.ew.preset, v => { St.ew.preset = v; if (v === 'mine' && !Object.keys(St.ew.mine).length) St.ew.mine = { ...ewMax(D.EW, c) }; changed(); })));
  box.append(h('p', { class: 'hint' }, `${V.N.careers[c]} 트리 — 계정 공통이라 직군별로 한 번만 입력`));
  if (St.ew.preset === 'mine') for (const b of nodes) {
    const e = b.effects[0], max = e.values.length, lv = St.ew.mine[b.id] || 0;
    const val = lv ? b.effects.map(x => fmtStat(x.attr, x.values[lv - 1])).join(' / ') : '-';
    box.append(h('div', { class: 'ew-node' }, h('div', {}, V.N.ew[b.id] || b.id, h('br'), h('small', {}, b.effects.map(x => V.N.attributes[x.attr]).join(' · ') + ' ' + val)), num(lv, 0, max, v => { St.ew.mine[b.id] = v; changed(); })));
  }
  return box;
}
function algoForm() {
  const box = h('div', {}, h('h2', {}, '알고리즘'));
  const s = shown(), key = classKey(St.heroId), list = placed(key, s);
  box.append(row('효율', sel(D.AL.efficiency.map((v, i) => [i + 1, (v / 1000).toFixed(1) + 'X']), St.algo.efficiency, v => { St.algo.efficiency = +v; changed(); })));
  box.append(h('p', { class: 'hint' }, `${clsOf(key).name} 배치 사용 · 지금 성급 · 재능돌파에서 열린 칸만 계산`));
  box.append(algoBoard(key, s, true), algoSummary(list));
  box.append(h('button', { class: 'btn primary', onclick: () => { St.tab = 'codex'; St.cx = 'equip'; St.algo.view = key; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'codex')); changed(); } }, '알고리즘 배치 바꾸기 →'));
  return box;
}
// 판 (구역 3개 × 2열 4줄) — 게임 「알고리즘 입력」 화면처럼
function algoBoard(key, s, mini, L = null, edit = !s && !L) {
  const cl = clsOf(key), sp = s ? algoSpace(s.rank, s.potential) : null, ZN = ['공격성', '안정성', '특이성'], all = placed(key, s, L || loadout(key));
  const board = h('div', { class: 'algo-board' + (mini ? ' mini' : '') });
  for (let z = 0; z < 3; z++) {
    const max = cl.shape[z], inS = new Set(CELLS.slice(0, max).map(c => c + '')), open = sp ? openCells(z, sp.open[z], sp.max[z]) : inS, cover = new Set();
    const g = h('div', { class: 'zone-grid' });
    if (edit) { g.ondragover = e => { if (e.dataTransfer.types.includes('text/algo')) { e.preventDefault(); g.classList.add('hover'); } }; g.ondragleave = () => g.classList.remove('hover');
      g.ondrop = e => { e.preventDefault(); g.classList.remove('hover'); const [zz, v] = (e.dataTransfer.getData('text/algo') || '').split('|'); if (v == null) return;
        if (+zz !== z) return toast(`${V.CX.areas[+zz + 1]} 알고리즘은 ${V.CX.areas[+zz + 1]} 구역에만 넣을 수 있어요`); addAlgo(key, z, null, v); }; }
    for (const e of all.filter(e => e.z === z && e.p)) {
      const [r, c] = e.p, card = algoCard(e, { bad: !e.ok });
      if (edit) card.append(h('div', { class: 'cbtns' }, h('button', { title: '복사 — 같은 알고리즘 · 옵션을 하나 더', onclick: () => copyAlgo(key, z, e.x) }, '⧉'), h('button', { title: '빼기', onclick: () => removeAlgo(key, z, e.x) }, '✕')));
      card.style.gridColumn = String(c + 1); card.style.gridRow = `${r + 1} / span ${e.x.size}`; g.append(card);
      cover.add(e.p + ''); if (+e.x.size === 2) cover.add([r + 1, c] + '');
    }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
      if (cover.has([r, c] + '')) continue;
      const st = !inS.has([r, c] + '') ? 'x' : open.has([r, c] + '') ? 'open' : 'lock';
      const cell = h('div', { class: 'cell ' + st }); cell.style.gridColumn = String(c + 1); cell.style.gridRow = String(r + 1); g.append(cell);
    }
    board.append(h('div', { class: 'zone z' + z }, h('div', { class: 'zone-head' }, ZN[z], h('small', {}, ` ${sp ? sp.open[z] : max}/${max}`)), g));
  }
  return board;
}
const setOf = id => V.CX.sets.find(x => String(x.id) === String(id));
const effK = () => D.AL.efficiency[St.algo.efficiency - 1];
const mainText = e => e.it.mv ? fmtStat(+e.it.o.main, e.it.mv) : '-';   // 원본 값 (효율 배율 전)
const algoName = x => { const d = x.suit && setOf(x.suit); return d ? `${d.name}-${x.piece}` : `단일 ${x.size}칸`; };
function algoIcon(e, cls) {   // 세트 아이콘, 단일은 주 옵션 아이콘
  const d = e.x.suit && setOf(e.x.suit);
  if (d) return h('img', { class: cls, src: `vendor/chara/algo/${d.icon}.webp`, alt: '' });
  const ic = attrIcon(e.it.o.main); if (ic) { ic.classList.add(cls); return ic; }
  return h('div', { class: cls + ' ph' }, ['공', '안', '특'][e.z]);
}
// 카드: 2칸 = 알고리즘 아이콘 / 주 옵션 / 부 옵션 2줄, 1칸 = 주 옵션 / 부 옵션 1줄 (전부 아이콘). 값은 원본 (효율 배율은 계산에만)
function algoCard(e, { bad = false } = {}) {
  const o = e.it.o, two = +e.x.size === 2;
  const subs = [o.s1, o.s2].slice(0, two ? 2 : 1).map(a => { const af = a && D.AL.affix[a]; return h('div', { class: 'ln' }, af ? [attrIcon(af.attr), h('span', {}, fmtStat(af.attr, subVal(a, o.sq)))] : h('span', { class: 'none' }, '-')); });
  const mainEl = h('div', { class: 'mrow' }, o.main ? [attrIcon(o.main), h('span', {}, mainText(e))] : h('span', { class: 'none' }, '주 옵션 없음'));
  return h('div', { class: `acard g-${o.g} s${e.x.size}` + (bad ? ' bad' : ''), title: algoName(e.x) + (bad ? ' — 지금 성급 · 재능돌파에서는 잠긴 칸 (계산 제외)' : '') },
    h('div', { class: 'ctop' }, two ? h('div', { class: 'icw' }, algoIcon(e, 'si')) : null, mainEl, two ? h('div', { class: 'nm' }, algoName(e.x)) : null), h('div', { class: 'subs' }, subs));
}
function algoSummary(list) {
  const b = bonusOf(list), rows = Object.entries(b).filter(([, v]) => v).sort((x, y) => (+x[0] % 200) - (+y[0] % 200));
  const bySuit = {}; for (const e of list) if (e.ok && e.x.suit) (bySuit[e.x.suit] ??= new Set()).add(+e.x.piece);
  // 구역 순서(공격성 → 안정성 → 특이성), 구역 이름 · 색 표시
  const sets = Object.entries(bySuit).map(([id, set]) => [setOf(id), set]).filter(([d]) => d).sort(([a, x], [b, y]) => a.area - b.area || y.size - x.size || a.id - b.id)
    .map(([d, set]) => h('div', { class: `sum-set z${d.area}` + (set.size >= 2 ? ' on' : '') },
      h('div', { class: 'sh' }, h('span', { class: 'tag a' + d.area }, V.CX.areas[d.area]), h('img', { src: `vendor/chara/algo/${d.icon}.webp`, alt: '' }), h('b', {}, d.name), h('em', {}, `${Math.min(set.size, d.max)}/${d.max}`)),
      ...d.effects.map(x => h('div', { class: set.size >= x.num ? 'on' : 'off' }, `${x.num}세트 ${x.text || ''}`))));
  return h('div', { class: 'algo-sum' }, h('div', {}, h('h4', {}, '기본 능력 (알고리즘 합계)'), rows.length ? h('table', {}, rows.map(([k, v]) => h('tr', {}, h('td', {}, attrIcon(+k > 200 ? +k - 200 : +k), V.N.attributes[k] || k), h('td', { class: 'num' }, '+' + fmtStat(+k, v))))) : h('p', { class: 'hint' }, '배치한 알고리즘 없음')),
    h('div', {}, h('h4', {}, '알고리즘 세트'), sets.length ? sets : h('p', { class: 'hint' }, '없음')));
}
function toast(m) { const t = h('div', { class: 'toast' }, m); document.body.append(t); setTimeout(() => t.remove(), 2200); }
function buildForm() {
  const f = $('#form'); f.replaceChildren();
  const ids = Object.keys(D.HP.heroes).sort((a, b) => (V.N.heroes[a] || '').localeCompare(V.N.heroes[b] || '', 'ko'));
  const pick = v => { St.heroId = String(v); St.ill.idx = 0; const sr = startRank(); St.cur.rank = Math.max(St.cur.rank, sr); St.tgt.rank = Math.max(St.tgt.rank, sr); changed(); };
  const label = id => (V.N.heroes[id] || D.HP.heroes[id].name_en) + ((D.HP.servers?.[id] || ['kr', 'cn']).length < 2 ? ' (CN)' : '');
  // 검색: 한글 · 영문 · 중문 · 일문 이름 · 애칭 · 번호 (대소문자 · 띄어쓰기 무시)
  const norm = t => String(t || '').toLowerCase().replace(/\s+/g, '');
  const found = h('div', { class: 'search-results' });
  const search = q => {
    const k = norm(q); found.replaceChildren(); if (!k) return [];
    const hits = ids.filter(id => id.includes(k) || (V.N.search?.[id] || [V.N.heroes[id]]).some(w => norm(w).includes(k))).slice(0, 10);
    found.append(...hits.map(id => h('button', { type: 'button', class: id === St.heroId ? 'on' : '', onclick: () => pick(id) }, label(id),
      h('small', {}, ' ' + (V.N.search?.[id] || []).filter(w => w !== V.N.heroes[id] && norm(w).includes(k)).slice(0, 1).join('')))));
    if (!hits.length) found.append(h('span', { class: 'hint' }, '찾는 인형이 없어요'));
    return hits;
  };
  const box = h('input', { type: 'search', placeholder: '이름 · 영문 · 애칭 · 번호', autocomplete: 'off',
    oninput: e => search(e.target.value), onkeydown: e => { if (e.key === 'Enter') { const r = search(e.target.value); if (r[0]) pick(r[0]); } } });
  f.append(h('h2', {}, '인형'), row('검색', box), found, row('인형', sel(ids.map(id => [id, label(id)]), St.heroId, pick)));
  const ills = V.IL.heroes[St.heroId] || [];
  f.append(row('일러스트', ills.length ? sel(ills.map((x, i) => [i, x.name]), St.ill.idx, v => { St.ill.idx = +v; changed(); }) : h('span', { class: 'hint' }, '없음')));
  if (St.tab !== 'max') f.append(stateForm(St.cur, St.tab === 'growth' ? '현재' : '육성 상태 (현재)'));
  if (St.tab === 'growth') f.append(stateForm(St.tgt, '목표'));
  f.append(ewForm(), algoForm());
}

// ───────── 오른쪽 ─────────
function statTable(ev) {
  const t = ev.tab, b = t.base || {};
  return h('table', {}, h('tr', {}, h('th', {}, '능력치'), h('th', {}, '기본'), h('th', {}, '추가'), h('th', {}, '최종')),
    STAT_ROWS.map(id => { const add = t[id] - (b[id] || 0); return h('tr', {}, h('td', {}, V.N.attributes[id] || id), h('td', { class: 'num' }, fmtStat(id, b[id] || 0)), h('td', { class: 'plus' }, add ? '+' + fmtStat(id, add) : ''), h('td', { class: 'num' }, fmtStat(id, t[id]))); }));
}
function powerCard(title, ev, extra) {
  const p = ev.power, noEw = evaluate(shown(), { ew: false }).power.total;
  const parts = [['능력치 몫', p.attrPower, '#fe8b07'], ['스킬 몫', p.skillPower, '#2f9bf4']], tot = p.attrPower + p.skillPower;
  return h('div', { class: 'power-card' }, h('div', { class: 'lab' }, title), h('div', { class: 'big' }, fmt(p.total)),
    h('div', { class: 'bar' }, parts.map(([, v, c]) => h('i', { style: `width:${v / tot * 100}%;background:${c}` }))),
    h('table', {}, parts.map(([n, v]) => h('tr', {}, h('td', {}, n), h('td', { class: 'num' }, fmt(v)))),
      h('tr', {}, h('td', {}, '전자대항 기여'), h('td', { class: 'plus' }, '+' + fmt(p.total - noEw)))), extra || null);
}
function costTable(cost) {
  const N = V.N.items, name = k => N[k] || ({ XP: 'XP', 친밀도: '친밀도 포인트' })[k] || k;
  return h('table', { class: 'cost-list' }, Object.entries(cost).sort((a, b) => (a[0] === 'XP') - (b[0] === 'XP')).map(([k, v]) => h('tr', {}, h('td', {}, name(k)), h('td', {}, fmt(v)))));
}
function side(s, ev) {
  const box = $('#side'); box.replaceChildren();
  if (St.tab === 'power') {
    const cap = evaluate(capOf(St.cur));
    box.append(h('h2', {}, '작전능력'), powerCard('현재', ev, h('p', { class: 'hint' }, `현재 조건(성급 ${St.cur.rank / 2}★ · 재능돌파 ${St.cur.potential}) 최대: `, h('b', { class: 'plus' }, fmt(cap.power.total)), ` (+${fmt(cap.power.total - ev.power.total)}) — 레벨 ${(St.cur.potential + 1) * 10} · 스킬 · 친밀도 15+ · 각인 30`)));
  } else if (St.tab === 'max') {
    const cur = evaluate(St.cur);
    box.append(h('h2', {}, '최대 성능'), powerCard('모든 육성 MAX', ev, h('p', { class: 'hint' }, '현재 상태 대비 ', h('b', { class: 'plus' }, '+' + fmt(ev.power.total - cur.power.total)), ` (현재 ${fmt(cur.power.total)})`)));
  } else {
    const c = St.cur, t = St.tgt, id = St.heroId;
    const parts = { 레벨: [GR.levelSteps(D.GC, c.level, Math.max(c.level, t.level))], 재능돌파: [GR.potentialSteps(D.GC, id, c.potential, Math.max(c.potential, t.potential))],
      성급: [GR.starSteps(D.GC, id, c.rank, Math.max(c.rank, t.rank))], 스킬: [0, 1].map(i => GR.skillSteps(D.GC, id, i + 1, c.skills[i], Math.max(c.skills[i], t.skills[i]))),
      친밀도: [GR.friendshipSteps(D.GC, id, c.friendship, Math.max(c.friendship, t.friendship))], 무장각인: hasArma() ? [GR.armaSteps(D.GC, id, c.armaLevel, Math.max(c.armaLevel, t.armaLevel))] : [] };
    const all = GR.total(Object.values(parts).flat());
    const after = evaluate(t);
    box.append(h('h2', {}, '육성 — 필요 재화'), h('p', { class: 'hint' }, `작전능력 ${fmt(ev.power.total)} → `, h('b', { class: 'plus' }, fmt(after.power.total)), ` (+${fmt(after.power.total - ev.power.total)})`), costTable(all));
    if (all['1081']) { const r = GR.cheapestRecharge(D.GC, D.GC.oathRing.price * all['1081'], 'KRW', false, ['1000']); box.append(h('p', { class: 'hint' }, `서약의 증표 ${all['1081']}개 = 석영 ${D.GC.oathRing.price * all['1081']} → 유료 석영만 ₩${fmt(r.price)}`)); }
    for (const [k, rs] of Object.entries(parts)) { const tt = GR.total(rs); if (Object.keys(tt).length) box.append(h('details', {}, h('summary', {}, k), costTable(tt))); }
    // 레벨별 상세
    if (t.level > c.level) {
      const prog = levelProgression(D.G, D.A, D.EW, inputOf(c), c.level, t.level), steps = GR.levelSteps(D.GC, c.level, t.level);
      box.append(h('details', {}, h('summary', {}, `레벨별 상세 (${c.level} → ${t.level})`), h('table', {}, h('tr', {}, h('th', {}, 'Lv'), h('th', {}, 'XP'), h('th', {}, '체력'), h('th', {}, '공격'), h('th', {}, '연산'), h('th', {}, '능력치 몫')),
        prog.slice(1).map((r, i) => h('tr', {}, h('td', {}, r.level), h('td', {}, fmt(steps[i]?.xp)), h('td', {}, '+' + r.delta[2]), h('td', {}, '+' + r.delta[3]), h('td', {}, '+' + r.delta[26]), h('td', {}, '+' + r.deltaPower))))));
    }
    // 재능돌파 표
    const pt = potentialTable(D.G, D.A, D.EW, { ...inputOf(c), level: c.level });
    box.append(h('h2', {}, `재능돌파 단계표 (Lv${c.level} · ${c.rank / 2}★ 기준)`), h('table', {}, h('tr', {}, h('th', {}, '단계'), h('th', {}, '상한'), h('th', {}, '체력'), h('th', {}, '공격'), h('th', {}, '연산'), h('th', {}, '물방')),
      pt.map(r => h('tr', {}, h('td', {}, r.stage), h('td', {}, r.cap), ...[2, 3, 26, 4].map(k => h('td', {}, fmt(r.stats[k]), r.delta ? h('small', { class: 'plus' }, ' +' + r.delta[k]) : ''))))));
  }
  box.append(h('h2', {}, '종합 능력치'), statTable(ev));
}

// ───────── 시작 ─────────
// 화면 옵션: 데이 / 미들 / 나이트 (브라우저 저장)
const setTheme = t => { document.documentElement.dataset.theme = t; localStorage.setItem('pnc-dps.theme', t); document.querySelectorAll('#theme button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); };
document.querySelectorAll('#theme button').forEach(b => b.onclick = () => setTheme(b.dataset.t));
setTheme(document.documentElement.dataset.theme || 'night');
document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === St.tab); b.onclick = () => { St.tab = b.dataset.tab; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); changed(); }; });
$('#region').value = St.region;
{ const ls = $('#lang'); for (const [id, name] of window.UI_LANGS || [['ko', '한국어']]) ls.append(h('option', { value: id, selected: id === UI_LANG }, name)); ls.onchange = e => window.setLang?.(e.target.value); }
$('#region').onchange = async e => { St.region = e.target.value; await loadRegion(St.region); if (!D.HP.heroes[St.heroId]) St.heroId = '1001'; changed(); };
(async () => {
  await Promise.all([loadRegion(St.region), loadView(), loadUI()]);
  delete St.algo.items; delete St.algo.inv; delete St.algo.equipBy;
  St.custom = Object.assign(DEF().custom, St.custom || {}); St.custom.sk = DEF().custom.sk.map((d, i) => ({ ...d, ...(St.custom.sk?.[i] || {}) })); await loadCustomImgs();
  if (!D.HP.heroes[St.heroId]) St.heroId = '1001';
  await readUrl();
  changed();
})();

// ───────── 알고리즘 도감 ─────────
function codex() {
  const C = V.CX, box = $('#codex'), sub = ['equip', 'sets', 'stats', 'eff', 'list'].includes(St.cx) ? St.cx : 'equip', AR = C.areas;
  box.replaceChildren();
  const tabs = [['equip', '알고리즘 장착'], ['sets', '세트 도감'], ['stats', '주요 · 부가 수치'], ['eff', '효율 강화 · 재구성 · 분해'], ['list', '알고리즘 목록']];
  box.append(h('div', { class: 'subtabs' }, tabs.map(([k, t]) => h('button', { class: k === sub ? 'on' : '', onclick: () => { St.cx = k; save(); codex(); } }, t))));
  const q = n => h('span', { class: 'q' + n }, C.qualities[n]);
  const areaTag = z => h('span', { class: 'tag a' + z }, AR[z]);
  if (sub === 'equip') { box.append(equipScreen()); return; }
  const kindTag = k => h('span', { class: 'tag k' + k }, k);
  if (sub === 'sets') {
    const card = x => h('div', { class: 'set-card' },
      h('img', { src: `vendor/chara/algo/${x.icon || 'suit_' + String(x.id).padStart(2, '0')}.webp`, alt: '', onerror: e => e.target.style.visibility = 'hidden' }),
      h('div', {}, h('b', {}, x.name), ' ', areaTag(x.area), h('div', { class: 'meta' }, `조각 ${x.pieces.join(' · ')} · `, ...x.quality.map(n => [q(n), ' '])),
        x.effects.map(e => h('div', { class: 'eff' }, h('em', {}, e.num + '세트'), e.text || ''))));
    const three = C.sets.filter(x => x.max === 3), two = C.sets.filter(x => x.max === 2);
    box.append(h('p', { class: 'note' }, '세트 조각은 2칸 알고리즘. 같은 세트의 다른 조각 번호를 2개 / 3개 끼우면 효과. 2세트 능력치는 작전능력에 들어가고, 3세트 효과는 전투 중 조건부(작전능력 무관)'));
    box.append(h('h3', { class: 'sec' }, `3세트 (${three.length})`), h('div', { class: 'grid3' }, [1, 2, 3].map(z => h('div', {}, three.filter(x => x.area === z).map(card)))));
    box.append(h('h3', { class: 'sec' }, `2세트 (${two.length})`), h('div', { class: 'grid3' }, [1, 2, 3].map(z => h('div', {}, two.filter(x => x.area === z).map(card)))));
    const single = C.algorithms.filter(a => !a.suit), base = n => (n || '').replace(/-\d+$/, '');
    const numbered = single.filter(a => /-\d+$/.test(a.name || '')), plain = single.filter(a => !/-\d+$/.test(a.name || ''));
    const group = list => { const g = {}; for (const a of list) { const k = a.area + '|' + base(a.name) + '|' + a.size; (g[k] ??= { area: a.area, name: base(a.name), size: a.size, q: new Set(), pieces: new Set() }); g[k].q.add(a.quality); const m = (a.name || '').match(/-(\d+)$/); if (m) g[k].pieces.add(m[1]); } return Object.values(g); };
    const singleTable = (list, z, withPieces) => h('table', {}, h('tr', {}, h('th', {}, AR[z]), h('th', { class: 'c' }, '칸'), withPieces ? h('th', { class: 'c' }, '조각') : null, h('th', {}, '등급')),
      group(list.filter(a => a.area === z)).sort((a, b) => a.size - b.size || a.name.localeCompare(b.name, 'ko')).map(g => h('tr', {}, h('td', {}, g.name), h('td', { class: 'c' }, g.size), withPieces ? h('td', { class: 'c' }, [...g.pieces].sort().join(' · ')) : null, h('td', {}, [...g.q].sort().flatMap(n => [q(n), ' '])))));
    box.append(h('h3', { class: 'sec' }, `단일 — 세트 없음`), h('p', { class: 'note' }, '1칸 알고리즘 + 세트 없는 2칸 알고리즘. 같은 이름은 등급만 다름. 주요 수치 · 부가 수치만 있음'),
      h('div', { class: 'grid3' }, [1, 2, 3].map(z => h('div', {}, singleTable(plain, z, false)))));
    if (numbered.length) box.append(h('details', { class: 'unreleased' }, h('summary', {}, `미출시 (클라이언트에만 있는 데이터) — ${group(numbered).length}종`),
      h('p', { class: 'note' }, '이름에 -1 · -2 · -3 이 붙은 2칸 알고리즘이지만 세트 효과가 없음 (suit 0). 아이템 번호가 비어 있는 세트 23 · 24 · 28 · 29 자리(2443x · 2444x · 2448x · 2449x)라 세트에서 빠진 데이터로 봄. KR · CN 모두 같음 → 계산기에서 고를 수 없음'),
      h('div', { class: 'grid3' }, [1, 2, 3].map(z => h('div', {}, singleTable(numbered, z, true))))));
  } else if (sub === 'stats') {
    const view = ['all', 1, 2, 3].includes(St.cxv) ? St.cxv : 'all';
    box.append(h('div', { class: 'subtabs small' }, [['all', '통합 보기'], [1, '공격성'], [2, '안정성'], [3, '특이성']].map(([k, t]) => h('button', { class: k === view ? 'on' : '', onclick: () => { St.cxv = k; save(); codex(); } }, t))));
    const zones = view === 'all' ? [1, 2, 3] : [+view];
    // 옵션 묶음: 고정값(id) 과 같은 능력치의 %(id+200) 를 한 옵션의 위 · 아래 줄로
    const groupOpts = list => { const g = new Map(); for (const x of list) { const k = x.attr > 200 ? x.attr - 200 : x.attr; if (!g.has(k)) g.set(k, { key: k, rows: [] }); g.get(k).rows.push(x); }
      const ORD = [2, 3, 26, 4, 27, 12, 28, 9, 10, 15, 14, 19, 20, 7, 21, 23], oi = k => { const i = ORD.indexOf(+k); return i < 0 ? 99 : i; };
      return [...g.values()].map(o => ({ ...o, rows: o.rows.sort((a, b) => a.attr - b.attr) })).sort((a, b) => oi(a.key) - oi(b.key)); };
    const optName = k => V.N.attributes[k] || k;
    // ── 주요 수치 ──
    const mainCols = ['b1', 'b2', 'p1', 'p2', 'o1', 'o2'];
    const mt = h('table', { class: 'zt' }, h('tr', {}, h('th', { class: 'c', colspan: view === 'all' ? 2 : 1 }, '주요 수치'), ...mainCols.map(k => h('th', { class: 'c' }, h('span', { class: 'q' + { b: 3, p: 4, o: 5 }[k[0]] }, GRADE[k[0]]), `(${k[1]}칸)`))));
    for (const z of zones) {
      const opts = groupOpts(V.AM.areas[z]), n = opts.reduce((s, o) => s + o.rows.length, 0); let first = true;
      for (const o of opts) o.rows.forEach((r, i) => {
        mt.append(h('tr', {}, first && view === 'all' ? h('td', { class: 'zone-cell a' + z, rowspan: n }, AR[z]) : null, i === 0 ? h('td', { class: 'opt', rowspan: o.rows.length }, attrIcon(o.key), optName(o.key)) : null,
          ...mainCols.map(k => h('td', { class: 'c' }, r.v[k] != null ? fmtStat(r.attr, r.v[k]) : '-'))));
        first = false;
      });
      if (view === 'all' && z < 3) mt.append(h('tr', { class: 'gap' }, h('td', { colspan: 8 })));
    }
    const topRow = h('div', { class: 'stats-top' }, h('div', {}, h('p', { class: 'note' }, '알고리즘마다 1개. 값 × 알고리즘 효율(1.0~2.0). 위 줄 = 고정값, 아래 줄 = % (% 는 주황만)'), mt), h('div', { class: 'opt-col' }));
    box.append(topRow);
    // ── 공통 등장 · 고유 옵션 ──
    const subs = C.subs, common = subs.filter(x => x.areas.length === 3), uniq = subs.filter(x => x.areas.length < 3);
    topRow.lastChild.append(h('p', { class: 'note' }, '부가 수치 후보 (구역 공통 / 구역 고유)'),
      h('table', { class: 'zt' }, h('tr', {}, h('th', { class: 'c', colspan: 4 }, '공통 등장 옵션 (부가 수치)')),
        ...Array.from({ length: Math.ceil(common.length / 4) }, (_, i) => h('tr', {}, ...[0, 1, 2, 3].map(j => h('td', { class: 'opt' }, common[i * 4 + j] ? [attrIcon(common[i * 4 + j].attr), common[i * 4 + j].name] : ''))))),
      h('table', { class: 'zt' }, h('tr', {}, h('th', { class: 'c', colspan: 5 }, '구역별 고유 옵션 (부가 수치)')),
        ...[1, 2, 3].map(z => h('tr', {}, h('td', { class: 'zone-cell a' + z }, AR[z]), ...uniq.filter(x => x.areas.includes(z)).map(x => h('td', { class: 'opt' }, attrIcon(x.attr), x.name, x.areas.length > 1 ? h('small', { class: 'hint' }, ' (' + x.areas.filter(a => a !== z).map(a => AR[a]).join('·') + '도)') : ''))))));
    // ── 부가 수치 ──
    const st = h('table', { class: 'zt' }, h('tr', {}, h('th', { class: 'c', colspan: view === 'all' ? 2 : 1 }, '부가 수치'), ...[1, 3, 4, 5].map(n => h('th', { class: 'c' }, q(n)))));
    for (const z of zones) {
      const opts = groupOpts(subs.filter(x => x.areas.includes(z))), n = opts.reduce((s, o) => s + o.rows.length, 0); let first = true;
      for (const o of opts) o.rows.forEach((r, i) => {
        st.append(h('tr', {}, first && view === 'all' ? h('td', { class: 'zone-cell a' + z, rowspan: n }, AR[z]) : null, i === 0 ? h('td', { class: 'opt', rowspan: o.rows.length }, attrIcon(o.key), optName(o.key)) : null,
          ...r.values.map(v => h('td', { class: 'c' }, fmtStat(r.attr, v)))));
        first = false;
      });
      if (view === 'all' && z < 3) st.append(h('tr', { class: 'gap' }, h('td', { colspan: 6 })));
    }
    box.append(h('p', { class: 'note', style: 'margin-top:14px' }, '알고리즘마다 2개(1칸은 1개), 구역 후보 중 무작위. 효율 영향 없음'), st);
  } else if (sub === 'eff') {
    let acc = 0;
    box.append(h('div', { class: 'grid3' },
      h('div', {}, h('h3', { class: 'sec' }, '효율 강화 (인형별)'), h('table', {}, h('tr', {}, h('th', {}, '계수'), h('th', {}, '필요 경험치'), h('th', {}, '누적')),
        C.efficiency.filter(e => e.level > 1).map(e => { const need = C.efficiency[e.level - 2].exp; acc += need; return h('tr', {}, h('td', {}, (e.promote / 1000).toFixed(1)), h('td', {}, fmt(need)), h('td', {}, fmt(acc))); })),
        h('p', { class: 'note' }, '주요 수치에만 곱함 (ath_efficiency)')),
      h('div', {}, h('h3', { class: 'sec' }, '부가 수치 재구성 품질 확률'), h('table', {}, h('tr', {}, h('th', {}, 'lock_num'), ...[1, 3, 4, 5].map(n => h('th', { class: 'c' }, q(n)))),
        C.reconstitution.map(r => h('tr', {}, h('td', {}, r.lock), ...Object.values(r.weight).map(w => h('td', { class: 'c' }, w + '%'))))),
        h('p', { class: 'note' }, 'ath_reconsitution · lock_num 의미 확인 필요')),
      h('div', {}, h('h3', { class: 'sec' }, '분해 보상 (등급 · 칸)'), h('table', {}, h('tr', {}, h('th', {}, '등급'), h('th', {}, '칸'), h('th', {}, '디그코인'), h('th', {}, '알고리즘 파편')),
        Object.entries(C.shard).flatMap(([g, d]) => Object.entries(d).map(([sz, r]) => h('tr', {}, h('td', {}, g), h('td', {}, sz), h('td', {}, fmt(r['1003'] || 0)), h('td', {}, r['1008'] || '–'))))),
        h('p', { class: 'note' }, 'ath_shard'))));
  } else {
    // 알고리즘 목록: 1칸 / 2칸(단일 · 2세트 · 3세트) × 이름 | 파랑 · 보라 · 주황
    const unreleased = a => !a.suit && /-\d+$/.test(a.name || '');
    const base = n => (n || '').replace(/-\d+$/, '');
    const grp = list => { const g = new Map(); for (const a of list) { const st = C.sets.find(x => x.id === a.suit), k = a.area + '|' + (st ? st.name : base(a.name));
      if (!g.has(k)) g.set(k, { area: a.area, name: st ? st.name : base(a.name), set: st, q: new Set(), pieces: new Set() }); g.get(k).q.add(a.quality); const m = (a.name || '').match(/-(\d+)$/); if (m) g.get(k).pieces.add(m[1]); }
      return [...g.values()].sort((x, y) => x.area - y.area || x.name.localeCompare(y.name, 'ko')); };
    const table = (title, list, withPieces) => {
      const rows = grp(list), t = h('table', { class: 'zt list' }, h('tr', {}, h('th', {}, '구역'), h('th', {}, '이름'), withPieces ? h('th', {}, '조각') : null, ...[3, 4, 5].map(n => h('th', { class: 'c' }, q(n)))));
      let prev = 0;
      rows.forEach((r, i) => { const n = rows.filter(x => x.area === r.area).length;
        t.append(h('tr', {}, r.area !== prev ? h('td', { class: 'zone-cell a' + r.area, rowspan: n }, AR[r.area]) : null, h('td', { class: 'opt' }, r.set ? h('img', { class: 'mini', src: `vendor/chara/algo/${r.set.icon}.webp`, alt: '' }) : null, r.name),
          withPieces ? h('td', { class: 'c' }, [...r.pieces].sort().join(' · ')) : null, ...[3, 4, 5].map(n => h('td', { class: 'c' }, r.q.has(n) ? h('span', { class: 'q' + n }, '●') : '-'))));
        prev = r.area; });
      return h('div', {}, h('h3', { class: 'sec' }, `${title} (${rows.length})`), t);
    };
    const all = C.algorithms.filter(a => !unreleased(a)), one = all.filter(a => +a.size === 1), two = all.filter(a => +a.size === 2);
    box.append(h('div', { class: 'grid2' }, table('1칸 알고리즘', one, false), table('2칸 알고리즘 — 단일 (세트 없음)', two.filter(a => !a.suit), false)));
    box.append(h('div', { class: 'grid2' }, table('2칸 알고리즘 — 2세트', two.filter(a => C.sets.find(x => x.id === a.suit)?.max === 2), true), table('2칸 알고리즘 — 3세트', two.filter(a => C.sets.find(x => x.id === a.suit)?.max === 3), true)));
    box.append(h('p', { class: 'note' }, `미출시 ${C.algorithms.filter(unreleased).length}개(세트 23 · 24 · 28 · 29 자리)는 제외 — 세트 도감 맨 아래 참고`));
  }
}

// ───────── 알고리즘 장착 화면: 직군 → 구역별 공통 옵션 → 알고리즘 고르기 ─────────
function equipScreen() {
  const AR = V.CX.areas, key = clsOf(St.algo.view || classKey(St.heroId)).key, cl = clsOf(key), L = loadout(key);
  St.algo.view = key;
  const wrap = h('div', { class: 'equip' });
  const head = h('div', { class: 'eq-head' },
    h('div', { class: 'seg cls' }, classes().map(c => h('button', { class: c.key === key ? 'on' : '', title: c.heroes.length + '명', onclick: () => { St.algo.view = c.key; changed(); } },
      IMG['career' + c.career] ? h('img', { src: IMG['career' + c.career].src, alt: '' }) : null, c.name))),
    row('효율', sel(D.AL.efficiency.map((v, i) => [i + 1, (v / 1000).toFixed(1) + 'X']), St.algo.efficiency, v => { St.algo.efficiency = +v; changed(); })),
    h('p', { class: 'hint' }, `칸 수 ${cl.shape.join(' · ')} (5★ · 재능돌파 6 기준) · 이 직군 인형 ${cl.heroes.length}명이 같은 배치를 씀 · 인형마다 성급 · 재능돌파로 열린 칸만 계산`));
  const list = placed(key, null);
  const left = h('div', { class: 'eq-left' }, h('p', { class: 'hint' }, '아이콘을 누르거나 판으로 끌면 들어가요 — 세트 조각 번호(-1 · -2 · -3)는 자동'), palette(key), algoBoard(key, null, false), algoSummary(list));
  const right = h('div', { class: 'eq-right' }, [0, 1, 2].map(z => zoneEditor(key, cl, L, z, list)));
  head.insertBefore(h('div', { class: 'row cp' }, h('span', {}, '배치 복사'), sel([['', '이 배치를 다른 직군으로…'], ...classes().filter(c => c.key !== key).map(c => [c.key, '→ ' + c.name])], '', v => {
    if (!v) return; const to = clsOf(v), src = JSON.parse(JSON.stringify(L));
    St.algo.cls[v] = src.map((zone, z) => { const out = { opt: zone.opt, list: [] }; for (const x of zone.list) if (place([...out.list, x], to.shape[z]).every(Boolean)) out.list.push(x); return out; });
    const lost = src.reduce((n, zone, z) => n + zone.list.length - St.algo.cls[v][z].list.length, 0);
    St.algo.view = v; toast(`${to.name}에 복사했어요` + (lost ? ` (칸이 모자라 ${lost}개 빠짐)` : '')); changed(); })), head.lastChild);
  wrap.append(head, h('div', { class: 'eq-body' }, left, right));
  return wrap;
}
// 알고리즘 넣기: v = 'one1' | 'one2' | 세트 id. 세트는 비어 있는 조각 번호(-1 → -2 → -3)를 자동으로
const usedPieces = (L, suit, except) => new Set(L.flatMap(zz => zz.list).filter(x => x !== except && String(x.suit) === String(suit)).map(x => +x.piece));
// 복사: 같은 알고리즘 + 같은 옵션을 하나 더 (세트는 다음 조각 번호)
const copyAlgo = (key, z, x) => addAlgo(key, z, null, x.suit || 'one' + x.size, x.opt);
const removeAlgo = (key, z, x) => { const zone = loadout(key)[z]; zone.list = zone.list.filter(y => y !== x); changed(); };
function addAlgo(key, z, x, v, opt = null) {
  const L = loadout(key), zone = L[z], max = clsOf(key).shape[z];
  let nx;
  if (String(v).startsWith('one')) nx = { suit: '', piece: 0, size: +String(v).slice(3) };
  else { const d = setOf(v); if (!d) return; if (d.area !== z + 1) return toast(`${V.CX.areas[d.area]} 알고리즘은 ${V.CX.areas[d.area]} 구역에만 넣을 수 있어요`);
    const u = usedPieces(L, v, x), p = [1, 2, 3].slice(0, d.max).find(n => !u.has(n)); if (!p) return toast(`${d.name}: 조각 -1 ~ -${d.max} 을 전부 넣었어요`); nx = { suit: String(d.id), piece: p, size: 2 }; }
  const list = zone.list.slice(), i = x ? list.indexOf(x) : -1; if (i >= 0) list[i] = { ...x, ...nx }; else list.push({ ...nx, opt: opt ? { ...opt } : null });
  if (!place(list, max).every(Boolean)) return toast('자리가 없어요 — 2칸은 위아래 빈 칸 두 개가 필요해요');
  zone.list = list; changed();
}
// 아이콘으로 고르기: 누르면 추가, 판으로 끌어도 추가
function palette(key) {
  const L = loadout(key), AR = V.CX.areas, box = h('div', { class: 'palette' });
  for (const z of [0, 1, 2]) {
    const area = z + 1, tile = (v, icon, name, sub, done) => h('div', { class: 'ptile' + (done ? ' done' : ''), draggable: 'true', title: name + (sub ? ' · ' + sub : '') + ' — 누르거나 판으로 끌어서 넣기',
      ondragstart: e => { e.dataTransfer.setData('text/algo', z + '|' + v); e.dataTransfer.effectAllowed = 'copy'; }, onclick: () => addAlgo(key, z, null, v) },
      h('div', { class: 'pic a' + area }, icon), h('div', { class: 'pn' }, name), sub ? h('small', {}, sub) : null);
    const grp = [[3, '3세트'], [2, '2세트']].map(([m, t]) => [t, V.CX.sets.filter(d => d.area === area && d.max === m)]);
    box.append(h('div', { class: 'pzone a' + area }, h('div', { class: 'ph3' }, AR[area]),
      h('div', { class: 'pgrid' }, tile('one1', h('b', {}, '1칸'), '단일 1칸'), tile('one2', h('b', {}, '2칸'), '단일 2칸')),
      ...grp.map(([t, list]) => [h('div', { class: 'plab' }, t), h('div', { class: 'pgrid' }, list.map(d => { const n = usedPieces(L, d.id).size;
        return tile(d.id, h('img', { src: `vendor/chara/algo/${d.icon}.webp`, alt: '', draggable: 'false' }), d.name, n ? `${n}/${d.max}` : '', n >= d.max); }))])));
  }
  return box;
}
function zoneEditor(key, cl, L, z, all) {
  const zone = L[z], area = z + 1, max = cl.shape[z], AR = V.CX.areas;
  const mains = V.AM.areas[area] || [], affs = Object.entries(D.AL.affix).filter(([, a]) => a.pool === area);
  const lab = (t, el) => h('label', { class: 'fld' }, h('span', {}, t), el);
  const optForm = o => h('div', { class: 'opt-grid' },
    lab('주 옵션', sel([['', '선택 안 함'], ...mains.map(m => [m.attr, m.name])], o.main, v => { o.main = v; changed(); })),
    lab('주 등급', sel(Object.entries(GRADE), o.g, v => { o.g = v; changed(); })),
    lab('부 옵션 1', sel([['', '선택 안 함'], ...affs.map(([id, a]) => [id, V.N.attributes[a.attr]])], o.s1, v => { o.s1 = v; changed(); })),
    lab('부 옵션 2 (2칸만)', sel([['', '선택 안 함'], ...affs.map(([id, a]) => [id, V.N.attributes[a.attr]])], o.s2, v => { o.s2 = v; changed(); })),
    lab('부 등급', sel(Object.entries(QUAL).reverse(), o.sq, v => { o.sq = +v; changed(); })));
  const sets = V.CX.sets.filter(d => d.area === area);
  const choose = (x, v) => addAlgo(key, z, x, v);
  const pickSel = x => h('select', { onchange: e => e.target.value ? choose(x, e.target.value) : (zone.list = zone.list.filter(y => y !== x), changed()) },
    h('option', { value: '' }, x ? '빼기' : '알고리즘 추가 — 선택'),
    h('optgroup', { label: '단일 (세트 없음)' }, [1, 2].map(n => h('option', { value: 'one' + n, selected: x && !x.suit && +x.size === n }, `단일 ${n}칸`))),
    ...[3, 2].map(m => h('optgroup', { label: m + '세트' }, sets.filter(d => d.max === m).map(d => h('option', { value: d.id, selected: x && String(x.suit) === String(d.id) }, d.name)))));
  const used = zone.list.reduce((n, x) => n + +x.size, 0);
  const box = h('div', { class: 'zed a' + area }, h('h3', {}, AR[area], h('small', {}, ` ${used}/${max}칸`)),
    h('div', { class: 'common' }, h('b', {}, '공통 옵션 (이 구역 알고리즘 전부에 적용)'), optForm(zone.opt)));
  const pos = place(zone.list, max);
  zone.list.forEach((x, i) => {
    const e = all.find(y => y.z === z && y.x === x), d = x.suit && setOf(x.suit);
    const pieceSeg = d ? seg([1, 2, 3].slice(0, d.max).map(n => [n, '-' + n]), x.piece, v => { if (usedPieces(L, x.suit, x).has(+v)) return toast('같은 조각 번호는 하나만'); x.piece = +v; changed(); }) : null;
    box.append(h('div', { class: 'aentry' + (pos[i] ? '' : ' bad') },
      h('div', { class: 'arow' }, h('div', { class: 'ic a' + area }, algoIcon(e, 'si')), pickSel(x), pieceSeg, h('button', { class: 'btn sm', title: '복사 — 같은 알고리즘 · 옵션을 하나 더', onclick: () => copyAlgo(key, z, x) }, '⧉ 복사')),
      d ? h('div', { class: 'seff' }, d.effects.map(f => h('div', {}, h('em', {}, f.num + '세트'), ' ', f.text || ''))) : null,
      h('div', { class: 'mini-line' }, h('span', {}, attrIcon(e.it.o.main), mainText(e)), ...[e.it.o.s1, e.it.o.s2].slice(0, +x.size === 2 ? 2 : 1).filter(Boolean).map(a => { const af = D.AL.affix[a]; return h('span', {}, attrIcon(af.attr), fmtStat(af.attr, subVal(a, e.it.o.sq))); })),
      x.opt ? h('div', { class: 'own' }, h('b', {}, '이 알고리즘만 따로'), optForm(x.opt), h('button', { class: 'btn link', onclick: () => { x.opt = null; changed(); } }, '공통 옵션 따르기'))
        : h('button', { class: 'btn link', onclick: () => { x.opt = { ...zone.opt }; changed(); } }, '+ 이 알고리즘만 옵션 따로 설정')));
  });
  if (used < max) box.append(h('div', { class: 'aentry add' }, h('div', { class: 'arow' }, h('div', { class: 'ic a' + area }, '+'), pickSel(null))));
  return box;
}

// ───────── 추천 빌드: 최고 능력치(작전능력 최대) · 공식 추천 ─────────
// 기준 상태 = 최대 성능 탭과 같음 (5★ · Lv70 · 재능돌파 6 · 스킬 MAX · 서약 · 각인 30 · 전자대항 설정). 효율 = 지금 고른 값. 주황 주 옵션 · 주황 부 옵션
const pairCount = max => PAIRS.filter(([r, c]) => r + 1 < 4 && CELLS.slice(0, max).some(x => x + '' === [r, c] + '') && CELLS.slice(0, max).some(x => x + '' === [r + 1, c] + '')).length;
function zoneItems(z, max, setIds) {   // 세트 우선순위대로 2칸 자리를 채우고, 남은 칸은 단일
  const P = pairCount(max), list = []; let left = P;
  for (const id of setIds) { const d = setOf(id); if (!d || d.area !== z + 1 || !left) continue; const n = Math.min(d.max, left); for (let p = 1; p <= n; p++) list.push({ suit: String(d.id), piece: p, size: 2, opt: null }); left -= n; }
  for (; left > 0; left--) list.push({ suit: '', piece: 0, size: 2, opt: null });
  for (let k = 2 * P; k < max; k++) list.push({ suit: '', piece: 0, size: 1, opt: null });
  return list;
}
const baseAttr = a => +a > 200 ? +a - 200 : +a;
function optimizeBuild({ fixedSets = null, attrs = null } = {}) {
  const s = maxOf(), key = classKey(St.heroId), cl = clsOf(key);
  const L = [0, 1, 2].map(z => ({ opt: DEF_OPT(), list: zoneItems(z, cl.shape[z], fixedSets ? fixedSets[z] || [] : []) }));
  const pw = () => evaluate(s, { L }).power.total;
  const okAttr = a => !attrs || attrs.includes(baseAttr(a));
  for (let round = 0; round < 3; round++) {
    let moved = false;
    for (let z = 0; z < 3; z++) {
      const zone = L[z], area = z + 1, o = zone.opt;
      let mains = (V.AM.areas[area] || []).map(m => String(m.attr)); if (attrs && mains.some(okAttr)) mains = mains.filter(okAttr);
      let affs = Object.entries(D.AL.affix).filter(([, a]) => a.pool === area).map(([id, a]) => [id, a.attr]); if (attrs && affs.filter(([, a]) => okAttr(a)).length >= 2) affs = affs.filter(([, a]) => okAttr(a));
      const best = (cands, apply) => { let bv = -1, bc = null; for (const c of cands) { apply(c); const v = pw(); if (v > bv) { bv = v; bc = c; } } apply(bc); return bc; };
      const m0 = o.main; best(mains, m => o.main = m); if (o.main !== m0) moved = true;
      const pairs = []; for (let i = 0; i < affs.length; i++) for (let k = i + 1; k < affs.length; k++) pairs.push([affs[i][0], affs[k][0]], [affs[k][0], affs[i][0]]);   // 1칸은 부 옵션 1 만
      const s0 = o.s1 + '|' + o.s2; best(pairs, ([a, b]) => { o.s1 = a; o.s2 = b; }); if (o.s1 + '|' + o.s2 !== s0) moved = true;
      if (!fixedSets) {   // 세트: 2세트 능력치가 가장 큰 세트로 (작전능력 같으면 3세트 · 조각 많은 쪽)
        const cands = V.CX.sets.filter(d => d.area === area).sort((a, b) => b.max - a.max).map(d => [d.id]);
        const l0 = JSON.stringify(zone.list); best([[], ...cands], ids => zone.list = zoneItems(z, cl.shape[z], ids)); if (JSON.stringify(zone.list) !== l0) moved = true;
      }
    }
    if (!moved) break;
  }
  return { L, key, s, power: evaluate(s, { L }) };
}
const buildCache = new Map();
function buildTab() {
  const box = $('#codex'); box.replaceChildren();
  const ids = Object.keys(D.HP.heroes).sort((a, b) => (V.N.heroes[a] || '').localeCompare(V.N.heroes[b] || '', 'ko'));
  const key = classKey(St.heroId), cl = clsOf(key), rc = V.RC?.heroes?.[St.heroId];
  const ck = [St.region, St.heroId, St.algo.efficiency, St.ew.preset, JSON.stringify(St.ew.mine)].join('|');
  if (!buildCache.has(ck)) buildCache.set(ck, { best: optimizeBuild(), off: rc ? optimizeBuild({ fixedSets: rc.zones, attrs: rc.attrs }) : null });
  const { best, off } = buildCache.get(ck), cur = evaluate(maxOf());
  const q = h('input', { type: 'search', placeholder: '인형 검색 (이름 · 영문 · 애칭)', list: 'dollList', onchange: e => { const v = e.target.value.trim(), n = t => String(t || '').toLowerCase().replace(/\s+/g, '');
    const id = ids.find(i => V.N.heroes[i] === v) || ids.find(i => (V.N.search?.[i] || [V.N.heroes[i]]).some(w => n(w).includes(n(v)))); if (id) { St.heroId = id; changed(); } } });
  box.append(h('div', { class: 'eq-head' }, row('인형', sel(ids.map(id => [id, V.N.heroes[id] || id]), St.heroId, v => { St.heroId = v; changed(); })), q,
    h('datalist', { id: 'dollList' }, ids.map(id => h('option', { value: V.N.heroes[id] || id }))),
    row('효율', sel(D.AL.efficiency.map((v, i) => [i + 1, (v / 1000).toFixed(1) + 'X']), St.algo.efficiency, v => { St.algo.efficiency = +v; changed(); })),
    h('p', { class: 'hint' }, `기준: 최대 성능 탭과 같은 상태(5★ · Lv70 · 재능돌파 6 · 스킬 MAX · 서약 · 각인 30 · 전자대항 ${({ none: '없음', max: 'MAX', mine: '내 계정' })[St.ew.preset]}) · 주 옵션 · 부 옵션 모두 주황 · ${cl.name} 칸 ${cl.shape.join(' · ')}`)));
  const optLine = (L, z) => { const o = L[z].opt; return h('div', { class: 'mini-line' }, h('b', {}, V.CX.areas[z + 1]), h('span', {}, attrIcon(o.main), V.N.attributes[o.main] || '-'),
    ...[o.s1, o.s2].filter(Boolean).map(a => h('span', {}, attrIcon(D.AL.affix[a].attr), V.N.attributes[D.AL.affix[a].attr]))); };
  const apply = r => h('button', { class: 'btn primary', onclick: () => { if (!confirm(TR(`${cl.name} 배치를 이 빌드로 바꿀까요? (같은 직군 인형 ${cl.heroes.length}명이 같은 배치를 씀)`))) return;
    St.algo.cls[key] = JSON.parse(JSON.stringify(r.L)); St.algo.view = key; toast(`${cl.name} 배치에 적용했어요`); changed(); } }, `${cl.name} 배치에 적용`);
  const col = (title, r, extra, note) => h('div', { class: 'bcol' }, h('h3', { class: 'sec' }, title),
    h('div', { class: 'bpow' }, h('span', {}, '작전능력'), h('b', {}, fmt(r.power.power.total)), h('small', { class: r.power.power.total >= cur.power.total ? 'plus' : 'minus' }, ` 지금 배치 ${fmt(cur.power.total)} 대비 ${r.power.power.total >= cur.power.total ? '+' : ''}${fmt(r.power.power.total - cur.power.total)}`)),
    note ? h('p', { class: 'note' }, note) : null, extra || null, algoBoard(r.key, null, false, r.L, false), [0, 1, 2].map(z => optLine(r.L, z)), algoSummary(placed(r.key, null, r.L)), apply(r));
  const recBox = rc ? h('div', { class: 'rec' }, [0, 1, 2].map(z => h('div', { class: 'rec-z a' + (z + 1) }, h('b', {}, V.CX.areas[z + 1]),
    (rc.zones[z] || []).map((id, i) => { const d = setOf(id); return d ? h('span', { class: 'rec-set', title: d.effects.map(e => e.num + '세트 ' + e.text).join('\n') }, h('i', {}, i + 1), h('img', { src: `vendor/chara/algo/${d.icon}.webp`, alt: '' }), d.name) : null; }))),
    h('div', { class: 'rec-z' }, h('b', {}, '추천 능력치'), rc.attrs.map(a => h('span', { class: 'rec-set' }, attrIcon(a), V.N.attributes[a] || a)))) : null;
  box.append(h('div', { class: 'grid2 build' },
    col('작전능력 최고치 세팅 (AI 계산)', best, null, 'Claude(AI)가 게임 안 작전능력 계산식대로 숫자가 가장 높아지는 주 옵션 · 부 옵션 · 세트를 찾은 결과. 작전능력 숫자 기준이라 실전 성능(딜 · 생존)과는 다를 수 있음 — 3세트 효과는 작전능력에 안 들어가서 빠짐'),
    off ? col('공식 추천 빌드', off, recBox, '게임 안 추천(인형 정보 › 알고리즘 추천): 구역별 세트 우선순위대로 칸을 채우고, 옵션은 추천 능력치 중에서 작전능력이 높은 쪽') : h('p', { class: 'hint' }, '공식 추천 데이터 없음')));
}

// ───────── 공식 일러스트 위치 (스킨마다) ─────────
// 클라이언트 설정에는 위치 값이 없음 → 스킨(그림 이름)마다 { x, y, zoom } 을 맞춰 저장. 순서: 내 브라우저(St.illPos) → 배포 기본값(data/all/illust_pos.json) → 공통 기본
const ILL_DEF = { x: 993, y: 581, zoom: 100 };   // 게임 값이 없는 스킨의 공통 기본
// 게임 값: data/all/illust_pos.json game[그림] = [중심 x, 중심 y, 한 변] (CN 클라이언트 HeroList, 2048 정사각 캔버스 전체 기준)
const illScale = (img, im) => V.IPG[img] ? V.IPG[img][2] / im.width : 1817 / im.height;
const curIll = () => (V.IL.heroes[St.heroId] || [])[St.ill.idx];
const illPos = img => { const g = V.IPG[img]; return { ...ILL_DEF, ...(g ? { x: g[0], y: g[1] } : {}), ...(V.IP[img] || {}), ...((St.illPos || {})[img] || {}) }; };
const editPos = () => { const img = curIll().img; return ((St.illPos ??= {})[img] ??= illPos(img)); };
function illEditor() {
  const ill = curIll(); if (!ill) return h('p', { class: 'hint' }, '이 인형은 공식 일러스트가 없어요');
  const P = editPos(), mine = Object.keys(St.illPos || {}).length;
  const rng = (k, min, max, step = 1) => h('input', { type: 'range', min, max, step, value: P[k], oninput: e => { P[k] = +e.target.value; save(); redraw(); } });
  return h('div', { class: 'ill-edit' }, h('h2', {}, `일러스트 위치 — ${ill.name}`), h('p', { class: 'hint' }, `그림 ${ill.img} · 화면에서 끌어서 옮기기 · 휠로 크기. 게임 캡처와 겹쳐 보며 맞추면 이 스킨만 저장돼요`),
    h('div', { class: 'cust-grid' }, row('가로', rng('x', -400, 2300)), row('세로', rng('y', -400, 1500)), row('크기 %', rng('zoom', 10, 400, 0.5))),
    h('div', {}, h('code', {}, JSON.stringify({ [ill.img]: P })), ' ',
      h('button', { class: 'btn', onclick: () => { delete St.illPos[ill.img]; changed(); } }, '이 스킨 기본값으로'), ' ',
      h('button', { class: 'btn primary', onclick: () => { navigator.clipboard?.writeText(JSON.stringify({ ...V.IP, ...St.illPos }, null, 0)).then(() => toast(`맞춘 위치 ${mine}개 복사함 — 보내 주면 기본값으로 넣을게요`), () => toast('복사 실패')); } }, `맞춘 값 전부 복사 (${mine})`)));
}

// ───────── 커스텀 · 이미지로 저장 ─────────
// 커스텀 그림은 브라우저에만 저장 (pnc-dps.custom.img: 일러스트 · 스킬 3칸 dataURL). 너무 크면 이번 창에서만
const CIMG_KEY = 'pnc-dps.custom.img';
let CIMG = (() => { try { return JSON.parse(localStorage.getItem(CIMG_KEY) || '{}'); } catch { return {}; } })();
const saveCimg = () => { try { localStorage.setItem(CIMG_KEY, JSON.stringify(CIMG)); } catch { toast('그림이 커서 브라우저에 저장 못 함 — 새로고침하면 다시 넣어야 해요'); } };
async function loadCustomImgs() {
  IMG['layer:custom'] = CIMG.ill ? await loadImg(CIMG.ill, false) : null;
  for (const i of [0, 1, 2]) IMG['skillUp:c' + i] = CIMG['sk' + i] ? await loadImg(CIMG['sk' + i], false) : null;
}
function shrinkFile(file, maxH) {   // 업로드 그림을 적당한 크기 webp 로 (저장 용량)
  return new Promise(res => { const r = new FileReader(); r.onload = async () => { const im = await loadImg(r.result, false); if (!im) return res(null);
    const k = Math.min(1, maxH / im.height), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/webp', 0.92)); }; r.readAsDataURL(file); });
}
function customPanel() {
  const C = St.custom, box = $('#customPanel'); box.replaceChildren(); box.hidden = !C.on && !St.illEdit;
  if (St.illEdit) box.append(illEditor());
  if (!C.on) return;
  const txt = (ph, k) => h('input', { type: 'text', placeholder: ph, value: C[k] || '', onchange: e => { C[k] = e.target.value; changed(); } });
  const file = (k, maxH, after) => h('input', { type: 'file', accept: 'image/*', onchange: async e => { const f = e.target.files[0]; if (!f) return; CIMG[k] = await shrinkFile(f, maxH); saveCimg(); await loadCustomImgs(); after?.(); changed(); } });
  const rng = (o, k, min, max) => h('input', { type: 'range', min, max, value: o[k], oninput: e => { o[k] = +e.target.value; save(); redraw(); } });
  const clear = k => h('button', { class: 'btn', onclick: async () => { delete CIMG[k]; saveCimg(); await loadCustomImgs(); changed(); } }, '지우기');
  const num = (ph, k) => h('input', { type: 'number', placeholder: ph, value: C[k] ?? '', onchange: e => { C[k] = e.target.value; changed(); } });
  const pick = (opts, v, on) => sel([['', '그대로'], ...opts], v ?? '', x => { on(x); changed(); });
  const CAT = [[1, '빨강'], [2, '초록'], [3, '파랑'], [4, '회색']], GR = ['S', 'A', 'B', 'C'].map(g => [g, g]);
  box.append(h('h2', {}, '커스텀 — OC 세팅'), h('p', { class: 'hint' }, '비워 둔 칸은 지금 고른 인형 값 그대로. 작전능력 · 능력치 계산은 고른 인형 기준'),
    h('div', { class: 'oc-grid' },
      h('div', {}, h('h4', {}, '기본'), row('이름', txt(V.N.heroes[St.heroId] || '인형 이름', 'name')), row('영문', txt((D.HP.heroes[St.heroId]?.name_en || 'NAME').toUpperCase(), 'nameEn')),
        row('직군', pick(Object.entries(V.N.careers).filter(([k]) => +k <= 5), C.career, v => C.career = v)),
        row('태그', txt('예: 공격', 'tag'), txt('태그 2', 'tag2')), row('성급', pick([2, 3, 4, 5, 6, 7, 8, 9, 10].map(r => [r, r / 2 + '★']), C.stars, v => C.stars = v)),
        row('작전능력', num('계산값', 'power')), row('회사 로고', pick(Object.entries(COMPANY).filter(([k], i, a) => a.findIndex(x => x[1] === COMPANY[k]) === i).map(([k, v]) => [v, UI_LANG === 'ko' ? k : ({ '42lab': '42LAB', alternatives: 'Alternatives', cybermedia: 'Cyber Media', entropy: 'Entropy', purifier: 'Purifier', svarog: 'Svarog Heavy Industries', uas: 'Universal Anything Service', ultilife: 'UltiLife' })[v] || v]), C.company, v => C.company = v))),
      h('div', {}, h('h4', {}, '성장 등급'), ...LABELS.growth.map((t, i) => row(t, pick(GR, C.growth[i], v => C.growth[i] = v))),
        h('h4', { style: 'margin-top:10px' }, '커미션'), row('커미션주', txt('그림 작가 · 의뢰주 (스킬 칸 아래 「© 이름」)', 'credit'))),
      h('div', {}, h('h4', {}, '일러스트'), row('그림', file('ill', 2400, () => Object.assign(C.ill, { x: 993, y: 581, zoom: 100 })), CIMG.ill ? clear('ill') : null),
        row('가로', rng(C.ill, 'x', -400, 2300)), row('세로', rng(C.ill, 'y', -400, 1500)), row('크기 %', rng(C.ill, 'zoom', 10, 400)),
        h('p', { class: 'hint' }, '화면에서 끌어서 옮기기 · 휠로 크기')),
      h('div', {}, h('h4', {}, '스킬'), ...[0, 1, 2].map(i => { const o = C.sk[i]; return h('div', { class: 'oc-sk' },
        row(['패시브', '자동', '궁극기'][i], h('input', { type: 'text', placeholder: '스킬 이름', value: o.name || '', onchange: e => { o.name = e.target.value; changed(); } }), pick(CAT, o.cat, v => o.cat = v)),
        row('그림', file('sk' + i, 256), CIMG['sk' + i] ? [rng(o, 'zoom', 50, 200), clear('sk' + i)] : null)); }))),
    h('div', {}, h('button', { class: 'btn primary', onclick: saveScreen }, '이 화면 PNG 저장'), ' ',
      h('button', { class: 'btn', onclick: () => { Object.assign(C, DEF().custom, { on: true }); CIMG = {}; saveCimg(); loadCustomImgs().then(changed); } }, '커스텀 전부 초기화')));
}
function download(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
function saveScreen() {   // 인형 화면 1920×1080 ×2
  const out = document.createElement('canvas'); out.width = 3840; out.height = 2160;
  const o = out.getContext('2d'); o.scale(2, 2); o.imageSmoothingQuality = 'high';
  window.renderChara(o, L, buildS(shown(), evaluate(shown())), IMG);
  try { out.toBlob(b => { download(URL.createObjectURL(b), `${St.custom.on && St.custom.nameEn || D.HP.heroes[St.heroId]?.name_en || 'doll'}.png`); }, 'image/png'); }
  catch (e) { toast('저장 실패 — 공식 그림 서버가 막아서예요. 커스텀으로 일러스트 · 스킬 그림을 직접 넣으면 저장돼요'); }
}
// 이미지로 저장: 알고리즘 배치 + 옵션 (왼쪽) · 육성 단계 + 작전능력 + 능력치 2줄 (오른쪽)
async function saveSheet() {
  const s = shown(), ev = evaluate(s), key = classKey(St.heroId), cl = clsOf(key), t = ev.tab, b = t.base || {};
  const name = (St.custom.on && St.custom.name) || V.N.heroes[St.heroId] || '', en = ((St.custom.on && St.custom.nameEn) || D.HP.heroes[St.heroId]?.name_en || '').toUpperCase();
  const L = loadout(key), optLine = z => { const o = L[z].opt; return h('div', { class: 'mini-line' }, h('b', {}, V.CX.areas[z + 1]), h('span', {}, attrIcon(o.main), V.N.attributes[o.main] || '-', ' ', GRADE[o.g] || ''),
    ...[o.s1, o.s2].filter(Boolean).map(a => h('span', {}, attrIcon(D.AL.affix[a].attr), V.N.attributes[D.AL.affix[a].attr]))); };
  const condL = [['성급', `${s.rank / 2}★`], ['레벨', `Lv${s.level}`], ['재능돌파', s.potential], ['친밀도', s.friendship > 15 ? `${s.friendship} (서약)` : s.friendship],
    hasArma() ? ['무장각인', `${V.N.arma?.[St.heroId] || ''} ${s.armaLevel}`] : null].filter(Boolean);
  const condR = [['패시브 스킬', `Lv${s.skills[0]}`], ['자동 스킬', `Lv${s.skills[1]}`], ['궁극기', s.rank >= 6 ? `Lv${s.skills[2]}` : '미해금'],
    ['전자대항', ({ none: '없음', max: 'MAX', mine: '내 계정' })[St.ew.preset]], ['알고리즘 효율', `${(effK() / 1000).toFixed(1)}X`]];
  const dl = list => h('dl', {}, list.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))]));
  const tbl = h('table', {}, h('tr', {}, h('th', {}, '능력치'), h('th', {}, '기본'), h('th', {}, '추가'), h('th', {}, '최종')),
    STAT_ROWS.map(id => { const add = t[id] - (b[id] || 0); return h('tr', {}, h('td', {}, attrIcon(id), V.N.attributes[id] || id), h('td', { class: 'num' }, fmtStat(id, b[id] || 0)), h('td', { class: 'plus' }, add ? '+' + fmtStat(id, add) : ''), h('td', { class: 'num' }, fmtStat(id, t[id]))); }));
  const sheet = h('div', { class: 'sheet' },
    h('div', { class: 'sh-left' }, h('div', { class: 'sh-title' }, IMG['career' + cl.career] ? h('img', { src: IMG['career' + cl.career].src, alt: '' }) : null, h('b', {}, name), h('span', {}, en), h('small', {}, V.N.careers[cl.career])),
      algoBoard(key, s, false, null, false), [0, 1, 2].map(optLine), algoSummary(placed(key, s)),
      h('div', { class: 'sh-credit' }, '© Sunborn Network Technology Co., Ltd. / MICA Team · 제작 @Sueyoiwife' + (St.custom.on && St.custom.credit ? ' · 그림 © ' + St.custom.credit : ''))),
    h('div', { class: 'sh-right' }, h('div', { class: 'sh-head' }, h('small', {}, '작전능력'), h('b', {}, fmt(ev.power.total))),
      h('div', { class: 'sh-stats' }, tbl),
      h('div', { class: 'sh-cond' }, h('b', {}, '육성 단계'), h('div', { class: 'cond2' }, dl(condL), dl(condR)))));
  const host = h('div', { class: 'sheet-host' }, sheet); document.body.append(host);
  try {
    await Promise.all([...sheet.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    const opt = { pixelRatio: 2, backgroundColor: getComputedStyle(document.body).backgroundColor };
    const url = await window.htmlToImage.toPng(sheet, opt).catch(() => window.htmlToImage.toPng(sheet, { ...opt, skipFonts: true }));
    download(url, `${en || 'doll'}_build.png`);
  } catch (e) { toast('이미지 저장 실패: ' + (e.message || e)); }
  finally { host.remove(); }
}
// 화면 위 버튼 · 커스텀 일러스트 끌기 / 휠
$('#btnCustom').onclick = () => { St.custom.on = !St.custom.on; changed(); };
$('#btnSheet').onclick = saveSheet;
$('#btnIll').onclick = () => { St.illEdit = !St.illEdit; changed(); };
{
  let drag = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 1920 / r.width, (e.clientY - r.top) * 1080 / r.height]; };
  const target = () => St.custom.on && IMG['layer:custom'] ? St.custom.ill : St.illEdit && curIll() ? editPos() : null;
  cv.addEventListener('pointerdown', e => { const T = target(); if (!T) return; const [x, y] = pos(e); drag = { T, x, y, ox: T.x, oy: T.y }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = pos(e); drag.T.x = Math.round(drag.ox + x - drag.x); drag.T.y = Math.round(drag.oy + y - drag.y); redraw(); });
  cv.addEventListener('pointerup', () => { if (drag) { drag = null; save(); customPanel(); } });
  cv.addEventListener('wheel', e => { const T = target(); if (!T) return; e.preventDefault(); T.zoom = clamp(Math.round(T.zoom * (e.deltaY < 0 ? 1.03 : 1 / 1.03) * 10) / 10, 10, 400); save(); redraw(); customPanel(); }, { passive: false });
}

// ───────── 빌드 코드 · 주소 (?hero=1045&tab=power&b=코드) ─────────
const TABS = ['codex', 'growth', 'power', 'max', 'build'];
async function makeCode() {
  const c = St.cur;
  return encodeBuild({ v: 1, h: St.heroId, s: [c.rank, c.level, c.potential, ...c.skills, c.friendship, c.armaLevel], e: St.algo.efficiency,
    w: ({ none: 'n', max: 'x', mine: 'm' })[St.ew.preset], z: packLoadout(loadout(classKey(St.heroId))) });
}
const codeLink = code => `${location.origin}${location.pathname}?b=${code}`;
async function applyCode(code, quiet) {
  const o = await decodeBuild(code);
  if (!D.HP.heroes[o.h]) throw new Error(`이 데이터(${St.region.toUpperCase()})에 없는 인형 ${o.h}`);
  St.heroId = String(o.h); St.ill.idx = 0;
  if (o.s) { const [rank, level, potential, a, b, u, friendship, armaLevel] = o.s; St.cur = { ...St.cur, rank, level, potential, skills: [a, b, u], friendship, armaLevel }; }
  if (o.e) St.algo.efficiency = o.e; if (o.w) St.ew.preset = ({ n: 'none', x: 'max', m: 'mine' })[o.w] || St.ew.preset;
  const key = classKey(St.heroId); if (o.z) St.algo.cls[key] = unpackLoadout(o.z);
  if (!quiet) toast(`${V.N.heroes[St.heroId] || St.heroId} 빌드를 불러왔어요 — ${clsOf(key).name} 배치를 바꿨어요`);
}
async function readUrl() {
  const q = new URLSearchParams(location.search); if (![...q.keys()].length) return;
  try {
    if (q.get('b')) await applyCode(q.get('b'));
    if (q.get('hero') && D.HP.heroes[q.get('hero')]) St.heroId = q.get('hero');
    if (TABS.includes(q.get('tab'))) St.tab = q.get('tab');
    else if (q.get('b')) St.tab = 'power';   // 빌드 링크는 작전 능력 화면으로
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === St.tab));
  } catch (e) { toast('주소의 빌드 코드를 못 읽었어요: ' + e.message); }
  history.replaceState(null, '', location.pathname);   // 한 번 적용하면 주소는 깨끗하게 (이후는 브라우저 저장)
}
function codeDialog() {
  document.querySelector('.modal')?.remove();
  const out = h('textarea', { readonly: true, rows: 3, placeholder: '만드는 중…' }), inp = h('textarea', { rows: 3, placeholder: '빌드 코드 또는 링크를 붙여 넣기' });
  const copy = (t, msg) => navigator.clipboard?.writeText(t).then(() => toast(msg), () => { out.select(); toast('복사 실패 — 직접 복사해 주세요'); });
  const m = h('div', { class: 'modal', onclick: e => { if (e.target === m) m.remove(); } }, h('div', { class: 'modal-box' },
    h('h2', {}, '빌드 코드'), h('p', { class: 'hint' }, `${V.N.heroes[St.heroId] || ''} · 현재 육성 상태 · ${clsOf(classKey(St.heroId)).name} 알고리즘 배치 · 효율 · 전자대항 설정`),
    out, h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => copy(out.value, '코드를 복사했어요') }, '코드 복사'),
      h('button', { class: 'btn', onclick: () => copy(codeLink(out.value), '링크를 복사했어요 — 열면 이 빌드로 시작') }, '링크 복사')),
    h('h2', {}, '불러오기'), inp, h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: async () => {
      try { if (!confirm(TR('이 코드의 인형 · 육성 상태 · 직군 알고리즘 배치로 바꿀까요?'))) return; await applyCode(inp.value); m.remove(); changed(); } catch (e) { toast('못 읽었어요: ' + e.message); } } }, '불러오기'),
      h('button', { class: 'btn', onclick: () => m.remove() }, '닫기'))));
  document.body.append(m); makeCode().then(c => { out.value = c; });
}
$('#btnCode').onclick = codeDialog;

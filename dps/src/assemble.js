// 육성 입력 → 최종 능력치 (게임 HeroData:__UpdateBaseArriDic / GetAttr / AttributeBonus:AtrBonusAdd 재현)
// 1) 기초: 성장×레벨계수//1e6 + 별 extra(1xx) + 별 base(1xx) + 재능돌파 atr(1xx) (+1xx 보너스)
// 2) 비율: × (1000 + Σ2xx)//1000  — 대상이 %형(num_type 2)이면 더하기
// 3) 추가: + 고정값(id 1~33) — 별/돌파 extra, 친밀도, 전자대항 고정값 등
// 무장각인 돌파 단계 → 스킬 교체표
export function armaReplace(arma, heroId, armaLevel, armaStep) {
  const aw = arma && arma.heroes[heroId]; if (!aw || !armaLevel) return {};
  const step = armaStep ?? aw.steps.findIndex(s => armaLevel <= s.maxLv) + 1;
  return (aw.steps[step - 1] || {}).replace || {};
}

export function assemble(G, ATTR, EW, input) {
  const { heroId, rank = 10, level, potential, friendship = 0, ewLevels = {}, bonus = {}, arma = null, armaLevel = 0 } = input;
  const h = G.heroes[heroId];
  const star = h.stars[rank - 1], pot = h.potential[potential] || { atr: {}, extra: {} };
  const lg = G.levelGrowth[level - 1];
  const g = (o, k) => (o && o[k]) || 0;

  // 보너스 합치기 (id → 값): 친밀도 · 전자대항 · 외부(알고리즘 등)
  const B = {};
  const add = (k, v) => { B[k] = (B[k] || 0) + v; };
  for (const node of h.friendship) {
    let cur = null;
    for (const s of node) if (friendship >= s.fl && level >= s.hl) cur = s;
    if (cur) for (const [k, v] of Object.entries(cur.attr)) add(k, v);
  }
  for (const b of EW.buildings) {
    const lv = ewLevels[b.id]; if (!lv) continue;
    for (const e of b.effects) {
      const hit = e.logic === 15 || (e.logic === 6 && e.target === h.career) || (e.logic === 5 && e.target === h.camp);
      if (hit) add(e.attr, e.values[Math.min(lv, e.values.length) - 1]);
    }
  }
  for (const [k, v] of Object.entries(bonus)) add(k, v);
  // 무장각인: 레벨별 누적 고정값 (3단계에서 더함)
  const aw = arma && arma.heroes[heroId];
  if (aw && armaLevel > 0) for (const [k, v] of Object.entries(aw.levels[armaLevel] || {})) add(k, v);

  const tab = {}, base = {};
  for (let id = 1; id < ATTR.maxPropertyId; id++) {
    const b1 = id + 100, b2 = id + 200;
    let v = Math.floor(g(star.growth, b1) * lg / 1e6) + g(star.extra, b1) + g(star.base, b1) + g(pot.atr, b1) + g(B, b1);
    base[id] = v;   // 게임 상세 능력치의 「기본」 값 (= 1단계 결과, 에니악 화면 8개 항목 일치)
    const r = g(star.extra, b2) + g(pot.extra, b2) + g(B, b2);
    if (ATTR.numType[id] === 2) v += r; else if (r) v = Math.floor(v * (1000 + r) / 1000);
    v += g(star.extra, id) + g(pot.extra, id) + g(B, id);
    tab[id] = v;
  }
  tab[16] = h.range;
  Object.defineProperty(tab, 'base', { value: base, enumerable: false });
  return tab;
}

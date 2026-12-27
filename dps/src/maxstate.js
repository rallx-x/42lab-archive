// 최대 성능 기준 상태 — 모든 육성 MAX (알고리즘은 선택)
// 5★(rank 10) · Lv70 · 재능돌파 6 · 스킬 10 · 친밀도 20(서약) · 무장각인 30(있으면) · 전자대항 해당 직군 전부 MAX
export function ewMax(EW, career) {
  const lv = {};
  for (const b of EW.buildings) if (b.effects.some(e => e.logic === 15 || (e.logic === 6 && e.target === career))) lv[b.id] = b.effects[0].values.length;
  return lv;
}
export function maxState(G, EW, AR, heroId, { bonus = {} } = {}) {
  const h = G.heroes[heroId], hasArma = !!(AR && AR.heroes[heroId]);
  return {
    input: { heroId, rank: 10, level: 70, potential: h.potential.length - 1, friendship: 20, ewLevels: ewMax(EW, h.career), arma: AR, armaLevel: hasArma ? 30 : 0, bonus },
    power: { rank: 10, levels: {} },   // 스킬은 maxLv (패시브·자동 10, 궁극기 5)
    armaLevel: hasArma ? 30 : 0,
  };
}

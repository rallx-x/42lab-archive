// 능력치 상승도 — 레벨 단계별 · 재능돌파 단계별 (육성 계산기 표용)
import { assemble } from './assemble.js';
import { attrPower } from './power.js';
export const STAT_IDS = { 2: '최대체력', 3: '공격력', 26: '연산력', 4: '물리방어', 27: '연산방어', 12: '물리관통', 28: '연산관통', 15: '전투 후 회복' };
const pick = t => Object.fromEntries(Object.keys(STAT_IDS).map(k => [k, t[k]]));
const potFor = lv => Math.max(0, Math.ceil(lv / 10) - 1);   // 그 레벨에 필요한 최소 재능돌파

// 레벨 from → to: 각 레벨의 능력치와 직전 대비 증가 (재능돌파는 레벨에 맞춰 자동, base 입력의 나머지는 유지)
export function levelProgression(G, A, EW, base, from, to) {
  const rows = []; let prev = null;
  for (let lv = from; lv <= to; lv++) {
    const t = assemble(G, A, EW, { ...base, level: lv, potential: Math.max(base.potential ?? 0, potFor(lv)) });
    const s = pick(t), ap = attrPower(t);
    rows.push({ level: lv, stats: s, attrPower: ap, delta: prev ? Object.fromEntries(Object.keys(s).map(k => [k, s[k] - prev.stats[k]])) : null, deltaPower: prev ? ap - prev.attrPower : null });
    prev = rows[rows.length - 1];
  }
  return rows;
}
// 재능돌파 단계표: 단계별 추가 능력치(원본) + 같은 레벨에서 단계만 바꿨을 때 최종 능력치 (게임의 재능돌파 화면과 같은 방식)
export function potentialTable(G, A, EW, base) {
  const h = G.heroes[base.heroId], rows = []; let prev = null;
  for (let k = 0; k < h.potential.length; k++) {
    const p = h.potential[k];
    const raw = {}; for (const [id, v] of Object.entries(p.atr)) raw[+id - 100] = v; for (const [id, v] of Object.entries(p.extra)) raw[id] = (raw[id] || 0) + v;
    const t = assemble(G, A, EW, { ...base, potential: k }), s = pick(t);
    rows.push({ stage: k, cap: p.cap, raw, stats: s, delta: prev ? Object.fromEntries(Object.keys(s).map(i => [i, s[i] - prev.stats[i]])) : null, attrPower: attrPower(t) });
    prev = rows[rows.length - 1];
  }
  return rows;
}

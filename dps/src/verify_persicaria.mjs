// node src/verify_persicaria.mjs — 실측(samples/persicaria_2026-11-22.md)과 대조
import { readFileSync } from 'node:fs';
import { assemble } from './assemble.js';
import { fightingPower } from './power.js';
const J = p => JSON.parse(readFileSync(new URL(`../data/${process.env.REGION || 'kr'}/` + p, import.meta.url)));
const G = J('hero_growth.json'), A = J('attribute.json'), EW = J('ew_buildings.json'), P = J('hero_power.json').heroes;
const ewLevels = { 3033: 5, 3042: 5, 3073: 5, 3082: 5, 3093: 5, 3133: 10, 3142: 10, 3153: 10, 3162: 9, 3193: 5, 3225: 28 };
const shown = [ // 재능돌파 화면 [체력, 공격, 연산, 물방, 연방, 물관, 연관, 회복]
  [16788, 542, 886, 402, 392, 157, 157, 482], [16943, 550, 901, 410, 398, 161, 161, 550],
  [17207, 563, 921, 421, 409, 165, 165, 646], [17658, 581, 950, 437, 425, 172, 172, 791],
  [18369, 608, 992, 459, 446, 181, 181, 994], [19500, 645, 1052, 489, 475, 196, 196, 1286],
  [20128, 671, 1090, 511, 496, 206, 206, 1481]];
const ids = [2, 3, 26, 4, 27, 12, 28, 15];
for (let s = 0; s < shown.length; s++) {
  const t = assemble(G, A, EW, { heroId: '1001', rank: 10, level: 60, potential: s, friendship: 15, ewLevels });
  const got = ids.map(i => t[i]);
  console.log('돌파', s, got.join(' '), got.every((v, i) => v === shown[s][i]) ? 'OK' : '≠ ' + shown[s].join(' '));
}
const t = assemble(G, A, EW, { heroId: '1001', rank: 10, level: 60, potential: 5, friendship: 15, ewLevels });
console.log('숨은 능력치', { 공속: t[5], 치명: t[9], 치피: t[10], 회피: t[7], 충전: t[23], 치료: t[21], 효과저항: t[14] });
console.log('작전능력', fightingPower({ tab: t, hero: P['1001'] }), '실측 8206');

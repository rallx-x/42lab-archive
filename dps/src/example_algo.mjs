// node src/example_algo.mjs — 페르시카 실측 상태 + 알고리즘 예시
import { readFileSync } from 'node:fs';
import { assemble } from './assemble.js';
import { algorithmBonus } from './algorithm.js';
import { fightingPower } from './power.js';
const J = p => JSON.parse(readFileSync(new URL(`../data/${process.env.REGION || 'kr'}/` + p, import.meta.url)));
const G = J('hero_growth.json'), A = J('attribute.json'), EW = J('ew_buildings.json'), P = J('hero_power.json').heroes, D = J('algorithm.json');
const ewLevels = { 3033: 5, 3042: 5, 3073: 5, 3082: 5, 3093: 5, 3133: 10, 3142: 10, 3153: 10, 3162: 9, 3193: 5, 3225: 28 };
const base = { heroId: '1001', rank: 10, level: 60, potential: 5, friendship: 15, ewLevels };
const run = (name, algo) => {
  const bonus = algo ? algorithmBonus(D, algo) : {};
  const t = assemble(G, A, EW, { ...base, bonus });
  console.log(name.padEnd(34), fightingPower({ tab: t, hero: P['1001'] }).total, algo ? JSON.stringify(bonus) : '');
};
run('알고리즘 없음 (실측 8206)', null);
run('주황 2칸 연산력+54 1개, 효율 1.0', { efficiency: 1, items: [{ main: 69 }] });
run('주황 2칸 연산력+54 1개, 효율 2.0', { efficiency: 11, items: [{ main: 69 }] });
run('주황 2칸 연산력%+12% 1개, 효율 2.0', { efficiency: 11, items: [{ main: 71 }] });

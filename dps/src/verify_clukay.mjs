// node src/verify_clukay.mjs — 실측 3 (클루카이, 무장각인 30, 서약)
import { readFileSync } from 'node:fs';
import { assemble, armaReplace } from './assemble.js';
import { fightingPower } from './power.js';
const J = p => JSON.parse(readFileSync(new URL(`../data/${process.env.REGION || 'kr'}/` + p, import.meta.url)));
const G = J('hero_growth.json'), A = J('attribute.json'), EW = J('ew_buildings.json'), P = J('hero_power.json').heroes, AR = J('arma.json');
const ewLevels = { 3012: 5, 3021: 5, 3031: 5, 3052: 5, 3081: 5, 3112: 10, 3122: 10, 3131: 10, 3171: 10, 3181: 5, 3222: 30 };
const inp = { heroId: '1058', rank: 10, level: 70, potential: 6, friendship: 20, ewLevels, arma: AR, armaLevel: 30 };
const t = assemble(G, A, EW, inp);
const r = fightingPower({ tab: t, hero: P['1058'], replace: armaReplace(AR, '1058', 30) });
console.log(r, '실측 10360', r.total === 10360 ? 'OK' : 'X');
console.log({ 체력: t[2], 공격: t[3], 연산: t[26], 물방: t[4], 연방: t[27], 물관: t[12], 연관: t[28], 치명: t[9], 치피: t[10], 회복: t[15] });

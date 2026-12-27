// node src/example_growth.mjs — 육성 비용 예시 (페르시카 2★ Lv1 → 5★ Lv70 MAX)
import { readFileSync } from 'node:fs';
import * as G from './growth.js';
const J = p => JSON.parse(readFileSync(new URL(`../data/${process.env.REGION || 'kr'}/` + p, import.meta.url)));
const GC = J('growth_cost.json'), N = J('names_ko.json').items;
const name = k => N[k] || ({ XP: 'XP', 친밀도: '친밀도 포인트' })[k] || `아이템 ${k}`;
const show = (t, o) => console.log(t.padEnd(14), Object.entries(o).map(([k, v]) => `${name(k)} ${v.toLocaleString()}`).join(' · '));
const id = '1001';
const lv = G.levelSteps(GC, 1, 70), pot = G.potentialSteps(GC, id, 0, 6), star = G.starSteps(GC, id, 4, 10);
const sk = [1, 2].map(s => G.skillSteps(GC, id, s, 1, 10)), fr = G.friendshipSteps(GC, id, 1, 20);
show('레벨 1→70', G.total([lv])); show('재능돌파 0→6', G.total([pot])); show('성급 2★→5★', G.total([star]));
show('스킬 2종 1→10', G.total(sk)); show('친밀도 1→20', G.total([fr]));
show('합계', G.total([lv, pot, star, ...sk, fr]));
console.log('레벨 상세 (앞 3 · 뒤 3):', lv.slice(0, 3).concat(lv.slice(-3)).map(r => `${r.from}→${r.to} ${r.xp}`).join(', '));
console.log('선물 환산: 친밀도 1→15 =', G.total([G.friendshipSteps(GC, id, 1, 15)]).친밀도, 'pt → 고급 선물(100pt)', G.giftsFor(GC, G.total([G.friendshipSteps(GC, id, 1, 15)]).친밀도, '3102'), '개');
for (const n of [100, 980, 2000]) console.log(`석영 ${n} 최저가:`, JSON.stringify(G.cheapestRecharge(GC, n, 'KRW')), '/ 첫충전 2배:', JSON.stringify(G.cheapestRecharge(GC, n, 'KRW', true)));

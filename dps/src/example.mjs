// node src/example.mjs — 42lab stats.json 의 5★ Lv70 기본 능력치로 시험 계산 (알고리즘·친밀도·각인 없음)
import { readFileSync } from 'node:fs';
import { fightingPower } from './power.js';
const heroes = JSON.parse(readFileSync(new URL(`../data/${process.env.REGION || 'kr'}/hero_power.json`, import.meta.url))).heroes;
const statsPath = process.argv[2];
if (!statsPath) { console.log('사용법: node src/example.mjs <42lab-archive/data/ko/stats.json> [heroId]'); process.exit(0); }
const stats = JSON.parse(readFileSync(statsPath)).heroes;
const pct = v => typeof v === 'string' ? Math.round(parseFloat(v) * 10) : v;   // "2.5%" → 25
for (const id of process.argv[3] ? [process.argv[3]] : Object.keys(stats).slice(0, 8)) {
  const col = stats[id].cols.find(c => c.lv === 70); if (!col || !heroes[id]) continue;
  const tab = Object.fromEntries(Object.entries(col.v).map(([k, v]) => [k, pct(v)]));
  tab[16] = heroes[id].range;
  const r = fightingPower({ tab, hero: heroes[id] });
  console.log(id, heroes[id].name_en.padEnd(12), r);
}

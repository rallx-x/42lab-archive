// 뉴럴 클라우드 작전능력 계산 (게임 클라이언트 HeroData:GetFightingPower 재현)
// 작전능력 = floor(능력치 몫 + Σ스킬 몫) + talent 고정값
// 능력치 값(tab)은 게임 내부 단위: % 능력치는 ×1000 (치명률 2.5% → 25) — 검증 필요

const idiv = (a, b) => Math.floor(a / b);   // Lua //

// attr_combat 101 (eFormulaType.Hero)
const W = { 2:1, 3:25, 4:11, 5:33, 6:0, 7:35, 9:17, 10:8, 11:0, 12:11, 13:0, 14:27, 15:1, 16:0,
            26:25, 17:11, 18:11, 19:40, 20:40, 21:27, 22:27, 23:22, 24:27, 25:49, 27:11, 28:11 };

export function attrPower(tab) {
  const v = id => tab[id] || 0;
  let sum = -3000;
  for (const id in W) sum += v(id) * W[id];
  return idiv(idiv(sum * 5, 100) * (95 + v(16) * 5), 100) - 430;
}

// battle_skill.skill_comat — function(power, lv, para1)
const cache = new Map();
function comatFn(expr) {
  if (!cache.has(expr)) cache.set(expr, new Function('power', 'lv', 'para1', `return (${expr});`));
  return cache.get(expr);
}

export function skillPower(hero, levels, heroPower, rank = 10, replace = {}) {
  // hero: hero_power.json heroes[id] · levels: {skillId: lv} · replace: 무장각인 돌파 스킬 교체 {원래id: 새id}
  let total = 0;
  for (const s of hero.skills) {
    const nid = replace[s.id];
    const comat = nid ? (hero.armaSkills || {})[nid] : s.comat;
    if (!comat || rank < (s.openStar || 1)) continue;   // 미해금(open_star = rank) · 식 없음 제외
    const lv = levels[s.id] ?? s.maxLv;
    total += Math.floor(comatFn(comat)(heroPower, lv, 1));
  }
  return total;
}

export function fightingPower({ tab, hero, levels = {}, rank = 10, talentFixed = 0, replace = {} }) {
  const hp = attrPower(tab);
  const sp = skillPower(hero, levels, hp, rank, replace);
  return { attrPower: hp, skillPower: sp, total: Math.floor(hp + sp) + talentFixed };
}

// 육성 계산기 엔진 — 현재 → 목표 상태의 재화 소모 (단계별 내역 포함)
// GC = growth_cost.json · heroId 없으면 공통 비용만 (레벨 XP · 성급 코인 · 스킬 · 친밀도)
const addTo = (acc, cost, n = 1) => { for (const [k, v] of Object.entries(cost || {})) acc[k] = (acc[k] || 0) + v * n; return acc; };

// 레벨: levelExp[lv-1] = lv → lv+1
export function levelSteps(GC, from, to) {
  const rows = []; let sum = 0;
  for (let lv = from; lv < to; lv++) { const xp = GC.levelExp[lv - 1]; sum += xp; rows.push({ from: lv, to: lv + 1, xp, total: sum }); }
  return rows;
}
// 재능돌파: potentialCost[k] = k → k+1 (인형별 전용 위젯 · 직군별)
export function potentialSteps(GC, heroId, from, to) {
  const h = GC.heroes[heroId]; if (!h) return [];
  const rows = []; for (let k = from; k < to; k++) rows.push({ from: k, to: k + 1, capFrom: (k + 1) * 10, capTo: (k + 2) * 10, cost: h.potentialCost[k] || {} });
  return rows;
}
// 성급: rank r → r+1 = ranks[r-1] (조각은 인형 전용 조각 id)
export function starSteps(GC, heroId, fromRank, toRank) {
  const h = heroId && GC.heroes[heroId]; const rows = [];
  for (let r = fromRank; r < toRank; r++) {
    const x = GC.ranks[r - 1], cost = { ...x.cost };
    if (x.frag) cost[h ? h.frag : 'frag'] = x.frag;
    rows.push({ from: r / 2, to: (r + 1) / 2, cost, ultMaxAfter: GC.ranks[r].ultMax });
  }
  return rows;
}
// 스킬: skillCost[consume_id][lv-1] = lv → lv+1 (heroLv = 필요 인형 레벨). 인형 없으면 consume_id 1
export function skillSteps(GC, heroId, slot, from, to) {
  const cid = heroId ? GC.heroes[heroId].skillCost[slot] : 1;
  const tbl = GC.skillCost[cid] || GC.skillCost[1]; const rows = [];
  for (let lv = from; lv < to; lv++) rows.push({ from: lv, to: lv + 1, heroLv: tbl[lv - 1].heroLv, cost: tbl[lv - 1].cost });
  return rows;
}
// 무장각인: armaLevelCost[lv] = lv → lv+1, 레벨 10/20 도달 후 다음 돌파 필요, armaStepCost[s-1] = s단계 돌파
export function armaSteps(GC, heroId, from, to) {
  const h = GC.heroes[heroId]; if (!h || !h.armaLevelCost) return [];
  const rows = [];
  for (let lv = from; lv < to; lv++) {
    if (lv % 10 === 0) rows.push({ kind: 'step', step: lv / 10 + 1, cost: h.armaStepCost[lv / 10] || {} });   // 0→1단계 돌파(해금) 포함
    rows.push({ kind: 'level', from: lv, to: lv + 1, cost: h.armaLevelCost[lv] || {} });
  }
  return rows;
}
// 친밀도: friendship[lv-1] = lv → lv+1 포인트. 15→16 은 서약 필요
export function friendshipSteps(GC, heroId, from, to) {
  const rows = []; let sum = 0; const h = heroId && GC.heroes[heroId];
  for (let lv = from; lv < to; lv++) {
    if (lv === 15 && h) rows.push({ kind: 'oath', cost: Object.assign({}, ...h.oathCost.slice(0, 1)) });
    const pt = GC.friendship[lv - 1]; sum += pt; rows.push({ kind: 'level', from: lv, to: lv + 1, point: pt, total: sum });
  }
  return rows;
}
// 선물 환산: 포인트 → 선물 개수 (좋아하는 선물이면 like 값)
export function giftsFor(GC, points, giftId, liked = false) {
  const g = GC.gifts[giftId]; const per = liked ? g.like : g.base; return Math.ceil(points / per);
}
// 석영 → 현실 결제 (가장 싼 조합). currency: KRW | CNY | USD | JPY | TWD
// firstDouble=true 면 상품마다 "첫 구매 1회"만 2배 보상, 그 뒤는 일반 보상
export function cheapestRecharge(GC, crystals, currency = 'KRW', firstDouble = false, crystalIds = ['1000', '1001']) {
  const gain = r => crystalIds.reduce((s, id) => s + (r[id] || 0), 0);
  const packs = GC.recharge.map(p => ({ product: p.product, price: p[currency], normal: gain(p.reward), first: gain(p.firstDouble) })).filter(p => p.normal > 0);
  const max = crystals + Math.max(...packs.map(p => Math.max(p.normal, p.first)));
  // 1) 일반 보상 무한 배낭: unb[c] = c 이상을 얻는 최소 비용
  const unb = new Array(max + 1).fill(Infinity), up = new Array(max + 1).fill(-1); unb[0] = 0;
  for (let c = 1; c <= max; c++) for (let i = 0; i < packs.length; i++) { const v = unb[Math.max(0, c - packs[i].normal)] + packs[i].price; if (v < unb[c]) { unb[c] = v; up[c] = i; } }
  // 2) 첫 구매 2배는 상품별 0/1 선택
  let best = { price: unb[crystals], firsts: [] };
  if (firstDouble) {
    const n = packs.length;
    for (let mask = 1; mask < (1 << n); mask++) {
      let price = 0, got = 0; const firsts = [];
      for (let i = 0; i < n; i++) if (mask & (1 << i)) { price += packs[i].price; got += packs[i].first; firsts.push(i); }
      const rest = Math.max(0, crystals - got), total = price + unb[rest];
      if (total < best.price) best = { price: total, firsts, rest };
    }
  }
  const buy = {}; for (const i of best.firsts) buy[packs[i].product + '(첫 2배)'] = 1;
  let c = best.rest ?? crystals; while (c > 0 && up[c] >= 0) { const p = packs[up[c]]; buy[p.product] = (buy[p.product] || 0) + 1; c = Math.max(0, c - p.normal); }
  return { price: best.price, currency, buy };
}
// 합계
export function total(rowsList) { const acc = {}; for (const rows of rowsList) for (const r of rows) { if (r.cost) addTo(acc, r.cost); if (r.xp) addTo(acc, { XP: r.xp }); if (r.point) addTo(acc, { 친밀도: r.point }); } return acc; }

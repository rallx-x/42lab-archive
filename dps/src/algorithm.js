// 알고리즘 → 능력치 보너스 (AllAthData:GetHeroAthAttr 재현)
// 결과는 assemble()의 bonus 로 넘김: 고정형(id 1~33)은 3단계에서 더하기, %형(2xx)은 2단계 비율에 합산
//   items: [{ main: poolId | [attr, num], subs: [{ affix: id, quality: 1|3|4|5, level: 1~6 }], suit: 세트id, piece: 0|1|2 }]
//   efficiency: 1~11 (1.0~2.0)
export function algorithmBonus(D, { items = [], efficiency = 1 }) {
  const B = {}, add = (k, v) => { B[k] = (B[k] || 0) + v; };
  const eff = D.efficiency[efficiency - 1];
  const suitPieces = {};
  for (const it of items) {
    const main = Array.isArray(it.main) ? [it.main] : (D.mainPool[it.main] || []);
    for (const [attr, num] of main) add(attr, Math.floor(num * eff / 1000));
    for (const s of it.subs || []) {
      const a = D.affix[s.affix]; if (!a) continue;
      const base = a.nums[a.quality[s.quality] - 1];
      add(a.attr, Math.floor(D.affixPromote[(s.level || 1) - 1] * base / 1000));
    }
    if (it.suit) (suitPieces[it.suit] ??= new Set()).add(it.piece ?? suitPieces[it.suit]?.size ?? 0);
  }
  for (const [sid, set] of Object.entries(suitPieces)) {
    let best = null;
    for (const st of D.suits[sid] || []) if (st.num <= set.size) best = st;
    if (best) for (const [k, v] of Object.entries(best.attr)) add(k, v);
  }
  return B;
}

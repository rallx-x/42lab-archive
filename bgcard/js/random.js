/* =========================================
   균형 랜덤 — 채운 카드표 123장(실물)에서 뽑은 빈도
   ========================================= */
const STATS = {"giveType":{"1":81,"all":13,"0":18,"2":11},"reqShape":{"1":{"3pair":27,"3diff":38,"4diff":6,"4pair":1,"3triple":9},"all":{"4diff":6,"3pair":3,"3diff":3,"3triple":1},"0":{"3triple":7,"4diff":11},"2":{"4diff":2,"3pair":6,"3diff":1,"3triple":2}},"layout":{"F":49,"R":17,"L":16,"LR":41},"force":{"7":10,"4":1,"8":14,"1":4,"11":4,"3":6,"5":2,"9":1,"6":7},"comboL":{"1":9,"5":4,"2":3,"3":11,"10":5,"11":4,"7":7,"6":12,"9":2},"comboR":{"2":12,"5":9,"10":12,"4":15,"9":8,"1":1,"6":1},"reqClass":{"s":76,"a":78,"d":83,"sp":83,"m":75},"giveClass":{"m":18,"sp":20,"a":21,"s":29,"d":15},"giveInReqRate":0.049};

const CLS5 = ["d", "a", "s", "m", "sp"];

function pickW(obj) {
    const e = Object.entries(obj);
    let r = Math.random() * e.reduce((s, [, w]) => s + w, 0);
    for (const [k, w] of e) { r -= w; if (r <= 0) return k; }
    return e[e.length - 1][0];
}
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickClass = (weights, exclude = []) => {
    const w = Object.fromEntries(Object.entries(weights).filter(([k]) => !exclude.includes(k)));
    return pickW(Object.keys(w).length ? w : weights);
};

function makeReq(shape) {
    const n = Number(shape[0]), kind = shape.slice(1);
    const W = STATS.reqClass;
    if (kind === "triple") { const c = pickW(W); return [c, c, c]; }
    if (kind === "diff") {
        const out = [];
        while (out.length < n) out.push(pickClass(W, out));
        return out;
    }
    // pair: 같은 클래스 2개 + 나머지는 다른 클래스
    const p = pickW(W), out = [p, p];
    while (out.length < n) out.push(pickClass(W, out));
    return shuffle(out);
}

/* 실제 카드처럼 한 장 뽑기 */
function balancedRandom() {
    const gt = pickW(STATS.giveType);                 // "0" | "1" | "2" | "all"
    const req = makeReq(pickW(STATS.reqShape[gt]));
    const avoid = Math.random() < STATS.giveInReqRate ? [] : req;
    let giveL = "", giveR = "";
    if (gt === "all") giveR = "all";
    else if (gt === "1") giveR = pickClass(STATS.giveClass, avoid);
    else if (gt === "2") { giveR = pickClass(STATS.giveClass, avoid); giveL = pickClass(STATS.giveClass, [...avoid, giveR]); }

    const lay = pickW(STATS.layout);                  // "F" | "L" | "R" | "LR"
    return {
        req: [...req, "", "", "", ""].slice(0, 4),
        giveL, giveR,
        force: lay.includes("F") ? Number(pickW(STATS.force)) : 0,
        comboL: lay.includes("L") ? Number(pickW(STATS.comboL)) : 0,
        comboR: lay.includes("R") ? Number(pickW(STATS.comboR)) : 0,
    };
}

/* 규칙 없이 아무렇게나 */
function chaosRandom() {
    const any = (arr, none = 0.25) => (Math.random() < none ? "" : arr[Math.floor(Math.random() * arr.length)]);
    const n = 1 + Math.floor(Math.random() * 4);
    const ic = () => (Math.random() < 0.35 ? 0 : 1 + Math.floor(Math.random() * 11));
    return {
        req: Array.from({ length: 4 }, (_, i) => (i < n ? CLS5[Math.floor(Math.random() * 5)] : "")),
        giveL: any(CLS5, 0.5),
        giveR: any([...CLS5, "all"], 0.1),
        force: ic(), comboL: ic(), comboR: ic(),
    };
}

/* =========================================
   잠금 규칙 (룰북 규칙 지키기 켜졌을 때)
   ========================================= */
function reqShapeOk(req) {
    const r = req.filter(Boolean);
    const c = new Set(r);
    return (r.length === 3 && c.size === 1) || (r.length === 4 && c.size === 4);
}

/* 지금 상태에서 막힌 버튼 목록 { 그룹: [값...] } 과 이유 */
function lockedOptions(st) {
    const L = {};
    // 1. 요구 조건은 위 칸부터 차례로
    for (let i = 1; i < 4; i++) if (!st.req[i - 1]) L["req" + i] = "all";
    // 2. 완전 능력 ↔ 결합 능력
    if (st.force) { L.comboL = "all"; L.comboR = "all"; }
    else if (st.comboL || st.comboR) L.force = "all";
    // 3. 제공 클래스: 오른쪽이 비었거나 ALL이면 왼쪽 잠김
    if (!st.giveR || st.giveR === "all") L.giveL = "all";
    // 4. 오른쪽을 ALL로 바꾸려면 왼쪽이 비어 있어야 함
    if (st.giveL) L.giveR = ["all"];
    // 5. 제공 클래스 "없음"은 요구 조건이 3칸 같음 / 4칸 다름일 때만 (요구 조건을 3칸 이상 채운 뒤부터 적용)
    if (st.req.filter(Boolean).length >= 3 && !reqShapeOk(st.req)) L.giveR = [...(L.giveR || []), ""];
    return L;
}

/* 규칙에 어긋나는 선택을 자동으로 정리 */
function enforceRules(st, changed) {
    // 요구 조건 빈칸 메우기 (위로 당김)
    const r = st.req.filter(Boolean);
    st.req = [...r, "", "", "", ""].slice(0, 4);
    // 완전 ↔ 결합: 방금 고른 쪽을 남김
    if (st.force && (st.comboL || st.comboR)) {
        if (changed === "force") { st.comboL = 0; st.comboR = 0; } else st.force = 0;
    }
    // ALL은 혼자
    if (st.giveR === "all") st.giveL = "";
    if (!st.giveR && st.giveL) { st.giveR = st.giveL; st.giveL = ""; }
    // 제공 클래스 없음이 허용 안 되는 모양이면 하나 채움
    if (!st.giveR && st.req.filter(Boolean).length >= 3 && !reqShapeOk(st.req)) st.giveR = pickClass(STATS.giveClass, st.req);
}

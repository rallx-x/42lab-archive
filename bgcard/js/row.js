/* =========================================
   나열 탭 — 카드 최대 5장을 카드열처럼 나란히
   - 맨 왼쪽 = 선두 카드
   - 판정(결산·결합)은 화면에만 표시
   ========================================= */

const ROW_MAX = 5;
const ROW_KEYS = ["name", "nameCustom", "req", "giveL", "giveR", "force", "comboL", "comboR", "imgScale", "imgX", "imgY", "owner", "winColor"];
const row = [];          // { id, data, img, blob }
const rowBg = { color: "#2f3035" };

/* ---------- 나열 카드 편집 ---------- */
let rowEdit = -1;        // 편집 중인 카드 번호 (-1 = 없음)
let rowStash = null;     // 앞면 카드 잠시 보관
let thumbTimer = null;

function currentImgKey() { return rowEdit >= 0 ? "row-" + row[rowEdit].id : "char"; }

function moveEditor(toRow) {
    const ed = document.getElementById("editor");
    (toRow ? document.getElementById("rowEditorSlot") : document.getElementById("editorHome")).after(ed);
}

function loadIntoEditor(item) {
    Object.assign(state, { owner: "", winColor: WIN_COLOR }, JSON.parse(JSON.stringify(item.data)), { img: item.img, imgBlob: item.blob });
    document.getElementById("ownerInput").value = state.owner;
    document.getElementById("winColor").value = state.winColor;
    document.getElementById("nameInput").value = state.nameCustom ? state.name : t("defaultName");
    if (!state.nameCustom) state.name = t("defaultName");
    document.getElementById("imgScale").value = state.imgScale;
    document.getElementById("lowRes").hidden = true;
    refreshPickers();
    setPage(curPos());
}

function rowEditStart(i) {
    if (i === rowEdit) return;
    if (rowEdit >= 0) rowEditSync();
    if (rowEdit < 0) {
        rowStash = {};
        [...ROW_KEYS, "img", "imgBlob", "page"].forEach((k) => (rowStash[k] = state[k]));
    }
    rowEdit = i;
    state.side = "front";
    loadIntoEditor(row[i]);
    renderRowUI();
    draw();
}

function rowEditEnd() {
    if (rowEdit < 0) return;
    rowEditSync();
    rowEdit = -1;
    Object.assign(state, rowStash);
    rowStash = null;
    document.getElementById("nameInput").value = state.name;
    document.getElementById("ownerInput").value = state.owner || "";
    document.getElementById("winColor").value = state.winColor || WIN_COLOR;
    document.getElementById("imgScale").value = state.imgScale;
    refreshPickers();
    if (!inRowTab) setPage(state.page || 0);
    draw();
}

/* 편집한 내용을 나열 카드에 반영 (편집 중이면 true) */
function rowEditSync() {
    if (rowEdit < 0 || !row[rowEdit]) return false;
    const item = row[rowEdit];
    ROW_KEYS.forEach((k) => (item.data[k] = JSON.parse(JSON.stringify(state[k]))));
    item.img = state.img;
    item.blob = state.imgBlob || null;
    saveRow();
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(() => { updateThumb(rowEdit); updateJudge(); }, 400);
    return true;
}

function updateThumb(i) {
    const c = document.querySelector(`.row-item[data-i="${i}"] canvas`);
    if (c && row[i]) c.getContext("2d").drawImage(rowCardCanvas(row[i]), 0, 0, c.width, c.height);
}
function updateJudge() {
    const j = document.getElementById("rowJudge");
    if (j) j.innerHTML = rowJudge().map((l) => `<p>${l}</p>`).join("");
}

/* 다른 카드 정보로 잠깐 바꿔서 그리기 */
function withCard(item, fn) {
    const keep = {};
    [...ROW_KEYS, "img"].forEach((k) => (keep[k] = state[k]));
    Object.assign(state, { owner: "", winColor: WIN_COLOR }, JSON.parse(JSON.stringify(item.data)), { img: item.img });
    try { return fn(); } finally { Object.assign(state, keep); }
}
const rowCardCanvas = (item) => withCard(item, () => makeCard("front", { printCredit: false }));

/* ---------- 기억하기 ---------- */
function saveRow() {
    store.set("row", JSON.stringify(row.map((r) => ({ id: r.id, data: r.data, hasImg: !!r.blob }))));
}
async function loadRow() {
    let list = [];
    try { list = JSON.parse(store.get("row") || "[]"); } catch { list = []; }
    for (const r of list.slice(0, ROW_MAX)) {
        let blob = null, img = null;
        if (r.hasImg) { blob = await imgDB.get("row-" + r.id); if (blob) img = await blobToImage(blob); }
        row.push({ id: r.id, data: r.data, img, blob });
    }
}

/* ---------- 추가 · 이동 · 삭제 ---------- */
/* 낱장 카드를 손댔는지 (이미지·이름·커미션주·배경색을 넣었거나 아이콘을 바꿨으면) */
const BLANK_LOOKS = [
    JSON.stringify({ req: ["sp", "m", "d", ""], giveL: "", giveR: "sp", force: 3, comboL: 0, comboR: 0 }),   // 처음 열었을 때
    JSON.stringify({ req: ["", "", "", ""], giveL: "", giveR: "", force: 0, comboL: 0, comboR: 0 }),         // 새 카드
];
function singleWorked(c) {
    if (c.img || c.nameCustom || String(c.owner || "").trim()) return true;
    if (c.winColor && c.winColor !== WIN_COLOR) return true;
    const look = JSON.stringify({ req: c.req, giveL: c.giveL, giveR: c.giveR, force: c.force, comboL: c.comboL, comboR: c.comboR });
    return !BLANK_LOOKS.includes(look);
}

function rowAdd() {
    if (row.length >= ROW_MAX) return;
    rowEditSync();
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const single = rowEdit >= 0 ? rowStash : state;           // 편집 중이 아니면 지금 state가 낱장 카드
    if (!row.length && single && singleWorked(single)) {
        // 첫 카드: 낱장 카드를 작업해 뒀으면 그대로 1번으로 복사
        const data = { owner: "" };
        ROW_KEYS.forEach((k) => { if (single[k] !== undefined) data[k] = JSON.parse(JSON.stringify(single[k])); });
        row.push({ id, data, img: single.img || null, blob: single.imgBlob || null });
        if (single.imgBlob) imgDB.put(single.imgBlob, "row-" + id);
    } else {
        const r = state.rules ? balancedRandom() : chaosRandom();
        const data = { name: t("defaultName"), nameCustom: false, imgScale: 1, imgX: 0, imgY: 0, owner: "", winColor: WIN_COLOR, ...r };
        row.push({ id, data, img: null, blob: null });
    }
    saveRow();
    rowEditStart(row.length - 1);
    setPage(0);                       // 나열 페이지에 그대로 (여러 장 먼저 만들고 하나씩 편집)
}
function rowMove(i, d) {
    const j = i + d;
    if (j < 0 || j >= row.length) return;
    rowEditSync();
    [row[i], row[j]] = [row[j], row[i]];
    if (rowEdit === i) rowEdit = j; else if (rowEdit === j) rowEdit = i;
    saveRow();
    renderRowUI();
}
function rowRemove(i) {
    rowEditSync();
    if (rowEdit === i) {
        rowEditEnd();
        if (row.length > 1) { /* 다른 카드 자동 선택은 아래에서 */ }
    }
    else if (rowEdit > i) rowEdit--;
    const [r] = row.splice(i, 1);
    if (r && r.blob) imgDB.clear("row-" + r.id);
    saveRow();
    if (rowEdit < 0 && row.length) rowEditStart(Math.min(i, row.length - 1));
    renderRowUI();
    setPage(0);
}

/* ---------- 판정 ---------- */
function rowJudge() {
    const lines = [];
    if (row.length < 2) return [t("rowNeed")];
    const name = (r) => r.data.name || t("defaultName");
    const clsName = (k) => t("classes")[k];

    // 결산 (선두 카드 요구 조건 vs 카드열 전체 제공 클래스, ALL = 1개 대신)
    const settle = (cards) => {
        const need = {};
        cards[0].data.req.filter(Boolean).forEach((k) => (need[k] = (need[k] || 0) + 1));
        const have = {}; let all = 0;
        cards.forEach((c) => [c.data.giveL, c.data.giveR].filter(Boolean).forEach((k) => {
            if (k === "all") all++; else have[k] = (have[k] || 0) + 1;
        }));
        const miss = [];
        Object.entries(need).forEach(([k, n]) => {
            let lack = n - (have[k] || 0);
            while (lack > 0 && all > 0) { lack--; all--; }
            if (lack > 0) miss.push(`${clsName(k)} ×${lack}`);
        });
        return miss;
    };
    const first = settle(row);
    if (first.length) {
        lines.push(t("settleNo").replace("{list}", first.join(", ")));
    } else {
        let n = 0, cards = [...row];
        while (cards.length && !settle(cards).length) { n++; cards = cards.slice(1); }
        lines.push(t("settleOk").replace("{name}", name(row[0])));
        if (n > 1) lines.push(t("settleChain").replace("{n}", n));
    }

    // 결합 (왼쪽 카드의 오른쪽 아이콘 ↔ 오른쪽 카드의 왼쪽 아이콘)
    for (let i = 0; i < row.length - 1; i++) {
        const a = row[i].data, b = row[i + 1].data;
        if (a.comboR && b.comboL) {
            lines.push(t("comboOk")
                .replace("{a}", `${name(row[i])}(${t("icons")[a.comboR - 1]})`)
                .replace("{b}", `${name(row[i + 1])}(${t("icons")[b.comboL - 1]})`));
        }
    }
    return lines;
}

/* ---------- 화면 ---------- */
function renderRowUI() {
    const list = document.getElementById("rowList");
    if (!list) return;
    list.innerHTML = "";
    row.forEach((r, i) => {
        const li = document.createElement("div");
        li.className = "row-item" + (i === rowEdit ? " sel" : "");
        li.dataset.i = i;
        const thumb = document.createElement("canvas");
        thumb.width = 130; thumb.height = 180;
        thumb.getContext("2d").drawImage(rowCardCanvas(r), 0, 0, 130, 180);
        const tag = document.createElement("div");
        tag.className = "row-tag";
        tag.textContent = i === 0 ? `${i + 1} · ${t("rowLead")}` : String(i + 1);
        const btns = document.createElement("div");
        btns.className = "row-btns";
        btns.innerHTML = `<button type="button" data-a="l" aria-label="left">◀</button><button type="button" data-a="x" aria-label="remove">✕</button><button type="button" data-a="r" aria-label="right">▶</button>`;
        btns.addEventListener("click", (e) => {
            const a = e.target.closest("button")?.dataset.a;
            if (a === "l") rowMove(i, -1); else if (a === "r") rowMove(i, 1); else if (a === "x") rowRemove(i);
        });
        thumb.addEventListener("click", () => { rowEditStart(i); setPage(rowLastPos); });  // 마지막으로 보던 페이지로
        li.append(tag, thumb, btns);
        list.appendChild(li);
    });
    document.getElementById("rowAddBtn").disabled = row.length >= ROW_MAX;
    const title = document.getElementById("rowEditTitle");
    if (rowEdit >= 0) title.textContent = t("rowEditing").replace("{n}", rowEdit + 1);
    document.getElementById("rowCount").textContent = `${row.length} / ${ROW_MAX}`;
    document.getElementById("rowSaveBtn").disabled = row.length === 0;
    document.getElementById("rowJudge").innerHTML = rowJudge().map((l) => `<p>${l}</p>`).join("");
}

/* ---------- 저장 (단색 배경 + 오른쪽 아래 크레딧) ---------- */
async function saveRowPng() {
    const btn = document.getElementById("rowSaveBtn");
    busy(btn, true);
    await ensureFonts(row.map((r) => r.data.name).join(""));
    const H = 1440, ch = 1000, cw = Math.round(ch * 2600 / 3600);
    const gap = 30, n = row.length, side = 180;
    const CW = Math.max(2560, n * cw + (n - 1) * gap + side * 2);
    const c = document.createElement("canvas");
    c.width = CW; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = rowBg.color;
    x.fillRect(0, 0, CW, H);
    const x0 = (CW - (n * cw + (n - 1) * gap)) / 2, y0 = (H - ch) / 2 - 30;
    row.forEach((r, i) => {
        const card = rowCardCanvas(r);
        const px = x0 + i * (cw + gap);
        x.save();
        x.shadowColor = "rgba(0,0,0,0.35)"; x.shadowBlur = 30; x.shadowOffsetY = 12;
        x.beginPath(); x.roundRect(px, y0, cw, ch, cw * 0.042); x.fillStyle = "#000"; x.fill();
        x.restore();
        x.save();
        x.beginPath(); x.roundRect(px, y0, cw, ch, cw * 0.042); x.clip();
        x.drawImage(card, px, y0, cw, ch);
        x.restore();
    });
    x.font = uiFont(700, 32);
    x.fillStyle = isLight(rowBg.color) ? "rgba(30,30,34,0.8)" : "rgba(235,235,240,0.85)";
    x.textAlign = "right";
    x.textBaseline = "bottom";
    x.fillText(creditLine(), CW - 70, H - 50);
    const own = ownerLine(row.map((r) => r.data.owner));
    if (own) x.fillText(own, CW - 70, H - 50 - 46);       // 우리 크레딧 위에
    c.toBlob((b) => { download(b, `pnc-bg-card_row_${safeName()}.png`); busy(btn, false); }, "image/png");
}

function setRowBg(v, fromPicker) {
    rowBg.color = v;
    document.querySelectorAll("#rowSwatches button").forEach((b) => b.classList.toggle("on", b.dataset.bg === v && !fromPicker));
    document.querySelector("#rowSwatches .color-pick").classList.toggle("on", !!fromPicker);
    store.set("rowbg", v);
}

function bindRow() {
    document.getElementById("rowAddBtn").addEventListener("click", rowAdd);
    document.getElementById("rowSaveBtn").addEventListener("click", saveRowPng);
    document.getElementById("rowSwatches").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-bg]");
        if (b) setRowBg(b.dataset.bg, false);
    });
    const pick = document.getElementById("rowColor");
    pick.addEventListener("input", () => setRowBg(pick.value, true));
    const saved = store.get("rowbg");
    if (saved) {
        const preset = [...document.querySelectorAll("#rowSwatches button")].some((b) => b.dataset.bg === saved);
        if (!preset) pick.value = saved;
        setRowBg(saved, !preset);
    } else setRowBg("#2f3035", false);
}

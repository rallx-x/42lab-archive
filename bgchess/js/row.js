/* =========================================
   나열 탭 — 말을 최대 18개까지 일자로 나란히
   - 18개 = 폰(iPhone 사파리) 캔버스 한계 안에서 나열 이미지를 만들 수 있는 개수
   ========================================= */

const ROW_MAX = 18;
const ROW_KEYS = ["name", "nameCustom", "imgScale", "imgX", "imgY", "bgScale", "bgX", "bgY", "owner", "winColor"];
const rowBlank = () => ({ owner: "", winColor: WIN_COLOR, bgScale: 1, bgX: 0, bgY: 0 });   // 예전 기록에 없는 값 채우기 (WIN_COLOR는 app.js에 있어서 쓸 때 만듦)
const row = [];          // { id, data, img, blob }
const rowBg = { color: "#2f3035" };

/* ---------- 나열 말 편집 ---------- */
let rowEdit = -1;        // 편집 중인 말 번호 (-1 = 없음)
let rowStash = null;     // 낱장 말 잠시 보관
let thumbTimer = null;

function currentImgKey() { return rowEdit >= 0 ? "row-" + row[rowEdit].id : "char"; }
function currentBgKey() { return rowEdit >= 0 ? "rowbg-" + row[rowEdit].id : "bg"; }

function moveEditor(toRow) {
    const ed = document.getElementById("editor");
    (toRow ? document.getElementById("rowEditorSlot") : document.getElementById("editorHome")).after(ed);
}

function syncInputs() {
    document.getElementById("ownerInput").value = state.owner || "";
    document.getElementById("winColor").value = state.winColor || WIN_COLOR;
    if (!state.nameCustom) state.name = t("defaultName");
    document.getElementById("nameInput").value = state.name;
    document.getElementById("lowRes").hidden = true;
    setTarget(state.target);
}

function loadIntoEditor(item) {
    Object.assign(state, rowBlank(), JSON.parse(JSON.stringify(item.data)),
        { img: item.img, imgBlob: item.blob, bgImg: item.bgImg || null, bgBlob: item.bgBlob || null });
    syncInputs();
    setPage(curPos());
}

function rowEditStart(i) {
    if (i === rowEdit) return;
    if (rowEdit >= 0) rowEditSync();
    if (rowEdit < 0) {
        rowStash = {};
        [...ROW_KEYS, "img", "imgBlob", "bgImg", "bgBlob"].forEach((k) => (rowStash[k] = state[k]));
    }
    rowEdit = i;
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
    syncInputs();
    draw();
}

/* 편집한 내용을 나열 말에 반영 (편집 중이면 true) */
function rowEditSync() {
    if (rowEdit < 0 || !row[rowEdit]) return false;
    const item = row[rowEdit];
    ROW_KEYS.forEach((k) => (item.data[k] = JSON.parse(JSON.stringify(state[k]))));
    item.img = state.img;
    item.blob = state.imgBlob || null;
    item.bgImg = state.bgImg;
    item.bgBlob = state.bgBlob || null;
    saveRow();
    clearTimeout(thumbTimer);
    const i = rowEdit;
    thumbTimer = setTimeout(() => updateThumb(i), 400);
    return true;
}

function updateThumb(i) {
    const c = document.querySelector(`.row-item[data-i="${i}"] canvas`);
    if (c && row[i]) c.getContext("2d").drawImage(rowPieceCanvas(row[i]), 0, 0, c.width, c.height);
}

/* 다른 말 정보로 잠깐 바꿔서 그리기 */
function withPiece(item, fn) {
    const keep = {};
    [...ROW_KEYS, "img", "bgImg"].forEach((k) => (keep[k] = state[k]));
    Object.assign(state, rowBlank(), JSON.parse(JSON.stringify(item.data)), { img: item.img, bgImg: item.bgImg || null });
    if (!state.nameCustom) state.name = t("defaultName");
    try { return fn(); } finally { Object.assign(state, keep); }
}
const rowPieceCanvas = (item) => withPiece(item, makePiece);

/* ---------- 기억하기 ---------- */
function saveRow() {
    store.set(KEY + "-row", JSON.stringify(row.map((r) => ({ id: r.id, data: r.data, hasImg: !!r.blob, hasBg: !!r.bgBlob }))));
}
async function loadRow() {
    let list = [];
    try { list = JSON.parse(store.get(KEY + "-row") || "[]"); } catch { list = []; }
    for (const r of list.slice(0, ROW_MAX)) {
        let blob = null, img = null;
        if (r.hasImg) { blob = await imgDB.get("row-" + r.id); if (blob) img = await blobToImage(blob); }
        let bgBlob = null, bgImg = null;
        if (r.hasBg) { bgBlob = await imgDB.get("rowbg-" + r.id); if (bgBlob) bgImg = await blobToImage(bgBlob); }
        row.push({ id: r.id, data: r.data, img, blob, bgImg, bgBlob });
    }
}

/* ---------- 추가 · 이동 · 삭제 ---------- */
/* 낱장 말을 손댔는지 (이미지·배경·이름·커미션주·배경색 중 하나라도) */
function singleWorked(c) {
    if (c.img || c.bgImg || c.nameCustom || String(c.owner || "").trim()) return true;
    return !!(c.winColor && c.winColor !== WIN_COLOR);
}

function rowAdd() {
    if (row.length >= ROW_MAX) return;
    rowEditSync();
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const single = rowEdit >= 0 ? rowStash : state;           // 편집 중이 아니면 지금 state가 낱장 말
    if (!row.length && single && singleWorked(single)) {
        // 첫 말: 낱장 말을 작업해 뒀으면 그대로 1번으로 복사
        const data = { owner: "" };
        ROW_KEYS.forEach((k) => { if (single[k] !== undefined) data[k] = JSON.parse(JSON.stringify(single[k])); });
        row.push({ id, data, img: single.img || null, blob: single.imgBlob || null, bgImg: single.bgImg || null, bgBlob: single.bgBlob || null });
        if (single.imgBlob) imgDB.put(single.imgBlob, "row-" + id);
        if (single.bgBlob) imgDB.put(single.bgBlob, "rowbg-" + id);
    } else {
        const data = { name: t("defaultName"), nameCustom: false, imgScale: 1, imgX: 0, imgY: 0, ...rowBlank() };
        row.push({ id, data, img: null, blob: null, bgImg: null, bgBlob: null });
    }
    saveRow();
    rowEditStart(row.length - 1);
    setPage(0);                       // 나열 페이지에 그대로 (여러 개 먼저 만들고 하나씩 편집)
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
    if (rowEdit === i) rowEditEnd();
    else if (rowEdit > i) rowEdit--;
    const [r] = row.splice(i, 1);
    if (r && r.blob) imgDB.clear("row-" + r.id);
    if (r && r.bgBlob) imgDB.clear("rowbg-" + r.id);
    saveRow();
    if (rowEdit < 0 && row.length) rowEditStart(Math.min(i, row.length - 1));
    renderRowUI();
    setPage(0);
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
        thumb.width = 120; thumb.height = 210;
        thumb.getContext("2d").drawImage(rowPieceCanvas(r), 0, 0, 120, 210);
        const tag = document.createElement("div");
        tag.className = "row-tag";
        tag.textContent = String(i + 1);
        const btns = document.createElement("div");
        btns.className = "row-btns";
        btns.innerHTML = `<button type="button" data-a="l" aria-label="left">◀</button><button type="button" data-a="x" aria-label="remove">✕</button><button type="button" data-a="r" aria-label="right">▶</button>`;
        btns.addEventListener("click", (e) => {
            const a = e.target.closest("button")?.dataset.a;
            if (a === "l") rowMove(i, -1); else if (a === "r") rowMove(i, 1); else if (a === "x") rowRemove(i);
        });
        thumb.addEventListener("click", () => { rowEditStart(i); setPage(1); });  // 편집 페이지로
        li.append(tag, thumb, btns);
        list.appendChild(li);
    });
    document.getElementById("rowAddBtn").disabled = row.length >= ROW_MAX;
    const title = document.getElementById("rowEditTitle");
    if (rowEdit >= 0) title.textContent = t("rowEditing").replace("{n}", rowEdit + 1);
    document.getElementById("rowCount").textContent = `${row.length} / ${ROW_MAX}`;
    document.getElementById("rowSaveBtn").disabled = row.length === 0;
}

/* ---------- 저장 (단색 배경 + 오른쪽 아래 크레딧) ---------- */
function isLight(hex) {
    const n = parseInt(hex.slice(1), 16);
    return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) > 150;
}

/* 세로 1440, 말 높이 1000 → 말 1개 571px + 간격 30px. 18개면 가로 약 11,000px (폰 한계 안) */
async function saveRowPng(btn = document.getElementById("rowSaveBtn"), sizeEl = document.getElementById("rowFileSize")) {
    busy(btn, true);
    try {
        rowEditSync();
        await ensureFonts(row.map((r) => r.data.name).join("") + t("defaultName"));
        const CH = 1440, ph = 1000, pw = Math.round(ph * W / H);
        const gap = 30, n = row.length, side = 180;
        const CW = Math.max(2560, n * pw + (n - 1) * gap + side * 2);
        const c = document.createElement("canvas");
        c.width = CW; c.height = CH;
        const x = c.getContext("2d");
        x.fillStyle = rowBg.color;
        x.fillRect(0, 0, CW, CH);
        const x0 = (CW - (n * pw + (n - 1) * gap)) / 2, y0 = (CH - ph) / 2 - 30;
        const r = pw * PIECE_R / W;
        x.imageSmoothingQuality = "high";
        row.forEach((item, i) => {
            const piece = rowPieceCanvas(item);
            const px = x0 + i * (pw + gap);
            x.save();
            x.shadowColor = "rgba(0,0,0,0.35)"; x.shadowBlur = 30; x.shadowOffsetY = 12;
            x.beginPath(); x.roundRect(px, y0, pw, ph, r); x.fillStyle = "#000"; x.fill();
            x.restore();
            x.save();
            x.beginPath(); x.roundRect(px, y0, pw, ph, r); x.clip();
            x.drawImage(piece, px, y0, pw, ph);
            x.restore();
        });
        x.font = uiFont(700, 32);
        x.fillStyle = isLight(rowBg.color) ? "rgba(30,30,34,0.8)" : "rgba(235,235,240,0.85)";
        x.textAlign = "right";
        x.textBaseline = "bottom";
        x.fillText(creditLine(), CW - 70, CH - 50);
        const own = ownerLine(row.map((item) => item.data.owner));
        if (own) x.fillText(own, CW - 70, CH - 50 - 46);       // 우리 크레딧 위에
        const blob = await canvasBlob(c);
        download(blob, `pnc-bg-chess_row_${safeName()}.png`);
        showFileSize(sizeEl, blob);
    } finally { busy(btn, false); }
}

function setRowBg(v, fromPicker) {
    rowBg.color = v;
    document.querySelectorAll("#rowSwatches button").forEach((b) => b.classList.toggle("on", b.dataset.bg === v && !fromPicker));
    document.querySelector("#rowSwatches .color-pick").classList.toggle("on", !!fromPicker);
    store.set(KEY + "-rowbg", v);
}

function bindRow() {
    document.getElementById("rowAddBtn").addEventListener("click", rowAdd);
    document.getElementById("rowSaveBtn").addEventListener("click", () => saveRowPng());
    document.getElementById("rowSwatches").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-bg]");
        if (b) setRowBg(b.dataset.bg, false);
    });
    const pick = document.getElementById("rowColor");
    pick.addEventListener("input", () => setRowBg(pick.value, true));
    const saved = store.get(KEY + "-rowbg");
    if (saved) {
        const preset = [...document.querySelectorAll("#rowSwatches button")].some((b) => b.dataset.bg === saved);
        if (!preset) pick.value = saved;
        setRowBg(saved, !preset);
    } else setRowBg("#2f3035", false);
}

/* =========================================
   pnc-bg-chess — 뉴럴 클라우드 보드게임 말 메이커
   말 크기 1600 × 2800 (실물 40 × 70mm, 1mm당 40px)
   카드 메이커(pnc-bg-card)에서 이미지·이름·나열·PNG 저장만 가져옴
   ========================================= */
const WIN_COLOR = "#3a3b42";   // 그림 뒤 기본 색

const W = 1600, H = 2800;
const A = "assets/";
const KEY = "pnc-chess";       // 브라우저 기억 이름 앞머리 (카드와 안 겹치게)

/* ---------- 이름 칸 규칙 (실물 사진 埃尼阿克 4자를 PSD 틀 선에 맞춰 잼) ---------- */
const NAME_RULE = {
    size: 239,          // 기본 글자 크기 = 한자 4자가 오른쪽 끝에 딱 닿는 크기 (언어마다 크기가 비슷하게)
                        // 이보다 넓으면(영문 대문자 등) 자동으로 작아짐
    maxLen: 4,          // 최대 글자 수 (한글·한자·가나 기준)
    dx: 33,             // 왼쪽 꺾쇠 → 글자 시작
    dyTop: 16,          // 왼쪽 꺾쇠 윗선 → 글자 윗선
    bottom: 2488,       // 글자 아랫선 기준
    maxRight: 1148,     // 글자 오른쪽 끝 한계 (실물 4자 끝 위치)
    underline: 1.375,   // 밑줄 = 글자 크기 × 1.375 (실물은 글자 수와 상관없이 약 1.4자 길이)
    brDx: -34,          // 오른쪽 꺾쇠를 글자 끝에서 왼쪽으로 당김 (실물 위치)
    shadow: { y: 13, blur: 22, color: "rgba(0,0,0,0.85)" },
};

/* ---------- 틀 (채운 PSD를 코드로 다시 그림, 숫자는 선 가운데 좌표)
   PSD는 사진을 손으로 맞춘 것이라 사선을 모두 45°로 정리 (PSD 선의 가운데 위치는 유지) ---------- */
const FRAME = {
    color: "#ffff00",                 // 틀 선 색 (카드 노랑과 같음)
    lw: 20,                           // 틀 선 굵기
    // 왼쪽 위 사선 (위 끝 → 왼쪽 끝)
    diag: [[426, 0], [0, 426]],
    // 오른쪽 세로선 → 꺾임 → 오른쪽 아래 사선 → 아래 가로선 (위에서 아래로)
    edge: [[1484, 0], [1484, 918], [1421.5, 980.5], [1421.5, 1473.5], [1484, 1536], [1484, 2321], [1137, 2668], [0, 2668]],
    dot: { x: 113.5, y: 133, r: 26 },                         // 왼쪽 위 점
    bang: { x: 128, y1: 1227.5, y2: 1458.5, w: 15, dotY: 1488, dotR: 8 },   // 왼쪽 세로 꺾쇠 (!)
    deco: { pts: [[1034, 2618], [1124, 2618], [1172, 2570]], w: 7 },        // 오른쪽 아래 작은 꺾쇠
    arrows: { x: 1320, gap: 62, top: 2613, bottom: 2677, w: 52 },           // ▶▶▶
    // 틀 바깥: 검정 + 45° 빗금
    outside: { bg: "#000000", line: "#121212", lw: 6, gap: 24.5 },
};

/* ---------- 상태 ---------- */
const state = {
    lang: "ko",
    name: "",
    nameCustom: false,    // 직접 쓴 이름인지 (아니면 언어별 "이름")
    img: null,            // 캐릭터 (배경이 투명한 PNG 추천)
    imgScale: 1,
    imgX: 0,
    imgY: 0,
    bgImg: null,          // 배경 이미지 (캐릭터 뒤)
    bgScale: 1,
    bgX: 0,
    bgY: 0,
    target: "char",       // 끌기·크기 조절 대상: 캐릭터 / 배경
    owner: "",            // 커미션주 표기 (비우면 표기 안 함)
    winColor: WIN_COLOR,  // 그림 뒤 색 (투명 이미지 뒤)
    saveSrc: "front",     // 저장 대상: 낱장 / 나열
};

let M = null;           // manifest
const IMG = {};         // 불러온 그림
let WIN = null;         // 캐릭터 그림 범위

const t = (k) => I18N[state.lang][k];

/* 이미지 층: 캐릭터 / 배경 — 같은 방식으로 움직이고 키움 */
const LAYER = {
    char: { img: "img", blob: "imgBlob", s: "imgScale", x: "imgX", y: "imgY" },
    bg: { img: "bgImg", blob: "bgBlob", s: "bgScale", x: "bgX", y: "bgY" },
};
const lay = () => LAYER[state.target] || LAYER.char;

/* 이름: 띄어쓰기는 글자 수에 안 셈. 한글·가나·한자 4자, 영문·숫자·기호 7자 */
function charCost(ch) {
    if (!ch.trim()) return 0;
    if (/[!-~]/.test(ch)) return 4 / 7;     // 영어·숫자·기호
    return 1;                                // 한글·가나·한자
}
function limitName(str, max) {
    let count = 0, out = "";
    for (const ch of str) {
        const c = charCost(ch);
        if (count + c > max + 1e-6) break;
        count += c;
        out += ch;
    }
    return out;
}

/* ---------- 저장소(있으면) ---------- */
const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 없으면 그냥 넘어감 */ } },
};

/* ---------- 그림 불러오기 ---------- */
function loadImg(src) {
    return new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => { console.warn("못 불러옴:", src); res(null); };
        im.src = src;
    });
}

async function preload() {
    M = await (await fetch(A + "manifest.json")).json();
    const P = M.parts;
    const files = ["name_bracket_left", "name_bracket_right", "name_underline"].map((k) => P[k].file);
    await Promise.all(files.map(async (f) => { IMG[f] = await loadImg(A + f); }));
    WIN = P.window;
}

/* ---------- 글꼴 ---------- */
function nameFamily(text) {
    if (/[가-힣㄰-㆏]/.test(text)) return '"Noto Sans KR"';
    if (/[぀-ヿ]/.test(text)) return '"Noto Sans JP"';
    if (/[一-鿿]/.test(text)) {
        if (state.lang === "zh-TW") return '"Noto Sans TC"';
        if (state.lang === "ja") return '"Noto Sans JP"';
        return '"Noto Sans SC"';
    }
    return '"Noto Sans KR"';
}
const nameFont = (size, text) => `900 ${size}px ${nameFamily(text)}, "Noto Sans KR", "Noto Sans SC", sans-serif`;
const uiFont = (w, size) => `${w} ${size}px "Noto Sans KR", "Noto Sans JP", "Noto Sans SC", "Noto Sans TC", sans-serif`;

async function ensureFonts(text) {
    try {
        await Promise.all([
            document.fonts.load(nameFont(100, text), text || "가"),
            document.fonts.load(uiFont(700, 40), COPYRIGHT + t("made") + ownerLine([state.owner, ...row.map((r) => r.data.owner)])),
        ]);
    } catch { /* 글꼴을 못 불러와도 기본 글꼴로 그림 */ }
}

/* =========================================
   그리기
   ========================================= */
function put(ctx, part, w, h) {
    const im = IMG[part.file];
    if (im) ctx.drawImage(im, part.x, part.y, w ?? part.w, h ?? part.h);
}

function drawCharacter(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h);
    ctx.clip();
    // 먼저 배경색으로 채움 (배경 이미지가 없거나 투명한 곳에 보임)
    ctx.fillStyle = state.winColor || WIN_COLOR;
    ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    drawLayer(ctx, LAYER.bg);      // 배경 이미지 → 캐릭터 순서
    drawLayer(ctx, LAYER.char);
    ctx.restore();
}

/* 그림 범위를 꽉 채우는 크기(cover) × 크기 조절, 가운데 기준 이동 */
function drawLayer(ctx, L) {
    const im = state[L.img];
    if (!im) return;
    const cover = Math.max(WIN.w / im.width, WIN.h / im.height);
    const s = cover * state[L.s];
    const dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, WIN.x + (WIN.w - dw) / 2 + state[L.x], WIN.y + (WIN.h - dh) / 2 + state[L.y], dw, dh);
}

/* 틀 안쪽 모양 (선 가운데 기준) — 캐릭터 그림이 보이는 곳 */
function framePath(ctx) {   // beginPath는 부르는 쪽에서
    const F = FRAME;
    ctx.moveTo(F.diag[0][0], F.diag[0][1]);
    F.edge.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(F.diag[1][0], F.diag[1][1]);
    ctx.closePath();
}

/* 선을 양쪽으로 조금 늘림 (캔버스 끝에서 선 끝이 비스듬히 잘려 빈틈이 생기지 않게) */
function stretch(a, b, by) {
    const dx = b[0] - a[0], dy = b[1] - a[1], k = by / Math.hypot(dx, dy);
    return [[a[0] - dx * k, a[1] - dy * k], [b[0] + dx * k, b[1] + dy * k]];
}

function drawFrame(ctx) {
    const F = FRAME, O = F.outside;
    // 1) 틀 바깥: 검정 + 빗금 (안쪽은 빼고)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    framePath(ctx);
    ctx.clip("evenodd");
    ctx.fillStyle = O.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = O.line;
    ctx.lineWidth = O.lw;
    ctx.beginPath();
    for (let c = 0; c < W + H; c += O.gap) { ctx.moveTo(c, 0); ctx.lineTo(c - H, H); }   // ／ 방향
    ctx.stroke();
    ctx.restore();

    // 2) 틀 선
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = F.color;
    ctx.lineWidth = F.lw;
    ctx.lineJoin = "miter";
    ctx.lineCap = "butt";
    const [d0, d1] = stretch(F.diag[0], F.diag[1], F.lw);
    ctx.beginPath();
    ctx.moveTo(d0[0], d0[1]); ctx.lineTo(d1[0], d1[1]);
    ctx.stroke();
    const e = F.edge, eHead = stretch(e[1], e[0], F.lw)[1], eTail = stretch(e[e.length - 2], e[e.length - 1], F.lw)[1];
    ctx.beginPath();
    ctx.moveTo(eHead[0], eHead[1]);
    e.slice(1, -1).forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(eTail[0], eTail[1]);
    ctx.stroke();

    // 3) 장식: 점, 세로 꺾쇠(!), 작은 꺾쇠, ▶▶▶
    ctx.beginPath(); ctx.arc(F.dot.x, F.dot.y, F.dot.r, 0, Math.PI * 2); ctx.fill();
    const B = F.bang;
    ctx.lineCap = "round"; ctx.lineWidth = B.w;
    ctx.beginPath(); ctx.moveTo(B.x, B.y1); ctx.lineTo(B.x, B.y2); ctx.stroke();
    ctx.beginPath(); ctx.arc(B.x, B.dotY, B.dotR, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = "butt"; ctx.lineWidth = F.deco.w;
    ctx.beginPath();
    F.deco.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    const R = F.arrows, mid = (R.top + R.bottom) / 2;
    for (let i = 0; i < 3; i++) {
        const x = R.x + i * R.gap;
        ctx.beginPath();
        ctx.moveTo(x, R.top); ctx.lineTo(x + R.w, mid); ctx.lineTo(x, R.bottom);
        ctx.closePath(); ctx.fill();
    }
    ctx.restore();
}

/* 이름: 왼쪽 꺾쇠 + 밑줄 + 글자 + 오른쪽 꺾쇠(글자 끝을 따라감) */
function drawName(ctx) {
    const P = M.parts, R = NAME_RULE;
    const BL = P.name_bracket_left, BR = P.name_bracket_right, UL = P.name_underline;
    const text = limitName(state.name.trim(), R.maxLen).trim();
    const LX = BL.x + R.dx, TOP = BL.y + R.dyTop;
    const maxRight = R.maxRight;

    put(ctx, BL);
    if (!text) { put(ctx, BR, BR.w, BR.h); return; }

    let size = R.size;
    ctx.font = nameFont(size, text);
    let m = ctx.measureText(text);
    let inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    if (LX + inkW > maxRight) {
        size = Math.floor(size * (maxRight - LX) / inkW);
        ctx.font = nameFont(size, text);
        m = ctx.measureText(text);
        inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    }
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const inkTop = (TOP + (R.bottom - inkH)) / 2;      // 위·아래 기준의 중앙
    const x = LX + m.actualBoundingBoxLeft;
    const y = inkTop + m.actualBoundingBoxAscent;

    // 밑줄 → 왼쪽 꺾쇠 → 글자(그림자) → 오른쪽 꺾쇠
    const im = IMG[UL.file];
    if (im) ctx.drawImage(im, UL.x, UL.y, Math.max(40, size * R.underline), UL.h);
    put(ctx, BL);

    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    ctx.shadowColor = R.shadow.color;
    ctx.shadowBlur = R.shadow.blur;
    ctx.shadowOffsetY = R.shadow.y;
    ctx.fillText(text, x, y);
    ctx.restore();

    const br = IMG[BR.file];
    if (br) ctx.drawImage(br, LX + inkW + R.brDx, BR.y, BR.w, BR.h);
}

/* 커미션주 표기: 이름·아이디만 받고 ⓒ는 자동으로 붙임 (여러 개면 겹치지 않게 모아서) */
function ownerLine(list = [state.owner]) {
    const names = [...new Set(list.map((s) => String(s || "").replace(/^\s*(ⓒ|©|\(c\))\s*/i, "").trim()).filter(Boolean))];
    return names.length ? `ⓒ${names.join(" / ")}` : "";
}
const creditLine = () => `${COPYRIGHT}  |  ${t("made")} ${AUTHOR}`;

function renderPiece(ctx) {   // 말에는 크레딧을 넣지 않음 (저장할 때 바깥 띠에)
    ctx.clearRect(0, 0, W, H);
    drawCharacter(ctx);
    drawFrame(ctx);
    drawName(ctx);
}

/* ---------- 미리보기 ---------- */
const canvas = document.getElementById("card");
const ctx = canvas.getContext("2d");
let pending = false;

/* ---------- 만들던 말 기억하기 ---------- */
const SAVE_KEYS = ["name", "nameCustom", "imgScale", "imgX", "imgY", "bgScale", "bgX", "bgY", "owner", "winColor"];
let saveTimer = null;
function savePiece() {
    if (rowEditSync()) return;   // 나열 말 편집 중이면 그 말에 반영
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        const o = {};
        SAVE_KEYS.forEach((k) => (o[k] = state[k]));
        store.set(KEY, JSON.stringify(o));
    }, 300);
}
function loadPiece() {
    try {
        const o = JSON.parse(store.get(KEY) || "null");
        if (!o) return;
        SAVE_KEYS.forEach((k) => { if (k in o) state[k] = o[k]; });
    } catch { /* 깨진 기록은 무시 */ }
}

/* 캐릭터 이미지는 크기가 커서 IndexedDB에 따로 보관 */
const imgDB = {
    open() {
        return new Promise((res, rej) => {
            try {
                const r = indexedDB.open("pnc-bg-chess", 1);
                r.onupgradeneeded = () => r.result.createObjectStore("img");
                r.onsuccess = () => res(r.result);
                r.onerror = () => rej(r.error);
            } catch (e) { rej(e); }
        });
    },
    async put(blob, key = "char") {
        try {
            const db = await this.open();
            db.transaction("img", "readwrite").objectStore("img").put(blob, key);
        } catch { /* 저장 못 해도 그냥 넘어감 */ }
    },
    async get(key = "char") {
        try {
            const db = await this.open();
            return await new Promise((res) => {
                const q = db.transaction("img").objectStore("img").get(key);
                q.onsuccess = () => res(q.result || null);
                q.onerror = () => res(null);
            });
        } catch { return null; }
    },
    async clear(key = "char") {
        try {
            const db = await this.open();
            db.transaction("img", "readwrite").objectStore("img").delete(key);
        } catch { /* 무시 */ }
    },
};

function blobToImage(blob) {
    return new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = URL.createObjectURL(blob);
    });
}

function draw() {
    savePiece();
    acrylRefresh();                // 3D 미리보기 그림도 새로
    if (pending || !M) return;
    pending = true;
    requestAnimationFrame(() => {
        pending = false;
        renderPiece(ctx);
    });
}

/* =========================================
   페이지 (나열 탭에서만: 1 나열 / 2 이미지·이름)
   ========================================= */
let inRowTab = false;
let rowPos = 0;
const pageList = () => (inRowTab ? ["row", 0] : [0]);
const curPos = () => (inRowTab ? rowPos : 0);

function setPage(n) {
    const list = pageList();
    n = Math.max(0, Math.min(list.length - 1, n));
    if (inRowTab && rowEdit < 0) n = 0;                 // 말이 없으면 나열 페이지만
    if (inRowTab) rowPos = n;
    const key = String(list[n]);
    document.querySelectorAll(".page").forEach((el) => (el.hidden = el.dataset.page !== key));
    document.getElementById("newBox").hidden = inRowTab;
    document.getElementById("pager").hidden = list.length < 2;
    document.getElementById("rowEditTitle").hidden = !(inRowTab && rowEdit >= 0 && key !== "row");
    document.getElementById("pagePrev").disabled = n === 0;
    document.getElementById("pageNext").disabled = n === list.length - 1 || (inRowTab && rowEdit < 0);
    const title = key === "row" ? t("tabRow") : t("pages")[list[n]];
    const pt = document.getElementById("pageTitle");
    pt.textContent = `${n + 1}. ${title}`;
    pt.classList.toggle("link", inRowTab && n > 0);       // 누르면 1. 나열로
    document.getElementById("pageDots").innerHTML = list.map((_, i) =>
        `<button type="button" data-p="${i}" class="${i === n ? "on" : ""}" aria-label="${i + 1}"></button>`).join("");
    if (key === "row") renderRowUI();
}

/* ---------- 새 말 (처음 상태로) ---------- */
function newPiece() {
    Object.assign(state, {
        name: t("defaultName"), nameCustom: false,
        img: null, imgBlob: null, imgScale: 1, imgX: 0, imgY: 0,
        bgImg: null, bgBlob: null, bgScale: 1, bgX: 0, bgY: 0, owner: "", winColor: WIN_COLOR,
    });
    imgDB.clear(currentImgKey());
    imgDB.clear(currentBgKey());
    setTarget("char");
    document.getElementById("nameInput").value = state.name;
    document.getElementById("ownerInput").value = "";
    document.getElementById("winColor").value = WIN_COLOR;
    document.getElementById("lowRes").hidden = true;
    draw();
}

/* ---------- 공지 창 ---------- */
let noticeLang = "ko";
function renderNotice() {
    const L = I18N[noticeLang];
    const P = (arr) => arr.map((x) => `<p>${x}</p>`).join("");
    document.getElementById("noticeTabs").innerHTML = LANGS.map((l) =>
        `<button type="button" data-nl="${l.code}" class="${l.code === noticeLang ? "on" : ""}">${l.short || l.label}</button>`).join("");
    document.getElementById("noticeIntro").innerHTML = P(L.noticeLines);
    document.getElementById("noticeTips").innerHTML = P(L.tipLines);
    document.getElementById("noticeClosing").innerHTML = P([L.closing]);
    document.getElementById("updateList").innerHTML = UPDATES.map((u) =>
        `<li><span class="date">${u.date}</span><span class="ver">${u.ver}</span>${u.text[noticeLang] || u.text.ko}</li>`).join("");
}
function openNotice() {
    noticeLang = state.lang;
    renderNotice();
    document.getElementById("dontShow").checked = store.get(KEY + "-notice-hide") === "1";
    document.getElementById("noticeModal").hidden = false;
}

function setTheme(v) {
    document.documentElement.dataset.theme = v;
    document.querySelectorAll("#themeSeg button").forEach((b) => b.classList.toggle("on", b.dataset.themeV === v));
    store.set(KEY + "-theme", v);
}

/* ---------- 언어 ---------- */
function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("#langSeg button").forEach((b) => b.classList.toggle("on", b.dataset.lang === state.lang));
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    document.getElementById("nameInput").placeholder = t("namePh");
    document.getElementById("ownerInput").placeholder = t("ownerPh");
    document.getElementById("rowHint").textContent = t("rowHint").replace("{max}", ROW_MAX);
    if (!state.nameCustom) {
        state.name = t("defaultName");
        document.getElementById("nameInput").value = state.name;
    }
    setPage(curPos());
    saveSrcVis();
    if (!document.getElementById("noticeModal").hidden) { noticeLang = state.lang; renderNotice(); }
    document.getElementById("footCredit").innerHTML =
        `<div>${COPYRIGHT} · ${t("made")} ${AUTHOR}</div><div class="foot-note">${t("disclaimer")}</div>`
        + `<div>${t("contact")} <a href="mailto:${CONTACT}">${CONTACT}</a></div>`;
    ensureFonts(state.name).then(draw);
}

/* ---------- 탭 ---------- */
function setTab(tab) {
    if (tab !== "row" && inRowTab) {
        inRowTab = false;
        rowEditEnd();
        moveEditor(false);
        setPage(0);
    }
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    document.querySelectorAll(".tab-body").forEach((b) => (b.hidden = b.dataset.body !== tab));
    if (tab === "save") { saveSrcVis(); acrylRefresh(); acrylPreviewStart(); } else acrylPreviewStop();
    if (tab === "row" && !inRowTab) {
        inRowTab = true;
        moveEditor(true);
        if (row.length && rowEdit < 0) rowEditStart(0);
        setPage(0);
    }
}

/* ---------- 캐릭터 · 배경 이미지 ---------- */
function setLayerImage(L, im) {
    state[L.img] = im;
    const ratio = Math.min(im.width / WIN.w, im.height / WIN.h);
    document.getElementById("lowRes").hidden = ratio >= 0.5;
}

/* 끌기·크기 조절 대상 바꾸기 (크기 막대도 그 대상 값으로) */
function setTarget(v) {
    state.target = v === "bg" ? "bg" : "char";
    document.querySelectorAll("#targetSeg button").forEach((b) => b.classList.toggle("on", b.dataset.v === state.target));
    document.getElementById("imgScale").value = state[lay().s];
    document.getElementById("bgRemove").disabled = !state.bgImg;
}

function resetImage() {
    const L = lay();
    state[L.s] = 1; state[L.x] = 0; state[L.y] = 0;
    document.getElementById("imgScale").value = 1;
    draw();
}

/* 이미지 올리기 (캐릭터 / 배경) */
function bindUpload(id, key) {
    document.getElementById(id).addEventListener("change", (e) => {
        const f = e.target.files[0];
        if (!f) return;
        blobToImage(f).then((im) => {
            if (!im) return;
            const L = LAYER[key];
            setLayerImage(L, im);
            state[L.blob] = f;
            imgDB.put(f, key === "bg" ? currentBgKey() : currentImgKey());
            setTarget(key);              // 올린 쪽을 바로 움직일 수 있게
            resetImage();
        });
        e.target.value = "";
    });
}

function bindInputs() {
    document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    document.getElementById("newBtn").addEventListener("click", newPiece);
    document.getElementById("pagePrev").addEventListener("click", () => setPage(curPos() - 1));
    document.getElementById("pageNext").addEventListener("click", () => setPage(curPos() + 1));
    document.getElementById("pageTitle").addEventListener("click", () => { if (inRowTab && curPos() > 0) setPage(0); });
    document.getElementById("pageDots").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-p]");
        if (b) setPage(Number(b.dataset.p));
    });

    const nameInput = document.getElementById("nameInput");
    nameInput.value = state.name;
    nameInput.addEventListener("input", () => {
        const lim = limitName(nameInput.value, NAME_RULE.maxLen);
        if (lim !== nameInput.value) nameInput.value = lim;
        state.name = nameInput.value;
        state.nameCustom = true;
        draw();
        ensureFonts(state.name).then(draw);
    });

    const winColor = document.getElementById("winColor");
    winColor.value = state.winColor || WIN_COLOR;
    winColor.addEventListener("input", () => { state.winColor = winColor.value; draw(); });

    const ownerInput = document.getElementById("ownerInput");
    ownerInput.value = state.owner || "";
    ownerInput.addEventListener("input", () => {
        state.owner = ownerInput.value;
        savePiece();                      // 나열 말 편집 중이면 그 말에 반영됨
    });

    bindUpload("imgInput", "char");
    bindUpload("bgInput", "bg");
    document.getElementById("targetSeg").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (b) setTarget(b.dataset.v);
    });
    document.getElementById("bgRemove").addEventListener("click", () => {
        state.bgImg = null; state.bgBlob = null;
        state.bgScale = 1; state.bgX = 0; state.bgY = 0;
        imgDB.clear(currentBgKey());
        setTarget("char");
        draw();
    });
    document.getElementById("imgReset").addEventListener("click", resetImage);
    const sc = document.getElementById("imgScale");
    sc.addEventListener("input", () => { state[lay().s] = parseFloat(sc.value); draw(); });

    // 한 손가락(마우스) = 이동 / 두 손가락 = 핀치 확대·축소 + 이동
    let drag = null, pinch = null;
    const pts = new Map();
    const k = () => W / canvas.getBoundingClientRect().width;
    const SCALE_MIN = 0.2, SCALE_MAX = 4;
    const twoFingers = () => {
        const [a, b] = [...pts.values()];
        const r = canvas.getBoundingClientRect(), kk = k();
        return {
            d: Math.hypot(a.x - b.x, a.y - b.y),
            // 말 좌표에서 그림 범위 가운데 기준 위치
            mx: ((a.x + b.x) / 2 - r.left) * kk - (WIN.x + WIN.w / 2),
            my: ((a.y + b.y) / 2 - r.top) * kk - (WIN.y + WIN.h / 2),
        };
    };
    const startPinch = () => {
        const f = twoFingers();
        const L = lay();
        pinch = { ...f, s: state[L.s], ox: state[L.x], oy: state[L.y] };
        drag = null;
    };
    canvas.addEventListener("pointerdown", (e) => {
        if (!state[lay().img]) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ }
        canvas.classList.add("dragging");
        if (pts.size === 2) startPinch();
        else if (pts.size === 1) { const L = lay(); drag = { x: e.clientX, y: e.clientY, ox: state[L.x], oy: state[L.y] }; }
    });
    canvas.addEventListener("pointermove", (e) => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pts.size >= 2) {
            const f = twoFingers();
            const s2 = Math.min(SCALE_MAX, Math.max(SCALE_MIN, pinch.s * f.d / Math.max(1, pinch.d)));
            const r = s2 / pinch.s;
            // 처음 손가락 사이에 있던 그림 지점이 지금 손가락 사이에 오도록
            const L = lay();
            state[L.s] = s2;
            state[L.x] = f.mx - (pinch.mx - pinch.ox) * r;
            state[L.y] = f.my - (pinch.my - pinch.oy) * r;
            sc.value = s2;
            draw();
        } else if (drag) {
            const L = lay();
            state[L.x] = drag.ox + (e.clientX - drag.x) * k();
            state[L.y] = drag.oy + (e.clientY - drag.y) * k();
            draw();
        }
    });
    const end = (e) => {
        pts.delete(e.pointerId);
        if (pts.size === 1) {
            // 한 손가락만 남으면 거기서부터 이어서 이동
            pinch = null;
            const [p] = [...pts.values()];
            const L = lay();
            drag = { x: p.x, y: p.y, ox: state[L.x], oy: state[L.y] };
        } else if (pts.size === 0) {
            pinch = null; drag = null;
            canvas.classList.remove("dragging");
        }
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("wheel", (e) => {
        const L = lay();
        if (!state[L.img]) return;
        e.preventDefault();
        state[L.s] = Math.min(SCALE_MAX, Math.max(SCALE_MIN, state[L.s] * (e.deltaY < 0 ? 1.05 : 1 / 1.05)));
        sc.value = state[L.s];
        draw();
    }, { passive: false });

    // 언어 버튼
    const seg = document.getElementById("langSeg");
    seg.innerHTML = LANGS.map((l) => `<button type="button" data-lang="${l.code}">${l.short || l.label}</button>`).join("");
    seg.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-lang]");
        if (!b || b.dataset.lang === state.lang) return;
        state.lang = b.dataset.lang;
        store.set(KEY + "-lang", state.lang);
        applyLang();
    });

    // 테마 버튼 (밝음 · 회색 · 어두움)
    document.getElementById("themeSeg").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-theme-v]");
        if (b) setTheme(b.dataset.themeV);
    });

    // 공지 창
    const modal = document.getElementById("noticeModal");
    document.getElementById("noticeTabs").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-nl]");
        if (b) { noticeLang = b.dataset.nl; renderNotice(); }
    });
    document.getElementById("noticeBtn").addEventListener("click", () => openNotice());
    const close = () => {
        store.set(KEY + "-notice-hide", document.getElementById("dontShow").checked ? "1" : "");
        modal.hidden = true;
    };
    document.getElementById("noticeClose").addEventListener("click", close);
    document.getElementById("noticeOk").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });

    // 저장 탭: 대상(낱장·나열) + PNG
    document.getElementById("saveSrc").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (!b) return;
        state.saveSrc = b.dataset.v;
        store.set(KEY + "-savesrc", state.saveSrc);
        saveSrcVis();
    });
    document.getElementById("pngBtn").addEventListener("click", savePng);
}

/* =========================================
   저장
   ========================================= */
function makePiece() {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    renderPiece(c.getContext("2d"));
    return c;
}

function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

// 파일 이름은 영어+날짜로 (한글 이름은 일부 브라우저에서 "download"로 바뀜)
const safeName = () => {
    const d = new Date(), p = (v) => String(v).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

function busy(btn, on) {
    btn.disabled = on;
    btn.textContent = on ? t("saving") : t(btn.dataset.i18n);
}

/* 저장 후 파일 용량 표시 (X 업로드 5MB 한도 넘으면 경고) */
/* X 업로드 한도: 이미지 5MB · GIF 15MB · 영상 512MB */
const X_LIMIT = { PNG: 5, GIF: 15, MP4: 512, WEBM: 512 };
function showFileSize(el, blob, ext = "PNG") {
    const mb = blob.size / 1048576, lim = X_LIMIT[ext] || 5, over = mb > lim;
    el.textContent = t("fileSize").replace("{s}", mb.toFixed(1) + "MB").replace("{e}", ext)
        + (over ? ` — ${t("sizeWarn").replace("{e}", ext).replace("{n}", lim)}` : "");
    el.classList.toggle("warn", over);
    el.hidden = false;
}

const PIECE_R = 100;   // 둥근 모서리 (약 2.5mm)

/* 낱장 PNG: 말(둥근 모서리) + 아래쪽 바깥 띠에 크레딧 */
function pngCanvas() {
    const piece = makePiece();
    const own = ownerLine();
    const lines = [...(own ? [own] : []), COPYRIGHT, `${t("made")} ${AUTHOR}`];
    const pad = 80, lh = 64, strip = lines.length * lh + 70;
    const c = document.createElement("canvas");
    c.width = W + pad * 2; c.height = H + pad + strip;
    const x = c.getContext("2d");
    x.fillStyle = "#17171a";
    x.fillRect(0, 0, c.width, c.height);
    x.save();
    x.beginPath();
    x.roundRect(pad, pad, W, H, PIECE_R);
    x.clip();
    x.drawImage(piece, pad, pad);
    x.restore();
    x.font = uiFont(700, 42);
    x.fillStyle = "#c8c8cd";
    x.textAlign = "center";
    x.textBaseline = "middle";
    const y0 = H + pad + strip / 2 - (lines.length - 1) * lh / 2;
    lines.forEach((l, i) => x.fillText(l, c.width / 2, y0 + i * lh));
    return c;
}
const canvasBlob = (c) => new Promise((res) => c.toBlob(res, "image/png"));

/* 저장 대상 표시 (나열이면 말 개수 안내, 비었으면 버튼 끔) */
function saveSrcVis() {
    const rowMode = state.saveSrc === "row", empty = rowMode && !row.length;
    document.querySelectorAll("#saveSrc button").forEach((b) => b.classList.toggle("on", b.dataset.v === state.saveSrc));
    const sh = document.getElementById("saveSrcHint");
    sh.hidden = !rowMode;
    sh.textContent = empty ? t("rowEmpty") : t("saveRowHint").replace("{n}", row.length);
    sh.classList.toggle("warn", empty);
    document.getElementById("pngBtn").disabled = empty;
    if (typeof acrylSaveUISync === "function") { acrylRefresh(); acrylSaveUISync(); }   // 3D도 같은 대상으로
}

async function savePng() {
    const btn = document.getElementById("pngBtn");
    const size = document.getElementById("pngFileSize");
    if (state.saveSrc === "row") {
        if (row.length) await saveRowPng(btn, size);
        return;
    }
    busy(btn, true);
    try {
        await ensureFonts(state.name);
        const blob = await canvasBlob(pngCanvas());
        download(blob, `pnc-bg-chess_${safeName()}.png`);
        showFileSize(size, blob);
    } finally { busy(btn, false); }
}

/* =========================================
   시작
   ========================================= */
(async function init() {
    const savedTheme = store.get(KEY + "-theme");
    const saved = store.get(KEY + "-lang");
    const nav = (navigator.language || "ko").toLowerCase();
    state.lang = I18N[saved] ? saved : (nav.startsWith("ja") ? "ja" : nav.startsWith("zh-tw") || nav.startsWith("zh-hk") ? "zh-TW"
        : nav.startsWith("zh") ? "zh-CN" : nav.startsWith("en") ? "en" : "ko");
    state.saveSrc = store.get(KEY + "-savesrc") === "row" ? "row" : "front";

    loadPiece();
    await preload();
    const blob = await imgDB.get();
    if (blob) { const im = await blobToImage(blob); if (im) { setLayerImage(LAYER.char, im); state.imgBlob = blob; } }
    const bgBlob = await imgDB.get("bg");
    if (bgBlob) { const im = await blobToImage(bgBlob); if (im) { state.bgImg = im; state.bgBlob = bgBlob; } }
    document.getElementById("lowRes").hidden = true;
    await loadRow();
    bindInputs();
    bindRow();
    bindAcryl();
    setTarget("char");
    document.getElementById("ownerInput").value = state.owner || "";
    document.getElementById("winColor").value = state.winColor || WIN_COLOR;
    setTheme(["light", "gray", "dark"].includes(savedTheme) ? savedTheme : "gray");
    applyLang();
    draw();
    if (store.get(KEY + "-notice-hide") !== "1") openNotice();
})();

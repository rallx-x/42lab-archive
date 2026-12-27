/* =========================================
   pnc-bg-card — 뉴럴 클라우드 보드게임 카드 메이커
   카드 크기 2600 × 3600 (TCG 63 × 88mm 기준)
   ========================================= */
const WIN_COLOR = "#3a3b42";   // 캐릭터 창 기본 안쪽 색

const W = 2600, H = 3600;
const A = "assets/";

/* ---------- 이름 칸 규칙 (채운 샘플에서 측정) ---------- */
const NAME_RULE = {
    size: 300,          // 기본 글자 크기
    maxLen: 6,          // 최대 글자 수
    dx: 36,             // 왼쪽 꺾쇠 → 글자 시작
    dyTop: 17,          // 왼쪽 꺾쇠 윗선 → 글자 윗선
    bottom: 3311,       // 글자 아랫선 기준
    underline: 0.728,   // 노란 줄 = 글자 폭 × 0.728
    gapToClass: 40,     // 제공클래스 아이콘과 최소 간격
    shadow: { y: 14, blur: 24, color: "rgba(0,0,0,0.85)" },
};

const CLASS_KEYS = ["d", "a", "s", "m", "sp"];

/* ---------- 상태 ---------- */
const state = {
    lang: "ko",
    side: "front",
    name: "",
    nameCustom: false,    // 직접 쓴 이름인지 (아니면 언어별 "이름")
    page: 0,
    req: ["sp", "m", "d", ""],
    giveL: "",
    giveR: "sp",
    force: 3,
    comboL: 0,
    comboR: 0,
    rules: true,          // 룰북 규칙 지키기
    img: null,
    imgScale: 1,
    imgX: 0,
    imgY: 0,
    owner: "",            // 커미션주 표기 (비우면 표기 안 함)
    winColor: WIN_COLOR,  // 캐릭터 창 안쪽 색 (투명 이미지 뒤)
};

let M = null;           // manifest
const IMG = {};         // 불러온 그림
let WIN = null;         // 캐릭터 창 범위

const t = (k) => I18N[state.lang][k];

/* 이름: 띄어쓰기는 글자 수에 안 셈 (예: "노아 라크루아" = 6자) */
function charCost(ch) {
    if (!ch.trim()) return 0;
    if (/[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF]/.test(ch)) return 6 / 7;   // 한자 7자
    if (/[A-Za-z0-9]/.test(ch)) return 6 / 9;                                      // 영어 9자
    if (/[!-~]/.test(ch)) return 6 / 9;                                             // 기호
    return 1;                                                                        // 한글·가나 6자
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
/* 키 이름은 모두 "bg-card." 로 시작 (42LAB 등 다른 사이트 키와 안 겹치게) */
const STORE_PREFIX = "bg-card.";
const store = {
    get(k) { try { return localStorage.getItem(STORE_PREFIX + k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(STORE_PREFIX + k, v); } catch { /* 없으면 그냥 넘어감 */ } },
    keys() {
        try { return Object.keys(localStorage).filter((k) => k.startsWith(STORE_PREFIX)).map((k) => k.slice(STORE_PREFIX.length)); }
        catch { return []; }
    },
};
/* 예전 키(pnc-bg-…) → 새 키(bg-card.…)로 한 번 옮기기 */
(function migrateStore() {
    try {
        Object.keys(localStorage).filter((k) => k.startsWith("pnc-bg-")).forEach((k) => {
            const nk = k === "pnc-bg-card" ? "card" : k.slice("pnc-bg-".length);
            if (localStorage.getItem(STORE_PREFIX + nk) === null) localStorage.setItem(STORE_PREFIX + nk, localStorage.getItem(k));
            localStorage.removeItem(k);
        });
    } catch { /* 저장소를 못 쓰면 그냥 넘어감 */ }
})();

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
    const files = new Set();
    ["frame_main", "frame_deco", "title", "window_mask", "name_bracket_left", "name_bracket_right", "name_underline",
        "force_base", "force_ring", "combo_left_base", "combo_left_ring", "combo_right_base", "combo_right_ring"]
        .forEach((k) => files.add(P[k].file));
    Object.values(P.force_icons).forEach((v) => files.add(v.file));
    Object.keys(M.class_files).forEach((f) => files.add(f));
    files.add(M.back.background);      // 영상에서 카드가 뒤집혔을 때만 씀 (로고는 넣지 않음)
    await Promise.all([...files].map(async (f) => { IMG[f] = await loadImg(A + f); }));
    WIN = P.window_mask;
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
/* 화면 언어의 글꼴을 먼저 (한국어 글꼴에 없는 일본·중국 한자가 다른 굵기 글꼴로 대신 그려지지 않게) */
const UI_FAMILY = { ja: "Noto Sans JP", "zh-CN": "Noto Sans SC", "zh-TW": "Noto Sans TC" };
const uiFont = (w, size) => {
    const first = UI_FAMILY[state.lang] || "Noto Sans KR";
    const rest = ["Noto Sans KR", "Noto Sans JP", "Noto Sans SC", "Noto Sans TC"].filter((f) => f !== first);
    return `${w} ${size}px "${first}", ${rest.map((f) => `"${f}"`).join(", ")}, sans-serif`;
};

async function ensureFonts(text) {
    try {
        await Promise.all([
            document.fonts.load(nameFont(100, text), text || "가"),
            document.fonts.load(uiFont(700, 40), COPYRIGHT + t("made") + ownerLine([state.owner, ...row.map((r) => r.data.owner)])),
            document.fonts.load(uiFont(400, 40), t("backNotice")),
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
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d");
    // 창 안을 먼저 채움 (배경이 투명한 이미지여도 뒤가 비쳐 보이지 않게)
    o.fillStyle = state.winColor || WIN_COLOR;
    o.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    if (state.img) {
        const im = state.img;
        const cover = Math.max(WIN.w / im.width, WIN.h / im.height);
        const s = cover * state.imgScale;
        const dw = im.width * s, dh = im.height * s;
        o.drawImage(im, WIN.x + (WIN.w - dw) / 2 + state.imgX, WIN.y + (WIN.h - dh) / 2 + state.imgY, dw, dh);
    }
    o.globalCompositeOperation = "destination-in";
    put(o, WIN);
    ctx.drawImage(off, 0, 0);
}

function drawName(ctx) {
    const P = M.parts, R = NAME_RULE;
    const BL = P.name_bracket_left, BR = P.name_bracket_right, UL = P.name_underline;
    const text = limitName(state.name.trim(), R.maxLen).trim();
    const LX = BL.x + R.dx, TOP = BL.y + R.dyTop;
    const maxRight = P.class_slots.give_left.d.x - R.gapToClass - BR.w;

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

    // 노란 줄 → 글자(그림자) → 오른쪽 꺾쇠
    const im = IMG[UL.file];
    if (im) ctx.drawImage(im, UL.x, UL.y, Math.max(40, inkW * R.underline), UL.h);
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
    if (br) ctx.drawImage(br, LX + inkW, BR.y, BR.w, BR.h);
}

function drawClass(ctx, slot, key) {
    if (!key) return;
    const v = M.parts.class_slots[slot][key];
    if (v) put(ctx, v, v.w, v.h);
}

function drawAbility(ctx, slot, n) {
    if (!n) return;
    const P = M.parts;
    put(ctx, P[slot + "_base"]);
    const ic = P[slot + "_icons"][String(n)];
    if (ic) put(ctx, ic, ic.w, ic.h);
    put(ctx, P[slot + "_ring"]);
}

/* 커미션주 표기: 이름·아이디만 받고 ⓒ는 자동으로 붙임 (여러 장이면 겹치지 않게 모아서) */
function ownerLine(list = [state.owner]) {
    const names = [...new Set(list.map((s) => String(s || "").replace(/^\s*(ⓒ|©|\(c\))\s*/i, "").trim()).filter(Boolean))];
    return names.length ? `ⓒ${names.join(" / ")}` : "";
}
const creditLine = () => `${COPYRIGHT}  |  ${t("made")} ${AUTHOR}`;

function renderFront(ctx) {   // 카드에는 크레딧을 넣지 않음 (PNG는 카드 아래, PDF는 재단선 바깥에)
    const P = M.parts;
    ctx.clearRect(0, 0, W, H);
    drawCharacter(ctx);
    put(ctx, P.frame_main);
    put(ctx, P.frame_deco);
    put(ctx, P.title);
    drawName(ctx);
    // 제공클래스가 1개뿐이면 실물처럼 오른쪽 칸에 놓음
    const gives = [state.giveL, state.giveR].filter(Boolean);
    if (gives.length === 1) drawClass(ctx, "give_right", gives[0]);
    else { drawClass(ctx, "give_left", state.giveL); drawClass(ctx, "give_right", state.giveR); }
    state.req.forEach((k, i) => drawClass(ctx, "cond_" + (i + 1), k));
    drawAbility(ctx, "combo_right", state.comboR);
    drawAbility(ctx, "combo_left", state.comboL);
    drawAbility(ctx, "force", state.force);
}

/* 뒷면: 사이트에서는 저장·미리보기하지 않음. 영상에서 카드가 뒤집힐 때만 배경 그림을 씀.
   공식 타이틀 로고는 넣지 않음 (로고 파일은 저장소에만 남겨 둠) */
function renderBack(ctx) {
    ctx.clearRect(0, 0, W, H);
    const bg = IMG[M.back.background];
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
}

/* ---------- 미리보기 ---------- */
const canvas = document.getElementById("card");
const ctx = canvas.getContext("2d");
let pending = false;
/* ---------- 만들던 카드 기억하기 ---------- */
const SAVE_KEYS = ["name", "nameCustom", "req", "giveL", "giveR", "force", "comboL", "comboR", "imgScale", "imgX", "imgY", "owner", "winColor", "page"];
let saveTimer = null;
function saveCard() {
    if (typeof rowEditSync === "function" && rowEditSync()) return;   // 나열 카드 편집 중이면 그 카드에 반영
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        const o = {};
        SAVE_KEYS.forEach((k) => (o[k] = state[k]));
        store.set("card", JSON.stringify(o));
    }, 300);
}
function loadCard() {
    try {
        const o = JSON.parse(store.get("card") || "null");
        if (!o) return;
        SAVE_KEYS.forEach((k) => { if (k in o) state[k] = o[k]; });
    } catch { /* 깨진 기록은 무시 */ }
}

/* 캐릭터 이미지는 크기가 커서 IndexedDB에 따로 보관 */
const imgDB = {
    open() {
        return new Promise((res, rej) => {
            try {
                const r = indexedDB.open("pnc-bg-card", 1);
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
    async keys() {
        try {
            const db = await this.open();
            return await new Promise((res) => {
                const q = db.transaction("img").objectStore("img").getAllKeys();
                q.onsuccess = () => res(q.result || []);
                q.onerror = () => res([]);
            });
        } catch { return []; }
    },
    async clearAll() {
        try {
            const db = await this.open();
            await new Promise((res) => {
                const tx = db.transaction("img", "readwrite");
                tx.objectStore("img").clear();
                tx.oncomplete = tx.onerror = () => res();
            });
        } catch { /* 무시 */ }
    },
    async putWait(blob, key) {
        const db = await this.open();
        await new Promise((res, rej) => {
            const tx = db.transaction("img", "readwrite");
            tx.objectStore("img").put(blob, key);
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error);
        });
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
    saveCard();
    if (pending || !M) return;
    pending = true;
    requestAnimationFrame(() => {
        pending = false;
        renderFront(ctx);
    });
}

/* =========================================
   조작 패널
   ========================================= */
const PICKERS = [];   // { group, el, get }

function makePicker(group, el, options, get, set) {
    el.innerHTML = "";
    options.forEach((o) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pick";
        b.dataset.v = String(o.value);
        b.title = o.label();
        if (o.thumb) {
            const i = document.createElement("img");
            i.src = o.thumb; i.alt = "";
            if (o.ability) i.className = "ab-thumb";
            b.appendChild(i);
        } else {
            b.textContent = o.label();
            b.dataset.i18nNone = "1";
        }
        b.addEventListener("click", () => {
            if (b.classList.contains("locked")) return;
            set(o.value);
            if (state.rules) enforceRules(state, group);
            refreshPickers();
            draw();
        });
        el.appendChild(b);
    });
    el._options = options;
    PICKERS.push({ group, el, get });
}

function refreshPickers() {
    const L = state.rules ? lockedOptions(state) : {};
    PICKERS.forEach(({ group, el, get }) => {
        const lock = L[group];
        [...el.children].forEach((b) => {
            const v = b.dataset.v;
            b.classList.toggle("on", v === String(get()));
            const locked = lock === "all" ? v !== String(get()) && v !== "" && v !== "0"
                : Array.isArray(lock) && lock.includes(v === "0" ? 0 : v) && v !== String(get());
            b.classList.toggle("locked", !!locked);
        });
    });
}

const NONE = { value: "", label: () => t("none") };
const NONE0 = { value: 0, label: () => t("none") };
function buildPickers() {
    PICKERS.length = 0;
    const CLS_FILE = { d: "guard", a: "warrior", s: "sniper", m: "medic", sp: "specialist", all: "all" };
    const cls = CLASS_KEYS.map((k) => ({ value: k, label: () => t("classes")[k], thumb: `${A}class/${CLS_FILE[k]}.png` }));
    const all = { value: "all", label: () => "ALL", thumb: `${A}class/all.png` };
    const icons = Array.from({ length: 11 }, (_, i) => ({
        value: i + 1, ability: true,
        label: () => t("icons")[i],
        thumb: A + M.parts.force_icons[String(i + 1)].file,
    }));

    const wrap = document.getElementById("reqPickers");
    wrap.innerHTML = "";
    state.req.forEach((_, i) => {
        const row = document.createElement("div");
        row.className = "req-row";
        const num = document.createElement("span");
        num.className = "num"; num.dataset.slot = i + 1;
        const pk = document.createElement("div");
        pk.className = "picker";
        row.append(num, pk);
        wrap.appendChild(row);
        makePicker("req" + i, pk, [NONE, ...cls], () => state.req[i], (v) => (state.req[i] = v));
    });
    makePicker("giveL", document.getElementById("giveL"), [NONE, ...cls], () => state.giveL, (v) => (state.giveL = v));
    makePicker("giveR", document.getElementById("giveR"), [NONE, ...cls, all], () => state.giveR, (v) => (state.giveR = v));
    makePicker("force", document.getElementById("forcePick"), [NONE0, ...icons], () => state.force, (v) => (state.force = v));
    makePicker("comboL", document.getElementById("comboL"), [NONE0, ...icons], () => state.comboL, (v) => (state.comboL = v));
    makePicker("comboR", document.getElementById("comboR"), [NONE0, ...icons], () => state.comboR, (v) => (state.comboR = v));
    refreshPickers();
}

/* ---------- 앞면 페이지 (1 이미지·이름 / 2 요구 조건·제공 클래스 / 3 능력) ---------- */
const PAGE_COUNT = 3;
let inRowTab = false;
let rowPos = 0;
let rowLastPos = 1;      // 나열에서 마지막으로 보던 편집 페이지
const pageList = () => (inRowTab ? ["row", 0, 1, 2] : [0, 1, 2]);
const curPos = () => (inRowTab ? rowPos : state.page);

function setPage(n) {
    const list = pageList();
    n = Math.max(0, Math.min(list.length - 1, n));
    if (inRowTab && rowEdit < 0) n = 0;                 // 카드가 없으면 나열 페이지만
    if (inRowTab) { rowPos = n; if (n > 0) rowLastPos = n; } else state.page = n;
    const key = String(list[n]);
    document.querySelectorAll(".page").forEach((el) => (el.hidden = el.dataset.page !== key));
    document.getElementById("randomBox").hidden = key === "row";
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
    saveCard();
}

/* ---------- 새 카드 (처음 상태로) ---------- */
function newCard() {
    Object.assign(state, {
        name: t("defaultName"), nameCustom: false,
        req: ["", "", "", ""], giveL: "", giveR: "", force: 0, comboL: 0, comboR: 0,
        img: null, imgBlob: null, imgScale: 1, imgX: 0, imgY: 0, owner: "", winColor: WIN_COLOR,
    });
    if (state.rules) enforceRules(state, "");
    imgDB.clear(currentImgKey());
    document.getElementById("nameInput").value = state.name;
    document.getElementById("ownerInput").value = "";
    document.getElementById("winColor").value = WIN_COLOR;
    document.getElementById("imgScale").value = 1;
    document.getElementById("lowRes").hidden = true;
    refreshPickers();
    setPage(0);
    draw();
}

function rollRandom() {
    const r = state.rules ? balancedRandom() : chaosRandom();
    Object.assign(state, r);
    refreshPickers();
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
    document.getElementById("dontShow").checked = store.get("notice-hide") === "1";
    document.getElementById("noticeModal").hidden = false;
}

function setTheme(v) {
    document.documentElement.dataset.theme = v;
    document.querySelectorAll("#themeSeg button").forEach((b) => b.classList.toggle("on", b.dataset.themeV === v));
    store.set("theme", v);
}

/* ---------- 언어 ---------- */
function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("#langSeg button").forEach((b) => b.classList.toggle("on", b.dataset.lang === state.lang));
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    document.getElementById("nameInput").placeholder = t("namePh");
    document.getElementById("ownerInput").placeholder = t("ownerPh");
    if (!state.nameCustom) {
        state.name = t("defaultName");
        document.getElementById("nameInput").value = state.name;
    }
    if (document.getElementById("pageTitle")) setPage(state.page);
    document.querySelectorAll(".req-row .num").forEach((el) => {
        el.textContent = state.lang === "en" ? `${t("reqSlot")} ${el.dataset.slot}` : `${el.dataset.slot}${t("reqSlot")}`;
    });
    document.querySelectorAll(".picker").forEach((pk) => {
        if (!pk._options) return;
        [...pk.children].forEach((b, i) => {
            const o = pk._options[i];
            b.title = o.label();
            if (b.dataset.i18nNone) b.textContent = o.label();
        });
    });
    if (!document.getElementById("noticeModal").hidden) { noticeLang = state.lang; renderNotice(); }
    document.getElementById("footCredit").innerHTML =
        `<div>${COPYRIGHT}  ·  ${t("made")} ${AUTHOR}</div><div>${t("footNotice")}</div>` +
        `<div>${t("contact")} <a href="mailto:${CONTACT}">${CONTACT}</a></div>`;
    ensureFonts(state.name).then(draw);
}

/* ---------- 탭 ---------- */
function setTab(tab) {
    if (tab !== "row" && inRowTab) {
        inRowTab = false;
        rowEditEnd();
        moveEditor(false);
        setPage(state.page || 0);
    }
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    document.querySelectorAll(".tab-body").forEach((b) => (b.hidden = b.dataset.body !== tab));
    if (tab === "save") { spinModeVis(); ensureFonts(state.name).then(spinPreviewStart); } else spinPreviewStop();
    if (tab === "row" && !inRowTab) {
        inRowTab = true;
        moveEditor(true);
        if (row.length && rowEdit < 0) rowEditStart(0);
        setPage(0);
    }
}

/* ---------- 회전 영상 ---------- */
let spinModeVis = () => {};
function setSpinBg(v, fromPicker) {
    spinState.bg = v;
    document.querySelectorAll("#bgSwatches button").forEach((b) => b.classList.toggle("on", b.dataset.bg === v && !fromPicker));
    document.querySelector(".color-pick").classList.toggle("on", !!fromPicker);
    store.set("spinbg", v);
}
function bindSpin() {
    document.getElementById("bgSwatches").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-bg]");
        if (b) setSpinBg(b.dataset.bg, false);
    });
    const pick = document.getElementById("bgColor");
    pick.addEventListener("input", () => setSpinBg(pick.value, true));
    let showLen = () => {}, syncSpeed = () => {};
    const len = document.getElementById("spinLen");
    const lv = document.getElementById("spinLenVal");
    // 길이 표시: 회전 말고 다른 모션은 속도가 반영된 실제 길이
    showLen = () => { lv.textContent = `${spinSeconds()}s`; };
    len.addEventListener("input", () => { spinState.seconds = parseFloat(len.value); showLen(); });
    // 속도: 회전은 바퀴 수, 다른 모션은 빠르기 (따로 기억)
    syncSpeed = () => {
        const v = spinState.motion === "spin" ? String(spinState.turns) : spinState.pace;
        document.querySelectorAll("#spinSpeed button").forEach((x) => x.classList.toggle("on", x.dataset.turns === v));
        showLen();
    };
    document.getElementById("spinSpeed").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-turns]");
        if (!b) return;
        if (spinState.motion === "spin") {
            spinState.turns = Number(b.dataset.turns);
            store.set("spinturns", b.dataset.turns);
        } else {
            spinState.pace = b.dataset.turns;
            store.set("spin-pace", b.dataset.turns);
            spinPreviewStart();
        }
        syncSpeed();
    });
    const leanIn = document.getElementById("spinLeanIn"), leanVal = document.getElementById("spinLeanVal");
    const setLean = (v) => { SPIN.lean = v * Math.PI / 180; leanIn.value = v; leanVal.textContent = `${v}°`; store.set("spinlean", String(v)); };
    leanIn.addEventListener("input", () => setLean(Number(leanIn.value)));
    setLean(Number(store.get("spinlean") ?? 18));
    document.getElementById("spinDir").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-dir]");
        if (!b) return;
        spinState.dir = Number(b.dataset.dir);
        document.querySelectorAll("#spinDir button").forEach((x) => x.classList.toggle("on", x === b));
        store.set("spindir", b.dataset.dir);
    });
    const sd = store.get("spindir");
    if (sd) document.querySelector(`#spinDir button[data-dir="${sd}"]`)?.click();
    const seg = (id, key, after) => {
        const el = document.getElementById(id);
        el.addEventListener("click", (e) => {
            const b = e.target.closest("button[data-v]");
            if (!b) return;
            spinState[key] = b.dataset.v;
            el.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
            store.set("spin-" + key, b.dataset.v);
            after && after();
            spinPreviewStart();
        });
        const sv = store.get("spin-" + key);
        if (sv) { spinState[key] = sv; el.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x.dataset.v === sv)); }
    };
    let syncExit = () => {}, syncSpread = () => {};
    const modeVis = () => {
        const spin = spinState.motion === "spin";
        document.querySelectorAll(".spin-only").forEach((el) => (el.hidden = !spin));
        document.getElementById("spinModeRow").hidden = !spin || spinState.source !== "row";
        document.querySelectorAll(".motion-opt").forEach((el) => (el.hidden = !el.dataset.motions.split(" ").includes(spinState.motion)));
        syncExit(); syncSpread(); syncSpeed();
        // 저장 대상: 낱장 / 나열 (나열이면 PNG는 ZIP)
        const rowMode = spinState.source === "row", empty = rowMode && !row.length;
        const sh = document.getElementById("saveSrcHint");
        sh.hidden = !rowMode;
        sh.textContent = empty ? t("rowEmpty") : t("saveRowHint").replace("{n}", row.length);
        sh.classList.toggle("warn", empty);
        document.getElementById("pngFront").textContent = rowMode ? t("savePngZip") : t("savePngFront");
        document.getElementById("pngFront").disabled = empty;
        document.getElementById("pdfBtn").disabled = empty;
        const hint = document.getElementById("motionHint");
        const need = ["fan", "slide", "baccarat"].includes(spinState.motion) ? 2 : 0;
        const ok = !empty && (need === 0 || (rowMode && row.length >= need));
        hint.hidden = need === 0 || ok;
        hint.textContent = t("slideNeed");
        ["mp4Btn", "gifBtn"].forEach((id) => (document.getElementById(id).disabled = !ok));
        hint.classList.toggle("warn", !ok);
    };
    spinModeVis = modeVis;
    seg("spinMotion", "motion", modeVis);
    seg("spinSrc", "source", modeVis);
    seg("spinMode", "mode");
    seg("spinRatio", "ratio");
    seg("spinCross", "cross");
    seg("spinOrder", "order");
    seg("spinShoeFrom", "shoeFrom");
    seg("spinRiseFrom", "riseFrom");
    seg("spinFlip", "flipSpeed");
    seg("spinGifSize", "gifSize");
    const pv = store.get("spin-pace");
    if (pv) spinState.pace = pv;
    const fa = document.getElementById("spinFanAngle"), faVal = document.getElementById("spinFanAngleVal");
    const showFan = () => { faVal.textContent = `${Math.round(fanStep() * 180 / Math.PI)}°`; };
    const fs = store.get("spin-fanAngle");
    if (fs) spinState.fanAngle = Number(fs);
    fa.value = spinState.fanAngle; showFan();
    fa.addEventListener("input", () => {
        spinState.fanAngle = Number(fa.value);
        store.set("spin-fanAngle", fa.value);
        showFan();
    });
    // 나가기 · 펼침 정도는 모션마다 따로 기억 (슈/교차, 부채꼴/일자)
    const exitKey = () => (spinState.motion === "shoe" ? "shoeExit" : "crossExit");
    const spreadKey = () => (spinState.motion === "fan" ? "spreadFan" : "spreadSlide");
    ["shoeExit", "crossExit", "spreadFan", "spreadSlide"].forEach((k) => {
        const v = store.get("spin-" + k);
        if (v !== null && v !== undefined && v !== "") spinState[k] = k.startsWith("spread") ? Number(v) : v;
    });
    syncExit = () => document.querySelectorAll("#spinExit button").forEach((x) => x.classList.toggle("on", x.dataset.v === spinState[exitKey()]));
    syncSpread = () => (document.getElementById("spinSpread").value = spinState[spreadKey()]);
    document.getElementById("spinExit").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (!b) return;
        spinState[exitKey()] = b.dataset.v;
        store.set("spin-" + exitKey(), b.dataset.v);
        syncExit();
        spinPreviewStart();
    });
    document.getElementById("spinSpread").addEventListener("input", (e) => {
        spinState[spreadKey()] = Number(e.target.value);
        store.set("spin-" + spreadKey(), e.target.value);
    });
    syncExit(); syncSpread();
    modeVis();
    const st = store.get("spinturns");
    if (st) spinState.turns = Number(st);
    syncSpeed();
    const saved = store.get("spinbg");
    if (saved) {
        const preset = [...document.querySelectorAll("#bgSwatches button")].some((b) => b.dataset.bg === saved);
        if (!preset) pick.value = saved;
        setSpinBg(saved, !preset);
    } else setSpinBg("#2f3035", false);

    const prog = document.getElementById("spinProg");
    const run = async (btn, fn, label) => {
        const others = [document.getElementById("mp4Btn"), document.getElementById("gifBtn")];
        others.forEach((b) => (b.disabled = true));
        btn.textContent = t("spinWorking");
        prog.hidden = false;
        try {
            await ensureFonts(state.name);
            const { blob, ext } = await fn((p) => (prog.firstElementChild.style.width = `${Math.round(p * 100)}%`));
            download(blob, `pnc-bg-card_spin_${safeName()}.${ext}`);
            // 올릴 곳 용량 제한을 가늠할 수 있게 파일 크기 표시
            const fsz = document.getElementById("spinFileSize");
            fsz.textContent = t("fileSize").replace("{s}", (blob.size / 1048576).toFixed(1) + "MB").replace("{e}", ext.toUpperCase());
            fsz.hidden = false;
        } catch (err) {
            console.warn(err);
            document.getElementById("spinNoGL").hidden = false;
        } finally {
            others.forEach((b) => (b.disabled = false));
            btn.textContent = label;
            prog.hidden = true;
            prog.firstElementChild.style.width = "0";
        }
    };
    const mp4 = document.getElementById("mp4Btn"), gif = document.getElementById("gifBtn");
    mp4.addEventListener("click", () => run(mp4, saveSpinVideo, "MP4"));
    gif.addEventListener("click", () => run(gif, saveSpinGif, "GIF"));
}

/* ---------- 캐릭터 이미지 ---------- */
function setCharImage(im) {
    state.img = im;
    const ratio = Math.min(im.width / WIN.w, im.height / WIN.h);
    document.getElementById("lowRes").hidden = ratio >= 0.5;
}

function resetImage() {
    state.imgScale = 1; state.imgX = 0; state.imgY = 0;
    document.getElementById("imgScale").value = 1;
    draw();
}

function bindInputs() {
    document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    document.getElementById("randomBtn").addEventListener("click", rollRandom);
    document.getElementById("newBtn").addEventListener("click", newCard);
    document.getElementById("pagePrev").addEventListener("click", () => setPage(curPos() - 1));
    document.getElementById("pageNext").addEventListener("click", () => setPage(curPos() + 1));
    document.getElementById("pageTitle").addEventListener("click", () => { if (inRowTab && curPos() > 0) setPage(0); });
    document.getElementById("pageDots").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-p]");
        if (b) setPage(Number(b.dataset.p));
    });
    const rules = document.getElementById("rulesChk");
    rules.checked = state.rules;
    rules.addEventListener("change", () => {
        state.rules = rules.checked;
        store.set("rules", state.rules ? "1" : "0");
        if (state.rules) enforceRules(state, "");
        refreshPickers();
        draw();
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
    winColor.addEventListener("input", () => { state.winColor = winColor.value; draw(); saveCard(); });

    const ownerInput = document.getElementById("ownerInput");
    ownerInput.value = state.owner || "";
    ownerInput.addEventListener("input", () => {
        state.owner = ownerInput.value;
        saveCard();                       // 나열 카드 편집 중이면 그 카드에 반영됨
    });

    document.getElementById("imgInput").addEventListener("change", (e) => {
        const f = e.target.files[0];
        if (!f) return;
        blobToImage(f).then((im) => {
            if (!im) return;
            setCharImage(im);
            state.imgBlob = f;
            imgDB.put(f, currentImgKey());
            resetImage();
        });
        e.target.value = "";
    });
    document.getElementById("imgReset").addEventListener("click", resetImage);
    const sc = document.getElementById("imgScale");
    sc.addEventListener("input", () => { state.imgScale = parseFloat(sc.value); draw(); });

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
            // 카드 좌표에서 캐릭터 창 가운데 기준 위치
            mx: ((a.x + b.x) / 2 - r.left) * kk - (WIN.x + WIN.w / 2),
            my: ((a.y + b.y) / 2 - r.top) * kk - (WIN.y + WIN.h / 2),
        };
    };
    const startPinch = () => {
        const f = twoFingers();
        pinch = { ...f, s: state.imgScale, ox: state.imgX, oy: state.imgY };
        drag = null;
    };
    canvas.addEventListener("pointerdown", (e) => {
        if (!state.img || state.side !== "front") return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ }
        canvas.classList.add("dragging");
        if (pts.size === 2) startPinch();
        else if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, ox: state.imgX, oy: state.imgY };
    });
    canvas.addEventListener("pointermove", (e) => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pts.size >= 2) {
            const f = twoFingers();
            const s2 = Math.min(SCALE_MAX, Math.max(SCALE_MIN, pinch.s * f.d / Math.max(1, pinch.d)));
            const r = s2 / pinch.s;
            // 처음 손가락 사이에 있던 그림 지점이 지금 손가락 사이에 오도록
            state.imgScale = s2;
            state.imgX = f.mx - (pinch.mx - pinch.ox) * r;
            state.imgY = f.my - (pinch.my - pinch.oy) * r;
            sc.value = s2;
            draw();
        } else if (drag) {
            state.imgX = drag.ox + (e.clientX - drag.x) * k();
            state.imgY = drag.oy + (e.clientY - drag.y) * k();
            draw();
        }
    });
    const end = (e) => {
        pts.delete(e.pointerId);
        if (pts.size === 1) {
            // 한 손가락만 남으면 거기서부터 이어서 이동
            pinch = null;
            const [p] = [...pts.values()];
            drag = { x: p.x, y: p.y, ox: state.imgX, oy: state.imgY };
        } else if (pts.size === 0) {
            pinch = null; drag = null;
            canvas.classList.remove("dragging");
        }
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("wheel", (e) => {
        if (!state.img || state.side !== "front") return;
        e.preventDefault();
        state.imgScale = Math.min(4, Math.max(0.2, state.imgScale * (e.deltaY < 0 ? 1.05 : 1 / 1.05)));
        sc.value = state.imgScale;
        draw();
    }, { passive: false });

    // 언어 버튼
    const seg = document.getElementById("langSeg");
    seg.innerHTML = LANGS.map((l) => `<button type="button" data-lang="${l.code}">${l.short || l.label}</button>`).join("");
    seg.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-lang]");
        if (!b || b.dataset.lang === state.lang) return;
        state.lang = b.dataset.lang;
        store.set("lang", state.lang);
        applyLang();
    });

    // 테마 버튼 (라이트 · 딤 · 다크, 42LAB 과 같음)
    document.getElementById("themeSeg").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-theme-v]");
        if (!b) return;
        setTheme(b.dataset.themeV);
    });

    // 공지 창
    const modal = document.getElementById("noticeModal");
    document.getElementById("noticeTabs").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-nl]");
        if (b) { noticeLang = b.dataset.nl; renderNotice(); }
    });
    document.getElementById("noticeBtn").addEventListener("click", () => openNotice());
    const close = () => {
        if (document.getElementById("dontShow").checked) store.set("notice-hide", "1");
        else store.set("notice-hide", "");
        modal.hidden = true;
    };
    document.getElementById("noticeClose").addEventListener("click", close);
    document.getElementById("noticeOk").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });

    document.getElementById("pngFront").addEventListener("click", () => savePng());
    document.getElementById("pdfBtn").addEventListener("click", savePdf);
}

/* =========================================
   저장
   ========================================= */
function makeCard(side) {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    if (side === "front") renderFront(x); else renderBack(x);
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

/* 저장 대상이 나열인지 (나열 카드가 있을 때만) */
const saveRows = () => (spinState.source === "row" && row.length ? row : null);
/* 파일 이름에 넣을 카드 이름 (쓸 수 없는 글자는 뺌) */
const fileSafe = (v) => String(v || "").replace(/[\\/:*?"<>|\s]+/g, "").slice(0, 20) || "card";

/* 소장용 PNG 한 장: 카드(둥근 모서리) + 아래쪽 바깥에 크레딧 (지금 state 기준) */
function pngCanvas() {
    const card = makeCard("front");
    const own = ownerLine();
    const pad = 80, strip = own ? 240 : 170, r = 110;
    const c = document.createElement("canvas");
    c.width = W + pad * 2; c.height = H + pad + strip;
    const x = c.getContext("2d");
    x.fillStyle = "#17171a";
    x.fillRect(0, 0, c.width, c.height);
    x.save();
    x.beginPath();
    x.roundRect(pad, pad, W, H, r);
    x.clip();
    x.drawImage(card, pad, pad);
    x.restore();
    x.font = uiFont(700, 48);
    x.fillStyle = "#c8c8cd";
    x.textAlign = "center";
    x.textBaseline = "middle";
    if (own) {
        x.fillText(own, c.width / 2, H + pad + strip / 2 - 36);
        x.fillText(creditLine(), c.width / 2, H + pad + strip / 2 + 36);
    } else x.fillText(creditLine(), c.width / 2, H + pad + strip / 2);
    return c;
}
const canvasBlob = (c) => new Promise((res) => c.toBlob(res, "image/png"));

/* 소장용 PNG: 낱장은 한 장, 나열은 카드마다 앞면 PNG를 ZIP으로 묶어서 */
async function savePng() {
    const btn = document.getElementById("pngFront");
    busy(btn, true);
    const list = saveRows();
    try {
        if (list) {
            await ensureFonts(list.map((r) => r.data.name).join(""));
            const files = [];
            for (let i = 0; i < list.length; i++) {
                const blob = await canvasBlob(withCard(list[i], () => pngCanvas()));
                files.push({ name: `${i + 1}_${fileSafe(list[i].data.name)}.png`, blob });
            }
            download(await buildZip(files), `pnc-bg-card_row_${safeName()}.zip`);
        } else {
            await ensureFonts(state.name);
            download(await canvasBlob(pngCanvas()), `pnc-bg-card_${safeName()}.png`);
        }
    } finally { busy(btn, false); }
}

/* 인쇄용 PDF: 63×88mm + 재단 여백 3mm + 재단 표시 */
const PRINT = { trimW: 63, trimH: 88, bleed: 3, margin: 8, credit: 18 };   // credit: 재단 표시 아래 크레딧 띠 높이(mm)

/* 인쇄용 크레딧 띠: 재단선 바깥(재단 표시 아래)에 커미션주 → 저작권 · 제작 → 안내 문구 */
function printCreditStrip(wMm, hMm) {
    const k = H / PRINT.trimH;
    const c = document.createElement("canvas");
    c.width = Math.round(wMm * k); c.height = Math.round(hMm * k);
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    const own = ownerLine();
    const lines = [
        ...(own ? [{ text: own, size: 80, w: 700 }] : []),
        { text: COPYRIGHT, size: 80, w: 700 },
        { text: `${t("made")} ${AUTHOR}`, size: 80, w: 700 },
        { text: t("backNotice"), size: 62, w: 400 },
    ];
    const gap = 1.45, total = lines.reduce((s, l) => s + l.size * gap, 0);
    x.textAlign = "center";
    x.textBaseline = "middle";
    let y = (c.height - total) / 2;
    for (const l of lines) {
        x.font = uiFont(l.w, l.size);
        x.fillStyle = l.w === 700 ? "#222" : "#555";
        const tw = x.measureText(l.text).width, max = c.width * 0.96;
        if (tw > max) x.font = uiFont(l.w, l.size * max / tw);
        y += l.size * gap / 2;
        x.fillText(l.text, c.width / 2, y);
        y += l.size * gap / 2;
    }
    return c;
}

function bleedCanvas(card) {
    const k = H / PRINT.trimH;                          // px per mm (세로 기준)
    const bw = Math.round((PRINT.trimW + PRINT.bleed * 2) * k);
    const bh = Math.round((PRINT.trimH + PRINT.bleed * 2) * k);
    const ox = Math.round((bw - W) / 2), oy = Math.round(PRINT.bleed * k);
    const c = document.createElement("canvas");
    c.width = bw; c.height = bh;
    const x = c.getContext("2d");
    // 가장자리 픽셀을 늘려서 재단 여백 채우기
    x.drawImage(card, 0, 0, 1, H, 0, oy, ox, H);                       // 왼쪽
    x.drawImage(card, W - 1, 0, 1, H, ox + W, oy, bw - ox - W, H);     // 오른쪽
    x.drawImage(card, 0, 0, W, 1, ox, 0, W, oy);                       // 위
    x.drawImage(card, 0, H - 1, W, 1, ox, oy + H, W, bh - oy - H);     // 아래
    x.drawImage(card, 0, 0, 1, 1, 0, 0, ox, oy);
    x.drawImage(card, W - 1, 0, 1, 1, ox + W, 0, bw - ox - W, oy);
    x.drawImage(card, 0, H - 1, 1, 1, 0, oy + H, ox, bh - oy - H);
    x.drawImage(card, W - 1, H - 1, 1, 1, ox + W, oy + H, bw - ox - W, bh - oy - H);
    x.drawImage(card, ox, oy);
    return c;
}

function cropMarks() {
    const { trimW, trimH, bleed, margin } = PRINT;
    const L = margin + bleed, T = margin + bleed, R = L + trimW, B = T + trimH;
    const pw = trimW + (bleed + margin) * 2, ph = trimH + (bleed + margin) * 2;
    const g = 1, len = margin - g;  // 재단 여백 바깥 1mm 띄우고 표시
    return [
        [0, T, len, T], [0, B, len, B], [pw - len, T, pw, T], [pw - len, B, pw, B],
        [L, 0, L, len], [R, 0, R, len], [L, ph - len, L, ph], [R, ph - len, R, ph],
    ];
}

const toJpeg = (c) => new Promise((res) => c.toBlob(async (b) => res(new Uint8Array(await b.arrayBuffer())), "image/jpeg", 0.95));

async function savePdf() {
    const btn = document.getElementById("pdfBtn");
    busy(btn, true);
    const list = saveRows();
    await ensureFonts(list ? list.map((r) => r.data.name).join("") : state.name);
    const { trimW, trimH, bleed, margin } = PRINT;
    const markH = trimH + (bleed + margin) * 2;
    const pageW = trimW + (bleed + margin) * 2, pageH = markH + PRINT.credit;
    const pages = [];
    // 카드마다 1쪽: 카드는 크레딧 없이, 크레딧은 재단 표시 아래 바깥쪽 띠에
    const addCard = async () => {
        const bc = bleedCanvas(makeCard("front"));
        const cw = trimW + bleed * 2, strip = printCreditStrip(cw, PRINT.credit - 2);
        pages.push({
            pageW, pageH,
            img: { x: margin, y: margin, w: cw, h: trimH + bleed * 2 },
            jpeg: await toJpeg(bc), jpegW: bc.width, jpegH: bc.height,
            extra: [{ x: margin, y: markH, w: cw, h: PRINT.credit - 2, jpeg: await toJpeg(strip), jpegW: strip.width, jpegH: strip.height }],
            lines: cropMarks(),
        });
    };
    try {
        if (list) {
            for (const item of list) {
                const keep = {};
                [...ROW_KEYS, "img"].forEach((k) => (keep[k] = state[k]));
                Object.assign(state, { owner: "", winColor: WIN_COLOR }, JSON.parse(JSON.stringify(item.data)), { img: item.img });
                try { await addCard(); } finally { Object.assign(state, keep); }
            }
        } else await addCard();
        download(buildPdf(pages), `pnc-bg-card_print_${list ? "row_" : ""}${safeName()}.pdf`);
    } finally { busy(btn, false); }
}

/* =========================================
   시작
   ========================================= */
(async function init() {
    const savedTheme = store.get("theme");
    // 주소로 고른 언어(?lang=ja, /ja/ 등에서 넘어옴)가 먼저, 다음은 저장된 언어, 없으면 브라우저 언어
    const q = new URLSearchParams(location.search).get("lang");
    const fromUrl = q && LANGS.find((l) => l.path === q || l.code === q || (q === "ko" && l.code === "ko"));
    if (fromUrl) store.set("lang", fromUrl.code);
    const saved = store.get("lang");
    const nav = (navigator.language || "ko").toLowerCase();
    state.lang = (LANGS.some((l) => l.code === saved) && saved) || (nav.startsWith("ja") ? "ja" : nav.startsWith("zh-tw") || nav.startsWith("zh-hk") ? "zh-TW"
        : nav.startsWith("zh") ? "zh-CN" : nav.startsWith("en") ? "en" : "ko");
    state.rules = store.get("rules") !== "0";

    loadCard();
    await preload();
    const blob = await imgDB.get();
    if (blob) { const im = await blobToImage(blob); if (im) { setCharImage(im); state.imgBlob = blob; } }
    await loadRow();
    if (state.rules) enforceRules(state, "");
    buildPickers();
    bindInputs();
    bindSpin();
    bindRow();
    document.getElementById("imgScale").value = state.imgScale;
    document.getElementById("ownerInput").value = state.owner || "";
    document.getElementById("winColor").value = state.winColor || WIN_COLOR;
    setTheme(["light", "dim", "dark"].includes(savedTheme) ? savedTheme : "dim");   // 예전 "회색(gray)"은 딤으로
    applyLang();
    draw();
    if (store.get("notice-hide") !== "1") openNotice();
})();

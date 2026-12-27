/* =========================================
   회전 영상 — 카드를 우측 하단 모서리로 세워 팽이처럼 회전 (시안 F)
   - 화면: WebGL로 카드 한 장(앞/뒤) 그리기
   - 저장: MP4(브라우저 녹화) / GIF(직접 인코딩)
   ========================================= */

const SPIN = {
    lean: 18 * Math.PI / 180,   // 카드 기울기 (낮춤)
    tilt: -0.12,                // 살짝 위에서 내려다보기
    dist: 6,                    // 카메라 거리 (클수록 원근감 약함)
    cardW: 1,
    cardH: 3600 / 2600,
    texW: 1024, texH: 2048,     // 카드 그림 크기 (밉맵용 2의 거듭제곱, 세로로 늘려 담고 그릴 때 원래 비율로)
    mp4: { size: 1080, fps: 30, bitrate: 8_000_000 },
    gif: { size: 420, fps: 15 },
};

const spinState = { bg: "#2f3035", seconds: 4, turns: 1, dir: 1, ratio: "auto", source: "front", mode: "sync", motion: "spin", cross: "top", gifSize: "420",
    order: "lr", shoeFrom: "right", shoeExit: "through", crossExit: "back", riseFrom: "bottom", spreadFan: 0.5, spreadSlide: 1,
    fanAngle: 0.5, pace: "2", flipSpeed: "2" };

/* 회전 말고 다른 모션은 속도에 따라 실제 길이가 늘거나 줄어듦 (느리게 ×1.5 / 보통 / 빠르게 ×0.7) */
const PACE = { 1: 1.5, 2: 1, 3: 0.7 };
const fanStep = () => 0.04 + 0.34 * spinState.fanAngle;   // 부채꼴 카드 사이 각도 (약 2°~22°)
function spinSeconds() {
    return spinState.motion === "spin" ? spinState.seconds : Math.round(spinState.seconds * PACE[spinState.pace] * 10) / 10;
}

/* ---------- 3D 계산 ---------- */
function spinCorners(t) {
    const { lean, tilt, cardW: w, cardH: h } = SPIN;
    const cl = Math.cos(lean), sl = Math.sin(lean);
    const ct = Math.cos(t), st = Math.sin(t);
    const cx = Math.cos(tilt), sx = Math.sin(tilt);
    const out = [];
    // 왼위, 오위, 오아래(=회전 중심), 왼아래  (카드 좌표, 아래쪽이 +y)
    for (const [px, py] of [[-w, -h], [0, -h], [0, 0], [-w, 0]]) {
        // 1) 모서리로 세우기 (z축 회전)
        let x = px * cl - py * sl, y = px * sl + py * cl, z = 0;
        // 2) 세로축 회전
        const x2 = x * ct + z * st, z2 = -x * st + z * ct; x = x2; z = z2;
        // 3) 내려다보기
        const y3 = y * cx - z * sx, z3 = y * sx + z * cx; y = y3; z = z3;
        out.push([x, y, z]);
    }
    // 앞면이 보이는지 (법선 z)
    const nz = Math.cos(tilt) * Math.cos(t);
    return { pts: out, front: nz >= 0 };
}

/* 회전 전체가 화면에 들어가도록 크기·위치 계산 */
let SPIN_FIT = null;
function spinFit() {
    if (SPIN_FIT) return SPIN_FIT;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    const keep = SPIN.lean;
    SPIN.lean = 35 * Math.PI / 180;                       // 최대 기울기 기준으로 맞춤
    for (let i = 0; i < 180; i++) {
        const { pts } = spinCorners((i / 180) * Math.PI * 2);
        pts.forEach(([x, y, z]) => {
            const w = (SPIN.dist + z) / SPIN.dist;
            minX = Math.min(minX, x / w); maxX = Math.max(maxX, x / w);
            minY = Math.min(minY, y / w); maxY = Math.max(maxY, y / w);
        });
    }
    SPIN.lean = keep;
    const span = Math.max(maxX - minX, maxY - minY);
    const k = 1.7 / span;                                  // 화면의 85%
    SPIN_FIT = { k, ox: -(minX + maxX) / 2 * k, oy: -(minY + maxY) / 2 * k };
    return SPIN_FIT;
}

/* ---------- WebGL ---------- */
function makeSpinGL(canvas) {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const vs = `attribute vec4 p; attribute vec2 uv; varying vec2 v; void main(){ v = uv; gl_Position = p; }`;
    const fs = `precision mediump float; varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const lp = gl.getAttribLocation(prog, "p"), lu = gl.getAttribLocation(prog, "uv");
    gl.enableVertexAttribArray(lp); gl.enableVertexAttribArray(lu);
    gl.vertexAttribPointer(lp, 4, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 24, 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const tex = (img) => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        // 작게 그릴 때 미리 줄여 둔 그림(밉맵)을 써서 뭉개지거나 지글거리지 않게
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
    };
    return { gl, tex, front: null, back: null };
}

/* ---------- 비율 · 카드 목록 ---------- */
const RATIOS = { "1:1": 1, "4:3": 4 / 3, "16:9": 16 / 9, "21:9": 21 / 9 };
function spinCards() { return spinState.source === "row" && row.length ? row : null; }   // 저장 탭 맨 위 "대상"
function spinAspect() {
    if (spinState.ratio !== "auto") return RATIOS[spinState.ratio];
    if (spinState.motion === "fan") return RATIOS["16:9"];
    const n = (spinCards() || [0]).length;
    return n === 1 ? 1 : n <= 3 ? RATIOS["16:9"] : RATIOS["21:9"];
}
function spinSize(h) { const w = Math.round(h * spinAspect() / 2) * 2; return [w, h]; }

function spinDraw(G, t) {
    const { gl } = G;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!G.fronts) return;
    const A = gl.canvas.width / gl.canvas.height;
    const n = G.fronts.length;
    const { k, ox, oy } = spinFit();
    const s = Math.min(1, (2 * A * 0.92) / (n * 1.7));
    for (let c = 0; c < n; c++) {
        const tc = t - (spinState.mode === "wave" ? c * 0.6 * spinState.dir : 0);
        const { pts, front } = spinCorners(tc);
        const offX = (c - (n - 1) / 2) * 1.7 * s;
        const uv = front ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]];
        const v = [];
        for (const i of [0, 1, 2, 0, 2, 3]) {
            const [x, y, z] = pts[i];
            const w = (SPIN.dist + z) / SPIN.dist;
            v.push(((ox * s + offX) * w + x * k * s) / A, -(oy * s * w + y * k * s), 0, w, uv[i][0], uv[i][1]);
        }
        gl.bindTexture(gl.TEXTURE_2D, front ? G.fronts[c] : G.back);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
}


/* ---------- 부채꼴 · 일자 펼치기 (2D) ---------- */
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
/* 0~1 진행도 → 펼침 정도 (모였다 → 펼침 → 유지 → 모임) */
function spreadAmount(p, delay = 0) {
    const q = p - delay;
    if (q < 0.12) return 0;
    if (q < 0.42) return ease((q - 0.12) / 0.3);
    if (q < 0.72) return 1;
    if (q < 0.97) return 1 - ease((q - 0.72) / 0.25);
    return 0;
}

function drawQuad(G, tex, pts, A, flipU = false) {
    const { gl } = G;
    const uv = flipU ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
    const v = [];
    for (const i of [0, 1, 2, 0, 2, 3]) {
        const w = pts[i][2] || 1;                           // 원근 (세 번째 값이 있으면)
        v.push(pts[i][0] / A * w, pts[i][1] * w, 0, w, uv[i][0], uv[i][1]);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
}

/* 카드 네 꼭짓점 (가운데 cx,cy / 크기 w,h / 회전 a, 회전 중심 px,py) — y는 위가 + */
function cardPts(cx, cy, w, h, a, px, py) {
    const c = Math.cos(a), s = Math.sin(a);
    return [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([x, y]) => {
        const X = cx + x - px, Y = cy + y - py;
        return [px + X * c - Y * s, py + X * s + Y * c];
    });
}

/* 세로축으로 돌아가는 카드 (원근 포함) — 가운데 cx,cy / 각도 a */
function turnPts(cx, cy, w, h, a) {
    const c = Math.cos(a), s = Math.sin(a), D = 3.2;
    const edge = (sx) => {
        const x = sx * w / 2 * c, z = sx * w / 2 * s;
        const k = D / (D + z);                              // 가까운 쪽이 커 보임
        return [cx + x * k, h / 2 * k, 1 / k];
    };
    const [lx, lh, lw] = edge(-1), [rx, rh, rw] = edge(1);
    return { pts: [[lx, cy + lh, lw], [rx, cy + rh, rw], [rx, cy - rh, rw], [lx, cy - lh, lw]], front: c >= 0 };
}

/* 가운데 줄 자리 (슈·교차·뭉치 공통) */
function rowSlots(A, n, h) {
    const w = h * 2600 / 3600;
    const gap = Math.min(w * 1.04, (2 * A * 0.92 - w) / Math.max(1, n - 1));
    const left = -(w + gap * (n - 1)) / 2 + w / 2;
    return { w, xs: Array.from({ length: n }, (_, i) => left + gap * i) };
}

/* 삼각형 여러 개로 다각형 그리기 (볼록 다각형, 꼭짓점마다 uv) */
function drawPoly(G, tex, vs, A) {
    if (vs.length < 3) return;
    const { gl } = G;
    const v = [];
    for (let i = 1; i < vs.length - 1; i++) {
        for (const q of [vs[0], vs[i], vs[i + 1]]) v.push(q[0] / A, q[1], 0, 1, q[2], q[3]);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, v.length / 6);
}

/* 바카라 쪼기: 뒷면 카드의 오른쪽 아래 모서리를 접어 올려 앞면을 살짝 보여줌
   f = 0~1 (접힌 정도, 대각선 길이 기준) */
function drawSqueeze(G, front, back, cx, cy, w, h, f, A) {
    const corners = [[-w / 2, h / 2, 0, 0], [w / 2, h / 2, 1, 0], [w / 2, -h / 2, 1, 1], [-w / 2, -h / 2, 0, 1]];
    if (f <= 0.001) { drawPoly(G, back, corners.map(([x, y, u, v]) => [cx + x, cy + y, u, v]), A); return; }
    // 접는 선: 오른쪽 아래 모서리에서 대각선 방향으로 d만큼 들어간 곳
    const C = [w / 2, -h / 2], dirx = -w, diry = h, L = Math.hypot(dirx, diry);
    const nx = dirx / L, ny = diry / L, d = f * L;
    const side = (x, y) => (x - C[0]) * nx + (y - C[1]) * ny - d;   // <0 = 접히는 쪽
    const clip = (keepNeg) => {
        const out = [];
        for (let i = 0; i < 4; i++) {
            const a = corners[i], b = corners[(i + 1) % 4];
            const sa = side(a[0], a[1]), sb = side(b[0], b[1]);
            const ina = keepNeg ? sa < 0 : sa >= 0, inb = keepNeg ? sb < 0 : sb >= 0;
            if (ina) out.push(a);
            if (ina !== inb) {
                const t = sa / (sa - sb);
                out.push(a.map((va, k) => va + (b[k] - va) * t));
            }
        }
        return out;
    };
    // 남은 부분 (뒷면)
    drawPoly(G, back, clip(false).map(([x, y, u, v]) => [cx + x, cy + y, u, v]), A);
    // 접힌 부분: 선을 기준으로 뒤집어 올림 → 앞면이 좌우 반전된 모습으로 보임
    const flap = clip(true).map(([x, y, u, v]) => {
        const s = side(x, y);
        return [cx + x - 2 * s * nx, cy + y - 2 * s * ny, 1 - u, v];
    });
    drawPoly(G, front, flap, A);
}

/* 도착 순서 (왼→오 / 오→왼 / 가운데부터) */
function arrivalRank(n) {
    const idx = [...Array(n).keys()];
    const mid = (n - 1) / 2;
    const ord = spinState.order === "rl" ? idx.reverse()
        : spinState.order === "center" ? idx.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b)
        : idx;
    const rank = []; ord.forEach((c, r) => (rank[c] = r));
    return rank;
}

/* 카드 하나: 출발점 → 자리 → (나가기) 위치 계산 */
function flyPos(from, to, out, q, back) {
    // q: 들어오는 진행도, back: 나가는 진행도 (0~1)
    let x = from.x + (to.x - from.x) * q, y = from.y + (to.y - from.y) * q, a = from.a * (1 - q);
    if (back > 0) { x += (out.x - to.x) * back; y += (out.y - to.y) * back; a += out.a * back; }
    return { x, y, a };
}

function spinDraw2D(G, p) {
    const { gl } = G;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!G.fronts) return;
    const A = gl.canvas.width / gl.canvas.height;
    const n = G.fronts.length;
    const m = spinState.motion;

    if (m === "fan") {
        // 부채꼴: 1번(맨 왼쪽) 카드에서 오른쪽으로 차례로 펼침, 1번이 맨 위
        const s = spinState.spreadFan;
        const h = 1.2, w = h * 2600 / 3600;
        const step = fanStep();                                // 카드 사이 각도 (각도 막대)
        const R = h * (1.05 + 0.5 * s);                        // 회전 중심까지 거리 (간격 막대, 넓을수록 덜 겹침)
        const a0 = step * (n - 1) / 2;                         // 1번 카드 각도 (다 펼치면 가운데 정렬)
        const sp = spreadAmount(p);
        const angle = (i) => a0 - step * i * sp;
        // 다 펼쳤을 때 화면에 들어오도록 크기·위치 맞춤
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (let i = 0; i < n; i++) cardPts(0, 0, w, h, a0 - step * i, 0, -R).forEach(([x, y]) => {
            minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        });
        const k = Math.min(1, (2 * A * 0.9) / (maxX - minX), 1.8 / (maxY - minY));
        const ox = -(minX + maxX) / 2 * k, oy = -(minY + maxY) / 2 * k;
        for (let i = n - 1; i >= 0; i--) {
            const pts = cardPts(0, 0, w, h, angle(i), 0, -R).map(([x, y]) => [ox + x * k, oy + y * k]);
            drawQuad(G, G.fronts[i], pts, A);
        }
    } else if (m === "shoe") {
        // 슈: 고른 방향 화면 밖에서 한 장씩 날아와 가운데 줄에 안착 → 잠깐 멈춤 → 나가기
        const h = 1.25, { w, xs } = rowSlots(A, n, h);
        const rank = arrivalRank(n);
        const f = spinState.shoeFrom, through = spinState.shoeExit === "through";
        const dx = A + w, dy = 1 + h * 0.7;
        const start = (tx) => f === "left" ? { x: -dx, y: 1.3, a: 0.7 } : f === "top" ? { x: tx * 0.4, y: dy, a: 0.4 }
            : f === "bottom" ? { x: tx * 0.4, y: -dy, a: -0.4 } : { x: dx, y: 1.3, a: -0.7 };
        for (let i = 0; i < n; i++) {
            const st = 0.04 + rank[i] * (0.5 / Math.max(n, 2));
            const q = ease(clamp01((p - st) / 0.16));
            if (q <= 0) continue;
            const to = { x: xs[i], y: 0.03 }, from = start(xs[i]);
            let out, back;
            if (through) {                                     // 모두 함께 반대쪽으로 쓸려 나감
                const span = f === "left" || f === "right" ? 2 * A + w * 2 : 2 + h * 1.4;
                const sgn = f === "left" || f === "bottom" ? 1 : -1;
                out = f === "left" || f === "right" ? { x: xs[i] + sgn * span, y: 0.03, a: 0 } : { x: xs[i], y: 0.03 + sgn * span, a: 0 };
                back = ease(clamp01((p - 0.82) / 0.13));
            } else {                                           // 들어온 순서 반대로 왔던 길로 돌아감
                out = { x: from.x, y: from.y, a: from.a };
                back = ease(clamp01((p - 0.78 - (n - 1 - rank[i]) * 0.025) / 0.13));
            }
            const P = flyPos(from, to, out, q, back);
            drawQuad(G, G.fronts[i], cardPts(P.x, P.y, w, h, P.a, P.x, P.y), A);
        }
    } else if (m === "cross") {
        // 교차: 위·아래 번갈아 화면 밖에서 날아와 안착 → 잠깐 멈춤 → 나가기
        const h = 1.25, { w, xs } = rowSlots(A, n, h);
        const rank = arrivalRank(n);
        const first = spinState.cross === "bottom" ? -1 : 1;
        const through = spinState.crossExit === "through";
        for (let i = 0; i < n; i++) {
            const side = rank[i] % 2 ? -first : first;        // +1 위 / -1 아래
            const st = 0.04 + rank[i] * (0.42 / Math.max(n, 2));
            const q = ease(clamp01((p - st) / 0.18));
            if (q <= 0) continue;
            const tilt = side * 0.35 * (rank[i] % 2 ? -1 : 1);
            const sy = side * (1 + h * 0.65);
            const from = { x: xs[i], y: sy, a: tilt };
            const out = through ? { x: xs[i], y: -sy, a: -tilt } : from;
            const back = ease(clamp01((p - 0.8 - rank[i] * 0.025) / 0.12));
            const P = flyPos(from, { x: xs[i], y: 0.03 }, out, q, back);
            drawQuad(G, G.fronts[i], cardPts(P.x, P.y, w, h, P.a, P.x, P.y), A);
        }
    } else if (m === "rise") {
        // 뭉치: 화면 밖(아래/위)에서 더미가 돌면서 가운데로 → 자리로 퍼짐 → 다시 모여 나온 쪽으로
        const h = 1.25, { w, xs } = rowSlots(A, n, h);
        const fromTop = spinState.riseFrom === "top";
        const rise = clamp01(p / 0.36);
        const up = 1 - Math.pow(1 - rise, 3);                  // 빠르게 와서 천천히 멈춤
        const drop = ease(clamp01((p - 0.9) / 0.08));
        const y0 = (fromTop ? 1 : -1) * (1 + h * 0.6), ty = 0.03;
        const y = y0 + (ty - y0) * up + (y0 - ty) * drop;
        const ang = -(1 - up) * Math.PI * 4;                   // 두 바퀴 돌고 앞면으로 멈춤
        const gather = ease(clamp01((p - 0.8) / 0.09));
        for (let i = n - 1; i >= 0; i--) {                     // 첫 카드가 맨 위
            const mid = (n - 1) / 2;
            const st = 0.38 + Math.abs(i - mid) * 0.025;
            const sp = ease(clamp01((p - st) / 0.16)) * (1 - gather);
            const stackOff = (1 - sp) * (i - mid) * 0.012;     // 더미일 땐 살짝 어긋나게
            const x = stackOff + xs[i] * sp;
            const { pts, front } = turnPts(x, y - stackOff, w, h, ang);
            drawQuad(G, front ? G.fronts[i] : G.back, pts, A, !front);
        }
    } else if (m === "baccarat") {
        // 바카라: 뒷면으로 깔고 → 한 장씩 모서리를 쪼아 보고 뒤집기 (마지막 장은 길게 쪼기) → 정리
        const h = 1.25, { w, xs } = rowSlots(A, n, h);
        const dealEnd = 0.04 + (n - 1) * 0.04 + 0.12;
        // 공개 구간: 앞 카드는 짧게(1), 마지막 카드는 길게(3)
        const r0 = dealEnd + 0.02, r1 = 0.84;
        const wts = Array.from({ length: n }, (_, i) => (i === n - 1 ? 3 : 1));
        const tot = wts.reduce((a, b) => a + b, 0);
        let acc = r0;
        const sweep = ease(clamp01((p - 0.9) / 0.08));
        for (let i = 0; i < n; i++) {
            const seg0 = acc, seg1 = acc + (r1 - r0) * wts[i] / tot; acc = seg1;
            const q = ease(clamp01((p - 0.04 - i * 0.04) / 0.12));   // 깔기 (오른쪽 위 슈에서)
            if (q <= 0) continue;
            let x = A + w + (xs[i] - A - w) * q, y = 1.3 + (0.03 - 1.3) * q;
            const a = -0.5 * (1 - q);
            y -= sweep * (1 + h);                               // 끝나면 아래로 쓸어 담기
            if (q < 1 || p < seg0) {                            // 아직 뒷면
                drawQuad(G, G.back, cardPts(x, y, w, h, a, x, y), A);
                continue;
            }
            const s = clamp01((p - seg0) / (seg1 - seg0));
            const last = i === n - 1;
            // 쪼기: 조금 → 멈칫 → 조금 더 → 내려놓기, 그다음 뒤집기
            // 뒤집기 속도: 뒤집는 구간 길이를 바꾸고, 쪼기는 남은 시간에 맞춰 줄이거나 늘림
            let fold = 0, flipT = 0;
            const fk = { 1: 1.6, 2: 1, 3: 0.5 }[spinState.flipSpeed];
            const flipLen = (last ? 0.22 : 0.4) * fk;
            const flipAt = 0.9 - flipLen;
            const sq = s * (last ? 0.68 : 0.5) / flipAt;               // 쪼기 시간표 (기본 기준으로 환산)
            if (s >= flipAt) flipT = ease(clamp01((s - flipAt) / flipLen));
            else if (last) {
                if (sq < 0.25) fold = 0.22 * ease(sq / 0.25);
                else if (sq < 0.38) fold = 0.22 + 0.01 * Math.sin((sq - 0.25) * 90);   // 멈칫(살짝 떨림)
                else if (sq < 0.6) fold = 0.22 + 0.2 * ease((sq - 0.38) / 0.22);
                else fold = 0.42 * (1 - ease(clamp01((sq - 0.6) / 0.08)));
            } else {
                if (sq < 0.35) fold = 0.18 * ease(sq / 0.35);
                else fold = 0.18 * (1 - ease(clamp01((sq - 0.35) / 0.15)));
            }
            if (flipT > 0) {
                const { pts, front } = turnPts(x, y, w, h, Math.PI + Math.PI * flipT);
                drawQuad(G, front ? G.fronts[i] : G.back, pts, A, !front);
            } else drawSqueeze(G, G.fronts[i], G.back, x, y, w, h, fold, A);
        }
    } else {
        // 일자: 왼쪽 더미에서 오른쪽으로 밀어 펼침 (겹침 허용, 펼침 정도로 간격 조절)
        const h = 1.25, w = h * 2600 / 3600;
        const want = w * (0.3 + 0.74 * spinState.spreadSlide);
        const gap = Math.min(want, (2 * A * 0.92 - w) / Math.max(1, n - 1));
        const total = w + gap * (n - 1);
        const left = -total / 2 + w / 2;
        for (let i = n - 1; i >= 0; i--) {                     // 왼쪽 카드가 위로
            const d = spreadAmount(p);
            const x = left + gap * i * d;
            drawQuad(G, G.fronts[i], cardPts(x, 0.03, w, h, 0, 0, 0), A);
        }
    }
}

/* 모션에 맞춰 한 장면 그리기 (p = 0~1) */
function spinFrame(G, p) {
    if (spinState.motion === "spin") spinDraw(G, p * Math.PI * 2 * spinState.turns * spinState.dir);
    else spinDraw2D(G, p);
}

/* 카드 그림(둥근 모서리)을 텍스처용으로 */
function spinTexture(side) {
    const card = makeCard(side);
    const c = document.createElement("canvas");
    c.width = SPIN.texW; c.height = SPIN.texH;
    const x = c.getContext("2d");
    x.beginPath();
    const r = c.width * 0.042, ry = r * (c.height / c.width) / (3600 / 2600);   // 세로로 늘려 담으니 모서리도 맞춰서
    x.roundRect(0, 0, c.width, c.height, [{ x: r, y: ry }]);
    x.clip();
    x.drawImage(card, 0, 0, c.width, c.height);
    return c;
}

function spinLoadTextures(G) {
    G.back = G.tex(spinTexture("back"));
    const list = spinCards();
    G.fronts = list ? list.map((it) => G.tex(withCard(it, () => spinTexture("front")))) : [G.tex(spinTexture("front"))];
}

/* 배경 + 카드 + 크레딧을 한 장으로 */
function spinCompose(ctx2, glCanvas, w, h, withCredit) {
    ctx2.fillStyle = spinState.bg;
    ctx2.fillRect(0, 0, w, h);
    ctx2.drawImage(glCanvas, 0, 0, w, h);
    if (withCredit) {
        const light = isLight(spinState.bg);
        ctx2.font = uiFont(700, Math.round(h * 0.022));
        ctx2.fillStyle = light ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.7)";
        ctx2.textAlign = "center";
        ctx2.textBaseline = "bottom";
        ctx2.fillText(creditLine(), w / 2, h - h * 0.025);
        const list = spinCards() ? spinCards().map((r) => r.data.owner) : [state.owner];
        const own = ownerLine(list);
        if (own) ctx2.fillText(own, w / 2, h - h * 0.025 - h * 0.03);   // 우리 크레딧 위에
    }
}
function isLight(hex) {
    const n = parseInt(hex.slice(1), 16);
    return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) > 150;
}

/* ---------- 미리보기 ---------- */
const spinPrev = { G: null, raf: 0, start: 0, glCanvas: null };
function spinPreviewStart() {
    const view = document.getElementById("spinPreview");
    const [w, h] = spinSize(360);
    view.width = w; view.height = h;
    if (!spinPrev.G) {
        spinPrev.glCanvas = document.createElement("canvas");
        spinPrev.G = makeSpinGL(spinPrev.glCanvas);
        if (!spinPrev.G) { document.getElementById("spinNoGL").hidden = false; return; }
    }
    spinPrev.glCanvas.width = w; spinPrev.glCanvas.height = h;
    spinLoadTextures(spinPrev.G);
    cancelAnimationFrame(spinPrev.raf);
    spinPrev.start = performance.now();
    const v = view.getContext("2d");
    const loop = (now) => {
        const p = ((now - spinPrev.start) / 1000 / spinSeconds()) % 1;
        spinFrame(spinPrev.G, p);
        spinCompose(v, spinPrev.glCanvas, w, h, false);
        spinPrev.raf = requestAnimationFrame(loop);
    };
    spinPrev.raf = requestAnimationFrame(loop);
}
function spinPreviewStop() { cancelAnimationFrame(spinPrev.raf); }

/* ---------- MP4 (브라우저 녹화) ---------- */
function pickVideoType() {
    const list = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    return list.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
}

async function saveSpinVideo(onProgress) {
    const { size, fps, bitrate } = SPIN.mp4;
    const [w, h] = spinSize(size);
    const glc = document.createElement("canvas"); glc.width = w; glc.height = h;
    const G = makeSpinGL(glc); if (!G) throw new Error("webgl");
    spinLoadTextures(G);
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const o = out.getContext("2d");
    const type = pickVideoType();
    if (!type) throw new Error("recorder");
    const stream = out.captureStream(fps);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.round(bitrate * w / h) });
    const chunks = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise((res) => (rec.onstop = res));

    spinFrame(G, 0); spinCompose(o, glc, w, h, true);
    rec.start();
    const total = spinSeconds() * 1000;
    const t0 = performance.now();
    await new Promise((res) => {
        const step = (now) => {
            const e = now - t0;
            const p = Math.min(e / total, 1);
            spinFrame(G, p);
            spinCompose(o, glc, w, h, true);
            onProgress && onProgress(p);
            if (e < total) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
    });
    await new Promise((r) => setTimeout(r, 120));
    rec.stop();
    await done;
    const ext = type.includes("mp4") ? "mp4" : "webm";
    return { blob: new Blob(chunks, { type: type.split(";")[0] }), ext };
}

/* ---------- GIF (직접 인코딩) ---------- */
async function saveSpinGif(onProgress) {
    const { fps } = SPIN.gif;
    const [w, h] = spinSize(Number(spinState.gifSize) || SPIN.gif.size);
    const n = Math.round(spinSeconds() * fps);   // 바퀴 수가 정수라 끊김 없이 반복
    const glc = document.createElement("canvas"); glc.width = w; glc.height = h;
    const G = makeSpinGL(glc); if (!G) throw new Error("webgl");
    spinLoadTextures(G);
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const o = out.getContext("2d", { willReadFrequently: true });

    const frames = [];
    for (let i = 0; i < n; i++) {
        spinFrame(G, i / n);
        spinCompose(o, glc, w, h, true);
        frames.push(o.getImageData(0, 0, w, h).data);
        if (i % 6 === 0) { onProgress && onProgress(0.3 * i / n); await new Promise((r) => setTimeout(r)); }
    }
    // 프레임마다 그 장면에 맞는 256색을 따로 뽑음 (카드 여러 장·그러데이션에서 색 깨짐이 훨씬 덜함)
    const enc = new GifWriter(w, h);
    const delay = Math.round(100 / fps);
    const pal = buildPalette(frames.filter((_, i) => i % 2 === 0), 9);
    for (let i = 0; i < n; i++) {
        enc.addFrame(pal.map(frames[i]), delay, pal.colors);
        if (i % 4 === 0) { onProgress && onProgress(0.3 + 0.7 * i / n); await new Promise((r) => setTimeout(r)); }
    }
    return { blob: new Blob([enc.finish()], { type: "image/gif" }), ext: "gif" };
}

/* 256색 팔레트 (미디언 컷) — frames: 프레임 목록, stride: 몇 픽셀마다 하나씩 볼지 */
function buildPalette(frames, stride = 9) {
    const samples = [];
    frames.forEach((d) => {
        for (let i = 0; i < d.length; i += 4 * stride) samples.push([d[i], d[i + 1], d[i + 2]]);
    });
    let boxes = [samples];
    while (boxes.length < 256) {
        let bi = -1, best = -1, ch = 0;
        boxes.forEach((b, i) => {
            if (b.length < 2) return;
            for (let c = 0; c < 3; c++) {
                let mn = 255, mx = 0;
                for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; }
                const score = (mx - mn) * Math.sqrt(b.length);   // 넓고 픽셀이 많은 상자부터 나눔
                if (score > best) { best = score; bi = i; ch = c; }
            }
        });
        if (bi < 0 || best <= 0) break;
        const b = boxes[bi].sort((a, c) => a[ch] - c[ch]);
        const mid = b.length >> 1;
        boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
    }
    const colors = new Uint8Array(256 * 3);
    boxes.forEach((b, i) => {
        let r = 0, g = 0, bl = 0;
        b.forEach((p) => { r += p[0]; g += p[1]; bl += p[2]; });
        colors[i * 3] = r / b.length; colors[i * 3 + 1] = g / b.length; colors[i * 3 + 2] = bl / b.length;
    });
    const count = boxes.length;
    const cache = new Int16Array(1 << 18).fill(-1);       // 채널당 6비트 (5비트면 그러데이션이 계단처럼 보임)
    const nearest = (r, g, b) => {
        const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
        let v = cache[key];
        if (v >= 0) return v;
        let bd = 1e9;
        for (let i = 0; i < count; i++) {
            const dr = colors[i * 3] - r, dg = colors[i * 3 + 1] - g, db = colors[i * 3 + 2] - b;
            const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
            if (d < bd) { bd = d; v = i; }
        }
        cache[key] = v;
        return v;
    };
    return {
        colors,
        map(d) {
            const out = new Uint8Array(d.length / 4);
            for (let i = 0, j = 0; i < d.length; i += 4, j++) out[j] = nearest(d[i], d[i + 1], d[i + 2]);
            return out;
        },
    };
}

/* 아주 작은 GIF 인코더 (LZW) */
class GifWriter {
    constructor(w, h) {
        this.w = w; this.h = h;
        this.parts = [];
        // 전체 팔레트 없이 시작 → 프레임마다 자기 팔레트(256색)를 따로 씀
        const head = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, w & 255, w >> 8, h & 255, h >> 8, 0x70, 0, 0];
        this.parts.push(new Uint8Array(head),
            new Uint8Array([0x21, 0xFF, 0x0B, 78, 69, 84, 83, 67, 65, 80, 69, 50, 46, 48, 3, 1, 0, 0, 0]));
    }
    addFrame(idx, delay, palette) {
        const { w, h } = this;
        this.parts.push(new Uint8Array([0x21, 0xF9, 0x04, 0x04, delay & 255, delay >> 8, 0, 0,
            0x2C, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0x87]), palette, new Uint8Array([8]));
        this.parts.push(lzw(idx));
    }
    finish() { this.parts.push(new Uint8Array([0x3B])); return new Blob(this.parts); }
}

function lzw(px) {
    const CLEAR = 256, EOI = 257;
    const bytes = [];
    let cur = 0, bits = 0, size = 9, next = 258;
    let dict = new Map();
    const put = (code) => {
        cur |= code << bits; bits += size;
        while (bits >= 8) { bytes.push(cur & 255); cur >>>= 8; bits -= 8; }
    };
    put(CLEAR);
    let prefix = px[0];
    for (let i = 1; i < px.length; i++) {
        const k = px[i];
        const key = (prefix << 8) | k;
        const hit = dict.get(key);
        if (hit !== undefined) { prefix = hit; continue; }
        put(prefix);
        if (next < 4096) {
            dict.set(key, next++);
            if (next > (1 << size) && size < 12) size++;
        } else {
            put(CLEAR); dict = new Map(); next = 258; size = 9;
        }
        prefix = k;
    }
    put(prefix);
    put(EOI);
    if (bits > 0) bytes.push(cur & 255);
    // 255바이트씩 끊기
    const out = [];
    for (let i = 0; i < bytes.length; i += 255) {
        const n = Math.min(255, bytes.length - i);
        out.push(n);
        for (let j = 0; j < n; j++) out.push(bytes[i + j]);
    }
    out.push(0);
    return new Uint8Array(out);
}

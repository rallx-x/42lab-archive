/* =========================================
   윷 던지기 — 스탠드 판만 주머니 털듯 와다닥 던지기 (스탠드 형태에서만)
   - 판마다 회전하는 몸체(직육면체)로 계산: 공중에서 돌다가 바닥에 튕기고 미끄러져 멈춤
   - 앞면/뒷면, 던지는 방향, 위치 모두 랜덤 (주사위 값 = seed)
   - 같은 seed면 늘 같은 결과 → 미리보기에서 본 그대로 저장
   - 판끼리는 부딪히지 않음 (떨어질 자리를 흩어 놓아 겹치지 않게)
   단위: mm, 초
   ========================================= */

const THROW = {
    g: 6500,            // 중력 (실제 9810보다 살짝 느리게 → 눈으로 따라가기 좋게)
    dt: 1 / 240,        // 계산 간격
    rec: 1 / 60,        // 기록 간격
    simT: 3.4,          // 계산 시간 (이 안에 다 멈춤)
    flight: 0.5,        // 손에서 떨어질 자리까지 나는 시간
    stagger: 0.07,      // 판 사이 던지는 시간차 (와다닥)
    e: 0.32,            // 튕김 (반발)
    mu: 0.7,            // 마찰
    camElev: 52 * Math.PI / 180,   // 내려다보는 각도
    minGap: 46,         // 떨어질 자리 사이 최소 거리
};

/* ---------- 작은 수학 ---------- */
const V3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
};
/* 사원수 [w, x, y, z] */
const Q = {
    mul: (a, b) => [
        a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
        a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
        a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
        a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
    ],
    norm: (q) => { const l = Math.hypot(...q); return q.map((v) => v / l); },
    /* 회전 행렬 (3×3, 행 우선: m[r*3+c]) */
    mat: ([w, x, y, z]) => [
        1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
        2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
        2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
    ],
    slerp(a, b, t) {
        let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
        if (d < 0) { b = b.map((v) => -v); d = -d; }
        if (d > 0.9995) return Q.norm(a.map((v, i) => v + (b[i] - v) * t));
        const th = Math.acos(d), s = Math.sin(th);
        return a.map((v, i) => (v * Math.sin((1 - t) * th) + b[i] * Math.sin(t * th)) / s);
    },
};
const m3v = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const m3tv = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];

/* 주사위: seed가 같으면 같은 수열 */
function rng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/* 흩어진 정도 (말 개수에 따라) */
const throwRadius = (n) => 26 + 24 * Math.sqrt(n);

/* 떨어질 자리: 서로 minGap 이상 떨어지게 원 안에 흩뿌림 */
function throwSpots(n, R) {
    const pts = [];
    for (let i = 0; i < n; i++) {
        let best = null, bestD = -1;
        for (let k = 0; k < 60; k++) {
            const a = R() * Math.PI * 2, r = Math.sqrt(R()) * throwRadius(n);
            const p = [Math.cos(a) * r, Math.sin(a) * r];
            const d = pts.reduce((m, q) => Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])), 1e9);
            if (d >= THROW.minGap) { best = p; break; }
            if (d > bestD) { bestD = d; best = p; }   // 자리가 모자라면 그나마 가장 먼 곳
        }
        pts.push(best);
    }
    return pts;
}

/* ---------- 계산: 판 n개의 움직임을 미리 다 기록 ---------- */
function throwSimulate(n, thick, seed) {
    const R = rng(seed);
    const hx = ACRYL.w / 2, hy = ACRYL.h / 2, hz = thick / 2;
    const I = [(hy * hy + hz * hz) / 3, (hx * hx + hz * hz) / 3, (hx * hx + hy * hy) / 3];   // 질량 1 직육면체
    const Iinv = I.map((v) => 1 / v);
    const corners = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) corners.push([sx * hx, sy * hy, sz * hz]);

    const dir = R() * Math.PI * 2;                          // 던지는 방향 (매번 랜덤)
    const from = [Math.cos(dir), Math.sin(dir)];
    const spots = throwSpots(n, R);
    const order = spots.map((_, i) => i).sort(() => R() - 0.5);
    const bodies = spots.map((s, i) => {
        const release = order[i] * THROW.stagger + R() * 0.05;
        const start = [from[0] * (110 + R() * 25) + (R() - 0.5) * 20, 140 + R() * 50, from[1] * (110 + R() * 25) + (R() - 0.5) * 20];
        const T = THROW.flight * (0.85 + R() * 0.3);
        const vy = (0.5 * THROW.g * T * T - start[1] + hy * 0.6) / T;
        const axis = V3.mul([R() - 0.5, R() - 0.5, R() - 0.5], 1);
        const al = V3.len(axis) || 1, spin = 7 + R() * 9;
        const q0 = Q.norm([R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5]);
        return {
            release, floor: order[i] * 0.25,                // 늦게 던진 판이 살짝 위 (겹쳐도 깜빡이지 않고 위에 쌓인 것처럼)
            p: start, v: [(s[0] - start[0]) / T, vy, (s[1] - start[2]) / T], q: q0,
            w: V3.mul(axis, spin / al), frames: [], rest: false,
        };
    });

    const steps = Math.round(THROW.simT / THROW.dt), every = Math.round(THROW.rec / THROW.dt);
    for (let s = 0; s <= steps; s++) {
        const t = s * THROW.dt;
        for (const b of bodies) {
            if (t >= b.release && !b.rest) throwStep(b, corners, Iinv, t - b.release);
            if (s % every === 0) b.frames.push({ p: b.p.slice(), q: b.q.slice(), on: t >= b.release });
        }
    }
    // 다 멈춘 뒤 판들이 퍼진 크기 (카메라 맞춤용)
    const ext = bodies.reduce((m, b) => { const f = b.frames[b.frames.length - 1].p; return Math.max(m, Math.hypot(f[0], f[2])); }, 0);
    return { bodies, n, thick, seed, ext: ext + ACRYL.h / 2 + 8 };
}

/* 한 칸 계산 */
function throwStep(b, corners, Iinv, age) {
    const dt = THROW.dt;
    b.v[1] -= THROW.g * dt;
    b.p = V3.add(b.p, V3.mul(b.v, dt));
    // 회전: q += ½·ω·q·dt
    const dq = Q.mul([0, b.w[0], b.w[1], b.w[2]], b.q);
    b.q = Q.norm(b.q.map((v, i) => v + 0.5 * dq[i] * dt));
    const M = Q.mat(b.q);
    const invI = (v) => m3v(M, m3tv(M, v).map((x, i) => x * Iinv[i]));   // 월드 기준 관성 역행렬 × v

    // 바닥 닿은 모서리마다 튕김 + 마찰
    let deepest = 0, touching = false;
    for (const c of corners) {
        const r = m3v(M, c), y = b.p[1] + r[1] - b.floor;
        if (y >= 0) continue;
        touching = true;
        deepest = Math.min(deepest, y);
        const vel = V3.add(b.v, V3.cross(b.w, r));
        if (vel[1] >= 0) continue;
        const n = [0, 1, 0];
        const rn = V3.cross(r, n);
        const kN = 1 + V3.dot(n, V3.cross(invI(rn), r));
        const e = Math.abs(vel[1]) < 120 ? 0 : THROW.e;        // 아주 느리면 안 튕김 (가만히 눕게)
        const jn = -(1 + e) * vel[1] / kN;
        b.v = V3.add(b.v, V3.mul(n, jn));
        b.w = V3.add(b.w, invI(V3.mul(rn, jn)));
        // 마찰 (미끄러지는 방향 반대로, 최대 μ·jn)
        const vel2 = V3.add(b.v, V3.cross(b.w, r));
        const vt = [vel2[0], 0, vel2[2]], vtl = Math.hypot(vt[0], vt[2]);
        if (vtl > 1e-6) {
            const tdir = V3.mul(vt, -1 / vtl), rt = V3.cross(r, tdir);
            const kT = 1 + V3.dot(tdir, V3.cross(invI(rt), r));
            const jt = Math.min(vtl / kT, THROW.mu * jn);
            b.v = V3.add(b.v, V3.mul(tdir, jt));
            b.w = V3.add(b.w, invI(V3.mul(rt, jt)));
        }
    }
    if (deepest < 0) b.p[1] -= deepest * 0.8;                    // 바닥 아래로 파고든 만큼 밀어 올림
    if (touching) {                                              // 바닥에 닿아 있으면 점점 멈춤
        const k = age > 1.2 ? 0.94 : 0.975;
        b.w = V3.mul(b.w, k);
        b.v[0] *= k; b.v[2] *= k;
    }
    if (age > 1.0 && touching && V3.len(b.v) < 4 && V3.len(b.w) < 0.08) { b.rest = true; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
}

/* t초일 때 판 i의 자리 (기록 사이는 부드럽게 이어 붙임) */
function throwPose(sim, i, t) {
    const f = sim.bodies[i].frames, x = Math.max(0, Math.min(t / THROW.rec, f.length - 1.001));   // 시간이 살짝 음수여도 안전하게
    const k = Math.floor(x), u = x - k, a = f[k], b = f[k + 1] || a;
    if (!a.on && !b.on) return null;
    return { p: a.p.map((v, j) => v + (b.p[j] - v) * u), q: Q.slerp(a.q, b.q, u) };
}

/* 던지기 전체 길이: 계산 시간 + 멈춘 모습 보여주기 (길이 막대와 큰 쪽) */
const throwLength = () => Math.max(acrylState.seconds, THROW.simT + 1.2);

/* ---------- 계산 결과 보관 (형태·두께·말 수·seed가 같으면 다시 안 계산) ---------- */
let throwCache = null;
function throwSim(n) {
    const th = acrylThick(), seed = acrylState.seed;
    if (!throwCache || throwCache.n !== n || throwCache.thick !== th || throwCache.seed !== seed) throwCache = throwSimulate(n, th, seed);
    return throwCache;
}

/* ---------- 그리기 ---------- */
/* 사원수 + 위치 → 4×4 (열 우선) */
function throwModel(p, q) {
    const m = Q.mat(q);
    return new Float32Array([m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, p[0], p[1], p[2], 1]);
}

/* t초 장면: 위에서 비스듬히 내려다보는 고정 시점 (윷놀이처럼) */
function acrylDrawThrow(G, t) {
    const { gl } = G, S = acrylState, O = S.opt, th = acrylThick(), n = G.n || 1;
    const sim = throwSim(n);
    acrylUpdateMesh(G);
    const W = gl.canvas.width, H = gl.canvas.height, A = W / H;
    gl.viewport(0, 0, W, H);
    const [r, g, b] = hexRgb(S.bg);
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 다 멈춘 판들이 화면에 꽉 차게 (바닥이 비스듬히 보이니 세로는 sin(내려다보는 각도)만큼 납작)
    const e = THROW.camElev, tf = Math.tan(ACRYL.fov / 2);
    const dist = Math.max(sim.ext * Math.sin(e) * 1.15 / tf, sim.ext * 1.08 / (tf * A));
    const eye = [0, dist * Math.sin(e), dist * Math.cos(e)];
    const VP = M4.mul(M4.persp(ACRYL.fov, A, 10, dist * 3), M4.look(eye, [0, 0, 0], [0, 1, 0]));
    const Ln = Math.hypot(...ACRYL.light), L = ACRYL.light.map((v) => v / Ln);
    const poses = Array.from({ length: n }, (_, i) => throwPose(sim, i, t));

    // 바닥 그림자: 판을 바닥에 비춘 평행사변형 (높이 뜰수록 흐리고 옅게)
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(G.floor);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.floorBuf);
    const fp = gl.getAttribLocation(G.floor, "p");
    gl.enableVertexAttribArray(fp);
    gl.vertexAttribPointer(fp, 2, gl.FLOAT, false, 0, 0);
    const fu = (nm) => gl.getUniformLocation(G.floor, nm);
    gl.uniformMatrix4fv(fu("uVP"), false, VP);
    gl.uniform1f(fu("uK"), O.shadow);
    gl.uniform1f(fu("uProj"), 1);
    const hx = ACRYL.w / 2, hy = ACRYL.h / 2, hz = th / 2;
    poses.forEach((ps) => {
        if (!ps) return;
        const m = Q.mat(ps.q);
        const ax = [[m[0] * hx, m[6] * hx], [m[1] * hy, m[7] * hy], [m[2] * hz, m[8] * hz]];   // 판의 세 축을 바닥에 비춘 것 (x, z)
        const cr = (u, v) => Math.abs(u[0] * v[1] - u[1] * v[0]);
        const pairs = [[0, 1], [0, 2], [1, 2]].sort((p1, p2) => cr(ax[p2[0]], ax[p2[1]]) - cr(ax[p1[0]], ax[p1[1]]));
        const a = ax[pairs[0][0]], bb = ax[pairs[0][1]], det = a[0] * bb[1] - a[1] * bb[0] || 1e-3;
        const h = Math.max(0, ps.p[1] - hz);
        gl.uniform2f(fu("uOff"), ps.p[0] - L[0] / L[1] * h, ps.p[2] - L[2] / L[1] * h);
        gl.uniform2f(fu("uInv0"), bb[1] / det, -bb[0] / det);
        gl.uniform2f(fu("uInv1"), -a[1] / det, a[0] / det);
        gl.uniform1f(fu("uH"), h);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
    });
    gl.uniform1f(fu("uProj"), 0);
    gl.disableVertexAttribArray(fp);

    // 판
    gl.useProgram(G.piece);
    const pu = (nm) => gl.getUniformLocation(G.piece, nm);
    gl.uniformMatrix4fv(pu("uVP"), false, VP);
    gl.uniform3fv(pu("uEye"), eye);
    gl.uniform3fv(pu("uL"), L);
    gl.uniform1f(pu("uSheen"), O.sheen);
    gl.uniform1f(pu("uGlass"), O.glass);
    gl.uniform1f(pu("uMatte"), O.matte);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(pu("uTex"), 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.solid);
    [["p", 3, 0], ["n", 3, 12], ["uv", 2, 24], ["m", 1, 32]].forEach(([nm, size, off]) => {
        const l = gl.getAttribLocation(G.piece, nm);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, size, gl.FLOAT, false, VTX * 4, off);
    });
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    poses.forEach((ps, i) => {
        if (!ps) return;
        gl.uniformMatrix4fv(pu("uModel"), false, throwModel(ps.p, ps.q));
        const m = Q.mat(ps.q);
        gl.uniform1f(pu("uSweep"), 0.67 + (m[2] + m[8] * 0.5) * 1.3);   // 판이 기울 때마다 빛이 스침
        gl.bindTexture(gl.TEXTURE_2D, G.texs[i]);
        gl.drawArrays(gl.TRIANGLES, 0, G.nSolid);
    });
    ["p", "n", "uv", "m"].forEach((nm) => gl.disableVertexAttribArray(gl.getAttribLocation(G.piece, nm)));
    gl.disable(gl.CULL_FACE);
}

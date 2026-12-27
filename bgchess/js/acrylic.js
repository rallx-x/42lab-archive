/* =========================================
   3D 아크릴 — 말을 아크릴로 만들어 빙글빙글 돌려 보기 (WebGL, 외부 라이브러리 없음)
   - 블럭(코롯토): 두꺼운 아크릴, 혼자 섬
   - 스탠드: 얇은 아크릴 판 + 투명 원형 받침 (옆에서 보면 "ㅗ", 받침도 판과 같은 두께)
   - 앞면: 매끈 + 빛이 "슥~" 지나감 / 뒷면: 매트한 인쇄면 / 옆면: 투명 아크릴 단면
   - 바닥 그림자
   단위는 mm (말 40 × 70)
   ========================================= */

const ACRYL = {
    w: 40, h: 70,            // 말 크기 (mm)
    r: 2.5,                  // 둥근 모서리 반지름 (저장 PNG와 같은 100px)
    seg: 6,                  // 모서리 한 곳을 나누는 조각 수
    baseR: 20,               // 스탠드 받침 반지름 (지름 = 말 가로 40mm)
    baseSeg: 64,             // 받침 둘레 조각 수
    texW: 1024, texH: 2048,  // 그림 크기 (밉맵용 2의 거듭제곱)
    fov: 28 * Math.PI / 180, // 카메라 화각
    camDist: 195,            // 카메라 거리
    camHeight: 58,           // 카메라 높이 (살짝 위에서 내려다봄)
    lookY: 30,               // 카메라가 보는 높이
    light: [-0.45, 0.8, 0.55],   // 빛 방향 (왼쪽 위 앞에서)
};

/* 형태별 두께 (mm): 범위 · 기본값 */
const ACRYL_FORMS = {
    block: { min: 5, max: 25, def: 15 },
    stand: { min: 1, max: 6, def: 2 },
};
/* 세부 조정 (1 = 기본) */
const ACRYL_OPT_DEF = { sheen: 1, glass: 1, shadow: 1, matte: 1 };

const acrylState = {
    form: "block",
    thick: { block: 15, stand: 2 },
    opt: { ...ACRYL_OPT_DEF },
    seconds: 5,
    bg: "#2f3035",
};
const acrylThick = () => acrylState.thick[acrylState.form];

/* ---------- 행렬 (4×4, 열 우선) ---------- */
const M4 = {
    mul(a, b) {
        const o = new Float32Array(16);
        for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
            let s = 0;
            for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
            o[c * 4 + r] = s;
        }
        return o;
    },
    persp(fov, asp, n, f) {
        const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
        o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
        return o;
    },
    look(e, c, up) {
        const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        const nrm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
        const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        const z = nrm(sub(e, c)), x = nrm(cross(up, z)), y = cross(z, x);
        return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
    },
    rotY(a) {
        const c = Math.cos(a), s = Math.sin(a);
        return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    },
};

/* ---------- 모양 만들기 ---------- */
/* 둥근 사각형 테두리 (오른쪽 아래부터 반시계, x: 왼→오, y: 아래→위) */
function acrylOutline() {
    const { w, h, r, seg } = ACRYL, hw = w / 2;
    const pts = [];
    const corners = [[hw - r, r, -90], [hw - r, h - r, 0], [-hw + r, h - r, 90], [-hw + r, r, 180]];
    corners.forEach(([cx, cy, a0]) => {
        for (let i = 0; i <= seg; i++) {
            const a = (a0 + (90 * i) / seg) * Math.PI / 180;
            pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
    });
    return pts;
}

/* 꼭짓점 한 개 = 위치3 · 법선3 · 그림 좌표2 · 재질1 (0 앞 / 1 뒤 / 2 옆 / 3 투명 받침) */
const VTX = 9;

/* 말 판: 둥근 사각형을 두께만큼 밀어낸 상자 (y0 = 바닥에서 띄운 높이) */
function acrylPlate(thick, y0 = 0) {
    const { w, h } = ACRYL, hw = w / 2, z = thick / 2;
    const P = acrylOutline().map(([x, y]) => [x, y]), v = [];
    const uvF = ([x, y]) => [(x + hw) / w, (h - y) / h];
    const uvB = ([x, y]) => [1 - (x + hw) / w, (h - y) / h];   // 뒤에서 봐도 그림이 바로 읽히게 (앞뒤 같게 인쇄)
    const push = (p, n, uv, m) => v.push(p[0], p[1] + y0, p[2], n[0], n[1], n[2], uv[0], uv[1], m);
    const c = [0, h / 2];
    for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        // 앞면 (z+, 반시계)
        push([c[0], c[1], z], [0, 0, 1], uvF(c), 0); push([a[0], a[1], z], [0, 0, 1], uvF(a), 0); push([b[0], b[1], z], [0, 0, 1], uvF(b), 0);
        // 뒷면 (z-, 반대로 감기)
        push([c[0], c[1], -z], [0, 0, -1], uvB(c), 1); push([b[0], b[1], -z], [0, 0, -1], uvB(b), 1); push([a[0], a[1], -z], [0, 0, -1], uvB(a), 1);
        // 옆면: 가장자리 그림 색이 아크릴 속으로 번진 것처럼 (그림 좌표를 가장자리에 고정)
        const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, n = [ey / l, -ex / l, 0];
        const A1 = [a[0], a[1], z], B1 = [b[0], b[1], z], A0 = [a[0], a[1], -z], B0 = [b[0], b[1], -z];
        push(A1, n, uvF(a), 2); push(A0, n, uvF(a), 2); push(B0, n, uvF(b), 2);
        push(A1, n, uvF(a), 2); push(B0, n, uvF(b), 2); push(B1, n, uvF(b), 2);
    }
    return v;
}

/* 스탠드 받침: 투명 원판 (지름 40mm, 두께 = 판 두께) */
function acrylBase(thick) {
    const { baseR: R, baseSeg: N } = ACRYL, v = [];
    const push = (p, n) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, 3);
    for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        const p0 = [R * Math.cos(a0), R * Math.sin(a0)], p1 = [R * Math.cos(a1), R * Math.sin(a1)];
        // 윗면 (y+, 위에서 보면 반시계)
        push([0, thick, 0], [0, 1, 0]); push([p1[0], thick, p1[1]], [0, 1, 0]); push([p0[0], thick, p0[1]], [0, 1, 0]);
        // 옆면
        const n0 = [Math.cos(a0), 0, Math.sin(a0)], n1 = [Math.cos(a1), 0, Math.sin(a1)];
        push([p0[0], thick, p0[1]], n0); push([p1[0], 0, p1[1]], n1); push([p0[0], 0, p0[1]], n0);
        push([p0[0], thick, p0[1]], n0); push([p1[0], thick, p1[1]], n1); push([p1[0], 0, p1[1]], n1);
    }
    return v;
}

/* 지금 형태의 모양 전체 (불투명 판 + 투명 받침을 나눠서) */
function acrylModel(form, thick) {
    if (form === "throw") return { solid: acrylPlate(thick, -ACRYL.h / 2), clear: [] };   // 던지기: 받침 없이 판만 (가운데 = 원점)
    if (form === "stand") return { solid: acrylPlate(thick, thick), clear: acrylBase(thick) };
    return { solid: acrylPlate(thick, 0), clear: [] };
}

/* ---------- 셰이더 ---------- */
const ACRYL_VS = `
attribute vec3 p; attribute vec3 n; attribute vec2 uv; attribute float m;
uniform mat4 uVP; uniform mat4 uModel;
varying vec3 vW; varying vec3 vN; varying vec2 vUV; varying float vM;
void main(){
    vec4 w = uModel * vec4(p, 1.0);
    vW = w.xyz; vN = mat3(uModel) * n; vUV = uv; vM = m;
    gl_Position = uVP * w;
}`;
const ACRYL_FS = `
precision mediump float;
varying vec3 vW; varying vec3 vN; varying vec2 vUV; varying float vM;
uniform sampler2D uTex; uniform vec3 uEye; uniform vec3 uL; uniform float uSweep;
uniform float uSheen; uniform float uGlass; uniform float uMatte;
void main(){
    vec3 N = normalize(vN), V = normalize(uEye - vW), L = normalize(uL);
    float diff = max(dot(N, L), 0.0);
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 H = normalize(L + V);
    float spec = max(dot(N, H), 0.0);
    if (vM > 2.5) {
        // 투명 받침: 거의 안 보이고 가장자리·반사만 빛남
        float side = 1.0 - abs(N.y);
        float a = (0.06 + fres * 0.4 + side * 0.22 + pow(spec, 60.0) * 0.6) * max(uGlass, 0.35);   // 0이어도 받침 윤곽은 남게
        gl_FragColor = vec4(vec3(0.9, 0.96, 1.0), clamp(a, 0.0, 0.9));
        return;
    }
    vec3 base = texture2D(uTex, vUV).rgb;
    vec3 col;
    if (vM < 0.5) {
        // 앞면: 매끈한 아크릴 너머의 그림 + 지나가는 빛
        col = base * (0.9 + 0.1 * diff);
        float b = vUV.x * 0.85 + vUV.y * 0.5 - uSweep;
        float band = exp(-pow(b / 0.07, 2.0)) * 0.28 + exp(-pow(b / 0.28, 2.0)) * 0.07;
        col += vec3(band + pow(spec, 90.0) * 0.35 + fres * 0.18) * uSheen;
    } else if (vM < 1.5) {
        // 뒷면: 매트한 인쇄면 (반짝임 없이 살짝 뿌옇고 고운 입자)
        float grain = fract(sin(dot(floor(vUV * vec2(700.0, 1225.0)), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        col = mix(base, vec3(0.55), 0.12 * uMatte) * (1.0 - 0.3 * uMatte + 0.3 * uMatte * diff) + grain * 0.035 * uMatte;
    } else {
        // 옆면: 투명 아크릴 단면 (가장자리 색 + 유리 같은 밝기)
        col = mix(base * 0.8, vec3(0.86, 0.94, 1.0), clamp(0.45 * uGlass, 0.0, 0.95)) * (0.55 + 0.45 * diff);
        col += vec3(pow(spec, 40.0) * 0.4 + fres * 0.25) * min(uGlass, 1.5);
    }
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

/* 바닥 그림자: 바닥에 닿은 자리(진하게) + 빛 반대쪽으로 길게(흐리게)
   스탠드는 판이 투명 받침 위에 떠 있어서, 닿은 자리는 둥근 받침 모양으로 옅게 */
const FLOOR_VS = `
attribute vec2 p; uniform mat4 uVP; uniform vec2 uOff; varying vec2 vP;
void main(){ vP = p; gl_Position = uVP * vec4(p.x + uOff.x, 0.0, p.y + uOff.y, 1.0); }`;
const FLOOR_FS = `
precision mediump float;
varying vec2 vP;
uniform float uYaw; uniform vec2 uHalf; uniform vec2 uCast; uniform float uDisk; uniform float uK;
uniform float uProj; uniform vec2 uInv0; uniform vec2 uInv1; uniform float uH;
float sdBox(vec2 q, vec2 b){ vec2 d = abs(q) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
vec2 toLocal(vec2 q){ float c = cos(uYaw), s = sin(uYaw); return vec2(c * q.x - s * q.y, s * q.x + c * q.y); }
void main(){
    float a;
    if (uProj > 0.5) {
        // 던지기: 판을 바닥에 비춘 평행사변형 (높이 뜰수록 흐리고 옅게)
        float m = max(abs(dot(uInv0, vP)), abs(dot(uInv1, vP)));
        float soft = 0.05 + uH * 0.006;
        a = (1.0 - smoothstep(1.0 - soft, 1.0 + soft * 2.0, m)) * 0.55 * clamp(1.0 - uH / 220.0, 0.12, 1.0);
        gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(a * uK, 0.0, 0.95));
        return;
    }
    if (uDisk > 0.0) a = (1.0 - smoothstep(-2.0, 7.0, length(vP) - uDisk)) * 0.22;
    else a = (1.0 - smoothstep(-1.5, 6.0, sdBox(toLocal(vP), uHalf))) * 0.6;
    for (int i = 1; i <= 8; i++) {
        float t = float(i) / 8.0;
        float blur = 2.0 + t * 14.0;
        float d = sdBox(toLocal(vP - uCast * t), uHalf);
        a = max(a, (1.0 - smoothstep(-blur, blur, d)) * 0.42 * (1.0 - t * 0.7));
    }
    gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(a * uK, 0.0, 0.95));
}`;

function acrylGL(canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const prog = (vs, fs) => {
        const p = gl.createProgram();
        [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
            const s = gl.createShader(t);
            gl.shaderSource(s, src); gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
            gl.attachShader(p, s);
        });
        gl.linkProgram(p);
        return p;
    };
    const G = {
        gl, piece: prog(ACRYL_VS, ACRYL_FS), floor: prog(FLOOR_VS, FLOOR_FS),
        solid: gl.createBuffer(), clear: gl.createBuffer(), nSolid: 0, nClear: 0, key: "",
    };
    G.floorBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, G.floorBuf);
    const F = 120;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-F, -F, F, -F, F, F, -F, -F, F, F, -F, F]), gl.STATIC_DRAW);
    G.texs = [];            // 말마다 그림 (나열이면 여러 개)
    return G;
}

/* 3D로 만들 말 목록: 저장 대상이 나열이면 나열 말 전부, 아니면 낱장 말 */
const acrylRowMode = () => state.saveSrc === "row" && row.length > 0;
function acrylPieces() {
    return acrylRowMode() ? row.map((it) => rowPieceCanvas(it)) : [makePiece()];
}

/* 말 그림들을 텍스처로 (2의 거듭제곱 크기로 늘려 담고, 그릴 때 원래 비율로)
   많이 늘어놓으면 하나하나가 작게 보이니 그림 크기를 줄여 폰 메모리를 아낌 */
function acrylTextures(G, canvases) {
    const n = canvases.length, k = n === 1 ? 1 : n <= 6 ? 2 : 4;
    while (G.texs.length < n) G.texs.push(G.gl.createTexture());
    canvases.forEach((cv, i) => acrylTexture(G, cv, G.texs[i], ACRYL.texW / k, ACRYL.texH / k));
    G.n = n;
}
function acrylTexture(G, pieceCanvas, tex, tw, th) {
    const { gl } = G;
    const c = document.createElement("canvas");
    c.width = tw; c.height = th;
    const x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(pieceCanvas, 0, 0, c.width, c.height);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/* 모양이 바뀌었으면 다시 만듦 */
function acrylUpdateMesh(G) {
    const { gl } = G, form = acrylState.play === "throw" ? "throw" : acrylState.form, th = acrylThick(), key = `${form}:${th}`;
    if (G.key === key) return;
    const { solid, clear } = acrylModel(form, th);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.solid);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(solid), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.clear);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(clear.length ? clear : [0]), gl.STATIC_DRAW);
    G.nSolid = solid.length / VTX; G.nClear = clear.length / VTX; G.key = key;
}

/* 나열: 말 사이 간격 (돌면서 서로 안 부딪히게, 돌 때 차지하는 폭 + 6mm) */
const acrylPitch = () => Math.hypot(ACRYL.w, acrylThick()) + 6;
/* 순서대로 돌기: 옆 말과의 각도 차이 */
const ACRYL_WAVE = 0.5;

/* 한 장면 그리기 (yaw = 회전 각도) — 말이 여러 개면 가로로 나란히 */
function acrylDraw(G, yaw) {
    const { gl } = G, S = acrylState, O = S.opt, th = acrylThick(), stand = S.form === "stand";
    acrylUpdateMesh(G);
    const W = gl.canvas.width, H = gl.canvas.height, A = W / H, n = G.n || 1;
    gl.viewport(0, 0, W, H);
    const [r, g, b] = hexRgb(S.bg);
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 카메라: 말이 다 들어오도록 거리를 늘림 (내려다보는 각도는 그대로)
    const pitch = acrylPitch(), span = (n - 1) * pitch + Math.hypot(ACRYL.w, th);
    const dist = Math.max(ACRYL.camDist, (span / 2 + 10) / (Math.tan(ACRYL.fov / 2) * A));
    const eye = [0, ACRYL.lookY + (ACRYL.camHeight - ACRYL.lookY) * dist / ACRYL.camDist, dist];
    const VP = M4.mul(M4.persp(ACRYL.fov, A, 10, dist * 3), M4.look(eye, [0, ACRYL.lookY, 0], [0, 1, 0]));
    const Ln = Math.hypot(...ACRYL.light), L = ACRYL.light.map((v) => v / Ln);
    const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch);
    const yaws = xs.map((_, i) => yaw - (S.mode === "wave" ? i * ACRYL_WAVE : 0));

    // 바닥 그림자 (말마다)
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
    gl.uniform2f(fu("uHalf"), ACRYL.w / 2, th / 2);
    const k = ACRYL.h * 0.55 / L[1];                       // 그림자 길이
    gl.uniform2f(fu("uCast"), -L[0] * k, -L[2] * k);
    gl.uniform1f(fu("uDisk"), stand ? ACRYL.baseR : 0);
    gl.uniform1f(fu("uK"), O.shadow);
    xs.forEach((x, i) => {
        gl.uniform2f(fu("uOff"), x, 0);
        gl.uniform1f(fu("uYaw"), yaws[i]);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
    });
    gl.disableVertexAttribArray(fp);

    // 말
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
    const attrs = (buf) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        [["p", 3, 0], ["n", 3, 12], ["uv", 2, 24], ["m", 1, 32]].forEach(([nm, size, off]) => {
            const l = gl.getAttribLocation(G.piece, nm);
            gl.enableVertexAttribArray(l);
            gl.vertexAttribPointer(l, size, gl.FLOAT, false, VTX * 4, off);
        });
    };
    const place = (i) => {
        const m = M4.rotY(yaws[i]);
        m[12] = xs[i];
        gl.uniformMatrix4fv(pu("uModel"), false, m);
        // 빛 띠: 앞면이 정면을 지나갈 때 위→아래 대각선으로 "슥~"
        gl.uniform1f(pu("uSweep"), 0.67 + Math.sin(yaws[i]) * 1.3);
    };
    // 1) 불투명한 판
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    attrs(G.solid);
    xs.forEach((_, i) => {
        place(i);
        gl.bindTexture(gl.TEXTURE_2D, G.texs[i]);
        gl.drawArrays(gl.TRIANGLES, 0, G.nSolid);
    });
    // 2) 투명 받침 (판 뒤는 가리지 않게 깊이는 안 씀)
    if (G.nClear) {
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        attrs(G.clear);
        xs.forEach((_, i) => { place(i); gl.drawArrays(gl.TRIANGLES, 0, G.nClear); });
        gl.depthMask(true);
        gl.disable(gl.BLEND);
    }
    ["p", "n", "uv", "m"].forEach((nm) => gl.disableVertexAttribArray(gl.getAttribLocation(G.piece, nm)));
    gl.disable(gl.CULL_FACE);
}

/* 움직임별 전체 길이(초)와 장면 하나 그리기 (p: 0~1) */
const acrylDuration = () => (acrylState.play === "throw" ? throwLength() : acrylState.seconds);
function acrylScene(G, p) {
    const S = acrylState;
    if (S.play === "throw") acrylDrawThrow(G, p * throwLength());
    else if (S.play === "still") acrylDraw(G, acrylStillYaw());
    else acrylDraw(G, p * Math.PI * 2);
}

/* ---------- 미리보기 (저장 탭) ---------- */
let acrylG = null, acrylRaf = 0, acrylT0 = 0, acrylDirty = true;

function acrylPreviewStart() {
    const cv = document.getElementById("d3View");
    if (!cv) return;
    if (!cv.dataset.lossBound) {
        cv.dataset.lossBound = "1";
        cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); acrylPreviewStop(); acrylG = null; });
        cv.addEventListener("webglcontextrestored", () => { acrylDirty = true; acrylPreviewStart(); });
    }
    if (!acrylG) {
        acrylG = acrylGL(cv);
        document.getElementById("d3NoGL").hidden = !!acrylG;
        if (!acrylG) return;
    }
    cancelAnimationFrame(acrylRaf);
    acrylT0 = performance.now();
    const loop = (now) => {
        // 다음 장면을 먼저 예약 → 한 장면에서 오류가 나도 미리보기가 멈추지 않음
        acrylRaf = requestAnimationFrame(loop);
        try {
            if (acrylDirty) { acrylTextures(acrylG, acrylPieces()); acrylDirty = false; }
            const L = acrylDuration();
            // 장면 시각은 버튼 누른 순간보다 살짝 앞일 수 있어서 0 아래로 안 내려가게
            acrylScene(acrylG, ((Math.max(0, now - acrylT0) / 1000) % L) / L);
        } catch (err) { console.warn(err); }
    };
    acrylRaf = requestAnimationFrame(loop);
}
function acrylPreviewStop() { cancelAnimationFrame(acrylRaf); acrylRaf = 0; }
function acrylRefresh() { acrylDirty = true; }   // 말 그림이 바뀌면 다음 장면에서 다시 담음

/* ---------- 조작 ---------- */
function acrylSave() {
    store.set(KEY + "-d3", JSON.stringify({ form: acrylState.form, thick: acrylState.thick, opt: acrylState.opt }));
}
function acrylLoad() {
    try {
        const o = JSON.parse(store.get(KEY + "-d3") || "null");
        if (!o) return;
        if (ACRYL_FORMS[o.form]) acrylState.form = o.form;
        Object.keys(ACRYL_FORMS).forEach((f) => {
            const v = Number(o.thick && o.thick[f]), F = ACRYL_FORMS[f];
            if (v >= F.min && v <= F.max) acrylState.thick[f] = v;
        });
        Object.keys(ACRYL_OPT_DEF).forEach((k) => {
            const v = Number(o.opt && o.opt[k]);
            if (v >= 0 && v <= 2) acrylState.opt[k] = v;
        });
    } catch { /* 깨진 기록은 무시 */ }
}

/* 화면 값 맞추기 (형태 버튼 · 두께 막대 범위 · 세부 조정 막대) */
function acrylSyncUI() {
    const F = ACRYL_FORMS[acrylState.form], th = document.getElementById("d3Thick");
    document.querySelectorAll("#d3Form button").forEach((b) => b.classList.toggle("on", b.dataset.v === acrylState.form));
    th.min = F.min; th.max = F.max; th.value = acrylThick();
    document.getElementById("d3ThickVal").textContent = `${acrylThick()}mm`;
    document.querySelectorAll(".d3-opt input[data-opt]").forEach((el) => {
        el.value = acrylState.opt[el.dataset.opt];
        el.nextElementSibling.textContent = `${Math.round(acrylState.opt[el.dataset.opt] * 100)}%`;
    });
}

function bindAcryl() {
    acrylLoad();
    document.getElementById("d3Form").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (!b || b.disabled) return;
        acrylState.form = b.dataset.v;
        acrylSave(); acrylSyncUI();
        if (typeof acrylSaveUISync === "function") { acrylSaveUISync(); acrylSaveSettings(); }
    });
    document.getElementById("d3Thick").addEventListener("input", (e) => {
        acrylState.thick[acrylState.form] = Number(e.target.value);
        acrylSave(); acrylSyncUI();
    });
    document.querySelectorAll(".d3-opt input[data-opt]").forEach((el) => {
        el.addEventListener("input", () => {
            acrylState.opt[el.dataset.opt] = Number(el.value);
            acrylSave(); acrylSyncUI();
        });
    });
    document.getElementById("d3OptReset").addEventListener("click", () => {
        acrylState.opt = { ...ACRYL_OPT_DEF };
        acrylSave(); acrylSyncUI();
    });
    acrylSyncUI();
    bindAcrylSave();
}

/* =========================================
   3D 저장 — MP4(브라우저 녹화) / GIF(직접 인코딩) / 한 컷 PNG
   (카드 메이커 회전 영상 저장 방식 그대로)
   ========================================= */
const ACRYL_OUT = {
    mp4: { size: 1080, fps: 30, bitrate: 8_000_000 },
    gif: { fps: 15 },
    png: { size: 1440 },
};
const ACRYL_RATIOS = { "1:1": 1, "4:5": 4 / 5, "9:16": 9 / 16, "16:9": 16 / 9 };
Object.assign(acrylState, { play: "spin", angle: 25, ratio: "1:1", gifSize: "420", mode: "sync", seed: 1 });

/* 세로 길이 h 기준 크기 (짝수로) */
function acrylSize(h) {
    const w = Math.round(h * (ACRYL_RATIOS[acrylState.ratio] || 1) / 2) * 2;
    return [w, Math.round(h / 2) * 2];
}

/* 저장용: 따로 만든 WebGL 화면에 그림 담기 */
function acrylMakeRender(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const G = acrylGL(c);
    if (!G) throw new Error("webgl");
    acrylTextures(G, acrylPieces());
    return G;
}

/* 3D 장면 + 아래 크레딧을 한 장으로 */
function acrylCompose(ctx2, glCanvas, w, h) {
    ctx2.drawImage(glCanvas, 0, 0, w, h);
    const fs = Math.round(h * 0.02);
    ctx2.font = uiFont(700, fs);
    ctx2.fillStyle = isLight(acrylState.bg) ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.7)";
    ctx2.textAlign = "center";
    ctx2.textBaseline = "bottom";
    // 한 줄에 안 들어가면(세로로 긴 비율) 저작권 / 제작 두 줄로
    const one = creditLine();
    const lines = ctx2.measureText(one).width > w * 0.92 ? [COPYRIGHT, `${t("made")} ${AUTHOR}`] : [one];
    const own = acrylRowMode() ? ownerLine(row.map((r) => r.data.owner)) : ownerLine();
    if (own) lines.unshift(own);                             // 우리 크레딧 위에
    lines.reverse().forEach((l, i) => ctx2.fillText(l, w / 2, h - fs * 1.1 - i * fs * 1.35));
}

const acrylStillYaw = () => acrylState.angle * Math.PI / 180;

async function acrylSaveVideo(onProgress) {
    const { size, fps, bitrate } = ACRYL_OUT.mp4;
    const [w, h] = acrylSize(size);
    const G = acrylMakeRender(w, h);
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const o = out.getContext("2d");
    const type = pickVideoType();
    if (!type) throw new Error("recorder");
    const rec = new MediaRecorder(out.captureStream(fps), { mimeType: type, videoBitsPerSecond: Math.round(bitrate * Math.max(1, w / h)) });
    const chunks = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise((res) => (rec.onstop = res));
    acrylScene(G, 0); acrylCompose(o, G.gl.canvas, w, h);
    rec.start();
    const total = acrylDuration() * 1000, t0 = performance.now();
    await new Promise((res) => {
        const step = (now) => {
            const p = Math.min((now - t0) / total, 1);
            acrylScene(G, p); acrylCompose(o, G.gl.canvas, w, h);
            onProgress && onProgress(p);
            if (p < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
    });
    await new Promise((r) => setTimeout(r, 120));
    rec.stop();
    await done;
    return { blob: new Blob(chunks, { type: type.split(";")[0] }), ext: type.includes("mp4") ? "mp4" : "webm" };
}

function pickVideoType() {
    const list = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    return list.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
}

async function acrylSaveGif(onProgress) {
    const { fps } = ACRYL_OUT.gif;
    const [w, h] = acrylSize(Number(acrylState.gifSize) || 420);
    const n = Math.round(acrylDuration() * fps);        // 돌리기는 딱 한 바퀴라 끊김 없이 반복
    const G = acrylMakeRender(w, h);
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const o = out.getContext("2d", { willReadFrequently: true });
    const frames = [];
    for (let i = 0; i < n; i++) {
        acrylScene(G, i / n); acrylCompose(o, G.gl.canvas, w, h);
        frames.push(o.getImageData(0, 0, w, h).data);
        if (i % 6 === 0) { onProgress && onProgress(0.3 * i / n); await new Promise((r) => setTimeout(r)); }
    }
    const enc = new GifWriter(w, h);
    const pal = buildPalette(frames.filter((_, i) => i % 2 === 0), 9);
    for (let i = 0; i < n; i++) {
        enc.addFrame(pal.map(frames[i]), Math.round(100 / fps), pal.colors);
        if (i % 4 === 0) { onProgress && onProgress(0.3 + 0.7 * i / n); await new Promise((r) => setTimeout(r)); }
    }
    return { blob: new Blob([enc.finish()], { type: "image/gif" }), ext: "gif" };
}

async function acrylSavePng() {
    const [w, h] = acrylSize(ACRYL_OUT.png.size);
    const G = acrylMakeRender(w, h);
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    if (acrylState.play === "throw") acrylDrawThrow(G, THROW.simT);   // 던지기는 다 멈춘 장면
    else acrylDraw(G, acrylStillYaw());
    acrylCompose(out.getContext("2d"), G.gl.canvas, w, h);
    return { blob: await canvasBlob(out), ext: "png" };
}

/* ---------- 저장 칸 조작 ---------- */
function acrylFitView() {
    const cv = document.getElementById("d3View"), [w, h] = acrylSize(720);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}

function acrylSaveUISync() {
    const S = acrylState, on = (id, v) => document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    on("d3Play", S.play); on("d3Ratio", S.ratio); on("d3GifSize", S.gifSize); on("d3Mode", S.mode);
    // 던지기는 스탠드에서만
    const thr = document.querySelector('#d3Play button[data-v="throw"]');
    thr.disabled = S.form !== "stand";
    if (S.play === "throw" && S.form !== "stand") { S.play = "spin"; on("d3Play", "spin"); }
    document.getElementById("d3ModeRow").hidden = !acrylRowMode() || S.play === "throw";
    document.getElementById("d3Reroll").hidden = S.play !== "throw";
    document.getElementById("d3AngleRow").hidden = S.play !== "still";
    document.getElementById("d3Angle").value = S.angle;
    document.getElementById("d3AngleVal").textContent = `${S.angle}°`;
    document.getElementById("d3Len").value = S.seconds;
    document.getElementById("d3LenVal").textContent = `${S.seconds}s`;
    document.querySelectorAll("#d3Swatches button").forEach((b) => b.classList.toggle("on", b.dataset.bg === S.bg && !S.bgCustom));
    document.querySelector("#d3Swatches .color-pick").classList.toggle("on", !!S.bgCustom);
    if (S.bgCustom) document.getElementById("d3Color").value = S.bg;
    acrylFitView();
}

function acrylSaveSettings() {
    const S = acrylState;
    store.set(KEY + "-d3out", JSON.stringify({ play: S.play, mode: S.mode, seed: S.seed, angle: S.angle, ratio: S.ratio, gifSize: S.gifSize, seconds: S.seconds, bg: S.bg, bgCustom: !!S.bgCustom }));
}
function acrylLoadSettings() {
    try {
        const o = JSON.parse(store.get(KEY + "-d3out") || "null");
        if (!o) return;
        const S = acrylState;
        if (["spin", "still", "throw"].includes(o.play)) S.play = o.play;
        if (Number.isInteger(o.seed)) S.seed = o.seed;
        if (["sync", "wave"].includes(o.mode)) S.mode = o.mode;
        if (Math.abs(o.angle) <= 180) S.angle = Math.round(o.angle);
        if (ACRYL_RATIOS[o.ratio]) S.ratio = o.ratio;
        if (["420", "600"].includes(o.gifSize)) S.gifSize = o.gifSize;
        if (o.seconds >= 3 && o.seconds <= 8) S.seconds = o.seconds;
        if (/^#[0-9a-f]{6}$/i.test(o.bg || "")) { S.bg = o.bg; S.bgCustom = !!o.bgCustom; }
    } catch { /* 깨진 기록은 무시 */ }
}

function bindAcrylSave() {
    acrylLoadSettings();
    const S = acrylState, changed = () => { acrylSaveSettings(); acrylSaveUISync(); };
    const seg = (id, key) => document.getElementById(id).addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (b) { S[key] = b.dataset.v; changed(); }
    });
    seg("d3Play", "play"); seg("d3Ratio", "ratio"); seg("d3GifSize", "gifSize"); seg("d3Mode", "mode");
    document.getElementById("d3Reroll").addEventListener("click", () => {
        S.seed = Math.floor(Math.random() * 1e9);           // 새 주사위 → 처음부터 다시 던짐
        acrylT0 = performance.now();
        changed();
    });
    document.getElementById("d3Angle").addEventListener("input", (e) => { S.angle = Number(e.target.value); changed(); });
    document.getElementById("d3Len").addEventListener("input", (e) => { S.seconds = Number(e.target.value); changed(); });
    document.getElementById("d3Swatches").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-bg]");
        if (b) { S.bg = b.dataset.bg; S.bgCustom = false; changed(); }
    });
    document.getElementById("d3Color").addEventListener("input", (e) => { S.bg = e.target.value; S.bgCustom = true; changed(); });

    const prog = document.getElementById("d3Prog"), size = document.getElementById("d3FileSize");
    const btns = ["d3Mp4", "d3Gif", "d3Png"].map((id) => document.getElementById(id));
    const run = async (btn, fn) => {
        const label = btn.textContent;
        btns.forEach((b) => (b.disabled = true));
        btn.textContent = t("saving");
        prog.hidden = false;
        document.getElementById("d3Fail").hidden = true;
        try {
            await ensureFonts(acrylRowMode() ? row.map((r) => r.data.name).join("") + t("defaultName") : state.name);
            const { blob, ext } = await fn((p) => (prog.firstElementChild.style.width = `${Math.round(p * 100)}%`));
            download(blob, `pnc-bg-chess_3d_${acrylRowMode() ? "row_" : ""}${S.form}_${safeName()}.${ext}`);
            showFileSize(size, blob, ext.toUpperCase());
        } catch (err) {
            console.warn(err);
            document.getElementById("d3Fail").hidden = false;
        } finally {
            btns.forEach((b) => (b.disabled = false));
            btn.textContent = label;
            prog.hidden = true;
            prog.firstElementChild.style.width = "0";
        }
    };
    btns[0].addEventListener("click", () => run(btns[0], acrylSaveVideo));
    btns[1].addEventListener("click", () => run(btns[1], acrylSaveGif));
    btns[2].addEventListener("click", () => run(btns[2], acrylSavePng));
    acrylSaveUISync();
}

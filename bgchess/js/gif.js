/* =========================================
   GIF 만들기 (카드 메이커 spin.js에서 그대로 가져옴)
   - buildPalette: 256색 팔레트 (미디언 컷)
   - GifWriter + lzw: 아주 작은 GIF 인코더
   ========================================= */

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

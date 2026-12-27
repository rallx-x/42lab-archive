// 인형 정보 화면 그리기. renderChara(ctx, L, S, IMG)
//  L = 레이아웃 (layout.js), S = 입력 내용 (app.js 의 state), IMG = 불러온 그림 { key: 그림 }
// 공식 UI 그림(assets/ui/*.png)이 IMG 에 있으면 그걸 쓰고, 없으면 코드로 그림.
window.renderChara = (() => {
  const TAU = Math.PI * 2;
  const COPYRIGHT = '© Sunborn Network Technology Co., Ltd. / MICA Team  |  제작 @Sueyoiwife';

  // ───────── 기본 도구 ─────────
  function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  function font(c, size, family, weight = 400) { c.font = `${weight} ${size}px ${family}`; }
  function text(c, s, x, y, o = {}) {
    c.save();
    c.fillStyle = o.color || '#000';
    c.textAlign = o.align || 'left';
    c.textBaseline = 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = (o.spacing || 0) + 'px';
    if (o.scaleX && o.scaleX !== 1) {
      c.translate(x, y); c.scale(o.scaleX, 1); x = 0; y = 0;
    }
    if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = o.blur ?? 2; c.shadowOffsetX = o.sx ?? 0; c.shadowOffsetY = o.sy ?? 1; }
    c.fillText(s, x, y);
    c.restore();
  }
  function width(c, s) { return c.measureText(s).width; }
  function drawCover(c, img, x, y, w, h, ax = 0.5, ay = 0.5) {
    const s = Math.max(w / img.width, h / img.height);
    c.drawImage(img, x + (w - img.width * s) * ax, y + (h - img.height * s) * ay, img.width * s, img.height * s);
  }
  function hexPath(c, cx, cy, w, h) {
    c.beginPath();
    c.moveTo(cx, cy - h / 2); c.lineTo(cx + w / 2, cy - h / 4); c.lineTo(cx + w / 2, cy + h / 4);
    c.lineTo(cx, cy + h / 2); c.lineTo(cx - w / 2, cy + h / 4); c.lineTo(cx - w / 2, cy - h / 4); c.closePath();
  }
  // 흰 그림(알파만 쓰는 마스크)을 한 색으로 칠해서 그리기
  const tintCache = new Map();
  function tinted(img, color) {
    const k = img; let m = tintCache.get(k);
    if (!m) { m = new Map(); tintCache.set(k, m); }
    if (m.has(color)) return m.get(color);
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const x = cv.getContext('2d');
    x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, cv.width, cv.height);
    m.set(color, cv); return cv;
  }
  // 스킬 그림: 검정 → 분류 색, 흰색 → 흰색 (42lab 사이트 skc 필터와 같은 식)
  function toned(img, rgb) {
    const key = 'tone:' + rgb.join(',');
    let m = tintCache.get(img);
    if (!m) { m = new Map(); tintCache.set(img, m); }
    if (m.has(key)) return m.get(key);
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
    try {
      const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        p[i] = rgb[0] * 255 + (1 - rgb[0]) * p[i];
        p[i + 1] = rgb[1] * 255 + (1 - rgb[1]) * p[i + 1];
        p[i + 2] = rgb[2] * 255 + (1 - rgb[2]) * p[i + 2];
        p[i + 3] = Math.min(255, p[i + 3] * 3);
      }
      x.putImageData(d, 0, 0);
    } catch (e) { /* CORS 막히면 그대로 */ }
    m.set(key, cv); return cv;
  }

  // 공식 UI 그림 자리: assets/ui/<이름>.png 가 있으면 그 상자에 맞춰 그림 (true), 없으면 false → 코드로 그림
  function slot(c, IMG, name, x, y, w, h) {
    const im = IMG['ui:' + name];
    if (!im) return false;
    c.drawImage(im, x, y, w, h);
    return true;
  }

  // 무장각인 단계 배지: 흰 상자 + 어두운 로마 숫자 (arma_1~3 그림이 있을 때)
  // 게임 상자 그림 (ui_herostate: 心智扩容 · 快速升级底) — 판(3,3 에서 시작, 높이 87) + 오른쪽 아래 그림자.
  // 판 자리(d)에 맞춰 가로는 가운데만 늘리고(왼쪽 l px 고정), 세로는 비율로 맞춤. 판은 반투명(80%)이라 뒤 그림이 비침
  function box9(c, img, d, l = 3) {
    if (!img) return false;
    const sx = 3, sy = 3, sw = img.width - 14, sh = 87, k = d.h / sh, W = img.width, H = img.height;
    const y0 = d.y - sy * k, dh = H * k, rw = W - sx - sw;
    c.drawImage(img, 0, 0, sx + l, H, d.x - sx, y0, sx + l, dh);
    c.drawImage(img, sx + l, 0, sw - l, H, d.x + l, y0, d.w - l, dh);
    c.drawImage(img, sx + sw, 0, rw, H, d.x + d.w, y0, rw, dh);
    return true;
  }
  function armaBadge(c, IMG, st, x, y) {
    const im = IMG['ui:arma_' + st];
    if (!im) return false;
    const w = 38, h = 30, nh = 27, nw = im.width * nh / im.height;
    rect(c, x, y, w, h, '#f4f4f4');
    c.drawImage(tinted(im, '#4a4a4a'), x + (w - nw) / 2, y + (h - nh) / 2, nw, nh);
    return true;
  }

  // ───────── 코드로 그린 아이콘 ─────────
  function iconBolt(c, cx, cy, r, color) {
    c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = r * 0.2;
    for (const [a0, a1] of [[0.62, 0.9], [0.98, 1.3], [1.38, 1.6], [-0.12, 0.25], [0.32, 0.55]]) {
      c.beginPath(); c.arc(cx, cy, r * 0.88, Math.PI * a0, Math.PI * a1); c.stroke();
    }
    const s = r / 13;
    c.beginPath();
    c.moveTo(cx + 6 * s, cy - 17 * s); c.lineTo(cx - 8 * s, cy + 1 * s); c.lineTo(cx + 0 * s, cy + 1 * s);
    c.lineTo(cx - 6 * s, cy + 17 * s); c.lineTo(cx + 8 * s, cy - 2 * s); c.lineTo(cx + 0 * s, cy - 2 * s);
    c.closePath(); c.fill();
    c.restore();
  }
  function iconHeart(c, cx, cy, r, color) {
    c.save(); c.fillStyle = color; c.beginPath();
    c.moveTo(cx, cy + r * 0.85);
    c.bezierCurveTo(cx - r * 1.25, cy - r * 0.05, cx - r * 0.75, cy - r * 1.05, cx, cy - r * 0.45);
    c.bezierCurveTo(cx + r * 0.75, cy - r * 1.05, cx + r * 1.25, cy - r * 0.05, cx, cy + r * 0.85);
    c.fill(); c.restore();
  }
  function iconPlus(c, cx, cy, s, w, color) {
    c.fillStyle = color; c.fillRect(cx - s / 2, cy - w / 2, s, w); c.fillRect(cx - w / 2, cy - s / 2, w, s);
  }
  function iconSearch(c, cx, cy, r, color, lw) {
    c.save(); c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round';
    c.beginPath(); c.arc(cx - r * 0.15, cy - r * 0.15, r * 0.72, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(cx + r * 0.38, cy + r * 0.38); c.lineTo(cx + r * 0.85, cy + r * 0.85); c.stroke();
    c.restore();
  }
  function iconPuzzle(c, cx, cy, r, color) {
    // 마인드 확장 조각 (네 갈래 조각)
    c.save(); c.fillStyle = color; c.translate(cx, cy); c.rotate(-0.25);
    const s = r * 0.62;
    c.fillRect(-s, -s, 2 * s, 2 * s);
    for (const [x, y] of [[0, -s], [s, 0], [0, s], [-s, 0]]) { c.beginPath(); c.arc(x, y, s * 0.42, 0, TAU); c.fill(); }
    c.restore();
  }
  function iconArma(c, x, y, w, h, color) {
    // 무장각인 III 모양 (가로 막대 위아래 + 세로 세 줄)
    c.save(); c.fillStyle = color;
    c.fillRect(x, y, w, h * 0.14); c.fillRect(x, y + h * 0.86, w, h * 0.14);
    const bw = w * 0.17;
    for (let i = 0; i < 3; i++) c.fillRect(x + w * 0.14 + i * (w * 0.29), y + h * 0.24, bw, h * 0.52);
    c.restore();
  }
  function iconLock(c, cx, cy, s, color) {
    c.save(); c.fillStyle = color; c.strokeStyle = color; c.lineWidth = s * 0.16;
    c.beginPath(); c.arc(cx, cy - s * 0.15, s * 0.3, Math.PI, 0); c.stroke();
    c.beginPath(); c.roundRect(cx - s * 0.45, cy - s * 0.15, s * 0.9, s * 0.75, s * 0.1); c.fill();
    c.fillStyle = '#d9d9d9'; c.fillRect(cx - s * 0.05, cy + s * 0.08, s * 0.1, s * 0.26);
    c.restore();
  }
  function iconAlgo(c, cx, cy, s, color) {
    // 알고리즘 가운데 그림: 네모 세 개 + 기운 네모
    c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = s * 0.08;
    const q = s * 0.36, g = s * 0.1;
    for (const [x, y] of [[-q - g / 2, -q - g / 2], [-q - g / 2, g / 2], [g / 2, g / 2]]) c.strokeRect(cx + x, cy + y, q, q);
    c.translate(cx + g / 2 + q / 2, cy - g / 2 - q / 2); c.rotate(0.35); c.fillRect(-q * 0.48, -q * 0.48, q * 0.96, q * 0.96);
    c.restore();
  }
  // 재능: 마름모 + 그 아래 꺾쇠
  function iconTalent(c, x, y, w, h, color) {
    c.save(); c.fillStyle = color;
    const cx = x + w / 2;
    c.beginPath(); c.moveTo(cx, y); c.lineTo(cx + w * 0.3, y + h * 0.3); c.lineTo(cx, y + h * 0.6); c.lineTo(cx - w * 0.3, y + h * 0.3); c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(x, y + h * 0.5); c.lineTo(x + w * 0.17, y + h * 0.36); c.lineTo(cx, y + h * 0.78); c.lineTo(x + w * 0.83, y + h * 0.36);
    c.lineTo(x + w, y + h * 0.5); c.lineTo(cx, y + h); c.closePath(); c.fill();
    c.restore();
  }
  function starPath(c, cx, cy, R, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    c.closePath();
  }

  // ───────── 바탕 ─────────
  function drawBg(c, L, S, IMG) {
    const W = L.screen.w, H = L.screen.h;
    if (IMG.bgGrad) {
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(IMG.bgGrad, 0, 0, W, H); c.restore();
    } else rect(c, 0, 0, W, H, '#c8cacd');
    const g = L.grid;
    {   // 인형 정보 화면 격자 (항상)
      c.save(); c.fillStyle = g.lineColor;
      for (let x = g.lineX0 % g.lineStepX; x < W; x += g.lineStepX) c.fillRect(Math.round(x), 0, 1.5, H);
      for (let y = g.lineY0 % g.lineStepY; y < H; y += g.lineStepY) c.fillRect(0, Math.round(y), W, 1.5);
      c.fillStyle = g.dotColor;
      for (let y = g.dotY0 % g.dotStepY; y < H; y += g.dotStepY)
        for (let x = g.dotX0 % g.dotStepX; x < W; x += g.dotStepX) { c.beginPath(); c.arc(x, y, g.dotR, 0, TAU); c.fill(); }
      c.fillStyle = g.lightColor;
      for (let y = g.lightY0 % g.lightStepY; y < H; y += g.lightStepY)
        for (let x = g.lightX0 % (g.dotStepX * g.lightEveryX); x < W; x += g.dotStepX * g.lightEveryX) { c.beginPath(); c.arc(x, y, g.dotR, 0, TAU); c.fill(); }
      c.restore();
    }
    // 기업 로고 워터마크 (게임 캡처 5장: 기업 상관없이 가운데 1400,517 · 크기 788)
    const lg = S.bg.logo, li = lg && lg.company && IMG['company:' + lg.company];
    if (li) {
      const sz = lg.size || 788;
      c.save(); c.globalAlpha = lg.alpha ?? 0.68;
      c.drawImage(tinted(li, lg.color || '#6e7074'), (lg.x ?? 1400) - sz / 2, (lg.y ?? 517) - sz / 2, sz, sz); c.restore();
    }
    if (false && IMG.bgImage) {   // 바탕 그림 첨부는 뺌 (인형 배경만)
      const b = S.bg;
      c.save(); c.globalAlpha = b.imageAlpha ?? 1;
      const s = Math.max(W / IMG.bgImage.width, H / IMG.bgImage.height) * (b.scale || 1);
      const dw = IMG.bgImage.width * s, dh = IMG.bgImage.height * s;
      c.drawImage(IMG.bgImage, (W - dw) / 2 + (b.x || 0), (H - dh) / 2 + (b.y || 0), dw, dh);
      c.restore();
    }
  }
  // 일러스트 겹 (여러 장, 위치 · 크기 · 뒤집기)
  function drawLayers(c, L, S, IMG) {
    for (const ly of S.layers || []) {
      const im = IMG['layer:' + ly.uid];
      if (!im || ly.hidden || (ly.src !== 'upload' && ly.src !== 'official')) continue;   // pnc-dps: 공식 일러스트(official) 허용
      c.save();
      c.globalAlpha = ly.alpha ?? 1;
      c.translate(ly.x, ly.y);
      c.rotate((ly.rot || 0) * Math.PI / 180);
      c.scale((ly.flip ? -1 : 1) * ly.scale, ly.scale);
      c.drawImage(im, -im.width / 2, -im.height / 2);
      c.restore();
    }
  }

  // ───────── 왼쪽 위 ─────────
  function barColor(L, S) {
    if (S.barColor && S.barColor !== 'auto') return L.enBar.colors[S.barColor] || S.barColor;
    const st = +S.stars;
    return st >= 3 ? L.enBar.colors.orange : st >= 2 ? L.enBar.colors.purple : L.enBar.colors.blue;
  }
  function drawLeftTop(c, L, S, IMG) {
    const F = L.fonts;
    // 직군
    const cb = L.career;
    rect(c, cb.x, cb.y, cb.w, cb.h, cb.fill);
    const ci = IMG['career' + S.career];
    if (ci) {
      const h = cb.iconH, w = ci.width * h / ci.height;
      c.drawImage(ci, cb.x + (cb.w - w) / 2, cb.y + (cb.h - h) / 2, w, h);
    }
    // 이름
    const n = L.name;
    // 이름이 영문 띠 폭(x 104 ~ 553)을 넘으면 글자 크기를 줄임 (밑줄 자리는 그대로) · 「*」 는 가운뎃점으로
    const nm = String(S.name || '').replace(/\*/g, '·');
    let ns = n.size; font(c, ns, F.name, n.weight);
    while (ns > 40 && width(c, nm) * n.scaleX > n.maxW) { ns -= 1; font(c, ns, F.name, n.weight); }
    const nw = width(c, nm) * n.scaleX;
    text(c, nm, n.right - nw, n.baseline, { color: n.color, scaleX: n.scaleX, shadow: n.shadow, blur: n.shadowBlur, sx: n.shadowX, sy: n.shadowY });
    // 영문 띠
    const e = L.enBar;
    rect(c, e.x, e.y, e.w, e.h, barColor(L, S));
    font(c, e.size, F.num, 400);
    const en = (S.nameEn || '').toUpperCase();
    text(c, en, e.right - width(c, en) * e.scaleX, e.y + e.h - 7, { color: '#fff', scaleX: e.scaleX });
    // 작전능력
    const k = L.combat;
    rect(c, k.x, k.y, k.w, k.h, k.fill);
    if (!slot(c, IMG, 'combat_icon', k.icon.cx - 18, k.icon.cy - 24, 36, 48)) iconBolt(c, k.icon.cx, k.icon.cy, k.icon.r, '#ffffff');
    font(c, k.kr.size, F.kr, 700); text(c, S.labels.combat, k.kr.x, k.kr.baseline, { color: '#fff' });
    font(c, k.en.size, F.kr, 500); text(c, 'COMBAT EFFECTIVENESS', k.en.x, k.en.baseline, { color: '#d8d8d8' });
    font(c, k.num.size, F.num, 300);
    const cvs = String(S.combatValue ?? '');
    text(c, cvs, k.num.right - width(c, cvs) * k.num.scaleX, k.num.baseline, { color: '#fff', scaleX: k.num.scaleX });
    // 태그
    // 태그 (2개면 왼쪽으로 하나 더, 오른쪽 끝 맞춤)
    const r = L.role, tags = [S.tag, S.tag2].filter(Boolean);
    font(c, r.size, F.kr, 500);
    tags.forEach((t, i) => {
      const x = r.x - (tags.length - 1 - i) * (r.w + r.gap);
      rect(c, x, r.y, r.w, r.h, r.fill);
      text(c, t, x + r.w / 2, r.y + r.h - 7, { color: '#fff', align: 'center' });
    });
  }
  function drawBoxes(c, L, S, IMG) {
    const B = L.boxes, F = L.fonts;
    const box = (o, label) => {
      box9(c, IMG.boxPlain, { x: o.x, y: B.y, w: o.w, h: B.h }) || rect(c, o.x, B.y, o.w, B.h, B.fill);
      font(c, B.labelSize, F.kr, 500); text(c, label, o.labelX, B.labelBaseline, { color: B.labelColor });
    };
    const plus = o => (IMG.boxPlus && (c.drawImage(IMG.boxPlus, o.x + o.w - 41 - 17, B.y + 39 - 17), true)) || slot(c, IMG, 'plus', o.x + o.w - 59, B.y + 25, 34, 34) || iconPlus(c, o.x + o.w - 42, B.y + 42, B.plusSize, B.plusW, '#fff');
    // 마인드 확장
    const m = B.mind;
    if (box9(c, IMG.boxMind, { x: m.edge.x, y: B.y, w: m.x + m.w - m.edge.x, h: B.h }, 12)) {
      font(c, B.labelSize, F.kr, 500); text(c, S.labels.mind, m.labelX, B.labelBaseline, { color: B.labelColor });
    } else { rect(c, m.edge.x, B.y, m.edge.w, B.h, m.edge.color); box(m, S.labels.mind); }
    if (S.mind.max) {
      font(c, B.valSize, F.num, 400); text(c, 'MAX', m.x + 26, B.valBaseline - 2, { color: '#fff', scaleX: B.valScaleX });
    } else {
      slot(c, IMG, 'mind_icon', m.x + 18, B.valBaseline - 30, 32, 32) || iconPuzzle(c, m.x + 34, B.valBaseline - 13, 15, '#fff');
      font(c, B.valSize, F.num, 400); text(c, `${S.mind.cur}/${S.mind.total}`, m.x + 57, B.valBaseline - 2, { color: '#fff', scaleX: B.valScaleX });
      plus(m);
    }
    // 친밀도
    const f = B.friend;
    box(f, S.labels.friend);
    slot(c, IMG, 'heart', f.x + 15, B.valBaseline - 27, 33, 28) || iconHeart(c, f.x + 31, B.valBaseline - 14, 20, '#fff');
    font(c, B.valSize, F.num, 400);
    text(c, 'LV.' + String(S.friendLv).padStart(2, '0'), f.x + 64, B.valBaseline - 2, { color: '#fff', scaleX: B.valScaleX });
    plus(f);
    // 무장각인 (무장각인이 있는 인형만)
    if (S.arma.show) {
      const a = B.arma;
      box(a, S.labels.arma);
      if (S.arma.lv > 0) {
        const st = Math.max(1, Math.min(3, Math.floor(S.arma.lv / 10)));
        armaBadge(c, IMG, st, a.x + 15, B.valBaseline - 26) || slot(c, IMG, 'arma_icon', a.x + 16, B.valBaseline - 25, 33, 25) || iconArma(c, a.x + 16, B.valBaseline - 25, 33, 25, '#fff');
        font(c, B.valSize, F.num, 400); text(c, 'LV.' + String(S.arma.lv).padStart(2, '0'), a.x + 60, B.valBaseline - 2, { color: '#fff', scaleX: B.valScaleX });
      } else {
        font(c, 27, F.kr, 500); text(c, S.labels.locked, a.x + 16, B.valBaseline - 3, { color: '#fff' });
      }
      plus(a);
    }
  }

  // ───────── 오른쪽 ─────────
  function drawStars(c, L, S, IMG) {
    const st = L.stars, n = Math.max(1, Math.min(5, +S.stars || 1));
    const full = Math.floor(n), half = n - full >= 0.5;
    for (let i = 0; i < full + (half ? 1 : 0); i++) {
      const outline = i === full;
      const sk = outline ? 'star_half' : 'star';
      if (IMG['ui:' + sk]) {
        const im = IMG['ui:' + sk], sz = st.R * 2.1;
        c.drawImage(im, st.cx0 + i * st.step - sz / 2, st.cy - sz / 2, sz, sz * im.height / im.width);
        continue;
      }
      c.save();
      c.translate(st.cx0 + i * st.step, st.cy); c.scale(st.scaleX, 1); c.rotate(st.rot);
      starPath(c, 0, 0, st.R, st.R * st.inner);
      c.shadowColor = 'rgba(0,0,0,0.42)'; c.shadowBlur = 16; c.shadowOffsetX = 6; c.shadowOffsetY = 10;
      if (outline) {
        c.lineWidth = 7; c.lineJoin = 'miter'; c.strokeStyle = '#fff'; c.stroke();
      } else { c.fillStyle = '#fff'; c.fill(); }
      c.restore();
    }
  }
  function drawTalent(c, L, S, IMG) {
    const t = L.talent, F = L.fonts;
    box9(c, IMG.boxPlain, t) || rect(c, t.x, t.y, t.w, t.h, t.fill);
    const n = +S.talent || 0;
    if (n < 6) slot(c, IMG, 'search', t.search.cx - 22, t.search.cy - 22, 44, 44) || iconSearch(c, t.search.cx, t.search.cy, 16, '#fff', 3.4);
    font(c, t.label.size, F.kr, 500); text(c, S.labels.talent, t.label.cx, t.label.baseline, { color: '#fff', align: 'center' });
    if (!IMG.talentDia) rect(c, t.dia.x - 16, t.y + 9, 2, t.h - 18, 'rgba(255,255,255,0.12)');   // 게임 화면엔 세로줄 없음
    for (let i = 0; i < 6; i++) {
      const x = t.dia.x + i * t.dia.step;
      // 게임 그림 角色详情_角色升阶 (흰 다이아 42×37) 에 색 입힘 — 스에 캡처: 첫 칸 1571,629 · 42 간격, 꺼진 칸 = 어두운 회색 (첼시 캡처)
      if (IMG.talentDia) c.drawImage(tinted(IMG.talentDia, i < n ? '#f59a2c' : '#414146'), x - 1, 629, IMG.talentDia.width, IMG.talentDia.height);
      else slot(c, IMG, i < n ? 'talent_on' : 'talent_off', x, t.dia.y, t.dia.w, t.dia.h) || iconTalent(c, x, t.dia.y, t.dia.w, t.dia.h, i < n ? '#f7a325' : '#4b4b4b');
    }
  }
  function drawLevel(c, L, S, IMG) {
    const v = L.lv, F = L.fonts;
    const col = S.lvOrange ? v.orange : v.white;
    if (!box9(c, IMG.boxLv, v, 22)) { rect(c, v.x, v.y, v.w, v.h, v.fill); rect(c, v.tick.x, v.tick.y, v.tick.w, v.tick.h, v.orange); }
    font(c, v.lvText.size, F.num, 300);
    c.save(); c.translate(v.lvText.x, v.lvText.baseline); c.scale(0.8, 1);
    text(c, 'LV.', 0, 0, { color: col }); c.restore();
    font(c, v.big.size, F.num, 300);
    const lvs = String(S.lv);
    text(c, lvs, v.big.x, v.big.baseline, { color: col });
    const bx = v.big.x + width(c, lvs) + v.max.dx;
    font(c, v.max.size, F.num, 300);
    c.save(); c.translate(bx, v.max.baseline); c.transform(1, 0, -0.18, 1, 0, 0);
    text(c, '/', 0, 0, { color: '#4f4f4f' }); c.restore();
    text(c, String(S.lvCap), bx + 14, v.max.baseline, { color: '#4f4f4f' });
    // 오른쪽 칸
    const b = v.box;
    const mode = S.lvBox;
    if (mode === 'max') {
      rect(c, b.x, b.y, b.w, b.h, b.fill);
      font(c, b.textSize, F.num, 300); text(c, 'MAX', b.x + b.w / 2, b.y + b.h - 17, { color: b.textColor, align: 'center' });
    } else if (mode === 'break' || mode === 'breakOn') {
      c.save(); c.fillStyle = mode === 'breakOn' ? v.orange : '#6e6e6e';
      c.beginPath(); c.roundRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 4); c.fill(); c.restore();
      font(c, 28, F.kr, 500); text(c, S.labels.breakthrough, b.x + b.w / 2, b.y + b.h / 2 + 10, { color: '#fff', align: 'center' });
    } else {
      // 경험치
      c.save(); c.fillStyle = v.orange; c.beginPath(); c.roundRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 4); c.fill();
      c.fillStyle = '#e06e00'; c.beginPath(); c.roundRect(b.x + 18, b.y + 17, b.w - 36, b.h - 34, 19); c.fill();
      // XP 표
      c.fillStyle = '#fff'; c.fillRect(b.x + 31, b.y + 22, 26, 23); c.fillStyle = '#e06e00';
      font(c, 15, F.num, 500); text(c, 'XP', b.x + 33, b.y + 39, { color: '#e06e00' });
      font(c, 27, F.num, 400);
      const a = S.xpHave || '', z = '/' + (S.xpNeed || '');
      const tw = width(c, a) + width(c, z), x0 = b.x + 70 + (b.w - 88 - tw) / 2;
      text(c, a, x0, b.y + 47, { color: '#a8ff4c' }); text(c, z, x0 + width(c, a), b.y + 47, { color: '#fff' });
      c.restore();
    }
  }
  function drawTopBtns(c, L, S, IMG) {
    const T = L.topBtns, B = S.topBtns || {};
    if (!B.show || !IMG.btn_task) return;
    const list = ['btn_task', 'btn_skin', 'btn_archive', B.fav ? 'btn_fav_on' : 'btn_fav_off'];
    if (B.eye) list.push('btn_eye');
    if (S.oath.show && String(S.oath.done) === 'true') list.push('btn_pen');
    list.forEach((k, i) => {
      const im = IMG[k]; if (!im) return;
      const cx = T.x0 + 45.5 - i * T.step, cy = T.y + 46.5;   // 버튼 91×93 의 가운데 기준 (연필 85×87 도 같은 가운데)
      const w = im.width * T.s, h = im.height * T.s; c.drawImage(im, cx - w / 2, cy - h / 2, w, h);
    });
  }
  function drawOath(c, L, S, IMG) {
    if (!S.oath.show) return;
    const o = L.oath, F = L.fonts;
    const img = IMG[S.oath.done ? 'ui:oath_view' : 'ui:oath_do'];
    if (img) { c.drawImage(img, o.cx - img.width / 2, o.cy - img.height / 2); }
    else if (IMG.oathIcon && IMG.oathText) {
      // 게임 그림 (ui_herostate: 角色详情_誓约ICON · 誓约文本底) — sueyoi_oath 캡처에 맞춘 자리 · 크기
      const put = (im, p) => { const w = im.width * p.s, h = im.height * p.s; c.drawImage(im, p.cx - w / 2, p.cy - h / 2, w, h); };
      put(IMG.oathIcon, o.icon); put(IMG.oathText, o.pill);
      // 소중한 추억 (에오스 · 클로토 캡처: 서약 배지 왼쪽 약 170px)
      const mem = S.oath.memory === 'open' ? IMG.oathMemOpen : S.oath.memory === 'new' ? IMG.oathMemNew : null;
      if (mem) {
        const dx = -170; put(mem, { ...o.icon, cx: o.icon.cx + dx }); put(IMG.oathText, { ...o.pill, cx: o.pill.cx + dx });
        const t = S.labels.oathMemory || '소중한 추억'; let fs = 26; font(c, fs, F.kr, 700);
        while (fs > 16 && width(c, t) > IMG.oathText.width * o.pill.s - 30) { fs -= 1; font(c, fs, F.kr, 700); }   // 밑판 안에 들어가게
        text(c, t, o.pill.cx + dx, o.pill.cy + 9, { color: '#f3e7c8', align: 'center' });
      }
      font(c, 26, F.kr, 700);
      text(c, S.oath.done ? S.labels.oathView : S.labels.oathDo, o.pill.cx, o.pill.cy + 9, { color: '#f3e7c8', align: 'center' });
    } else {
      const cx = o.cx, cy = o.cy - 8;
      c.save();
      // 점선 고리
      c.fillStyle = 'rgba(214,180,95,0.9)';
      for (let i = 0; i < 40; i++) {
        const a = -Math.PI * 0.95 + i * Math.PI * 1.9 / 40; if (Math.abs(a + Math.PI / 2) < 0.15) continue;
        c.beginPath(); c.arc(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54, 1.4, 0, TAU); c.fill();
      }
      const g = c.createLinearGradient(cx, cy - 40, cx, cy + 40);
      g.addColorStop(0, '#f6e2a2'); g.addColorStop(0.5, '#c79a45'); g.addColorStop(1, '#8a6427');
      c.strokeStyle = g; c.lineWidth = 6;
      c.beginPath(); c.arc(cx, cy, 38, 0, TAU); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 30, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
      // 보석
      const gg = c.createLinearGradient(cx, cy - 18, cx, cy + 22);
      gg.addColorStop(0, '#fff3cf'); gg.addColorStop(1, '#d09a3c');
      c.fillStyle = gg;
      c.beginPath(); c.moveTo(cx - 24, cy - 6); c.lineTo(cx - 13, cy - 18); c.lineTo(cx + 13, cy - 18); c.lineTo(cx + 24, cy - 6); c.lineTo(cx, cy + 22); c.closePath(); c.fill();
      c.fillStyle = '#fff'; starPath(c, cx, cy - 2, 9, 2.5); c.fill();
      c.restore();
      // 이름표
      const lw = 132, lh = 38, lx = cx - lw / 2, ly = o.cy + 23;
      c.save();
      c.fillStyle = '#2c2a26'; c.strokeStyle = '#d4b36b'; c.lineWidth = 2.5;
      c.beginPath(); c.roundRect(lx, ly, lw, lh, lh / 2); c.fill(); c.stroke(); c.restore();
      font(c, 23, F.kr, 700);
      text(c, S.oath.done ? S.labels.oathView : S.labels.oathDo, cx, ly + 27, { color: '#f3e7c8', align: 'center' });
    }
    if (!S.oath.done && S.oath.menu) {
      const m = o.menu;
      c.save();
      c.fillStyle = 'rgba(55,55,55,0.92)';
      c.beginPath(); c.moveTo(o.cx - 9, m.y); c.lineTo(o.cx, m.y - 9); c.lineTo(o.cx + 9, m.y); c.fill();
      c.fillRect(m.x, m.y, m.w, m.rowH * 3 + 4);
      c.fillStyle = '#d6b46a'; c.fillRect(m.x, m.y + m.rowH * 3 + 4, m.w, 3);
      c.restore();
      font(c, 23, F.kr, 500);
      S.labels.oathMenu.forEach((t, i) => {
        const y = m.y + 30 + i * m.rowH;
        c.save(); c.fillStyle = '#fff'; starPath(c, m.x + 30, y - 8, 9, 2.6); c.fill(); c.restore();
        text(c, t, m.x + 46, y, { color: '#fff' });
        if (i < 2) rect(c, m.x + 8, y + 13, m.w - 16, 1, 'rgba(255,255,255,0.12)');
      });
    }
  }

  // ───────── 아래 판 (평평하게 그린 뒤 원근) ─────────
  function drawPanelFlat(c, L, S, IMG) {
    const P = L.panel, F = L.fonts;
    // 판
    rect(c, P.x, P.y, P.w, P.h, P.fill);
    rect(c, P.x, P.y + P.h - 3, P.w, 3, 'rgba(0,0,0,0.08)');
    rect(c, P.edgeL.x, P.edgeL.y, P.edgeL.w, P.edgeL.h, '#fe8b07');
    rect(c, P.edgeR.x, P.edgeR.y, P.edgeR.w, P.edgeR.h, '#fe8b07');
    rect(c, P.x + 4, P.y + 8, 10, 3, '#ffffff');
    rect(c, P.x + P.w - 14, P.y + 8, 10, 3, '#ffffff');
    // 성장
    const G = L.growth;
    G.rows.forEach((lab, i) => {
      const y = G.y0 + i * G.step;
      const gr = S.growth[i] || { g: 'B', p: 50 };
      c.fillStyle = '#1e1e1e';
      c.beginPath(); c.moveTo(G.x - 10, y - 13); c.lineTo(G.x - 7, y - 10); c.lineTo(G.x - 10, y - 7); c.fill();
      font(c, G.size, F.kr, 500); text(c, S.labels.growth[i] || lab, G.x, y, { color: '#1e1e1e' });
      font(c, 28, F.num, 400); text(c, gr.g, G.gradeRight, y + 1, { color: '#1e1e1e', align: 'right' });
      rect(c, G.barX, y + G.barY + G.barH - 1, G.barW, 1.5, '#9c9c9c');
      rect(c, G.barX, y + G.barY, G.barW * Math.max(0, Math.min(1, gr.p / 100)), G.barH, '#424242');
    });
    // 돋보기
    const s = L.search;
    rect(c, s.x, s.y, s.w, s.h, s.fill);
    rect(c, s.x + s.w, s.y + 4, s.sideW, s.h - 8, s.side);
    for (const [x, y] of [[s.x - 2, s.y - 2], [s.x + s.w, s.y - 2], [s.x - 2, s.y + s.h], [s.x + s.w, s.y + s.h]]) rect(c, x, y, 3, 3, '#8a8a8a');
    slot(c, IMG, 'search', s.x + s.w / 2 - 26, s.y + s.h / 2 - 25, 52, 52) || iconSearch(c, s.x + s.w / 2 + 1, s.y + s.h / 2 + 1, 19, '#fff', 4);
    drawAlgo(c, L, S, IMG);
    drawSkills(c, L, S, IMG);
  }
  function drawAlgo(c, L, S, IMG) {
    const A = L.algo, F = L.fonts;
    rect(c, A.x, A.y, A.w, A.h, A.fill);
    c.fillStyle = 'rgba(0,0,0,0.05)';
    for (let y = A.y; y < A.y + A.h; y += 3) c.fillRect(A.x, y, A.w, 1);
    font(c, A.title.size, F.kr, 700); text(c, S.labels.algo, A.title.x, A.title.baseline, { color: '#fff' });
    const tw = width(c, S.labels.algo);
    font(c, 14, F.num, 400); text(c, '// ALGORITHM', A.title.x + tw + 4, A.title.baseline, { color: '#e8e8e8' });
    // 가운데 육각 무늬 (흐림) + 십자 선
    const R = A.ring;
    c.save(); c.globalAlpha = 0.07; c.fillStyle = '#fff';
    for (const [dx, dy] of [[0, -44], [-38, -22], [38, -22], [-38, 22], [38, 22], [0, 44], [0, 0]]) { hexPath(c, R.cx + dx, R.cy + dy, 42, 48); c.fill(); }
    c.restore();
    rect(c, R.cx - 1, A.y + 4, 1, A.h - 8, 'rgba(255,255,255,0.08)');
    rect(c, A.x + 214, R.cy - 1, A.w - 428, 1, 'rgba(255,255,255,0.0)');
    // 고리: 구역 3개, 구역마다 칸 (빈 칸 = 어두운 회색, 낀 칸 = 주황)
    // 고리: 구역 3개. 구역마다 (낀 칸 ÷ 전체 칸) 만큼 주황, 나머지는 어두운 회색 (구역 안쪽은 틈 없음)
    const zones = S.algo.zones;   // [{start, end, slots, filled}]
    c.save(); c.lineWidth = R.w; c.lineCap = 'butt';
    const seg = (from, to, col) => { if (to > from) { c.strokeStyle = col; c.beginPath(); c.arc(R.cx, R.cy, R.r, from, to); c.stroke(); } };
    for (const z of zones) {
      if (!z.slots) continue;
      const a0 = z.start * Math.PI / 180, a1 = z.end * Math.PI / 180, u = (a1 - a0) / z.slots;
      const lk = Math.max(0, Math.min(z.slots, z.locked || 0)), fl = Math.max(0, Math.min(z.slots - lk, z.filled || 0));
      seg(a0, a0 + u * lk, '#3a3a3c');                       // 잠긴 칸
      seg(a0 + u * lk, a0 + u * (lk + fl), '#fc9a1b');        // 장착
      seg(a0 + u * (lk + fl), a1, 'rgba(255,255,255,0.10)');  // 열렸지만 빈 칸 (밝은 회색, 흐리게)
    }
    c.restore();
    slot(c, IMG, 'algo_icon', R.cx - 26, R.cy - 26, 52, 52) || iconAlgo(c, R.cx + 1, R.cy, 52, '#ffffff');
    // 구역 이름
    font(c, A.labels.size, F.kr, 500);
    const lab = S.algo.labels;   // {tl:'공격성-', ...}
    for (const k of ['tl', 'tr', 'bl', 'br']) {
      if (!lab[k]) continue;
      const [x, y] = A.labels[k];
      text(c, lab[k], x, y, { color: '#a5a5a8', align: k[1] === 'l' ? 'right' : 'left' });
    }
    // 세트
    const st = A.sets;
    for (const k of ['tr', 'br', 'bl']) {
      const it = S.algo.sets[k];
      if (!it || !it.name) continue;
      const [x, y] = st[k];
      rect(c, x, y, st.w, st.h, '#2d2d2f');
      rect(c, x, y + st.h - 3, st.w, 3, '#8e8e90');
      font(c, st.numSize, F.num, 400);
      const cs = it.count || '';
      const numW = width(c, cs) * st.numScaleX;
      // 이름이 길면 글자를 줄임 (게임도 칸에 맞춰 작아짐)
      let ns = st.nameSize; font(c, ns, F.kr, 500);
      const room = st.w - st.padL[k] - st.numRight - numW - 6;
      while (ns > 12 && width(c, it.name) * st.nameScaleX > room) { ns -= 0.5; font(c, ns, F.kr, 500); }
      text(c, it.name, x + st.padL[k], y + st.h - 13, { color: '#fff', scaleX: st.nameScaleX });
      font(c, st.numSize, F.num, 400);
      text(c, cs, x + st.w - st.numRight - width(c, cs) * st.numScaleX, y + st.h - 11, { color: '#fff', scaleX: st.numScaleX });
    }
  }
  // 프레임 그림의 안쪽 구멍 (가운데 가로줄 · 세로줄 알파로 찾음) → 육각형 내용은 이 구멍 안에, 프레임은 바깥을 감쌈
  const holeCache = new Map();
  function frameHole(img) {
    let r = holeCache.get(img); if (r) return r;
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    let d; try { d = g.getImageData(0, 0, W, H).data; } catch (e) { return { x: .13, y: .1, w: .74, h: .8 }; }
    const A = (x, y) => d[(y * W + x) * 4 + 3] > 100;
    const inner = (n, at) => { let a = 0; while (a < n / 2 && !at(a)) a++; while (a < n / 2 && at(a)) a++;
      let b = n - 1; while (b > n / 2 && !at(b)) b--; while (b > n / 2 && at(b)) b--; return [a, b + 1]; };
    const [x0, x1] = inner(W, x => A(x, H >> 1)), [y0, y1] = inner(H, y => A(W >> 1, y));
    r = { x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H }; holeCache.set(img, r); return r;
  }
  // fr_arma 의 안쪽 구멍만 흰색으로 (바깥에서 채워 들어가 구멍 = 테두리도 바깥도 아닌 곳)
  const holeMaskCache = new Map();
  function armaHole(img) {
    let m = holeMaskCache.get(img); if (m) return m;
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    let d; try { d = g.getImageData(0, 0, W, H); } catch (e) { return img; }
    const px = d.data, out = new Uint8Array(W * H), st = [];
    for (let x = 0; x < W; x++) { st.push(x, 0, x, H - 1); } for (let y = 0; y < H; y++) { st.push(0, y, W - 1, y); }
    while (st.length) { const y = st.pop(), x = st.pop(); const i = y * W + x;
      if (x < 0 || y < 0 || x >= W || y >= H || out[i] || px[i * 4 + 3] > 100) continue; out[i] = 1; st.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1); }
    for (let i = 0; i < W * H; i++) { const solid = px[i * 4 + 3] > 100; px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255; px[i * 4 + 3] = (!out[i] && !solid) ? 255 : 0; }
    g.putImageData(d, 0, 0); holeMaskCache.set(img, cv); return cv;
  }
  const boxCache = new Map();
  function frameBox(img) {   // 알파 > 100 인 범위 (비율)
    let r = boxCache.get(img); if (r) return r;
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    let d; try { d = g.getImageData(0, 0, W, H).data; } catch (e) { return { x: 0, y: 0, w: 1, h: 1 }; }
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    r = { x: x0 / W, y: y0 / H, w: (x1 - x0 + 1) / W, h: (y1 - y0 + 1) / H }; boxCache.set(img, r); return r;
  }
  const HEX_TONE = { 1: [.82, .14, .14], 2: [.57, .82, .16], 3: [.11, .63, .85], 4: [.49, .54, .63] };
  function drawSkills(c, L, S, IMG) {
    const K = L.skills, F = L.fonts;
    S.skills.forEach((sk, i) => {
      const cx = K.cx[i], cy = K.cy, w = K.w, h = K.h, x = cx - w / 2, y = cy - h / 2;
      if (sk.locked) {
        c.save(); c.fillStyle = '#d9d9d9'; hexPath(c, cx, cy, w * 0.86, h * 0.86); c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 2;
        for (const a of [-2.3, -0.85, 0.85, 2.3]) {
          c.beginPath(); c.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); c.lineTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38); c.stroke();
        }
        c.restore();
        slot(c, IMG, 'skill_locked', x, y, w, h) || iconLock(c, cx, cy - 2, 30, '#2a2a2a');
      } else {
        const t = sk.type || 1, tone = HEX_TONE[sk.cat] || HEX_TONE[1];
        const col = `rgb(${tone.map(v => Math.round(v * 255)).join(',')})`;
        // 프레임은 바깥, 육각형 내용(바탕 · 그림)은 프레임 구멍 안을 꽉 채움
        // 무장각인 강화: 평소 흰 테두리는 그대로 두고, 그 바깥에 전용 테두리(fr_arma, 모서리 홈)를 주황으로 또렷하게 (번짐 없음)
        const armaOn = +sk.enh > 0 && IMG['sk:fr_arma'];
        const fr = IMG['sk:fr_' + t];   // 흰 테두리는 스킬 종류 그대로 (무장각인이어도 안 바꿈)
        let fw = w, fh = h, ho = { x: .06, y: .07, w: .88, h: .86 };
        // 테두리의 실제 윤곽(알파 범위)이 게임 육각형 크기(K.hexW × K.hexH, 스에 캡처 113×125)가 되게 가로 · 세로 따로 맞춤
        let fx = cx - fw / 2, fy = cy - fh / 2;
        if (fr) {
          const b = frameBox(fr), sx = K.hexW / (b.w * fr.width), sy = K.hexH / (b.h * fr.height);
          fw = fr.width * sx; fh = fr.height * sy; fx = cx + (K.hexDX || 0) - (b.x + b.w / 2) * fw; fy = cy + (K.hexDY || 0) - (b.y + b.h / 2) * fh; ho = frameHole(fr);
        }
        let hw = fw * ho.w + 2, hh = fh * ho.h + 2, hx = fx + fw * ho.x - 1, hy = fy + fh * ho.y - 1;  // 1px 씩 프레임 밑으로
        // 무장각인: 주황 테두리를 흰 테두리 안쪽(구멍)에 딱 붙여 넣고, 바탕 · 그림은 주황 테두리 안쪽으로
        let ar = null;
        const hole0 = [hx, hy, hw, hh];   // 흰 테두리 안쪽 전체 (바탕은 여기 다 깔아서 주황 테두리 옆 틈이 비지 않게)
        if (armaOn) {
          const a = IMG['sk:fr_arma'], ah2 = frameHole(a);
          const ak = K.armaScale ?? 1;   // 주황 프레임 크기 (회색 칸 대비, 1 = 가장자리에 꽉)
          ar = { x: hx + hw / 2 - (hw + 2) * ak / 2, y: hy + hh / 2 - (hh + 2) * ak / 2, w: (hw + 2) * ak, h: (hh + 2) * ak };   // 흰 테두리 밑으로 2px 들어가게 (틈 1px 없앰) — 흰 테두리를 나중에 그려 덮음
          hw = ar.w * ah2.w + 2; hh = ar.h * ah2.h + 2; hx = ar.x + ar.w * ah2.x - 1; hy = ar.y + ar.h * ah2.y - 1;
        }
        const bx = (px, py, pw, ph) => [hx + hw * px, hy + hh * py, hw * pw, hh * ph];
        if (+sk.enh > 0 && !armaOn) { c.save(); c.fillStyle = '#ff9a1f'; hexPath(c, cx, cy, fw * 0.98, fh * 0.98); c.fill(); c.restore(); }
        // 회색 칸(바탕)은 무장각인이든 아니든 흰 테두리 안쪽을 꽉 채움 (게임처럼 크게). 주황 테두리는 그 회색 위 가장자리에 꽉 맞게 얹음
        // 무장각인: ① 흰 테두리 안쪽 전체를 주황으로 ② 원본 주황 프레임(fr_arma)을 살짝 줄인 자리에 회색 칸 ③ 그 위에 fr_arma 주황
        //   → 바깥은 매끈한 주황, 안쪽은 fr_arma 의 계단 모양 (인게임 아이콘처럼)
        let bgRect = hole0;
        if (ar) {
          c.save(); c.fillStyle = '#ff9a1f'; hexPath(c, hole0[0] + hole0[2] / 2, hole0[1] + hole0[3] / 2, hole0[2], hole0[3]); c.fill(); c.restore();
          if (IMG['sk:bg']) { const ab = frameBox(IMG['sk:fr_arma']), bb = frameBox(IMG['sk:bg']);
            const tw = ar.w * ab.w, th = ar.h * ab.h, tx = ar.x + ar.w * ab.x, ty = ar.y + ar.h * ab.y;   // fr_arma 바깥 윤곽 자리
            const W2 = tw / bb.w, H2 = th / bb.h; bgRect = [tx - bb.x * W2, ty - bb.y * H2, W2, H2]; }
        }
        if (IMG['sk:bg']) {
          if (ar) c.drawImage(tinted(IMG['sk:bg'], '#e6e6e7'), ...bgRect);   // 바탕 그림이 반투명 → 밑을 판 색으로 받쳐 주황이 비치지 않게 (평소와 같은 회색)
          c.drawImage(IMG['sk:bg'], ...bgRect);
        }
        else { c.save(); c.fillStyle = '#3b3a40'; hexPath(c, hx + hw / 2, hy + hh / 2, hw, hh); c.fill(); c.restore(); }
        const up = sk.up && IMG['skillUp:' + sk.up];
        if (up) {
          // 내 그림: 육각형 모양으로 잘라 꽉 채움 (색 안 입힘)
          const s = Math.max(hw / up.width, hh / up.height) * (sk.upScale || 1);
          c.save(); hexPath(c, hx + hw / 2, hy + hh / 2, hw, hh); c.clip();
          c.drawImage(up, hx + hw / 2 - up.width * s / 2, hy + hh / 2 - up.height * s / 2, up.width * s, up.height * s); c.restore();
        } else {
          const base = IMG['sk:base_' + t];
          if (base) c.drawImage(tinted(base, col), ...bx(0.08, 0.06, 0.84, 0.88));
          const ic = sk.icon ? IMG['skill:' + sk.icon] : null;   // 공식 스킬 아이콘 (42LAB 그림 창고)
          if (ic) c.drawImage(t === 3 ? ic : toned(ic, tone), ...bx(0.07, 0.05, 0.86, 0.9));
        }
        if (ar) c.drawImage(tinted(IMG['sk:fr_arma'], '#ff9a1f'), ar.x, ar.y, ar.w, ar.h);
        if (fr) {
          c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 3; c.shadowOffsetY = 1;
          c.drawImage(tinted(fr, '#ffffff'), fx, fy, fw, fh); c.restore();
        }
      }
      // 레벨 표
      const tw = K.tagW, tx = cx + (K.hexDX || 0) - tw / 2;
      rect(c, tx, K.tagY, tw, K.tagH, '#2b2b2b');
      font(c, 21, F.num, 400); text(c, sk.locked ? 'LV.0' : (sk.lv || 'MAX'), tx + tw / 2, K.tagY + K.tagH - 2, { color: '#fff', align: 'center' });
      // 이름: 게임처럼 폭 K.nameMaxW 안에서 글자 단위로 줄바꿈, 최대 두 줄. 두 줄에도 안 들어가면 글자를 줄임
      // (캡처: 「요자쿠라 카구라」 한 줄 · 「돌고 도는 새벽 / 빛」 · 「피어나는 죽음+ / +」 · 「이것이 슈타인즈 게 / 이트의 선택이다!」 작게)
      const nm = sk.locked ? S.labels.locked : (+sk.enh > 0 ? String(sk.name || '').replace(/\+*\s*$/, '') + '+'.repeat(+sk.enh) : (sk.name || ''));   // 무장각인 강화 수만큼 + 
      const latin = /\s/.test(nm) && !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/.test(nm);   // 영어 등: 단어 단위로 줄바꿈
      const wrap = () => { const out = []; let cur = '';
        if (latin) { for (const w of nm.split(/\s+/)) { const nx = cur ? cur + ' ' + w : w; if (cur && width(c, nx) > K.nameMaxW) { out.push(cur); cur = w; } else cur = nx; } if (cur) out.push(cur); return out; }
        for (const ch of nm) { if (cur && width(c, cur + ch) > K.nameMaxW) { out.push(cur); cur = ch.trim() ? ch : ''; } else cur += ch; }
        if (cur) out.push(cur); return out; };
      let fs = K.nameSize, lines;
      for (;;) { font(c, fs, F.kr, 700); lines = wrap(); if (lines.length <= 2 || fs <= 14) break; fs -= 1; }
      lines.slice(0, 2).forEach((ln, j) => text(c, ln, cx + (K.hexDX || 0), K.nameBaseline + j * Math.round(fs * 1.12), { color: '#1b1b1b', align: 'center' }));
    });
  }
  let flatCv = null;
  function drawPanel(c, L, S, IMG) {
    const P = L.panel, W = L.screen.w;
    const y0 = P.y - 12, y1 = P.y + P.h + 14;
    if (!flatCv) flatCv = document.createElement('canvas');
    flatCv.width = W; flatCv.height = y1 - y0;
    const f = flatCv.getContext('2d');
    f.setTransform(1, 0, 0, 1, 0, -y0);
    f.clearRect(0, y0, W, y1 - y0);
    drawPanelFlat(f, L, S, IMG);
    // 판 그림자 (화면에 직접)
    const p = P.persp;
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.filter = 'blur(6px)';
    const sc = y => 1 + p.k * (y - p.y0);
    const xl = y => p.cx + (P.x - p.cx) * sc(y), xr = y => p.cx + (P.x + P.w - p.cx) * sc(y);
    c.beginPath(); c.moveTo(xl(P.y + 4), P.y + 8); c.lineTo(xr(P.y + 4), P.y + 8); c.lineTo(xr(P.y + P.h) + 4, P.y + P.h + 8); c.lineTo(xl(P.y + P.h) - 4, P.y + P.h + 8); c.fill();
    c.restore();
    // 한 줄씩 가로로 늘려 붙이기
    for (let y = y0; y < y1; y++) {
      const s = sc(y);
      c.drawImage(flatCv, 0, y - y0, W, 1, p.cx - p.cx * s, y, W * s, 1);
    }
  }

  function drawCopyright(c, L, S) {
    const r = L.copyright, F = L.fonts;
    const tag = (t, x, align) => {
      font(c, r.size, F.kr, 500);
      const w = width(c, t) + 20, x0 = align === 'right' ? x - w : x;
      c.save(); c.fillStyle = r.bg; c.fillRect(x0, r.y - r.size - 2, w, r.size + 9); c.restore();
      text(c, t, x0 + 10, r.y, { color: r.color });
    };
    tag(S.copyright || COPYRIGHT, r.x, 'left');   // 게임 저작권 · 제작 (지울 수 없음)
    const who = String(S.credit || '').replace(/^\s*(©|\(c\))\s*/i, '').trim();
    if (who) tag('© ' + who, L.credit.x, 'right');
  }

  function render(c, L, S, IMG) {
    c.save();
    drawBg(c, L, S, IMG);
    drawLayers(c, L, S, IMG);
    drawStars(c, L, S, IMG);
    drawLeftTop(c, L, S, IMG);
    drawBoxes(c, L, S, IMG);
    drawTalent(c, L, S, IMG);
    drawLevel(c, L, S, IMG);
    drawTopBtns(c, L, S, IMG);
    drawOath(c, L, S, IMG);
    drawPanel(c, L, S, IMG);
    drawCopyright(c, L, S);
    c.restore();
  }
  render.COPYRIGHT = COPYRIGHT;
  return render;
})();

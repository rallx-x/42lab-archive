// 명함 판 그리기. render(ctx, L, S, IMG, scale)
//  L = 레이아웃 (layout.js), S = 입력 내용, IMG = 불러온 그림 { key: ImageBitmap|HTMLImageElement }
window.renderCard = (() => {
  const TAU = Math.PI * 2;

  function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function font(c, size, family, weight = 400, style = '') {
    c.font = `${style} ${weight} ${size}px ${family}`.trim();
  }
  function text(c, s, x, y, opt = {}) {
    c.save();
    c.fillStyle = opt.color || '#000';
    c.textAlign = opt.align || 'left';
    c.textBaseline = opt.baseline || 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = (opt.spacing || 0) + 'px';
    if (opt.center) {
      // 상자 정가운데: 실제 글자 높이(대문자 · 숫자 'H0', 한글 '가')로 세로 가운데를 맞춤
      c.textBaseline = 'alphabetic';
      const m = c.measureText(/[가-힣]/.test(s) ? '가H0' : 'H0');
      y += (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    }
    if (opt.shadow) { c.shadowColor = opt.shadow; c.shadowBlur = 3; c.shadowOffsetY = 1; }
    if (opt.maxW) c.fillText(s, x, y, opt.maxW); else c.fillText(s, x, y);
    c.restore();
  }
  // 그림을 상자에 채우기 (cover / contain)
  function drawFit(c, img, x, y, w, h, fit = 'cover', ax = 0.5, ay = 0.5) {
    if (!img) return;
    const iw = img.width, ih = img.height;
    const s = fit === 'contain' ? Math.min(w / iw, h / ih) : fit === 'stretch' ? null : Math.max(w / iw, h / ih);
    if (s === null) { c.drawImage(img, x, y, w, h); return; }
    const dw = iw * s, dh = ih * s;
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.drawImage(img, x + (w - dw) * ax, y + (h - dh) * ay, dw, dh);
    c.restore();
  }

  // ───────── 아이콘 ─────────
  function iconBolt(c, cx, cy, r, color) {
    c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 2.2;
    c.beginPath(); c.arc(cx, cy, r, Math.PI * 0.85, Math.PI * 1.65); c.stroke();
    c.beginPath(); c.arc(cx, cy, r, Math.PI * -0.15, Math.PI * 0.65); c.stroke();
    const s = r / 13;
    c.beginPath();
    c.moveTo(cx + 4 * s, cy - 13 * s); c.lineTo(cx - 7 * s, cy + 2 * s); c.lineTo(cx - 0.5 * s, cy + 1 * s);
    c.lineTo(cx - 4 * s, cy + 13 * s); c.lineTo(cx + 7 * s, cy - 2 * s); c.lineTo(cx + 0.5 * s, cy - 1 * s);
    c.closePath(); c.fill();
    c.restore();
  }
  function iconSnow(c, cx, cy, r, color) {
    c.save(); c.strokeStyle = color; c.lineWidth = 1.8;
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); c.stroke();
      const bx = cx + r * 0.55 * Math.cos(a), by = cy + r * 0.55 * Math.sin(a);
      for (const d of [-0.6, 0.6]) {
        c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + r * 0.35 * Math.cos(a + d), by + r * 0.35 * Math.sin(a + d)); c.stroke();
      }
    }
    c.restore();
  }
  function star(c, cx, cy, r, color) {
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const rr = k % 2 ? r * 0.45 : r, a = -Math.PI / 2 + k * Math.PI / 5;
      c.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    c.closePath(); c.fillStyle = color; c.fill();
    c.lineWidth = 1; c.strokeStyle = 'rgba(120,60,0,0.6)'; c.stroke();
  }
  // 직군 아이콘 (그림 없을 때 대신 그리는 단순 모양)
  function classGlyph(c, cls, x, y, s) {
    c.save();
    c.fillStyle = 'rgba(15,15,15,0.85)'; c.fillRect(x, y, s, s);
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 2;
    const cx = x + s / 2, cy = y + s / 2, r = s * 0.36;
    c.beginPath();
    switch (cls) {
      case 'sniper':
        c.arc(cx, cy, r * 0.75, 0, TAU); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.moveTo(cx, cy - r); c.lineTo(cx, cy + r); c.stroke(); break;
      case 'guard':
        c.moveTo(cx, cy - r); c.lineTo(cx + r, cy - r * 0.5); c.lineTo(cx + r * 0.7, cy + r * 0.5); c.lineTo(cx, cy + r); c.lineTo(cx - r * 0.7, cy + r * 0.5); c.lineTo(cx - r, cy - r * 0.5); c.closePath(); c.stroke(); break;
      case 'warrior':
        c.moveTo(cx - r, cy + r); c.lineTo(cx + r, cy - r); c.moveTo(cx + r, cy + r); c.lineTo(cx - r, cy - r); c.stroke(); break;
      case 'medic':
        c.fillRect(cx - r * 0.25, cy - r, r * 0.5, r * 2); c.fillRect(cx - r, cy - r * 0.25, r * 2, r * 0.5); break;
      case 'specialist':
        c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath(); c.stroke(); break;
      default: // 'S' 모양 (스크린샷의 왼쪽 위 마크)
        c.lineWidth = 2.6;
        c.moveTo(cx + r * 0.8, cy - r * 0.8); c.lineTo(cx - r * 0.5, cy - r * 0.8); c.lineTo(cx - r * 0.8, cy - r * 0.3);
        c.lineTo(cx + r * 0.8, cy + r * 0.3); c.lineTo(cx + r * 0.5, cy + r * 0.8); c.lineTo(cx - r * 0.8, cy + r * 0.8); c.stroke();
    }
    c.restore();
  }

  function iconHeart(c, cx, cy, r, color) {
    c.save(); c.fillStyle = color; c.beginPath();
    c.moveTo(cx, cy + r * 0.85);
    c.bezierCurveTo(cx - r * 1.4, cy - r * 0.1, cx - r * 0.6, cy - r * 1.1, cx, cy - r * 0.35);
    c.bezierCurveTo(cx + r * 0.6, cy - r * 1.1, cx + r * 1.4, cy - r * 0.1, cx, cy + r * 0.85);
    c.fill(); c.restore();
  }
  // X 로고 (simple-icons 의 X 모양, 24×24 기준)
  const X_PATH = typeof Path2D !== 'undefined' ? new Path2D('M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z') : null;
  function iconX(c, x, y, s, color) {
    if (!X_PATH) return;
    c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.fillStyle = color; c.fill(X_PATH); c.restore();
  }

  // ───────── 부분별 ─────────
  function drawPanel(c, L, S, IMG) {
    const p = L.panel, A = L.art;
    const [r, g, b] = A.fadeColor;
    rect(c, p.x, p.y, p.w, p.h, p.fill);
    c.save();
    c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip();
    const leftLimit = S.leftFade !== false ? A.fadeStops[0][0] : p.x;
    if (IMG.art && IMG.artBanner) {
      // 공식 명함 그림 (UserInfo_*): 게임 위치 고정 — 약 16:9 상자(1484×837)를 판 오른쪽에 붙임.
      // 그림 파일은 2:1 · 1:1 로 눌려 저장돼 있어서 상자로 늘려 그림. 곱하기: 그림 속 흰 번짐이 판 색과 이어짐
      const bw = A.bannerW, bh = A.bannerH;
      c.save(); c.globalCompositeOperation = 'multiply';
      c.drawImage(IMG.art, p.x + p.w - bw, p.y + (p.h - bh) / 2, bw, bh);
      c.restore();
    } else if (IMG.art) {
      IMG._art = null;
      // 첨부한 그림 · CG: 그림 비율 그대로, 게임 그림 상자를 꽉 채우는 크기 × 확대, 기본은 오른쪽 · 가운데.
            const im = IMG.art, k = Math.max(A.bannerW / im.width, A.bannerH / im.height) * (S.artZoom || 1);
      const w = im.width * k, h = im.height * k;
      const minX = p.x + p.w - w, maxX = Math.max(minX, leftLimit);
      const minY = p.y + p.h - h, maxY = p.y;
      // 판을 덮을 만큼 크면 빈 곳이 안 생기게 막고, 줄여서 작으면 마음대로 (축소 제한 없음)
      let x = minX + (S.artShiftX || 0), y = p.y + (p.h - h) / 2 + (S.artShiftY || 0);
      if (w >= p.x + p.w - leftLimit) x = Math.min(Math.max(x, minX), maxX);
      if (h >= p.h) y = Math.min(Math.max(y, minY), maxY);
      c.drawImage(im, x, y, w, h);
      // 끌어 옮기기용: 실제로 그려진 위치 (화면 좌표) · 막힌 뒤의 옮긴 값
      IMG._art = { x, y, w, h, minX, cy0: p.y + (p.h - h) / 2 };
    }
    // 왼쪽 번짐: 게임은 그림 위에 판 색 그라데이션을 덮음
    // → 어떤 그림을 넣어도 글 상자 쪽은 깨끗하게 유지
    if (S.leftFade !== false && IMG.art) {
      // 게임 스크린샷에서 잰 판 색 덮기 진하기 (layout.js art.fadeStops)
      const stops = A.fadeStops;
      const x0 = stops[0][0], x1 = stops[stops.length - 1][0];
      c.save(); c.globalAlpha = stops[0][1];
      rect(c, p.x, p.y, x0 - p.x, p.h, p.fill);
      c.restore();
      const grad = c.createLinearGradient(x0, 0, x1, 0);
      for (const [x, a] of stops) grad.addColorStop((x - x0) / (x1 - x0), `rgba(${r},${g},${b},${a})`);
      rect(c, x0 - 0.5, p.y, x1 - x0 + 0.5, p.h, grad);
    }
    // 바탕 무늬 (아주 옅은 대각선) · 왼쪽 흐린 삼각 무늬 — 번짐 위에
    c.globalAlpha = 0.03; c.strokeStyle = '#000'; c.lineWidth = 1;
    for (let x = p.x - p.h; x < p.x + p.w; x += 6) { c.beginPath(); c.moveTo(x, p.y + p.h); c.lineTo(x + p.h, p.y); c.stroke(); }
    c.globalAlpha = 1;
    const W = L.watermark;
    if (IMG.uiExiles) {
      // 망명자(EXILES) 로고: 아주 옅게 (게임 스크린샷의 글자 위치에 맞춤, 판 밖은 잘림)
      if (!IMG._exilesDark) {   // 흰 로고 → 검은 그림자로 한 번만 바꿔 둠
        const cnv = document.createElement('canvas'); cnv.width = IMG.uiExiles.width; cnv.height = IMG.uiExiles.height;
        const g2 = cnv.getContext('2d'); g2.drawImage(IMG.uiExiles, 0, 0);
        g2.globalCompositeOperation = 'source-in'; g2.fillStyle = '#000'; g2.fillRect(0, 0, cnv.width, cnv.height);
        IMG._exilesDark = cnv;
      }
      c.globalAlpha = W.alpha; c.drawImage(IMG._exilesDark, W.x, W.y, W.w, W.h); c.globalAlpha = 1;
    }
    c.restore();
  }

  // 스티커 (여러 장, 목록 순서대로 위로 쌓임) — 명함의 맨 위 겹: 글 상자 · 칭호 위에도 올라가고 판 밖으로도 나갈 수 있음
  // 스티커마다: x = 가운데의 판 가로 비율, y = 세로 옮김(px), zoom = 판 높이 대비 크기, flip = 좌우 뒤집기
  function drawStickers(c, L, S, IMG) {
    const p = L.panel;
    IMG._boxes = {};
    for (const ly of S.layers || []) {
      const im = IMG.layers?.[ly.uid];
      if (!im || ly.hidden) continue;
      const z = ly.zoom ?? 1.05, h = p.h * z, w = im.width * h / im.height;
      const cx = p.x + p.w * (ly.x ?? 0.78), y = p.y + (p.h - h) / 2 + (ly.y || 0);
      c.save();
      if (ly.flip) { c.translate(cx * 2, 0); c.scale(-1, 1); }
      c.drawImage(im, cx - w / 2, y, w, h);
      c.restore();
      IMG._boxes[ly.uid] = { x: cx - w / 2, y, w, h };
    }
  }

  function drawProfile(c, L, S, IMG, frame = 0) {
    const P = L.portrait, F = L.frame;
    if (IMG.portrait && IMG.portraitSheet) {
      // 움직이는 아이콘: 2×2 네 칸 그림을 왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래 순서로
      const im = IMG.portrait, cw = im.width / 2, ch = im.height / 2, k = frame % 4;
      c.drawImage(im, (k % 2) * cw, Math.floor(k / 2) * ch, cw, ch, P.x, P.y, P.w, P.h);
    } else if (IMG.portrait) drawFit(c, IMG.portrait, P.x, P.y, P.w, P.h);
    else rect(c, P.x, P.y, P.w, P.h, '#c9ced6');
    if (IMG.frame) drawFit(c, IMG.frame, F.x, F.y, F.w, F.h, 'stretch');
    else { // 기본 액자 비슷하게
      c.save(); c.strokeStyle = '#3a3a3a'; c.lineWidth = 6; c.strokeRect(P.x - 3, P.y - 3, P.w + 6, P.h + 6);
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.5; c.strokeRect(P.x + 1, P.y + 1, P.w - 2, P.h - 2); c.restore();
    }
  }

  // 칭호 띠 그림 (550×45) → 게임처럼 자르지 않고 글자 길이에 맞춰 통째로 늘림
  function drawBand(c, img, x, y, w, h) {
    c.drawImage(img, x, y, w, h);
  }

  const BAND_PRESET = {
    basic: { stops: ['#5f5f5f', '#7d7d7d', '#666666'], border: 'rgba(230,230,230,0.9)', snow: false },
    snow: { stops: ['#1b3c6c', '#24508c', '#1d3d6e'], border: 'rgba(140,180,240,0.8)', snow: true }
  };

  function drawTags(c, L, S, IMG) {
    const lv = L.lv, u = L.sns, B = L.band;
    let x = lv.x;
    if (S.showLv) {
      rect(c, lv.x, lv.y, lv.w, lv.h, lv.fill);
      font(c, lv.size, L.fonts.num, 400);
      text(c, `LV.${S.lv}`, lv.x + lv.w / 2, lv.y + lv.h / 2, { color: lv.color, align: 'center', center: true, maxW: lv.w - 6 });
      x = u.x;
    }
    if (S.sns) {
      const label = '@' + S.sns.replace(/^@+/, '');
      font(c, u.size, L.fonts.num, 400);
      const w = Math.max(u.minW, 37 + c.measureText(label).width + u.padR);
      rect(c, x, u.y, w, u.h, u.fill);
      iconX(c, x + 9, u.y + 8, 17, u.color);
      text(c, label, x + 35, u.y + u.h / 2, { color: u.color, center: true });
      x += w + B.gap;
    }

    // 칭호 띠
    const title = [S.titlePrefix, S.titleSuffix].filter(Boolean).join(S.titleJoin ?? ' ');
    if (!title) return;
    font(c, B.size, L.fonts.band, 900);
    const tw = c.measureText(title).width;
    const w = Math.max(B.w, B.textX + tw + 26);
    const preset = BAND_PRESET[S.bandPreset] || BAND_PRESET.basic;
    if (IMG.band) drawBand(c, IMG.band, x, B.y, w, B.h);
    else {
      const g = c.createLinearGradient(x, 0, x + w, 0);
      preset.stops.forEach((s, i) => g.addColorStop(i / (preset.stops.length - 1), s));
      c.save(); rrect(c, x, B.y, w, B.h, 3); c.fillStyle = g; c.fill();
      c.strokeStyle = preset.border; c.lineWidth = 1.2; c.stroke(); c.restore();
      if (preset.snow) iconSnow(c, x + 15, B.y + B.h / 2, 9, '#dfeaff');
    }
    c.save();
    c.translate(x + (IMG.band || preset.snow ? B.textX : 14), B.y + B.h / 2);
    c.transform(1, 0, B.skew, 1, 0, 0);
    text(c, title, 0, 0, { color: S.bandColor || '#ffffff', center: true, shadow: 'rgba(0,0,0,0.6)' });
    c.restore();
  }

  function drawName(c, L, S) {
    const n = L.name;
    font(c, n.size, L.fonts.kr, 700);
    text(c, S.name || '', n.x, n.y, { color: n.color, baseline: 'middle' });
  }

  function wrapLines(c, str, maxW) {   // (꾸밈 없는 줄 나누기 — 지금은 안 씀)
    const out = [];
    for (const para of String(str).split('\n')) {
      let line = '';
      for (const ch of para) {
        if (c.measureText(line + ch).width > maxW && line) {
          const sp = line.lastIndexOf(' ');
          if (sp > 0) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; }
          else { out.push(line); line = ch; }
        } else line += ch;
      }
      out.push(line);
    }
    return out;
  }

  // 꾸밈 글: **굵게** · *기울임* · --가운데 줄-- · __밑줄__ (표시는 그대로 두고 기호만 빠짐)
  const MARKS = [['**', 'b'], ['--', 's'], ['__', 'u'], ['*', 'i']];
  function parseRich(para) {
    const st = { b: false, i: false, s: false, u: false }, out = [];
    for (let k = 0; k < para.length;) {
      const m = MARKS.find(([mk]) => para.startsWith(mk, k));
      // 닫는 기호가 뒤에 있을 때만 (또는 이미 열려 있을 때) 꾸밈으로 봄 — 「-」 하나 · 「*」 하나만 쓴 글은 그대로
      if (m && (st[m[1]] || para.indexOf(m[0], k + m[0].length) > k + m[0].length)) { st[m[1]] = !st[m[1]]; k += m[0].length; continue; }
      out.push({ ch: para[k], ...st }); k++;
    }
    return out;
  }
  function richFont(c, L, size, g) { font(c, size, L.fonts.kr, g.b ? 900 : 500, g.i ? 'italic' : ''); }
  function wrapRich(c, L, size, str, maxW) {
    const lines = [];
    for (const para of String(str).split('\n')) {
      const cs = parseRich(para);
      let line = [], w = 0;
      for (const g of cs) {
        richFont(c, L, size, g);
        g.w = c.measureText(g.ch).width;
        if (w + g.w > maxW && line.length) {
          let sp = -1;
          for (let j = line.length - 1; j > 0; j--) if (line[j].ch === ' ') { sp = j; break; }
          if (sp > 0) { const rest = line.slice(sp + 1); lines.push(line.slice(0, sp)); line = rest; }
          else { lines.push(line); line = []; }
          w = line.reduce((n, x) => n + x.w, 0);
        }
        line.push(g); w += g.w;
      }
      lines.push(line);
    }
    return lines;
  }

  // 여러 줄 글 상자 (소개글 · 메모 공용)
  function textBox(c, L, B, str, size, lineH) {
    rect(c, B.x, B.y, B.w, B.h, B.fill);
    c.save(); c.beginPath(); c.rect(B.x, B.y, B.w, B.h); c.clip();
    const lines = wrapRich(c, L, size, str || '', B.w - B.padX * 2);
    const base = B.firstBaseline - (B.size - size) * 0.3;
    c.fillStyle = B.color; c.strokeStyle = B.color; c.textBaseline = 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    lines.forEach((ln, i) => {
      let x = B.x + B.padX; const y = base + i * lineH;
      for (const g of ln) {
        richFont(c, L, size, g);
        c.fillText(g.ch, x, y);
        if (g.s || g.u) {
          c.lineWidth = Math.max(1.5, size / 14);
          const ly = g.s ? y - size * 0.32 : y + size * 0.12;
          c.beginPath(); c.moveTo(x, ly); c.lineTo(x + g.w, ly); c.stroke();
        }
        x += g.w;
      }
    });
    c.restore();
  }

  function drawHeader(c, L, h, kr, en) {
    const H = L.head;
    rect(c, h.x, h.y, h.w, h.h, H.fill);
    font(c, H.krSize, L.fonts.kr, 700);
    const cy = h.y + h.h / 2;
    text(c, kr || '', h.x + H.padX, cy, { color: H.krColor, center: true });
    const kw = c.measureText(kr || '').width;
    font(c, H.enSize, L.fonts.num, 300);
    text(c, en || '', h.x + H.padX + kw + H.gap, cy, { color: H.enColor, center: true, maxW: h.x + h.w - (h.x + H.padX + kw + H.gap) - 6 });
  }

  function drawDolls(c, L, S, IMG) {
    const D = L.doll;
    (S.dolls || []).slice(0, 3).forEach((d, i) => {
      if (!d || d.hidden) return;
      const x = D.x, y = Math.round(D.y + i * D.step), s = D.size;
      const img = IMG['doll' + i];
      if (img) drawFit(c, img, x, y, s, s); else rect(c, x, y, s, s, '#b9bec8');
      if (d.lv) {
        // LV 칸: 오른쪽 위 반투명 검정 상자 (게임: 110px 카드에 약 39×25)
        rect(c, x + s - D.lvBox.w, y, D.lvBox.w, D.lvBox.h, D.lvBox.fill);
      }
      const n = Math.max(0, Math.min(6, +d.stars || 0));
      if (n) {
        const g2 = c.createLinearGradient(0, y + s - 28, 0, y + s);
        g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.35)');
        rect(c, x, y + s - 28, s, 28, g2);
      }
      c.save();
      if (d.gold && IMG.uiVow) {
        // 서약: 금색 테두리 그림 (183×183, 테두리가 바깥 6~177px) → 카드 크기에 맞춤
        const k = s / 171;
        c.drawImage(IMG.uiVow, x - 6 * k, y - 6 * k, 183 * k, 183 * k);
      } else if (d.gold) { c.strokeStyle = '#dcc684'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3); }
      else { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
      c.restore();
      const careerIcon = IMG['uiCareer' + d.cls];
      if (careerIcon) {
        // 직군 마크: 검은 네모 + 게임 아이콘 (1 수위 2 사수 3 전사 4 해결사 5 치료사)
        c.fillStyle = 'rgba(15,15,15,0.85)'; c.fillRect(x + 3, y + 3, 26, 26);
        drawFit(c, careerIcon, x + 6, y + 6, 20, 20, 'contain');
      } else if (d.cls && d.cls !== 'none') classGlyph(c, d.cls, x + 3, y + 3, 26);
      if (d.lv) {
        font(c, D.lvSize, L.fonts.num, 400);
        text(c, `LV${d.lv}`, x + s - 3, y + D.lvBox.h / 2, { color: '#f4f4f4', align: 'right', center: true, maxW: D.lvBox.w - 4 });
      }
      for (let k = 0; k < n; k++) star(c, x + 13 + k * 17, y + s - 13, 9, '#f5a524');
      font(c, D.nameSize, L.fonts.kr, 500);
      text(c, d.name || '', D.nameX, y + D.nameBaseline, { color: '#111', maxW: L.headLeft.x + L.headLeft.w + 40 - D.nameX });
      if (d.bar) {
        const B = D.bar, cy = y + B.dy + B.h / 2;
        rect(c, B.x, y + B.dy, B.w, B.h, B.fill);
        if (d.icon === 'heart') iconHeart(c, B.iconX, cy + 1, 12, '#f2f2f2');
        else if (d.icon !== 'none') iconBolt(c, B.iconX, cy, 13, '#f2f2f2');
        const hasNum = /^[\d.,%+\- ]+$/.test(d.bar);
        font(c, hasNum ? B.size : B.size - 9, hasNum ? L.fonts.num : L.fonts.kr, hasNum ? 300 : 500);
        const left = d.icon === 'none' ? B.x + 8 : B.iconX + 18;
        text(c, d.bar, B.textRight, cy, { color: '#f4f4f4', align: 'right', center: true, maxW: B.textRight - left });
      }
    });
  }

  function drawMemo(c, L, S) {
    const M = L.memo;
    textBox(c, L, M, S.memo, S.memoSize || M.size, S.memoLineH || M.lineH);
    if (S.memoTag) {
      font(c, M.tag.size, L.fonts.num, 400);
      const w = c.measureText(S.memoTag).width + 14;
      rect(c, M.tag.right - w, M.tag.y, w, M.tag.h, 'rgba(0,0,0,0.07)');
      text(c, S.memoTag, M.tag.right - w / 2, M.tag.y + M.tag.h / 2, { color: 'rgba(255,255,255,0.95)', align: 'center', center: true, spacing: 0.5 });
    }
  }

  function drawSync(c, L, S) {
    const Y = L.sync;
    if (S.showSync) {
      rect(c, Y.x, Y.y, Y.split - Y.x, Y.h, '#4567c4');
      rect(c, Y.split, Y.y, Y.x + Y.w - Y.split, Y.h, 'rgba(32,32,36,0.88)');
      const cy = Y.y + Y.h / 2;
      font(c, Y.labelSize, L.fonts.kr, 500);
      text(c, S.syncLabel || '', (Y.x + Y.split) / 2, cy, { color: S.syncLabelColor || '#ffffff', align: 'center', center: true, maxW: Y.split - Y.x - 8 });
      font(c, Y.dateSize, L.fonts.kr, 500);   // 날짜는 게임에서 한글 UI 글꼴
      text(c, S.syncDate || '', Y.x + Y.w - 8, cy, { color: S.syncDateColor || '#c9c9c9', align: 'right', center: true, maxW: Y.x + Y.w - Y.split - 14 });
    }
    const credit = (S.version || '').replace(/^\s*(ⓒ|©|\(c\))\s*/i, '').trim();
    if (credit) {
      const V = L.version;
      const label = 'ⓒ ' + credit;   // ⓒ 자동으로 붙임
      font(c, V.size, L.fonts.num, 300);
      // 커미션주 표기 (원래 버전 글자). 색 · 진하기 바꿀 수 있음
      const hex = S.versionColor || '#464646', al = S.versionAlpha ?? 0.55;
      const col = `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${al})`;
      // 오른쪽 끝(V.right)에 붙이고, 길면 왼쪽으로 이어짐 (판 왼쪽 근처까지는 줄이지 않음)
      const maxW = V.right - L.panel.x - 40;
      // 뒤에 반투명 상자 (그림 위에서도 잘 보이게): 글자 폭에 맞춰 오른쪽 끝 기준
      if (S.versionBox !== false) {
        const tw = Math.min(c.measureText(label).width, maxW), pad = 10, bh = V.size + 10;
        const bx = S.versionBoxHex || '#323232';
        const ba = S.versionBoxAlpha ?? 0.55;
        rect(c, V.right - tw - pad, V.y - V.size * 0.82 - 4, tw + pad * 2, bh,
          `rgba(${parseInt(bx.slice(1, 3), 16)},${parseInt(bx.slice(3, 5), 16)},${parseInt(bx.slice(5, 7), 16)},${ba})`);
      }
      text(c, label, V.right, V.y, { color: col, align: 'right', maxW });
    }
    // 저작권 · 제작자 (항상): 검정 반투명 막대 + 흰 글자
    const C = L.copyright;
    font(c, C.size, L.fonts.kr, 500);
    const cw = c.measureText(C.text).width;
    rect(c, C.right - cw - C.padX, C.y, cw + C.padX * 2, C.h, `rgba(0,0,0,${S.copyrightAlpha ?? 0.7})`);
    text(c, C.text, C.right, C.y + C.h / 2, { color: 'rgba(255,255,255,0.9)', align: 'right', center: true });
  }

  // 그리는 범위: 전체 화면(1920×1080, 기본) 또는 명함 판만
  function area(L, S) {
    return S.fullScreen === false ? L.panel : { x: 0, y: 0, w: L.screen.w, h: L.screen.h };
  }

  function drawScreen(c, L, IMG) {
    const sc = L.screen, G = L.screenBg;
    rect(c, 0, 0, sc.w, sc.h, '#151515');
    if (IMG.uiBg) c.drawImage(IMG.uiBg, G.x, G.y, G.w, G.h);
    // 명함 판 그림자 (스크린샷에서 판 아래 · 오른쪽이 살짝 어두움)
    const p = L.panel;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10; c.shadowOffsetX = 2; c.shadowOffsetY = 4;
    rect(c, p.x, p.y, p.w, p.h, p.fill);
    c.restore();
  }

  function render(c, L, S, IMG, scale = 1, frame = 0) {
    const a = area(L, S), full = S.fullScreen !== false;
    c.save();
    c.setTransform(scale, 0, 0, scale, -a.x * scale, -a.y * scale);
    c.imageSmoothingQuality = 'high';
    if (full) drawScreen(c, L, IMG);
    drawPanel(c, L, S, IMG);
    drawProfile(c, L, S, IMG, frame);
    drawTags(c, L, S, IMG);
    drawName(c, L, S);
    textBox(c, L, L.intro, S.intro, S.introSize || L.intro.size, S.introLineH || L.intro.lineH);
    drawHeader(c, L, L.headLeft, S.headLeftKr, S.headLeftEn);
    drawHeader(c, L, L.headRight, S.headRightKr, S.headRightEn);
    drawDolls(c, L, S, IMG);
    drawMemo(c, L, S);
    drawSync(c, L, S);
    // 왼쪽 아래 (42LAB 로고 · QR · 글자 · 붓글씨) — 게임 스크린샷에서 배경을 빼고 떼어 낸 그림
    if (full && IMG.uiFooter) c.drawImage(IMG.uiFooter, L.footer.x, L.footer.y);
    drawStickers(c, L, S, IMG);
    c.restore();
  }
  render.area = area;
  return render;
})();

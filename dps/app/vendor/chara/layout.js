// 인형 정보 화면 (게임 1920×1080) 배치. 좌표는 게임 화면 그대로 (스크린샷과 1px 단위로 비교하기 쉽게).
// 아래쪽 흰 판은 게임에서 살짝 뒤로 눕혀져 있어(아래가 넓음) 평평하게 그린 다음 줄마다 가로로 늘림 → panel.persp
window.LAYOUT_DEFAULT = {
  fonts: {
    kr: '"NC Kr", "Noto Sans KR", sans-serif',
    num: '"NC Num", "Mohave", "Oswald", "Noto Sans KR", sans-serif',
    name: '"NC Name", "Noto Sans KR", sans-serif'
  },
  screen: { w: 1920, h: 1080 },

  // 바탕: 회색 번짐(assets/ui/bg_grad.png 48×27) + 격자 선 · 점
  grid: {
    lineStepX: 200.5, lineX0: 959, lineStepY: 201, lineY0: 339, lineColor: 'rgba(0,0,0,0.05)',
    dotStepX: 69.75, dotX0: 573, dotStepY: 64, dotY0: 151, dotColor: 'rgba(0,0,0,0.22)', dotR: 1.6,
    lightEveryX: 2, lightX0: 683, lightStepY: 128, lightY0: 215, lightColor: 'rgba(255,255,255,0.55)'
  },

  // 직군 상자
  career: { x: 467, y: 273, w: 81, h: 80, fill: '#4a4c4e', iconH: 56 },
  // 이름 (오른쪽 끝 기준) — 글자 윗변 375, 아랫변 456
  name: { right: 553, baseline: 450, size: 92, maxW: 449, weight: 900, scaleX: 0.95, color: '#ffffff', shadow: 'rgba(0,0,0,0.35)', shadowX: -2, shadowY: 3, shadowBlur: 3 },
  // 영문 이름 띠: 색은 성급 (1~1.5 파랑 · 2~2.5 보라 · 3~ 주황)
  enBar: { x: 104, y: 475, w: 445, h: 41, right: 538, size: 37, scaleX: 0.93, colors: { blue: '#2f9bf4', purple: '#b464f0', orange: '#fe8b07' } },
  combat: {
    x: 167, y: 531, w: 382, h: 53, fill: '#414141',
    icon: { cx: 194, cy: 557, r: 19 },
    kr: { x: 219, baseline: 558, size: 27 },
    en: { x: 219, baseline: 576, size: 9.6 },
    num: { right: 539, baseline: 576, size: 48, scaleX: 0.98 }
  },
  role: { x: 444, y: 599, w: 105, h: 35, gap: 8, fill: '#515355', size: 26 },

  // 마인드 확장 · 친밀도 · 무장각인 상자
  boxes: {
    y: 681, h: 85, fill: '#3d3d3d', labelColor: '#a9a9a9', labelSize: 26, labelBaseline: 712,
    valBaseline: 757, valSize: 35, valScaleX: 0.85,
    mind: { x: 102, w: 231, labelX: 122, edge: { x: 98, w: 4, color: '#fe8b07' } },
    friend: { x: 349, w: 202, labelX: 364 },
    arma: { x: 568, w: 226, labelX: 584 },
    plusSize: 34, plusW: 7
  },

  // 별 (왼쪽부터): 별 하나 폭 약 110, 간격 100
  stars: { cx0: 1226, cy: 509, R: 63, inner: 0.47, rot: 0.1, scaleX: 0.9, step: 100.2 },
  talent: { x: 1385, y: 622, w: 437, h: 51, fill: '#373737', label: { cx: 1495, baseline: 658, size: 27 }, search: { cx: 1416, cy: 648 }, dia: { x: 1572, step: 42, y: 632, w: 33, h: 33 } },
  lv: {
    x: 1385, y: 680, w: 437, h: 87, fill: '#373737',
    tick: { x: 1396, y: 689, w: 6, h: 6 },
    lvText: { x: 1396, baseline: 754, size: 40 },
    big: { x: 1440, baseline: 755, size: 84 },
    max: { baseline: 755, size: 40, dx: 5 },
    box: { x: 1589, y: 688, w: 227, h: 73, fill: '#1f1f1f', textColor: '#9a9a9a', textSize: 52 },
    orange: '#fe8b07', white: '#ffffff', gray: '#494949'
  },

  // 오른쪽 위 원형 버튼: 오른쪽부터 과제 · 스킨 · 문서 · 관심 · (눈) · (연필). 스에 캡처: 맨 오른쪽 왼쪽 위 1735,34 · 간격 115.3
  topBtns: { x0: 1735, y: 34, step: 115.3, s: 0.95 },
  // 서약 배지 (오른쪽 위)
  oath: { cx: 1775, cy: 205, icon: { cx: 1772, cy: 200, s: 1.0 }, pill: { cx: 1775, cy: 249, s: 0.97 }, menu: { x: 1690, y: 297, w: 168, rowH: 44 } },

  // 아래 흰 판 (평평한 좌표 = 판 맨 위 줄 기준 화면 좌표)
  panel: {
    x: 104, y: 788, w: 1718, h: 240, fill: '#eeeeee', bottomFill: '#a9a9a9',
    persp: { cx: 961.5, y0: 795, k: 0.000108 },
    edgeL: { x: 98, y: 794, w: 4, h: 215 }, edgeR: { x: 1822, y: 794, w: 4, h: 215 }
  },
  growth: {
    rows: ['공격 성장', '연산 성장', '체력 성장', '물방 성장', '산방 성장'],
    x: 134, y0: 817, step: 43.2, size: 24, gradeRight: 519, barX: 126, barW: 393, barY: 6, barH: 6, lineH: 1
  },
  search: { x: 542, y: 797, w: 61, h: 208, fill: '#2b2b2b', side: '#b9b9b9', sideW: 6 },
  algo: {
    x: 631, y: 800, w: 710, h: 202, fill: '#67676c',
    title: { x: 646, baseline: 826, size: 21 },
    ring: { cx: 986, cy: 892, r: 68, w: 14 },
    labels: { tl: [930, 842], tr: [1050, 842], bl: [930, 973], br: [1050, 973], size: 24 },
    sets: { tr: [1162, 835], br: [1163, 937], bl: [641, 943], w: 170, h: 42, nameSize: 20, nameScaleX: 0.94, padL: { tr: 11, br: 11, bl: 15 }, numSize: 30, numScaleX: 1.25, numRight: 9 }
  },
  skills: { cx: [1421, 1572, 1722], cy: 861, w: 112, h: 124, hexW: 113, hexH: 125, hexDX: -4, hexDY: -3, armaScale: 0.93, tagY: 926, tagW: 74, tagH: 21, nameBaseline: 972, nameSize: 24, nameMaxW: 162 },

  // 저작권 줄 (지울 수 없음): 화면 맨 아래 왼쪽
  copyright: { x: 104, y: 1062, size: 15, color: 'rgba(255,255,255,0.75)', bg: 'rgba(0,0,0,0.35)' },   // 왼쪽 (성장 칸 밑)
  // 그림 저작권 (커미션 등): 오른쪽 (맨 오른쪽 스킬 칸 밑, 판 오른쪽 끝에 맞춤) — © 는 자동
  credit: { x: 1822, y: 1062, size: 15 }
};

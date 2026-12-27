// 명함 판 (게임 화면 1920×1080 중 흰 사각형 x77~1877, y137~971) 안의 배치.
// 좌표는 게임 화면 기준 그대로 적고, 그릴 때 panel.x / panel.y 만큼 옮김
// → 게임 스크린샷과 1px 단위로 비교하기 쉽게.
// 화면의 「레이아웃 조정」 칸에서 덮어쓸 수 있음 → 맞추기 끝나면 여기에 옮겨 적기.
window.LAYOUT_DEFAULT = {
  fonts: {
    kr: '"NC Kr", "Noto Sans KR", sans-serif',
    num: '"NC Num", "Mohave", "Oswald", "Noto Sans KR", sans-serif',
    band: '"NC Band", "Noto Sans KR", sans-serif'
  },

  // 전체 화면: 배경 그림(2000×1000) 은 2160×1080 으로 키워 가운데 (스크린샷과 맞춤, 평균 차이 1.4)
  screen: { w: 1920, h: 1080 },
  screenBg: { x: -120, y: 0, w: 2160, h: 1080 },
  footer: { x: 0, y: 978 },
  panel: { x: 77, y: 137, w: 1800, h: 834, fill: '#f1f1f1' },
  // 프로필 카드 이미지 (오른쪽, 왼쪽으로 흰색 번짐)
  // bannerW/H: 공식 명함 그림 상자 (스크린샷 「새해 한자리」 와 맞춰 잰 값: x 393~1877, y 136~973)
  // fadeStops: 왼쪽 번짐 [화면 x, 판 색 진하기] — 전체 화면 스크린샷(1920×1080)과 공식 카드 그림을 비교해 잰 값. 첫 값이 그 왼쪽 전체
  art: { fadeStops: [[880, 1], [900, 0.96], [920, 0.9], [940, 0.86], [960, 0.8], [1000, 0.71], [1050, 0.585], [1100, 0.46], [1150, 0.335], [1200, 0.21], [1250, 0.085], [1290, 0]], fadeColor: [241, 241, 241], alignX: 0.5, alignY: 0.5, bannerW: 1484, bannerH: 837 },
  // 망명자 로고 (620×796 그림): 「EXILES」 글자가 게임처럼 x 103~464, y 868~937 에 오게
  watermark: { x: 65, y: 430, w: 476, h: 611, alpha: 0.06 },

  // 프로필
  portrait: { x: 116, y: 180, w: 121, h: 118 },
  // 액자 그림 256×256 (안쪽 구멍 약 61~197) → 게임 「의식·통찰」 액자 위치에 맞춘 값
  // 액자 256×256 → 게임 스크린샷 3장(액자 3종)에서 잰 값: 약 183px, 왼쪽 위 (84,147)
  frame: { x: 84, y: 147, w: 183, h: 183 },

  lv: { x: 259, y: 186, w: 71, h: 33, fill: '#6b6b6b', color: '#e8e8e8', size: 28 },
  // 원래 UID 상자 → 트위터 아이디 (글자 길이에 따라 늘어남)
  sns: { x: 339, y: 186, minW: 172, h: 33, fill: '#6b6b6b', color: '#e8e8e8', size: 28, padR: 10 },
  band: { gap: 8, y: 185, w: 288, h: 35, size: 25, skew: -0.2, textX: 32 },

  name: { x: 259, y: 262, size: 54, color: '#111111' },

  intro: { x: 116, y: 313, w: 855, h: 140, fill: 'rgba(0,0,0,0.145)', padX: 13, firstBaseline: 352, lineH: 40, size: 29, color: '#1c1c1c' },

  headLeft: { x: 116, y: 487, w: 288, h: 37 },
  headRight: { x: 449, y: 487, w: 522, h: 37 },
  head: { fill: '#323232', krSize: 26, enSize: 25, krColor: '#ffffff', enColor: '#9b9b9b', padX: 8, gap: 14 },

  // 최애 인형 (i 번째는 y + i*step)
  doll: {
    x: 114, y: 556, step: 136.5, size: 110,
    nameX: 232, nameBaseline: 59, nameSize: 33,
    bar: { x: 235, dy: 70, w: 166, h: 38, fill: '#323232', textRight: 392, size: 33, iconX: 252 },
    lvSize: 19,
    lvBox: { w: 39, h: 25, fill: 'rgba(0,0,0,0.6)' }
  },

  // 메모 칸 (원래 클라우드 이정표 자리)
  memo: {
    x: 449, y: 558, w: 522, h: 378, fill: 'rgba(0,0,0,0.065)',
    padX: 22, firstBaseline: 600, lineH: 38, size: 26, color: '#2a2a2a',
    tag: { right: 949, y: 572, h: 15, size: 11 }
  },

  sync: { x: 1490, y: 858, w: 345, h: 41, split: 1631, labelSize: 25, dateSize: 27 },
  // 커미션주 표기 (원래 버전 글자): 오른쪽 끝 기준 (게임 버전 글자는 x 1410~1845)
  version: { right: 1845, y: 932, size: 30, color: 'rgba(70,70,70,0.55)' },
  // 저작권 줄: 커미션주 표기 아래, 검정 반투명 막대 (오른쪽 끝 기준)
  copyright: { right: 1845, y: 948, h: 21, size: 15, padX: 10,
    text: '비공식 팬메이드 · MICA Team, Sunborn과 무관 | 제작 @Sueyoiwife' }
};

# 42LAB 쓰는 법: run.ps1 한 번 → 확인 페이지에서 고치기 → 「고친 것 복사」를 D:\pnc-ref\portrait\review\face_fix.json 으로 저장 → run.ps1 다시 → portraits\*.webp 를 Claude 에게 (zip) 또는 assets\portraits 에 덮어쓰기

# 프사 도구 묶음 (portrait-kit) — 42LAB 갈아끼우기용

16LAB 에서 대화창 프사를 만든 방식을 다른 사이트(42LAB)에 그대로 쓸 수 있게 묶은 것.
**지금 프사 파일과 같은 이름으로 새 프사를 만들어 덮어쓰는** 방식이라, 42LAB 의 `data/image_map.json` 과 뷰어는 고칠 필요 없음.

## 들어 있는 것

| 파일 | 하는 일 |
|---|---|
| `make_targets.py` | 42LAB `image_map.json` + 회차 → 프사마다 어느 스탠딩 그림에서 자를지 (`targets.json`) · 확인 페이지 목록 (`usage.json`) |
| `faces.py` | 스탠딩 그림에서 얼굴 인식 → 128px 정사각형 프사. 못 찾으면 머리 위치 어림, 손으로 고친 값 우선 |
| `card_crop.py` | (선택) 얼굴 구도가 일정한 카드 그림의 위쪽을 정사각형으로 → 프사 |
| `lbpcascade_animeface.xml` | 애니 얼굴 인식기 (nagadomi/lbpcascade_animeface, github.com/nagadomi/lbpcascade_animeface) |
| `review/` | 확인 · 고치기 페이지 (`faces.html` · `faces.js` · `faces.css`) |

준비: `pip install pillow numpy "opencv-python-headless<5"` (OpenCV 5 에는 얼굴 인식기 기능이 없음)

## 순서 (42LAB)

### 0. 스탠딩 그림 꺼내기
뉴럴 클라우드 클라이언트에서 스토리 스탠딩 그림을 꺼내 **파일 이름 = 42LAB 회차의 무대 그림 이름**으로 저장
(예: `sol_avg.png`, `persicaria_avg.webp` — `image_map.json` 의 `…_avg` 키와 같은 이름). 투명 배경 png/webp.
긴 변 1024 정도로 줄여도 됨 (자른 값은 그 그림 크기 기준).
→ 예: `D:\42lab-resource\char\`

### 1. 자를 목록 만들기
```
python make_targets.py --image-map <42LAB>\data\image_map.json --src D:\42lab-resource\char --episodes <42LAB>\data\ko\episodes
```
- `targets.json` {프사 이름(sol): 스탠딩(sol_avg)} · `usage.json` (대사 많은 순)
- 「못 찾음」으로 나오는 프사 = 스탠딩 폴더에 그 이름의 그림이 없는 것 → 그림 이름을 맞추거나, 카드로 만들거나(3), 그대로 둠

### 2. 얼굴로 자르기
```
python faces.py --src D:\42lab-resource\char --out D:\42lab-resource\portraits --targets targets.json --log faces.json
```
- 자른 값은 `faces.json` {프사: [가운데x, 가운데y, 한 변, 방식(detect · guess · fix · card), 스탠딩]}
- 16LAB 기준: 인식 약 70% · 어림 30%. 어림은 총 · 모자 · 리본을 머리로 잡기도 함 → 4에서 고침

### 3. (선택) 카드로 자르기
얼굴 위치가 일정한 그림(인형 카드 · 목록 아이콘 · `heroheadicon` 등)이 있으면 그쪽이 더 안정적.
```
python card_crop.py --cards <카드 폴더> --map cards_map.json --out D:\42lab-resource\portraits --side 0.70 --top 0.03 --halves 1 --log faces.json --preview card_preview.png
```
- `cards_map.json` {프사 이름: 카드 파일 이름} 은 직접 만들어야 함 (게임마다 이름 규칙이 다름)
- 처음엔 몇 장만 넣고 `--preview` 그림을 보며 `--side`(카드 폭 대비 한 변) · `--top`(위 여백) 을 맞춤
- 카드 한 파일에 여러 장이 붙어 있으면 `--halves 2` + 맵에 `["카드", "L"|"R"]`
- 카드는 기본 모습 하나라 표정 · 스킨 차이는 프사에 안 나옴

### 4. 확인 · 고치기
`review/faces.js` 맨 위 `CFG` 를 맞춤:
- `CHAR_BASE` = 스탠딩 그림 주소 (로컬 폴더 또는 Cloudflare 주소), 파일 = `CHAR_BASE + 이름 + '.webp'` (png 이면 js 에서 확장자 바꿈)
- `PORTRAITS` = 새 프사 폴더, `USAGE` · `FACES` · `FIX` = 1 · 2 의 결과 파일

로컬에서 보기 (폴더 구조 예: `D:\42lab-resource\` 아래 `char\` · `portraits\` · `review\`, `review` 안에 `usage.json` · `faces.json`):
```
cd D:\42lab-resource
python -m http.server 8077
```
→ `http://localhost:8077/review/faces.html`
- 「어림으로 자른 것만」 켜고 위에서부터 보면 빠름
- 잘못된 프사를 누름 → 원을 끌어 옮기고 휠 · 막대로 크기 → 저장 (브라우저에 남음)
- 「고친 것 복사」 → `face_fix.json` 으로 저장

### 5. 고친 것 반영
```
python faces.py --src D:\42lab-resource\char --out D:\42lab-resource\portraits --targets targets.json --fix face_fix.json --log faces.json <고친 프사 이름…>
```
- 이름에 띄어쓰기가 있으면 따옴표로
- 카드(3)를 쓴 경우: `card_crop.py ... --skip face_fix.json` 로 다시 돌리면 고친 것은 카드로 덮어쓰지 않음

### 6. 갈아끼우기
`D:\42lab-resource\portraits\*.webp` → 42LAB `assets\portraits\` 에 **덮어쓰기** (같은 파일 이름).
`image_map.json` 은 그대로. 새 프사는 배경이 투명(RGBA) — 42LAB `.avatar` 배경색(`var(--mono)`)이 비쳐 보임.

## 값 (16LAB 에서 쓴 것)

| 항목 | 값 |
|---|---|
| 얼굴 인식 | `scaleFactor 1.05 · minNeighbors 4 · 최소 크기 = 그림 높이 5%`, 회색(160) 바탕, 아래쪽 절반 얼굴 무시 |
| 인식 → 자르기 | 한 변 = 얼굴 폭 × 1.75, 세로 가운데 = 얼굴 위에서 58% |
| 어림 | 맨 위 9% 띠의 가로 중앙 = 머리, 한 변 = 그림 높이 × 16% (최소 90), 세로 = 맨 위 + 한 변 × 0.55 |
| 카드(소녀전선) | 512×512 안에 일반 · 중상 카드 두 장, 한 변 = 카드 폭 × 0.70, 위 여백 3% |
| 프사 | 128×128 webp (품질 86) |

자세한 설명: 16LAB 저장소 `docs/portrait-method.md`

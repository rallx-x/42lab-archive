# pnc-bg-chess → 42LAB 합치기 보고서 (2026-12-10, v0.1.8)

보드게임 플레이어 말 메이커(`rallx-x/pnc-bg-chess`)를 42LAB(`42lab-archive.pages.dev`) 밑으로 합칠 때 필요한 내용과 지금 상태.
ALL IN ONE 체크리스트 기준으로 **아직 준비 중** (크레딧·저작권 문구만 통일 끝, 나머지는 아래 「남은 일」).

## 한눈에
| 항목 | 값 |
|---|---|
| 저장소 | `rallx-x/pnc-bg-chess` (`main`, 마지막 Merge PR #9) |
| 지금 주소 | Cloudflare Pages (프로젝트 이름 확인 필요) |
| 합친 뒤 주소(안) | `/bg-chess/` — 보드게임 카드(`/bg-card/`)와 42LAB 「도구」 메뉴의 **「보드게임」 한 칸**으로 묶기 |
| 빌드 | 없음 (정적 파일 그대로 복사) |
| 판 | v0.1.8 (`js/i18n.js` 의 `UPDATES`) |
| 크기 | `js/` 약 150KB, `assets/` 약 24KB |

## 사이트가 하는 일
- 말(40 × 70mm, 캔버스 1600 × 2800)에 사용자가 직접 넣은 **캐릭터 그림 + 배경 그림**, 이름(한글·한자·가나 4자 / 영문 7자), 커미션주 표기
- 틀(라임색 선·장식)은 그림 파일이 아니라 **코드로 그림** (`js/app.js` 의 `FRAME`)
- 나열: 최대 18개
- 저장: 낱장 PNG · 나열 PNG
- 3D 아크릴(WebGL, 외부 라이브러리 없음): 블럭 · 스탠드, 돌리기 · 멈추기 · 🎲 던지기(스탠드), MP4 · GIF · PNG
- **공식 그림은 쓰지 않음** — 그림은 모두 사용자가 올림 (42LAB 그림 저장소 연결 안 함, 결정 사항)

## 복사할 파일
```
index.html  style.css
js/  (i18n · row · acrylic · gif · throw · app)
assets/  (manifest.json · name/bracket_left.png · name/underline.png · name/bracket_right.png)
```
- `README.md`, `docs/`, `.vscode/` 는 복사 안 해도 됨.
- 스크립트 읽는 순서 중요: `i18n → row → gif → acrylic → throw → app` (`index.html` 에 이미 그 순서).

## 경로
- 모든 주소가 상대 주소 (`/` 로 시작하는 주소 없음) → `/bg-chess/` 밑에서 그대로 동작.
- 그림 기준 경로 한 곳: `js/app.js` 맨 위 `const A = "assets/";` (이름 꺾쇠·밑줄 3개 + `manifest.json` 만 씀)
- 글꼴: Google Fonts (Noto Sans KR · JP · SC · TC, 400/700/900).

## 크레딧 · 저작권 (v0.1.8 에서 42LAB 과 통일, 지우면 안 됨)
- 바닥글 (`js/app.js` 의 `applyLang()` 에서 채움, 5개 언어 번역은 42LAB `data/*/site_info.json` 의 `footer` 그대로)
  ```
  ⓒSunborn Network Technology Co., Ltd. / MICA Team · 제작 @Sueyoiwife
  비공식 팬 아카이브이며 MICA Team, Sunborn과 무관합니다. 게임 텍스트와 아트의 권리는 원저작자에게 있습니다.
  문의 rallentandox.x@gmail.com
  ```
- 값: `js/i18n.js` 맨 아래 `COPYRIGHT` · `AUTHOR = "@Sueyoiwife"` · `CONTACT`, 문구 `I18N.*.disclaimer` · `contact` · `made`
- 공지 창: 「바이브 코딩으로 제작한」 + 위 저작권 문구, 문의 메일
- 저장 파일에 들어가는 곳 (연락처 메일은 안 넣음)
  - 낱장 PNG: 말 아래 바깥 띠 (커미션주 → 원저작자 → 제작)
  - 나열 PNG: 오른쪽 아래 (커미션주 → 원저작자 | 제작)
  - 3D MP4 · GIF · PNG: 아래 가운데 (좁은 비율은 두 줄)
- 커미션주 표기(`owner`): 사용자가 넣으면 ⓒ 붙여서 우리 크레딧 위에, 여러 명이면 `ⓒA / B`.

## 언어 (지금 상태)
- 5개: 한국어 · English · 日本語 · 简体 · 繁體 (순서가 42LAB 과 **다름**)
- 내부 코드 `ko · en · ja · zh-CN · zh-TW`, 화면 버튼으로만 바뀜 (주소 `?lang=` · `/ja/` 등 **없음**)
- 고른 순서: 저장된 언어 → 브라우저 언어

## 테마 (지금 상태)
- 밝음 · 회색(기본) · 어두움 — `<html data-theme="light|gray|dark">`, 포인트 `#f0961e`
- 42LAB(라이트 · 딤 · 다크, `#F08A24`)과 이름 · 색 **다름**

## 머리줄 · 바닥글 (지금 상태)
- 머리줄 `<header class="top">` 안에 언어 · 테마 · 공지 버튼. 공지 버튼(`#noticeBtn`)에 업데이트 내역이 있음.
- 바닥글 `<footer id="footCredit">`.
- 아직 주석으로 「여기부터/여기까지」 표시 안 함.

## 브라우저 저장 (사용자 데이터, 지금 상태)
- localStorage (앞머리 `pnc-chess`, 42LAB `42lab.` 와는 안 겹침, 카드 `bg-card.` 와도 안 겹침)
  - `pnc-chess` (낱장 말) · `-row` (나열) · `-lang` · `-theme` · `-notice-hide` · `-savesrc` · `-rowbg` · `-d3` (3D 형태·두께·세부 조정) · `-d3out` (3D 저장 설정·던지기 seed)
- IndexedDB `pnc-bg-chess` (저장소 `img`)
  - `char` 낱장 캐릭터 · `bg` 낱장 배경 · `row-<id>` 나열 캐릭터 · `rowbg-<id>` 나열 배경

## 남은 일 (체크리스트 기준)
| 항목 | 상태 | 할 일 (카드 v0.8.0 방식 따라가기) |
|---|---|---|
| 크레딧 · 바닥글 문구 | ✔ v0.1.8 | — |
| 상대 주소 | ✔ | — |
| 그림 주소 공통 | ✔ 해당 없음 | 사용자 그림만 씀 (결정) |
| 언어 5개 | ⬜ | 순서 한국어 · 日本語 · English · 繁體中文 · 简体中文, `?lang=` + `ja/ en/ tw/ zh/` 작은 index.html, `LANGS[].path` |
| 테마 | ⬜ | 라이트 · 딤(기본) · 다크, `#F08A24` |
| 머리줄 · 바닥글 분리 | ⬜ | `#siteHeader` · `#footCredit` 주석 표시 |
| 브라우저 저장 키 | ⬜ | `bg-chess.` 앞머리로, 예전 `pnc-chess…` 키 자동 이동 (IndexedDB 이름은 그대로) |
| 내보내기 / 가져오기 | ⬜ | 저장 탭 맨 아래 백업, 형식은 카드와 같게 `{ "app": "pnc-bg-chess", "version": 1, "store": {…}, "images": {char, bg, row-<id>, rowbg-<id>} }` |
| 검색 노출 | ⬜ | 제목 · 설명에 「소녀전선: 뉴럴 클라우드」, hreflang 5개 |
| 휴대폰 화면 | ⬜ | 360 · 390px 가로 넘침 확인 (3D 칸 포함) |
| 편의성 개선 | ✔ 지금은 없음 | — |

## 확인한 것 (헤드리스 브라우저)
- v0.1.8: 바닥글 5개 언어, 공지 문구 · 메일, 낱장 PNG 크레딧, 콘솔 오류 없음
- 그 전 판: 낱장 · 나열 PNG, 배경 이미지, 3D 블럭 · 스탠드 · 나열, MP4 · GIF · PNG, 던지기(18개, 다시 던지기 연타)
- 안 해 본 것: 실제 폰에서 3D 미리보기 부드러움 · MP4 녹화(특히 iPhone 사파리)

## 합칠 때 할 일 (42LAB 채팅)
1. 남은 일을 이 저장소에서 끝낸 뒤 「복사할 파일」을 42LAB 저장소 `/bg-chess/` 로 복사.
2. 「도구」 메뉴에 「보드게임」 한 칸 → 카드(`/bg-card/`) · 말(`/bg-chess/`).
3. (선택) 언어 · 테마를 42LAB 설정(`42lab.lang` · `42lab.theme`) 따라가게.
4. 머리줄 바꾸기 (공지 버튼은 남기기).
5. 예전 주소에 이사 안내 + 내보내기.

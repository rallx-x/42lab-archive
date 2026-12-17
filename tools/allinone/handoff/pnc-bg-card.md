# pnc-bg-card → 42LAB 합치기 전달 (2026-12-10, v0.8.0)

보드게임 TCG 카드 메이커(`rallx-x/pnc-bg-card`)를 42LAB(`42lab-archive.pages.dev`) 밑으로 합칠 때 필요한 내용.
ALL IN ONE 체크리스트 기준으로 이 사이트 쪽 준비는 끝 (✔ 준비 끝).

## 한눈에
| 항목 | 값 |
|---|---|
| 저장소 | `rallx-x/pnc-bg-card` (`main`) |
| 지금 주소 | Cloudflare Pages `pnc-tcg` |
| 합친 뒤 주소(안) | `/bg-card/` — 보드게임 말(`/bg-chess/`)과 42LAB 「도구」 메뉴의 **「보드게임」 한 칸**으로 묶기 |
| 빌드 | 없음 (정적 파일 그대로 복사) |
| 판 | v0.8.0 (`js/i18n.js` 의 `UPDATES`) |

## 복사할 파일
```
index.html  style.css
js/  (i18n · pdf · zip · random · spin · row · app · backup)
assets/  (manifest.json · frame · name · class · ability · back)
ja/ en/ tw/ zh/   (언어 주소용 작은 index.html)
```
- `README.md`, `docs/` 는 복사 안 해도 됨.
- `assets/back/logo_*.png` 는 **쓰지 않음** (공식 타이틀 로고 금지). 저장소 보관용이라 42LAB 쪽에는 안 올려도 됨. `assets/back/background.jpg` 는 영상 모션에서 카드 뒷면으로 씀 → 필요.

## 경로
- 모든 주소가 상대 주소 (`/` 로 시작하는 주소 없음) → `/bg-card/` 밑에서 그대로 동작.
- 그림 기준 경로는 **한 곳**: `js/app.js` 맨 위 `const A = "assets/";`
  - 42LAB Cloudflare 그림 저장소로 옮기면 이 값만 바꾸면 됨 (예: `"https://…pages.dev/bg-card/"`). 이때 그 저장소에 CORS 허용 필요 (캔버스로 PNG·PDF를 뽑기 때문에, 막히면 저장이 실패함).
- 글꼴: Google Fonts (Noto Sans KR · JP · SC · TC, 400/700/900).

## 언어
- 순서 · 이름 42LAB 과 같음: 한국어 · 日本語 · English · 繁體中文 · 简体中文
- 내부 코드 `ko · ja · en · zh-TW · zh-CN` ↔ 주소 이름 `"" · ja · en · tw · zh` (`js/i18n.js` 의 `LANGS[].path`)
- 주소: `?lang=ja|en|tw|zh|ko` 로 열면 그 언어. `ja/ en/ tw/ zh/` 폴더의 index.html 은 `../?lang=…` 로 넘겨주는 작은 파일 (제목·설명만 그 언어).
- 고른 순서: 주소(`?lang=`) → 저장된 언어(`bg-card.lang`) → 브라우저 언어.
- (합칠 때 선택) 42LAB 언어를 따라가게 하려면, 저장된 언어가 없을 때 `42lab.lang`(JSON 문자열, `ko/ja/en/tw/zh`)을 읽어서 위 표로 바꾸면 됨.

## 테마
- 42LAB 과 같은 이름 · 색: 라이트 · 딤(기본) · 다크, 포인트 `#F08A24`
- 다른 점: 이 사이트는 `<html data-theme="light|dim|dark">`, 42LAB 은 `body.className`. 저장 키도 다름 (`bg-card.theme` 은 그냥 문자열, `42lab.theme` 은 JSON 문자열).
- 잠긴 테마(페르시카 · 엔트로픽스)는 없음. 합칠 때 42LAB 테마를 따라가게 하려면 `42lab.theme` 을 읽어 light/dim/dark 중 하나로 맞추면 됨 (그 외는 dim).

## 머리줄 · 바닥글
- `index.html` 에 주석으로 표시: `머리줄 … (여기부터/여기까지)` (`#siteHeader`), `바닥글` (`#footCredit`).
- 머리줄 안에 언어 · 테마 · 공지 버튼이 있음. 42LAB 머리줄로 바꾸면 언어 · 테마 버튼은 42LAB 설정을 따라가게 하고, **공지 버튼(`#noticeBtn`)은 남기기** (업데이트 내역이 거기 있음).
- 바닥글 내용은 `js/app.js` 의 `applyLang()` 에서 채움 (언어 따라 바뀜).

## 크레딧 · 저작권 (지우면 안 됨)
- 원저작자: `ⓒSunborn Network Technology Co., Ltd. / MICA Team`
- 툴 제작: `제작 @Sueyoiwife` (언어별 제작 / Made by / 制作 / 製作)
- 문의: rallentandox.x@gmail.com (X 계정 표기 없음)
- 바닥글 문구: 「비공식 팬 아카이브이며 MICA Team, Sunborn과 무관합니다. 게임 텍스트와 아트의 권리는 원저작자에게 있습니다.」(5개 언어)
- 저장 파일에 들어가는 곳
  - 소장용 PNG: 카드 아래 띠 (커미션주 → 원저작자 | 제작)
  - 나열 PNG · 영상: 아래 한 줄
  - 인쇄용 PDF: 카드마다 1쪽, **재단 표시 아래 바깥쪽** 띠에 커미션주 → 원저작자 → 제작 → 안내 문구. 카드 안에는 크레딧 없음.
- 커미션주 표기(`owner`): 사용자가 넣으면 ⓒ 붙여서 우리 크레딧 위에.
- 뒷면 PNG · 앞/뒤 뒤집기는 v0.8.0 에서 삭제 (공식 로고 금지). 영상 모션의 뒷면은 로고 없는 배경 그림.

## 브라우저 저장 (사용자 데이터)
- localStorage 키는 전부 `bg-card.` 로 시작 → 42LAB 키(`42lab.`)와 안 겹침.
  - 주요 키: `card`(낱장) · `row`(나열) · `lang` · `theme` · `rules` · `notice-hide` · `spin*` · `rowbg`
  - 예전 키 `pnc-bg-…` 는 처음 열 때 자동으로 `bg-card.…` 로 옮겨짐.
- 이미지: IndexedDB `pnc-bg-card` (저장소 `img`, 키 `char` = 낱장, `row-<id>` = 나열 카드). 이름은 그대로 둠 (42LAB DB와 안 겹침).
- 같은 도메인이 되면 키가 섞이지 않게만 하면 됨. 위 이름들은 그대로 써도 안전.

## 백업 (예전 주소 → 새 주소 이사)
- 저장 탭 맨 아래 **백업 (내보내기 · 가져오기)**. 코드는 `js/backup.js`.
- 파일 형식 (JSON):
  ```json
  { "app": "pnc-bg-card", "version": 1, "exported": "ISO 시각",
    "store":  { "card": "…", "row": "…", "lang": "ko", … },   // bg-card. 뺀 키 이름 → 값(문자열)
    "images": { "char": "data:image/…", "row-<id>": "data:image/…" } }
  ```
- 가져오기: `app` 이 다르면 거절 → 확인 창 → 지금 `bg-card.*` 키 · 이미지를 지우고 파일 내용으로 바꾼 뒤 새로고침.
- 이사 순서(안): 예전 `pnc-tcg` 주소에서 「내보내기」 → `42lab-archive.pages.dev/bg-card/` 에서 「가져오기」.
- 예전 주소 회수 전 1~2달: 「이사했어요 → 새 주소」 안내 + 내보내기 단추만 남긴 페이지로 바꾸기 (이 저장소에서 따로 작업).

## 검색 노출
- `index.html` 제목 · 설명에 「소녀전선: 뉴럴 클라우드」, hreflang 5개. 합친 뒤엔 42LAB 쪽에서 관리 (canonical · sitemap 에 `/bg-card/` 추가).

## 확인한 것 (v0.8.0)
- 헤드리스 브라우저: 예전 키 이동, 딤 테마, 언어 순서, `/tw/` 주소, PDF(낱장 1쪽 · 나열 2장 2쪽, 크레딧 띠), PNG, 백업 내보내기 → 전부 지우기 → 가져오기로 낱장 · 나열 · 이미지 복원, 폰 360 · 390px 가로 넘침 없음, 콘솔 오류 없음.
- 안 해 본 것: 실제 폰에서 MP4/GIF 저장, 실물 인쇄.

## 합칠 때 할 일 (42LAB 채팅)
1. 위 「복사할 파일」을 42LAB 저장소 `/bg-card/` 로 복사.
2. 「도구」 메뉴에 「보드게임」 한 칸 → 카드(`/bg-card/`) · 말(`/bg-chess/`).
3. (선택) 그림 기준 경로 `A` 를 42LAB 그림 저장소로 · 언어/테마를 42LAB 설정 따라가게.
4. 머리줄 바꾸기 (공지 버튼은 남기기).
5. 예전 `pnc-tcg` 주소에 이사 안내 + 내보내기.

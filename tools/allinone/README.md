# ALL IN ONE 준비 (2026-12-10)

사설 사이트를 42LAB(`42lab-archive.pages.dev`) 밑 폴더로 합치기 전에, **사이트(채팅)별로 먼저 다듬는다.**
각 채팅에는 이 파일의 「공통 체크리스트」 + 그 사이트 파일(`<저장소>.md`)을 붙여 넣고 시작.

| 저장소 | 사이트 | 합친 뒤 주소(안) | 파일 | 준비 |
|---|---|---|---|---|
| pnc-dps | 뉴럴 클라우드 계산기 | /dps/ | pnc-dps.md | |
| pnc-profile | 명함 제작 | /profile/ | pnc-profile.md | |
| pnc-pick | 취향픽 | /pick/ | pnc-pick.md | |
| pnc-doll-card | 인형증 | /doll-card/ | pnc-doll-card.md | |
| pnc-bg-card | 보드게임 TCG 카드 | /bg-card/ | pnc-bg-card.md | ✔ 끝 (v0.8.0 · handoff/pnc-bg-card.md) |
| pnc-bg-chess | 보드게임 플레이어 말 | /bg-chess/ | pnc-bg-chess.md | ⏳ 준비 중 (v0.1.8 · 남은 일: 언어 · 테마 · 머리줄 분리 · 저장 키 · 백업 · 검색 · 휴대폰 — handoff/pnc-bg-chess.md) |
| pnc-chara | 캐릭터 소개 | /chara/ 또는 42LAB 인형 페이지와 합침 | pnc-chara.md | |
| pnc-wiki | 위키 | /wiki/ 또는 42LAB 효과 사전 등과 합침 | pnc-wiki.md | |

## 공통 체크리스트 (모든 사이트)
- [ ] **언어 5개** — 42LAB 과 같은 방식: 한국어 원문 + 번역 표(ko · ja · en · tw · zh), 언어 이름 · 순서 같게, 주소는 `/ja/` `/en/` `/tw/` `/zh/`
- [ ] **경로를 상대 주소로** — 사이트가 `/<폴더>/` 밑에서도 돌아가게 (`/assets/…` 처럼 맨 앞 `/` 로 시작하는 주소 없애기, 또는 기준 경로 한 곳에서 바꾸게)
- [ ] **브라우저 저장(localStorage) 정리** — 키 이름 앞에 사이트 이름 붙이기(예 `pick.`), 42LAB 키(`42lab.`)와 겹치지 않게
- [ ] **내보내기 / 가져오기 단추** — 저장 내용을 파일(JSON)로 받고 다시 넣기 → 합칠 때 사용자 데이터 옮기는 데 사용
- [ ] **그림 주소 공통** — `pnc-item.pages.dev` · `42lab-illust.pages.dev` (목록: 42LAB `data/illust_list.json` · `tools/pnc_item_list.json`)
- [ ] **겉모습 맞추기** — 42LAB 색(주황 포인트) · 글꼴 · 테마(밝음 · 어두움 등) 이름 같게, 머리줄 · 바닥글은 합칠 때 42LAB 것으로 바꿀 수 있게 따로 분리
- [ ] **바닥글 저작권 문구** — 「비공식 팬 아카이브이며 MICA Team, Sunborn과 무관합니다. 게임 텍스트와 아트의 권리는 원저작자에게 있습니다.」 · 문의 rallentandox.x@gmail.com (X 계정 없음)
- [ ] **휴대폰 화면** 확인 (360 · 390px)
- [ ] **검색 노출** — 제목 · 설명에 「소녀전선: 뉴럴 클라우드」 (합친 뒤엔 42LAB 쪽에서 관리)
- [ ] **편의성 개선** — 그 사이트에서 불편했던 점 목록 → 고치기
- [ ] 끝나면 이 표에 ✔ 하고 42LAB 채팅에 「준비 끝」 알리기

## 합치는 순서 (42LAB 채팅)
1. 다듬은 사이트를 42LAB 저장소 `/<폴더>/` 로 복사 (또는 빌드 때 가져오기)
2. 42LAB 메뉴에 「도구」 카테고리 · 첫 화면 외부 URL → 사이트 안 링크로
3. 사이트별 저장 내용 이전: 예전 주소에서 「내보내기」 → 새 주소에서 「가져오기」 (또는 자동 이전)
4. 예전 주소 정리 (아래)

## 예전 Cloudflare 주소 회수
- 합친 뒤 예전 `*.pages.dev` 프로젝트는 **회수(삭제)** 예정
- 회수 전 기간(안: 1~2달): 예전 주소에 「이사했어요 → 새 주소」 안내 + 저장 내용 내보내기 단추만 남김 (자동 이동은 저장 내용을 옮긴 뒤에)
- 지인용: 42LAB 「도구」 메뉴 한곳에서 다 찾을 수 있게 + 짧은 주소(예 `42lab-archive.pages.dev/pick/`) 안내
- 그림 · 보이스 · BGM 창고(pnc-item · 42lab-illust · 42lab-voice · 42lab-bgm)는 **회수하지 않음** (42LAB 이 계속 씀)

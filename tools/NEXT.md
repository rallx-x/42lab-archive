# 다음 작업 (2026-11-05 정리)

지금 사이트: v1.5.5 (브랜치 v1.5.6: 스킬 육각 MAX=빨강 · 아래 레벨=분류 색 그림, 아직 병합 안 함) (게임식 스킬 육각 · 게임 그림 무장각인) (바로가기 퀵 바 · 자료실 화면 · 인형 페이지 목차 · 스킬 · 무장각인 · 이야기 접기)

## 업데이트 예정

### 0. ~~무장각인 화면 고치기~~ → v1.5.7 끝 (마름모 색만 · 단계 칸 꺾쇠 유지 · 로고 정중앙 · 레벨 0~30, 스킬 카드는 아래 패널 그대로)

### 1. UI/UX · 검색 필터 개선
- ~~검색 필터 아이콘~~ → v1.5.3 필터 줄 앞에 아이콘 하나로 끝남
- 시계 기록 목록을 제목만 보이는 폴더 격자로
- 그 밖에 화면 다듬기 (그때그때 제안)

### 1-2. 스킬 창을 게임 화면처럼
- 무장각인처럼 게임 UI 조각(KR spriteatlas)과 배치 정보(uiprefabs)를 찾아 1920×1080 판으로 다시 그리기
- 필요: 인형 스킬 화면 프리팹 · 아틀라스 (이름 검색 → KR raw 에서)

### 2. 궁극기 컷씬
- 스킬 데이터에 컷씬 이름이 이미 있음 (`skills.json` 의 `cut`, 예: `ultskill####`)
- 클라이언트 `.usm` 영상을 웹용(mp4/webm)으로 변환해 Cloudflare 에 올리기
- 스킬 탭 궁극기 상세에 재생 버튼 (`app.js` skillPanel 의 `if(sk.cut){…}` 자리)
- 필요: CN 클라이언트에서 컷씬 파일 위치 찾기 → 변환 방법 정하기

### 3. 알고리즘 · 성령
- 알고리즘: 아이템 「알고리즘」 탭은 있음 → 세트 효과 · 주/부 옵션 · 아이콘 정리
- 성령(요정): 얼굴 그림은 `fairysmallheadicon` 에 있음 → 스킬 · 설명 데이터 추출
- 탐색 · 카드 아이콘(`cardicon`, `explorationicon`)도 이때 같이
- 자료실 화면(`#archive`)에 카드 추가

### 4. 효과 · 기믹 정리 (내일부터 계속)
- 고유 스킬 · 패시브 등의 효과: 버프 · 디버프 · 상태 이상 목록과 설명 (스킬 용어 사전 `skills.json` 의 terms 를 바탕으로 넓히기)
- 함수(기능 카드) 정리
- 필드 효과 정리
- 그 밖의 전투 기믹
- 자료실 화면(`#archive`)에 카드로 추가, 스킬 설명 속 용어와 서로 연결

## 천천히
- 전투력 계산기 (데이터 둘 곳 정하기: 이 저장소 / 비공개 저장소)

## 확인할 것
- 무장각인 전용 틀 그림 (마름모 · 단계 칸 · "ARMA INSCRIPTA" 글자): 못 찾은 번들 6개 (`cd2211…` 등) 다시 찾기
- 무장각인 단계 해금 레벨 (지금 10 · 20 · 30)
- 성장 등급 (수에요이: 공격 B · 연산 S · 체력 B · 물방 C · 산방 B)

## 쌓아 둔 것
- 숙소 3D 프리셋 미리보기 그림
- 마인드 조각 선택지 아이콘 (heroheadicon)
- 메일 모음 화면

## 그림 올리기 (pnc-item)
- 압축은 `D:\42lab-resource\pnc-item` 을 대상 폴더로 지정해 풀기 (안의 폴더 `arma/` · `skill/` 유지)
- 올리기: `npx wrangler pages deploy "D:\42lab-resource\pnc-item" --project-name pnc-item --branch production`

## 그림 위치 메모 (CN png 내보내기, 2026-11-06 검토)
- commonicon.ab_export: 가구 538개는 모두 사이트에 있음 (ICON_furniture_1097 은 쓰는 아이템 없음, 눈송이 721152 는 임시 그림 = 미공개)
  - 나중에: ICON_spic_* (성령 · 보스) · ICON_Friendship_* (친밀도) · attri_* (능력치 아이콘) · reinforce_card_* · UserInfo_*
- explorationicon.ab_export: 함수 작업용 — ICON_tag_buff_* (chip_tag 묶음) · Corner_* (chip_mark) · ICON_xy_* · ICON_LBuff_* · ICON_Room_*
- ui_fairylist.ab_export: 성령 목록 UI 틀 (등급 S·A·B·C, 카드 테두리, 스킬 칸) · 얼굴은 fairysmallheadicon


## 지형 함수 · 버프 아이콘 (2026-11-06 기록만, 아직 작업 안 함)
- 지형 함수 정리 화면: 스토리에도 나옴 (튜토리얼 cpt00_tutorial_01 「지형 함수」 — 전투 시작 때 발판 위 인형에게 효과)
  - 아이콘: Sprite 폴더 `ICON_Grid001~025` (흰 육각형 테두리) · `ICON_Grid100~108 · 1100 · 1101` (인형 실루엣 + 효과)
- 버프 / 디버프 / 중립 분류 만들기
  - `ICON_LBuff_*` (작은 흰 글리프, 상태 효과 아이콘)
  - `ICON_xy_*` (64×64, 색으로 구분: 초록 = 버프 · 빨강 = 디버프 · 노랑 = 중립/특수 로 보임 → 데이터로 확인)
  - `ICON_g_buff_* · ICON_g_def_* · ICON_g_hp_*` (초록 · 노랑 빛나는 버프 아이콘)

## 픽업 일정 (v1.7.5)
- 글로벌 서버: tools/gacha_rotation.tsv → tools/client_extract/gacha.py → data/gacha.json (2026-01-07 기준 14일 × 13칸, 갱신 05:00 KST 유지)
- 중섭(중국 본섭): 사용자가 내년 초 일정 보고 엑셀 정리해서 보내 주기로 함 → 같은 방식으로 따로 추가

## 내일 할 것 (2026-11-06 밤 메모)
- 스킬 육각 프레임 문제 (사용자 PC, 연분홍 테마 스크린샷 images/119): 무장각인 강화 스킬 아이콘에 흰 프레임이 없고 바깥 테두리가 주황으로 보임 (예전 v1.6.5 이전 모양)
  - 로컬 렌더(운디네 · 무장각인 ON)는 흰 프레임 + 안쪽 주황 테두리로 정상 → 어느 인형 · 어느 화면인지 확인부터
  - 프레임 모양 자체는 건드리지 말 것 (사용자 요청)
- ?v=1.7.5 캐시 버전 올림은 브랜치에만 있음 (사이트 미반영) → 다음 배포 때 같이

## 다음: 인형 육성 재화 (2026-11-07 조사만, 아직 안 만듦)
게임 configs 에 다 있음 (tools/client_extract/doll_stats.py 처럼 인형 「능력치」 탭 옆에 「육성」 칸으로)
- 성급(0.5★ 단계 1~10): hero_rank — upgrade_star_frag_cost (마인드맵 조각 = 인형 조각 아이템 2xxx, 예 2040 드셰브니) · upgrade_star_extra_cost (디그코인 1003)
  · repeat_frag_trans / repeat_extra_trans (중복 획득 시 조각 · 마인드맵 재료 1006 변환), skill_level_max · ultimateskill_level (성급별 스킬 상한)
- 레벨 경험치: hero_level — exp (Lv.1~70)
- 마인드 확장: hero_potential — 인형마다 단계별 cost (디그코인 + 재료 1822 · 1827 …) · level_max (그 단계가 여는 최대 레벨)
- 스킬 레벨업: hero_skill_level — 레벨별 itemIdList · countList (스킬 샘플 1501 · 스킬 코어 1502 · 디그코인) · level_limit (필요 인형 레벨)
- 무장각인 강화: 각인 강화 경험치 1503 (arma 쪽 데이터 확인 필요)
화면 구상: 인형 페이지 「육성」 탭 = 성급 표 · 레벨 경험치 · 마인드 확장 · 스킬 레벨업 비용 + 「지금 → 목표」 합계 계산기

## 남은 일 한눈에 (2026-11-07 정리 — 위 메모 중 알고리즘 · 성령 · 효과 사전 · 함수 · 지형 함수 · 스킬 프레임 · 캐시 버전은 끝남)
1. 인형 「육성」 탭 (바로 위 메모) — 성급 · 레벨 · 마인드 확장 · 스킬 레벨업 비용 + 목표 계산기
2. 검수 · 분류 다듬기: 프로토콜 묶음 이름(이벤트별) · 「던전 효과」와 프로토콜 겹침 · 탭 이름(던전 · 워체스) · 인형 고유 효과(맹목 등) · 성령 시뮬레이터 비용 규칙 확인
3. 함수 모드 구분 (일반 · 매트릭스 · 엔트로픽 서바이버, chip_pool: exploration · dungeon_tower · reinforce_card · warchess_level)
4. 그림: ICON_blue_random · ICON_orange_random (랜덤 함수), 성령 카드 틀(UI_FairyList 묶음 그림)
5. 중섭 픽업 일정 (내년 초 엑셀)
6. 무장각인 직군 색 (수위 · 전사 · 해결사 · 치료사, 게임 화면 필요) · 무장각인 단계 해금 레벨 확인
7. 예전 목록: 스킬 화면 게임처럼 · 궁극기 컷신 영상 · 시계 기록 폴더 격자 · 능력치 탭 휴대폰 화면 · 메일 모음 · 숙소 3D 프리셋 · 전투력 계산기

## 함수 모드 (v1.8.4, 1차 — 번호 범위, 검수 필요)
- tools/client_extract/functions.py MODES: 일반 7000~15999 · 매트릭스 90000~93999 · 엔트로픽 서바이버 17000~17999 · 프로토콜 20000~28999 · 40000번대
  · 함수 연쇄 30000~31999 · 워체스 94000번대 · 지원 901000~911999 · 그 밖 「기타」(16xxx · 80/81 · 108 · 4001~4020 · 9004 · 9910 · 랜덤 알고리즘 8xxx)
- 확인할 것: 15000번대 중 ICON_JNH23 그림 42개(엔트로픽 서바이버일 수도), 16000번대, 4001~4020(스피릿 = 적 쪽?), 9004(이벤트 보스?), 21093 도약 재정비(나무위키 「도약 함수」)

## 다음: 스펙 계산기 「작전 능력」 (2026-11-07 조사만)
- 계산식 원문: tools/combat_formula_notes.txt (attr_combat 101 능력치 → 작전 능력 · 102 알고리즘(% 능력치 포함) · 103 체력 비율 보정 · 104 power//10 · 105 스킬 레벨 배율, star_score 성급 점수, ath_efficiency 알고리즘 효율(attribute_promote ‰), hero_score)
- 합치는 순서 코드: luascripts Game.PlayerData.Hero.HeroData (GetCacheFightPower · _InitFightPower) · Game.PlayerData.Arithmetic.ArithmeticData (GetAthFightPower) · GetBattleSkillFightPower — disasm.py 로 풀기
- 화면: 게임 › 육성 › 인형 계산기 옆에 「스펙」: 레벨 · 성급 · 마인드 확장 · 스킬 레벨 · 친밀도 · 알고리즘(세트 · 주/부 옵션 · 효율) 고르기 → 최종 능력치 + 작전 능력
- 확인: 게임 화면의 작전 능력 숫자 1~2개 (인형 · 레벨 · 알고리즘 구성과 함께) 받아서 맞는지 대조

## 다음: 업적 · 클라우드 이정표 (2026-11-07 표 위치만 확인)
- 업적: achievement (분류 5개 · 커리어 CAREER …, task_type) · achievement_level (레벨 1~30 · 필요 경험치 · 아이콘 icon_qingtong* · 보상) · sector_achievement (섹터 업적 조건 · 보상)
- 클라우드 이정표: milestone_module (모듈 6개 · 「마인드맵」 Dolls …, 아이콘 Milestone_Icon*) · milestones_mile_task (모듈별 할 일 · 이동 jump_id) · milestones_module_reward (모듈 레벨별 점수 · 보상) · milestones_mile_band · milestone_mile_color · milestone_mile_profile
- 화면: 게임 칸에 「업적」 · 「클라우드 이정표」 (레벨별 필요 점수 · 보상 아이템, 할 일 목록)

## 다음: 오아시스 건축 · 가공소 (2026-11-07 데이터 확인)
- oasis_building (106줄): 건물 이름 · 설명(intro · intro_long) · 기업 · 분류(category) · 크기 · 아이콘 icon_res(OasisBuliding_*) · small_icon
- oasis_building_level (224줄): 레벨별 강화 재료 consumeIds/Nums · 효과(logic · para) · 열리는 조건(pre_condition) · 열리는 구역
- oasis_building_tech_buff · building_buff: 건물 효과(버프) · oasis_area: 구역
- 가공소: factory (가공소 7종 · 열리는 조건) · factory_order (64개: 만드는 물건 outPutItemId/Num · 시간 time_cost · 재료 raw_material · materialOrder · 열리는 조건 pre_condition 3 = 스테이지 클리어 → 메인 스토리 어디까지)
- 필요한 그림: OasisBuliding_* (건물 그림) · small_icon — 사용자에게 받기

## 남은 일 (2026-11-07 v1.8.8 뒤 정리 — 육성 · 함수 모드 · 업적 · 이정표 · 오아시스 건축은 끝남)
1. 스펙 계산기 「작전 능력」 — HeroData 합치는 순서 풀기 + 게임 화면 숫자로 대조 (위 메모)
2. 검수: 프로토콜 묶음 이름 · 던전/워체스 탭 이름 · 함수 모드 번호 범위 · 인형 고유 효과 · 성령 비용 규칙 · 스킬 Lv1→2 · 마인드 확장 기본 비용 · 오아시스 「생산 · 보관 상한」 이름(추정)
3. 그림: SectorBuilding_3036 · 3056 · OasisBuliding_101~108(큰 그림) · ICON_blue/orange_random · 성령 카드 틀
4. 무장각인 직군 색 · 단계 해금 레벨
5. 중섭 픽업 일정 (내년 초 엑셀)
6. 예전 목록: 궁극기 컷신 영상 · 스킬 화면 게임처럼 · 시계 기록 폴더 격자 · 능력치 탭 휴대폰 화면 · 메일 모음 · 숙소 3D 프리셋

## 메모 (2026-11-10)
- 무장각인 직군 색 · 단계 해금: 끝남
- 명함 메이커: 끝남 (rallx-x/pnc-profile)
- 영상 뽑기 묶음: 궁극기 컷신 + 무장각인 애니메이션(짧음) 같이 — 클라이언트 영상 위치 찾기 → 웹용 변환 → 스킬 · 무장각인 화면에 재생 단추
- 「시뮬레이션」 카테고리: 인형 육성 · 성령 육성 · 성령 강화 시뮬레이터(있음, 옮기기) + 인형 스펙 계산기 → 인형 배치 효율 계산기(「효율」 기준 정하기: 작전 능력 합 / 지형 함수 · 발판 / 직군 · 기업 조합)

## 검색 노출 (2026-12-04)
- 끝: 탭 제목 · 설명 · 공유 미리보기 5개 언어, JSON-LD(WebSite · 다른 이름 · 게임 이름 6개 언어), 사이트맵 날짜, README 소개
- 사용자(저녁, PC): 네이버 서치어드바이저 등록 → 확인 메타 태그 받기 · 사이트맵 제출 / 구글 서치 콘솔 사이트맵 제출 · 색인 요청 / Bing 웹마스터(구글 계정으로 가져오기)
- 다음 큰 일: 인형 · 챕터별 진짜 주소 페이지(/doll/<이름>/ · /story/<번호>/) 빌드 때 자동 생성 → 사이트맵에 전부 넣기
- 나중: 스토리 AVG(게임식 대화창) 보기 모드 — 「ALL IN ONE 뉴럴 클라우드」 목표

## ALL IN ONE 계획 (2026-12-10)
사설 사이트를 42LAB 밑 폴더(예 /pick/ · /card/ · /dps/)로 합치기 — **먼저 사이트별로 언어 추가 · 편의성 개선 → 그다음 합치기**
- 저장소 (전부 GitHub rallx-x): pnc-dps(계산기) · pnc-profile(명함) · pnc-pick(취향픽) · pnc-doll-card(인형증) · pnc-bg-card(보드게임 TCG 카드) · pnc-bg-chess(보드게임 말) · pnc-chara(캐릭터 소개) · pnc-wiki(위키)
- 합칠 때: 42LAB 머리줄 · 메뉴 · 바닥글 · 5개 언어 공통, 메뉴에 「도구」 카테고리, 예전 주소는 새 주소로 이동(_redirects)
- 주의: 브라우저 저장(localStorage)은 주소별 → 취향픽 · 인형증 · 명함 등은 내보내기/가져오기 또는 자동 이전 장치 필요
- 그림 · 보이스 · BGM 창고(pnc-item · 42lab-illust · voice · bgm)는 그대로

## 내일 할 것 (2026-12-12 밤 메모)
- ✔ v1.9.6 배포 끝 (2026-12-17): 외부 URL 빼기 · 메뉴 묶기(시계 기록+로딩 팁 · 기믹 · 업적+이정표 · 오아시스→육성) · 오아시스 개편(중복 묶기 · 정보창 카드 · ⓘ 표 · 건물 그림 assets/img/oasis) · 첫 화면 PV(assets/video, 첫 접속만 화면 가득 → 배너, 이후 ▶ 단추)
- 효율표 칸 구성 확인 받기 (시간당 생산 × 건설 수 · 최대 수확량 · 가득 차는 시간)
- 「메인 스토리 #100105」 = 프롤로그? 이름 정하기
- 사용자 PC: D 드라이브 정리 (pnc-cdn · pnc-image · pnc-chara 로컬 폴더 지움, pnc-ref 는 남김)
- Cloudflare 4곳은 이름 · 주소 그대로 유지. **보이스 · BGM 은 안 건드림 → 그림(pnc-item · 42lab-illust)만** tools/cdn_backup.ps1 -Only 로 내려받아 원본 폴더 만들기(D:\pnc-ref\04_assets\cdn) → 없는 것만 ab 에서 다시 뽑기 → 같은 프로젝트로 다시 올리기 (문제 생기면 Deployments → Rollback)

## 연출 · UI 참고 (2026-12-12, 사용자가 본 것)
- scrolltide.co — 3D · 스크롤 웹 연출 프롬프트 + 코드 600여 개 (첫 화면 PV → 배너 전환 같은 스크롤 연출 참고)
- snapblocks.site — UI 블록 모음 (카드 · 탭 · 메뉴 등 다듬을 때)
- scrollshaders.com — 히어로 칸 움직이는 배경(셰이더 · 영상 · 그림) (배너 · 테마 배경)
- 쓸 때 확인: 라이선스 · 외부 라이브러리 크기(빌드 없이 붙일 수 있는지) · 휴대폰 성능 · 「움직임 줄이기」 대응

## 자료 모으기 (2026-12-12)
- 공식 웨이보 인형 생일 축하 글 → 번역(중→한 · 일 · 영 · 번체) · 인형 페이지 / 생일 달력에 붙이기 (양 많음, 인형별로 나눠서)
- 인게임 메일 기록: 사용자가 일부 모아 둠 → 폴더 정리 후 메일 모음 화면 (클로토 실장 메일 포함)
- 폴더 규칙(안): D:\pnc-ref\05_collect\mail\<서버>\<YYYY-MM-DD>_<보낸이>\ (캡처 · 원문) / D:\pnc-ref\05_collect\weibo_birthday\<인형 영문 이름>\<YYYY>\ (캡처 · 글 · 그림)

## 기능 메모: 챕터 이어 읽기 (2026-12-16)
- 챕터(예 1장)를 3화까지 읽고 다른 걸 보다 와도 → 챕터 화면에서 「이어 읽기: 1장 4화」로 바로
- 이미 있는 저장 값(브라우저): `completed.<회차>` 끝까지 읽음 · `farthest.<회차>` 가장 멀리 읽은 곳 · `position.<회차>` 읽던 자리 · `lastEpisode` 마지막 회차(사이트 전체 1개)
- 만들 것: 챕터 화면 맨 위 「이어 읽기」 단추 = 읽던 중인 회차(position 있고 completed 아님) → 없으면 첫 「안 읽은」 회차 / 챕터 카드 · 폴더에 「3 / 10화 읽음」 진행 표시 · 회차 목록에 읽음 ✓ 표시
- 전부 브라우저 저장 값으로 계산 (서버 · 로그인 필요 없음)

## 순서 (2026-12-17, 사용자)
1. 그림 전부 다시 뽑기 → Cloudflare 다시 올리기 (pnc-item · 42lab-illust, 보이스 · BGM 은 그대로)
2. 프사: 16LAB 처럼 사이트 안에서 그림 불러와 머리 맞춰 자르고 다시 적용 (문의: tools/16LAB_REQUEST.md)
3. 이름: 사이트 **「42LAB DB」**(탭 제목 홈 = 42LAB DB · 그 밖 = 42LAB DB: 화면 이름, 머리줄 42LAB DB · MAGRASEA / DATABASE · BETA) — 저장소 이름 · 주소(42lab-archive)는 그대로 ✔(브랜치) / 전체 UI 업데이트는 그 뒤

## 그림 전부 다시 올리기 (2026-12-17, 사용자 결정: 내려받기 대신 **처음부터 다시 뽑아서 통째로 올림**)
- 대상: pnc-item · 42lab-illust (보이스 · BGM 은 그대로)
- 기준 목록(이름 · 폴더 그대로 맞춰야 사이트가 찾음): tools/cdn_manifest.json (pnc-item 2909 · 42lab-illust 1070)
  · pnc-item 폴더: (맨 위) 아이템 · 가구 · 알고리즘 · 이정표 · 친밀도 / skill/ · arma/ · buff/ · xy/ · grid/ · fx/ · fn/ · commander/ · fairy/ · oasis/
  · 42lab-illust: full/<이름>.png (원본) · web/<이름>.webp (1600×1600 축소)
- 그냥 뽑아서는 안 되고 손본 그림들(예전 처리 스크립트는 없어짐 → 다시 맞춰야 함):
  · skill/ 스킬 아이콘 여백 · 크기 맞춤 / 알고리즘 아이콘 크기 정리 / arma/ 무장각인 판 조각 합치기 / fx · xy 색 · 크기
  · 42lab-illust web/ = 2048 원본을 1600 으로 줄인 것 (pnc-dps 위치 값이 이 크기 기준)
- 순서: 뽑기 → 위 목록과 이름 대조(빠진 것 · 남는 것 목록) → 손볼 것 처리 → 올리기 → 42LAB 화면 확인 → 이상하면 Rollback

## 나중에: 3D 모델 · Live2D 보기 (2026-12-17, 사용자 「잘 알아보고」)
- 먼저 알아볼 것: 선본(MICA) 팬 창작 가이드라인 · Live2D Cubism SDK for Web 라이선스(Cubism Core 는 Live2D사 소유, 소규모 · 비영리 조건 확인) · 원본 파일 내려받기는 막기 · 비영리 유지
- L2D: 클라이언트 l2d 번들(예 res/character/<스킨>/l2d/<이름>.ab) → 모델 · 텍스처 · 모션 → 웹 뷰어(Cubism Web SDK 또는 pixi-live2d-display)
- 3D: model_* · dmodel_* 번들 → glTF(.glb)로 변환 · 크기 줄이기 → three.js 뷰어 (빌드 없이 붙일 수 있는지)
- 휴대폰 성능 · 데이터: 누를 때만 불러오기 (PV 처럼)

## UI 업데이트: 새 홈 (2026-12-17, 사용자 구상)
- 첫 칸(크게): 배경 PV(1번 재생 → 끝나면 지금 배너 그림) · 사이트 이름 42LAB DB · 검색창 · 바로가기 두 묶음
  · 기록: 스토리 · 인형 · 시계 기록 · 아이템   |   게임: 육성 · 계산기 · 기믹 · 업적 · 클라우드 이정표
- 그 아래: 공지 · 생일 · 픽업 일정 (지금처럼)
- 정할 것: PV 매번 1번 vs 첫 방문만 / 「화면 가득 → 배너」 연출 뺄지 / 단추 모양(글자 · 아이콘 카드) / 휴대폰 두 줄 / 홈 머리줄 투명
- 방향 확정(2026-12-17, 참고 사이트 비교): **CBCRR DB(rsns.maynutlab.com) 첫 화면처럼 단순하게**
  · 가운데: 로고 + 「42LAB DB」 → 큰 검색창 → 바로가기 알약 단추 한 줄(기록 4 | 게임 3, 가운데 구분선)
  · 배경: PV 를 어둡게 깔고 1번 재생 → 배너 그림으로 / 위: 얇은 머리줄(로고 · 메뉴 알약 · 검색 · 언어 · 공유)
  · 그 아래: 픽업 일정 · 생일 달력 (+ 공지) 만 — 정보 많은 화면(Arknights reader 식 카드 벽)은 피함, 커뮤니티 피드 없음

## 정식 버전 = v1.0.0 (사용자 결정 2026-12-17)
- 지금은 베타 (v1.9.x 번호는 베타 기간 번호)
- 정식으로 옮길 때 **업데이트 공지 전부 새로 정리** → 그때를 v1.0.0 릴리즈로 (머리줄 BETA 표시 · 검색 설명 「베타」 도 그때 뺌)
- ✔ 「변경 내역」 화면 먼저 만듦(베타, #changelog · 공지 칸 「변경 내역」 단추 · ≡ 메뉴) — 데이터 갱신 때마다: python3 tools/changelog.py --date <날짜> --from <갱신 전 커밋> --note "…"
- (원래 메모) v1.0.0 부터 「변경 내역」 화면 (참고: CBCRR DB changelog): 날짜별 한 쪽 · 분류 탭(전체 · 인형 · 스토리 · 아이템 · 기믹 …) · 항목별 묶음(얼굴 + 이름 + 「스킬 3건 · 번역 수정」 표시) · 펼치면 「변경 전 / 변경 후」 나란히(바뀐 글자 칠하기) · 아래 이전 / 다음 날짜
  · 만드는 법: 데이터 갱신 때 예전 data/*.json 과 새 것을 비교하는 스크립트(tools/changelog.py) → data/changelog/<날짜>.json 자동 생성
  · 사이트 기능 변경(UI)은 짧은 공지, 게임 데이터 변경은 이 화면으로 나눔

## 인형 화면 개편 (2026-12-17, 사용자 구상)
- 머리: 「인형 (93/93)」 · 성급 단추(3 · 2 · 1성, 게임 별 그림) · [정렬] · [필터] · 찾기
- 정렬: 이름순(Intl.Collator — ko ㄱㄴㄷ · en ABC · ja 가나 오십음(한자는 코드 순) · zh 병음 · tw 획수) · 출시순(heroId) · 성급순 · 생일순 · 즐겨찾기 먼저
- 필터: 기업 · 직군 · 콜라보 (여러 개)
- 인형 칸 = 인게임 카드 (참고: rallx-x/pnc-doll-card assets/card · svg 서약 테두리 · class · company), 그림은 npic_* (KR 추출)
- 즐겨찾기: ☆ → 서약 테두리(금빛) 프레임 (지금 주황 띠 대신), 브라우저 저장
- 순서: 그림 추출 → 카드 · 즐겨찾기 프레임 / 정렬 · 필터는 먼저 가능
- **기본 정렬 = 출시순** (사용자 결정 2026-12-17) — heroId 순서. 콜라보 · 나중 번호가 실제 출시일과 다르면 hero_data · 픽업 일정(가챠 날짜)로 맞춤
- 인형 카드 그림 = **npic_<인형>_p3 (최종 투영)** 256×512, 93명 전부 있음 → pnc-item/npic/ (스킨 npic 도 같이 · _rectify 는 중국 심의판이라 뺌). 사용자 2026-12-17

## 그림 전부 다시 올리기 — 저장소 나누기 (2026-12-17)
- 뽑은 그림 고유 약 2.3만 장 (Sprite/Texture 겹침 빼고) → Cloudflare Pages 한 곳 2만 개(무료) 넘음 → 둘로
  - 42lab-res-ui (spriteatlas · uiprefabs · fairy · spic · npic, 약 1.2만) / 42lab-res-art (character · images · language, 약 1.1만)
  - tools/client_extract/convert_all.py → D:\pnc-ref\07_res\<저장소>\res\...webp
- 사이트가 지금 쓰는 주소는 그대로: pnc-item · 42lab-illust (pick_from_png.py + get_missing.ps1 → 06_site)
- 숨은 테마(페르시카 · 엔트로피) · 검색 키워드 해금 · 테마 화면 삭제 (v1.9.7), 첫 화면에서 교수 그림 · 화자 목록 · BGM 목록 안 받기

## UI 참고: affectUI (github.com/flohoeller/affectui, MIT, 2026-12-17 사용자가 가져옴)
- React(.tsx) 부품 모음 — 우리 사이트는 그냥 JS 라서 그대로는 못 씀 → **모양 · 움직임만 옮겨 다시 짬**. 코드를 크게 베끼면 MIT 문구(저작권 표시) 같이 남기기
- Pro 표시된 것은 저장소에 없음 (무료 75개만)
- 42LAB 에 쓸 만한 것 (우선순위 순):
  - motion/text-reveal — 첫 화면 「42LAB DB」 글자가 흐림 → 또렷하게 한 글자씩 (PV 위)
  - illustrations/cover-flow — 인형 상세의 스킨 넘겨 보기 · 픽업 일정 카드
  - components/hover-card — 인형 이름 위에 올리면 작은 카드 (스토리 · 검색)
  - motion/shimmer-loader · components/skeleton — 회차 · 인형 목록 불러올 때 빈 칸 대신
  - components/notification-stack — 「복사했어요」 같은 알림
  - components/segmented-control · toggle-group · filter-menu — 인형 목록 아래 막대와 비교해서 다듬기
  - components/empty-state — 검색 결과 없음 · 즐겨찾기 없음
  - motion/number-ticker — 업적 · 수집 숫자 · 「n / 93」
  - components/date-picker — 생일 달력 펼친 화면 참고
  - components/kbd · tooltip — 「/」 검색 단축키 안내
- 안 쓸 것: 에이전트 · AI 관련(tool-call-card, thinking-loader, decision-inbox 등), 결제 · 로그인 류

## 연출 도구 (2026-12-17)
- **motion** (github.com/motiondivision/motion, MIT) — 스크롤 · 전환 · 등장 연출. 첫 화면 넘김 · 인형 카드 등장부터
- **konva** (github.com/konvajs/konva, MIT) — AVG 때: 스탠딩 + 표정 + 배경 겹치기

## 우리만의 UI로 차츰 바꾸기 (2026-12-17, 사용자: 「CBCRR 스토리뷰어 UI를 너무 가져온 감이 있음」)
- 한 번에 갈아엎지 말고 화면 하나씩: 스토리 목록 카드 → 스토리 머리 배너 → 인형 목록 → 설정 창 순서 제안
- 우리 쪽 재료: 42LAB 터미널 느낌(//:_ 커서, ARCHIVE TERMINAL 글씨), 하늘 테마 10종, 유리 알약, 게임 카드 판(인형)
- 바꿀 때마다 시안 이미지 먼저 → 사용자 확인 → 적용

## 확인 대기 (2026-12-17)
- 궁극기 스킨 영상 「고요한 밤의 선물」(ultskill1001_persicaria_christmas)이 크로크 궁극기처럼 보임 → 사용자가 게임에서 확인 예정 (게임 자체 파일 오류일 수도)
- Golden Hour 톤업: 「살짝」으로 결정 · 적용 (v1.9.22)
- 맥스 카드 그림(npic_max_p3)만 흐림: 원본 크기 비교 필요

## 모바일 손볼 것 (2026-12-17 사용자 폰 확인, iPhone)
1. 홈 첫 화면: 스크롤하면 바로 아래(픽업 · 생일)로 넘어가 버림 → 모바일은 한 장 넘기기 끄고 보통 스크롤로?
   - 첫 화면 가운데 로고 + 「42LAB DB」 묶음이 정중앙이 아님 (오른쪽으로 치우침), 검색창도 오른쪽이 잘림
   - 「Pickups · Birthdays ▼」 글자와 「Play PV」 단추가 겹침
2. 인형 목록: 카드가 너무 큼 (폰에서 한 줄 1명) → 한 줄 3명
   - 아래 떠 있는 검색 · 성급 · 정렬 막대가 카드 / 메뉴(☰ 열었을 때)와 겹침 → 메뉴 열리면 막대 숨기기, 막대 높이만큼 아래 여백
   - 폰에서 「이름」이 아직 한국어 → v1.9.22 에 번역 있음, 폰 캐시일 가능성 (새로고침 후 다시 확인)
3. 확인됨: 스토리 분류 탭 미끄러지는 애니메이션은 폰에서도 정상
4. 아이템 분류 탭: 폰에서 좌우로 밀어야 함 → (적용) 고른 칸이 가운데로 굴러옴. 더 나아가 아이템 안을 탭 2단(큰 분류 → 작은 분류)으로 나누는 것 고민 중 (사용자)
5. 모든 분류 탭 공통 (사용자 결정, 2026-12-17): 「전체(All)」를 세부 분류와 따로 떼기
   - 「전체」는 왼쪽에 독립 단추 하나, 그 옆에 세부 분류 탭 줄(알약 미끄러짐은 세부 탭 안에서만)
   - 대상: 스토리 분류 · 아이템 · 로딩 팁 · 시계 기록 · 효과 사전 · 인형 성급(전체 / ★★★ …) 등 「전체」가 있는 탭 전부
   - 폰에서 좌우로 밀어야 하는 문제도 같이 줄어듦

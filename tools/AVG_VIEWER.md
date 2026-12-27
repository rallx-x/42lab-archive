# 스토리 연출 재현 (AVG 뷰어) — 구조 (2026-12-27)

사용자 방향: 루아 스크립트 뷰어 → 인게임 UI 와 같거나 비슷하게. 구조 먼저, 그림 주소는 그다음.

## 1. 화면
- 기준 무대 **1920 × 1080 (16:9 가로)** — 사용자 확인 = 전체화면일 때 1:1. 그보다 작으면 무대 전체를 같은 비율로 줄임(transform: scale), 남는 곳은 검은 띠
- 좌표는 전부 기준 무대 px 로 적고 CSS 변수 하나(--avg-scale)로 맞춤 → 창 크기가 바뀌어도 배치 그대로
- 전체화면 단추 (Fullscreen API). 폰은 가로로 돌리라는 안내 + 가로일 때 전체화면
- 레이어 (아래 → 위): 배경색(bgColor) → 배경 · CG(imgType 2, fullScreen) → 스탠딩(imgType 3, posId 자리) → 화면 효과(ppv · 흔들림 · 페이드) → 대화창 · 이름표 → 위쪽 단추줄 → 창(로그 · 요약 · 설정)

## 2. 대본 (이미 있는 데이터: data/<언어>/episodes/<회차>.json)
- blocks[id] = 한 줄. kind(dialogue · …), speaker{name, isProfessor, professorVariant, faces[]}, units[].displayText/spans, next, end
- stageRaw (그 줄에서 바뀌는 연출 — 게임 루아 그대로)
  - images[]: 이 회차에 쓰는 그림 선언 {imgId, imgType 2=배경/CG 3=스탠딩, imgPath, imgPathBoy(남교수), fullScreen, order, alpha}
  - imgTween[]: {imgId, delay, duration, alpha, posId, isDark, shake, scale[x,y,z]} → 시간표대로 움직임
  - heroFace[]: {imgId, faceId} 표정 바꾸기
  - bgColor, ppv(화면 효과)
- timeline[] = 줄마다 계산해 둔 무대 상태(배경 · 인물 · 자리 · 어둡게 · 표정) + bgm + 선택지(choice/options/continueAt)
  → **되감기 · 로그에서 그 줄로 가기 · 건너뛰기** 는 timeline 의 상태로 바로 그림 (tween 다시 안 돌림)
  → **보통 재생** 은 stageRaw.imgTween 을 시간표대로 재생

## 3. 재생
- 글자 찍기: 기본 속도 × 배속(1 · 2 · 3 · 5 · 10배). 누르면 그 줄 바로 다 보임 → 한 번 더 누르면 다음 줄
- 자동 재생: 줄이 다 찍히고 (글자 수 비례 시간 ÷ 배속, 최소 0.6초) 뒤 다음 줄. 보이스는 없음 (있으면 끝날 때까지)
- 연출 tween 시간도 배속을 따름 (10배면 1/10). 선택지에서는 자동 재생 멈춤
- 건너뛰기: 회차 끝까지 → (요약 글 있으면) **회차 요약** 창 → 다음 회차로 / 없으면 바로 다음 회차
- 단추 구분 (사용자): **스킵** = 요약 창 띄움(요약 글 있을 때) · **이전 / 다음** = 요약 창 없이 바로 이전편 · 다음편
- 키보드: Space/Enter/클릭 다음 · ← 이전 줄 · A 자동 · L 로그 · F 전체화면 · Esc 닫기

## 4. UI (인게임과 비슷하게)
- 위쪽 오른쪽: 자동 · 배속 · 로그 · 스킵 · 이전편 / 다음편 · 메뉴(설정 · 나가기)
- 대화창: 아래쪽 가로 띠, 이름표 왼쪽 위. 교수 대사는 교수 이름(nick)으로
- 로그 창: 지금까지 줄(이름 + 대사), 누르면 그 줄로 돌아가기
- 요약 창: 회차 제목 · 요약 글 · 등장 인물 얼굴 · 「다음 회차」
- 설정: 글자 속도 · 자동 대기 · BGM 크기 · 대화창 투명도 (localStorage 42lab.avg*)

## 5. 그림 주소 (2026-12-27 avg_list.txt 로 확인 · 실제 주소 200 확인)
- 저장소: https://42lab-res-art.pages.dev/
- 배경 · CG: imgPath 'cpt00/cpt00_e_bg038' → res/images/avg/cpt00/cpt00_e_bg038.webp — 회차에 쓰는 637개 중 631개 있음
  - 없는 6개 중 4개는 영상 배경: avg/lightning · avg/cpt00_broken · avg/sum23_blackhole_loop · avg/cpt00_field → videos/avg 의 .usm (PV 때 목록에 있음) → 나중에 webm 으로
- 스탠딩: 'persicaria_avg' → res/character/persicaria_avg/lpic_persicaria_avg/lpic_persicaria_avg.webp (2048×2048, 기본 얼굴 포함 전신)
  - 한국어 글자가 들어간 판: …/lpic_<이름>_KO_KR.webp 가 따로 있는 것도 있음 (fool_florence_avg 등)
  - 회차에 쓰는 501개 중 479개 있음. **몸 그림이 없는 20개** (얼굴만 있음): sol 230회 · willow 66 · nora 53 · chelsea 48 · florence 44 · vee 40 · dusevnyj 37 · imhotep 36 · ksenia 34 · bonee 33 · abigail 33 · zion 30 · octogen 30 · betty 28 · sakuya 23 · panakeia 21 · max 21 · groove 13 · camellia 7 · shale 1 → 사용자 PC 원본 폴더 확인 필요
- 표정: res/character/<이름>_avg/face/<이름>_avg_face_<faceId>.webp (256×256 얼굴 부분) — 몸 위 어디에 겹칠지 위치 값 필요 (tools/PORTRAITS.md avgFacePos) → 2단계. 1단계는 몸 그림(기본 얼굴)만
- 교수: prof_f_avg / prof_m_avg (imgPathBoy = 남교수)

## 6. 순서
1. ✅ 무대 · 재생 엔진 (v1.9.37 후보, assets/js/avg.js) — 그림 주소를 알아서 배경 · 스탠딩도 바로 붙임. 몸 그림 없는 인형은 점선 상자 + 이름
   - app.js 는 통째로 감싸여 있어서 window.AVG_API 로 필요한 것만 넘김 (app.js 맨 끝 감싼 함수 안)
2. ✅ 그림 주소 연결 (배경 · 스탠딩) — 1단계에 같이
3. ✅ imgTween 연출 (v1.9.37 후보): 그림마다 imgId 상태 · 나타남/사라짐 · 자리 이동 · 어둡게 · 확대(scale) · 위치(pos) · 뒤집기(rot y≥90) · 흔들림(shake · shakeIntensity) · 배경색(bgColor 1 흰 · 2/3 검정) — 배속 따라 빨라짐 · 한 칸 앞으로 갈 때만 재생, 되감기 · 로그 · 다음편은 timeline 상태로 바로. 연출이 길면 글자는 최대 1.2초 뒤에
   - 안 한 것: dissolve(지금은 페이드) · stageRaw.effect · ppv(화면 효과)
4. 표정 · 화면 효과(ppv) · 선택지
5. 회차 요약 — 사용자 결정: 게임 안 줄거리 글 = episodes meta.description (1847회차 중 1188개 있음, 대개 한두 문장 · 인연 스토리는 「친밀도 4 해금」 같은 짧은 글) · **요약 글이 없으면 요약 창 없이 바로 다음 회차** (사용자). 「친밀도 N 해금」 같은 해금 조건 글(/해금$/)도 없는 것으로 봄

## 자리 · 크기 = 게임 값 (2026-12-27)
- 그림 프리팹 CommonPicController.posData.AvgHero1~5 (tools/illust_pos_all.json, 이미 받아 둔 것) → data/avg_pos.json: 이름 → 자리 1~5 [x, y, 가로, 세로, 배율(−면 좌우 반전)] 523개
- 무대 기준점은 프리팹에 없음 (부모 UI 쪽) → avg.js 게임 캡처 5장(사용자, 1-2 회차)으로 맞춤: 가운데 = (960+x, 540−y) 그대로 · 크기 = 그 그림 프리팹의 HeroList 크기 (AvgHero 크기 ×1.9 는 인형마다 ±15% 틀려서 버림, HeroList 는 ±4%)
- 프리팹 값 없는 그림(일반 스탠딩 대체 등)은 교수 그림 값

- 솔 = 기본 스탠딩(lpic_sol)에 표정 얹힘 (게임 캡처로 확인). 얼굴 그림이 그림 위로 삐져나가서(y=-66) 자동 찾기가 놓쳤던 것 → 위를 비워 두고 다시 찾아 [676,-66,376]
- 확인용 window.avgJump(n) · avgFind(글) (n번째 줄로 / 글이 든 줄 찾기)

## 화면 효과 (2026-12-27, v1.9.39 후보)
- 번쩍임은 광과민성 때문에 **검정**으로 (사용자 결정): 번개 영상(avg/lightning, imgType 5) 켜질 때 · 타격 효과(FXP_AVG_Hit…) → 검정으로 잠깐 어두워졌다 돌아옴. 최대 55%/40%, 0.25초보다 빨리 안 바뀜, 「움직임 줄이기」 켜면 더 약하게 · 흔들림 없음
- 흰 바탕(bgColor 1)도 검정으로
- 채도(ppv.cg.saturation, 흑백 회상 등)와 방사 흐림(ppv.rRgbSTween) = 이어지는 상태 · 초점 흐림(ppv.dofTween) = 흐렸다가 또렷하게 한 번
- imgType 1 · 4 = 전체 화면 배경 (콜라보 등) — 전엔 인물로 잘못 그림
- 안 넣은 것: 연기(FXP_smook) · FXP_Scene · 눈(snow) 효과, 영상 배경 3개(cpt00_broken · sum23_blackhole_loop · cpt00_field — 게임 .usm 변환 필요)
- 표정 위치 9명 추가 (헬리오스 로봇 · 퍼즐 · 안테노라 · 보쇼군 · 풀 쿠로 · 베티 서약 2종 · 보타이코 · 라이더 오메가). 에오스(215줄)는 몸 그림(512×2048)과 얼굴 그림이 서로 다른 판이라 못 맞춤 · 맥스2 는 몸 그림 없음
- 맥스2: 몸 그림 찾는 동안 얼굴 그림만 (동그라미 없이) — 사용자가 몸 그림 찾아보기로 (2026-12-27)
- 에오스: 그림 파일(512×2048)이 가로로 눌려 저장됨 → 게임 캡처(cpt_imr_s13)로 옆으로 1.525배 · 크기 1857 확인, 표정 위치 [340,121,145] (늘린 그림 기준). eos_shadow_avg 도 같은 값 (사용자 아이디어: 양옆으로 당기기)
- 영상 배경 3개(cpt00_broken · cpt00_field · sum23_blackhole_loop) 사용자가 bgvid.py 로 뽑아 줌(1280×720, 투명 채널 없음, 게임 원본 화질 그대로) → assets/video/avg/ 에 넣고 반복 재생 배경으로 (2026-12-27). 번개(lightning.webm)는 받았지만 검정 번쩍임 유지. 되감기 · 건너뛰기로 들어가면 영상 배경은 안 나옴(timeline 에 영상 배경이 안 적혀 있음)

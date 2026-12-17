# 42LAB 프사(대화창 얼굴) 다시 만들기 — 계획 (2026-12-04)

16LAB 방식(`portrait-method.md`: 얼굴 인식 + 카드 위쪽 자르기 + 손으로 고치기 + 연결표)을 뉴럴 클라우드에 옮기는 계획.

## 지금
- `assets/portraits/*.webp` 266장 · 128×128 · 흰 바탕(RGB) · 얼굴 크기 · 위치 제각각
- 연결표 `data/image_map.json` {스탠딩 이름(`sol_avg`) · 화자: 프사} 707줄 → 구조는 16LAB 과 같아서 프사 파일만 바꾸면 됨
- 회차 데이터: `stage.characters[] = {imgId, path: "florence_avg", posId, dark, faceId}` → 표정 번호(faceId)까지 있음

## 뉴럴 클라우드에서 쓸 수 있는 것 (게임 코드 · 번들로 확인)
| 무엇 | 어디 | 쓸모 |
|---|---|---|
| 스토리 스탠딩 | `res/character/<이름>_avg/lpic_<이름>_avg.ab` (예 sueyoi_avg · belladonna_avg · fool_sueyoi_avg) | ① 얼굴 자르기 원본 |
| **얼굴 위치 값** | 같은 프리팹의 `CommonPicController.avgFacePos · avgFaceSize · avgCommPos · avgCommScale` | 게임이 스토리 얼굴 자리를 직접 적어 둔 값일 수 있음 → **얼굴 인식 없이** 자를 수 있음 (일반 lpic 은 기본값 0 · 100 이라 _avg 쪽 확인 필요) |
| 표정 그림 | `PathConsts.GetCharacterFaceImgPath` = `<이름>/Face/<이름>_face_<번호>.png` | faceId 별 표정 프사 (16LAB 에 없던 것) |
| 작은 그림 | `npic_<이름>.png` (GetCharacterSmallPicPath) | 16LAB 「카드」 역할 후보 (구도 일정한지 확인) |
| 머리 아이콘 | `heroheadicon` (마인드 조각 선택지 등) | 인형 얼굴 정사각형 후보 |

## 작업 흐름 (사용자 정함, 2026-12-04)
1. **클라이언트에서 추출** (사용자 · PC): 스탠딩 · 표정 · 작은 그림 번들
2. **값 맞추기** (Claude): 게임 얼굴 값 / 얼굴 인식 / 어림으로 그림마다 [가운데 x, 가운데 y, 한 변] → `tools/faces.json` + 프사 생성
3. **확인 · 개별 수정** (사용자): 확인 · 고치기 페이지에서 원 옮기고 크기 조절 → 「고친 것 복사」
4. **수치 확인 후 다시 넣기** (Claude): `tools/face_fix.json` 반영 → 고친 그림만 다시 자르기 → `image_map.json` · 배포

## 세부 순서
1. **(PC · 저녁)** 샘플 번들 몇 개 받기: `florence_avg` · `sueyoi_avg` 의 `lpic_*_avg.ab` + 그 폴더의 `Face/` 번들 + `npic_` · `heroheadicon` 번들
2. 샘플로 확인: avgFacePos/Size 가 채워져 있는지 · 표정 그림이 얼굴 부분만인지 · npic/heroheadicon 구도
3. 방식 고르기 — 우선순위 **손으로 고친 값 > 게임 얼굴 값(avgFace) > 카드형 그림(npic · heroheadicon) > 얼굴 인식 > 머리 위치 어림**
4. `tools/client_extract/faces.py` (16LAB faces.py 옮김: OpenCV + lbpcascade_animeface, 한 변 = 얼굴 폭 × 1.75, 세로 = 얼굴 위 58%) — 게임 값이 없을 때만
5. 확인 · 고치기 페이지 (16LAB `review/faces.html` 복사, 전신 그림 주소 · speakers.json · faces.json 경로만 바꿈) → `tools/face_fix.json`
6. `image_map.json` 다시 만들기 (화자 이름 대체 포함) · 표정별 프사는 `<이름>#<faceId>` 키로 추가 검토
7. 프사 모양: 지금 CSS 그대로(테두리 · 배경만 투명/흰색 정하기)

## 2026-12-17: portrait-kit 로 전부 다시 (사용자 결정 — 손으로 자른 것은 버림)
- `tools/portraits/` (16LAB kit + `prep_avg.py` + `run.ps1`). 원본 = `D:\pnc-ref\05_images\res\character\*\lpic_*_avg` (265개 프사 전부 짝 있음, 목록으로 확인)
- 결과 `D:\pnc-ref\portrait\portraits\*.webp` (128px, 투명) → `assets/portraits/` 덮어쓰기, image_map.json 그대로

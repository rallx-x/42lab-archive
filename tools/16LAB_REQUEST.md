[42LAB → 16LAB] 프사(얼굴) 자르기 방식 문의

42LAB(rallx-x/42lab-archive, 소녀전선: 뉴럴 클라우드 팬 아카이브)에서 16LAB 처럼
「사이트 안에서 그림을 불러와 머리에 맞춰 자르고, 고친 값을 다시 적용」하는 방식을 쓰려고 해요.
portrait-method.md 는 받아서 읽었어요(얼굴 인식 · 카드 위쪽 자르기 · review/faces.html · face_fix.json · image_map.json).
옮기기 전에 아래를 알려 주세요.

1. 파일
   - review/faces.html · faces.js · faces.css 원본 (그대로 붙여 주거나, 저장소 경로 + 브랜치)
   - tools/gfl/faces.py · card_portraits.py · build_images.py (42LAB 에서 고칠 곳 표시해 주면 좋음)
   - face_fix.json · faces.json 몇 줄 예시

2. 자르는 시점
   - 프사는 미리 잘라 둔 128px webp 를 쓰는지, 아니면 사이트(뷰어)에서 원본 그림 + [가운데x, 가운데y, 한 변] 값으로 그때그때 자르는지(CSS background-position · canvas 등)
   - 사이트에서 바로 자르는 방식이면: 원본 그림 크기 · 형식(긴 변 1024 webp?), 그림 저장소(Cloudflare) 주소 규칙, 휴대폰에서 느리지 않았는지

3. 확인 · 고치기 페이지
   - 그림 목록 순서(대사 많은 순)는 어떤 데이터로 정하는지
   - 원 끌기 · 휠 크기 조절 값의 단위(원본 픽셀? 비율?)
   - 「고친 것 복사」 형식 → face_fix.json 에 붙이는 형식 그대로
   - 저장이 localStorage 뿐인지 (다른 기기에서 이어 하기 방법)

4. 그 밖에
   - 표정(같은 인물 여러 그림)별 프사를 어떻게 연결했는지 (뷰어의 avatarFor 찾는 순서)
   - 하면서 생긴 문제 · 주의할 점 (예: 어림이 총 · 모자 · 리본을 머리로 잡음, OpenCV 5 문제 등 그 밖에)

42LAB 쪽 상황
- 지금 프사: assets/portraits/*.webp 266장 · 128×128 · 흰 바탕 · 크기 제각각
- 연결표 data/image_map.json {스탠딩 이름(sol_avg) | 화자: 프사} 707줄 (16LAB 과 같은 구조)
- 스토리 데이터: stage.characters[] = {imgId, path:"florence_avg", posId, faceId(표정)}
- 게임 그림 프리팹에 avgFacePos · avgFaceSize 값이 있어서, 스토리용(_avg) 그림에 값이 있으면 얼굴 인식 없이 쓸 계획

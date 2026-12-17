#!/usr/bin/env python3
"""카드(얼굴 구도가 일정한 그림)의 위쪽을 정사각형 프사로 자르기 (16LAB 의 인형 카드 방식)

사용:
  python card_crop.py --cards <카드 그림 폴더> --map cards_map.json --out <프사 폴더>
                      [--side 0.70] [--top 0.03] [--halves 1] [--size 128] [--skip face_fix.json]

  --map     {프사 이름: 카드 이름} 또는 {프사 이름: [카드 이름, "L"|"R"]}
            카드 이름 = 카드 폴더 안 파일 이름(확장자 뺀 것)
  --halves  카드 파일 한 장에 카드가 가로로 몇 장 붙어 있는지.
            소녀전선은 2 (왼쪽 일반 · 오른쪽 중상, 512×512 안에 256×512 두 장) → "L"/"R" 로 고름
  --side    카드(한 장) 폭에 대한 정사각형 한 변의 비율. 소녀전선 카드 0.70
  --top     카드 높이에 대한 위쪽 여백 비율. 소녀전선 카드 0.03
  --skip    이 파일에 있는 프사 이름은 건너뜀 (손으로 고친 값은 faces.py 로)
  --log     faces.json 에 「card」 로 기록 (review 페이지에서 카드 표시 · 숨기기)
  순서: faces.py 먼저 → card_crop.py (카드가 있는 프사를 덮어씀) → 고친 것은 faces.py <이름…>

새 게임에 쓸 때: 카드 몇 장으로 --side · --top 만 맞춰 보면 됨 (--preview 로 미리 보기 한 장)
필요: pip install pillow
"""
import argparse, json, os
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--cards', required=True)
ap.add_argument('--map', required=True)
ap.add_argument('--out', required=True)
ap.add_argument('--side', type=float, default=0.70)
ap.add_argument('--top', type=float, default=0.03)
ap.add_argument('--halves', type=int, default=1)
ap.add_argument('--size', type=int, default=128)
ap.add_argument('--skip')
ap.add_argument('--preview', help='미리 보기 그림 파일 (처음 24장을 한 장에)')
ap.add_argument('--log', default='faces.json', help='faces.py 와 같은 기록 파일에 「card」 로 적음 (review 페이지 표시용)')
a = ap.parse_args()

os.makedirs(a.out, exist_ok=True)
files = {os.path.splitext(f)[0]: os.path.join(a.cards, f) for f in os.listdir(a.cards) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))}
mp = json.load(open(a.map, encoding='utf-8'))
skip = set(json.load(open(a.skip, encoding='utf-8'))) if a.skip and os.path.exists(a.skip) else set()

done, missing, dark, prev = 0, [], 0, []
LOG = json.load(open(a.log, encoding='utf-8')) if os.path.exists(a.log) else {}
for out_name, v in sorted(mp.items()):
    if out_name in skip:
        continue
    card, half = (v, 'L') if isinstance(v, str) else (v[0], (v[1] if len(v) > 1 else 'L') or 'L')
    p = files.get(card)
    if not p:
        missing.append(card)
        continue
    img = Image.open(p).convert('RGB')
    w, h = img.size
    cw = w // max(1, a.halves)
    x0 = cw * (1 if (half == 'R' and a.halves > 1) else 0)
    s = int(cw * a.side)
    cx = x0 + (cw - s) // 2
    y0 = int(h * a.top)
    crop = img.crop((cx, y0, cx + s, y0 + s))
    if max(crop.convert('L').getextrema()) < 20:   # 거의 검은 카드 (특수 · 미공개)
        dark += 1
        continue
    crop = crop.resize((a.size, a.size), Image.LANCZOS)
    crop.save(os.path.join(a.out, out_name + '.webp'), 'WEBP', quality=86)
    LOG[out_name] = [0, 0, 0, 'card', None]
    if len(prev) < 24:
        prev.append(crop)
    done += 1
json.dump(LOG, open(a.log, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
if a.preview and prev:
    sheet = Image.new('RGB', (a.size * 8, a.size * ((len(prev) + 7) // 8)), 'white')
    for i, c in enumerate(prev):
        sheet.paste(c, ((i % 8) * a.size, (i // 8) * a.size))
    sheet.save(a.preview)
print('완료 · 카드 프사', done, '· 카드 없음', len(missing), '· 검은 카드', dark)
if missing:
    print('없는 카드 예:', missing[:10])

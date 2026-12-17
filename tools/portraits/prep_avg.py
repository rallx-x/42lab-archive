#!/usr/bin/env python3
"""42LAB: 뽑아 둔 이미지에서 스토리 스탠딩(lpic_<이름>_avg)만 모아 한 폴더에 <이름>.webp 로 (2026-12-17)

  python prep_avg.py --img D:\\pnc-ref\\05_images --out D:\\pnc-ref\\portrait\\char [--long 1024]

- res\\character\\<이름>\\lpic_<이름>\\lpic_<이름>.tex.png → char\\<이름>.webp (긴 변 1024 로 줄임, 투명 유지)
- 이름 = image_map.json 의 「…_avg」 키와 같음 → make_targets.py / faces.py 가 그대로 씀
- 이미 있으면 건너뜀 (--force 로 다시)
"""
import argparse, os, re
from PIL import Image
ap = argparse.ArgumentParser()
ap.add_argument('--img', required=True)
ap.add_argument('--out', required=True)
ap.add_argument('--long', type=int, default=1024)
ap.add_argument('--force', action='store_true')
a = ap.parse_args()
root = os.path.join(a.img, 'res', 'character')
os.makedirs(a.out, exist_ok=True)
pat = re.compile(r'^lpic_(.+?)(?:\.tex)?\.png$', re.I)
n = skip = 0
for dp, _, fs in os.walk(root):
    for f in fs:
        m = pat.match(f)
        if not m:
            continue
        name = m.group(1)
        dst = os.path.join(a.out, name + '.webp')
        if os.path.exists(dst) and not a.force:
            skip += 1
            continue
        im = Image.open(os.path.join(dp, f)).convert('RGBA')
        s = a.long / max(im.size)
        if s < 1:
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=92)
        n += 1
print('스탠딩', n, '장 저장 · 건너뜀', skip, '→', a.out)

"""뽑아 둔 PNG 전부 → webp (폴더 구조 그대로) · Cloudflare 저장소 두 곳으로 나눠 담기 (2026-12-17)

Cloudflare Pages 는 한 곳에 파일 2만 개까지(무료) → 게임 그림 전체(약 2.3만 장)를 둘로 나눔
  42lab-res-ui  : res/spriteatlas · uiprefabs · fairy · character_spic · character_npic  (아이콘 · UI · 카드 그림, 약 1.2만)
  42lab-res-art : res/character · images · language                                       (일러스트 · L2D 텍스처 · 배경 · CG, 약 1.1만)
주소: https://<저장소>.pages.dev/res/<폴더>/<이름>.webp   (예: 42lab-res-ui.pages.dev/res/character_npic/npic_twigs_p3.webp)
같은 그림이 Sprite(.png) 와 Texture2D(.tex.png) 둘 다 있으면 Sprite 만 (잘린 그림)
_rectify (중국 심의판) 는 뺌 · 사이트가 지금 쓰는 pnc-item · 42lab-illust 는 pick_from_png.py 로 따로 (주소 그대로)
사용 (PC):
  pip install pillow
  python convert_all.py --png "D:\\pnc-ref\\05_images" --out "D:\\pnc-ref\\07_res"      (이어 하기: 이미 있는 webp 는 건너뜀)
  결과 확인: <out>\\_count.txt (저장소별 파일 수 · 크기)
"""
import argparse, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

UI = {'spriteatlas', 'uiprefabs', 'fairy', 'character_spic', 'character_npic'}
LIMIT = 19500


def jobs(root, out):
    seen = {}
    for dp, _, fs in os.walk(root):
        for f in fs:
            if not f.lower().endswith('.png'):
                continue
            rel = os.path.relpath(os.path.join(dp, f), root).replace('\\', '/')
            parts = rel.split('/')
            if parts[0] != 'res' or len(parts) < 3:
                continue
            stem = re.sub(r'\.(tex\.)?png$', '', rel, flags=re.I)
            if stem.lower().endswith('_rectify'):
                continue
            tex = f.lower().endswith('.tex.png')
            k = stem.lower()
            if k in seen and not seen[k][2]:   # Sprite 가 이미 있으면 Texture 는 버림
                continue
            proj = '42lab-res-ui' if parts[1] in UI else '42lab-res-art'
            seen[k] = (os.path.join(dp, f), os.path.join(out, proj, *stem.split('/')) + '.webp', tex, proj)
    return list(seen.values())


def conv(j):
    src, dst = j[0], j[1]
    if os.path.exists(dst):
        return 0
    try:
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        im = Image.open(src)
        if im.mode not in ('RGB', 'RGBA'):
            im = im.convert('RGBA')
        if max(im.size) > 16383:
            im.thumbnail((16383, 16383))
        im.save(dst, 'WEBP', quality=90, method=4)
        return 1
    except Exception as e:
        print('실패', src, e, file=sys.stderr)
        return -1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--png', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--workers', type=int, default=max(1, (os.cpu_count() or 2) - 1))
    a = ap.parse_args()
    js = jobs(a.png, a.out)
    cnt = {}
    for j in js:
        cnt[j[3]] = cnt.get(j[3], 0) + 1
    print('할 것', len(js), cnt, file=sys.stderr)
    for p, n in cnt.items():
        if n > LIMIT:
            print('주의:', p, n, '개 → Cloudflare 2만 개 넘음, 나눠야 함', file=sys.stderr)
    done = fail = 0
    with ProcessPoolExecutor(a.workers) as ex:
        for i, r in enumerate(ex.map(conv, js, chunksize=32), 1):
            done += r == 1; fail += r == -1
            if i % 1000 == 0:
                print(i, '/', len(js), file=sys.stderr)
    lines = []
    for p in sorted(cnt):
        d = os.path.join(a.out, p); n = s = 0
        for dp, _, fs in os.walk(d):
            for f in fs:
                n += 1; s += os.path.getsize(os.path.join(dp, f))
        lines.append('%s  %d개  %.0f MB' % (p, n, s / 1048576))
    lines.append('새로 바꿈 %d · 실패 %d' % (done, fail))
    open(os.path.join(a.out, '_count.txt'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    print('\n'.join(lines), file=sys.stderr)


if __name__ == '__main__':
    main()

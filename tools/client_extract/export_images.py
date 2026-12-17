"""번들(.ab) 안의 그림을 전부 PNG 로 뽑기 — CN 먼저, 같은 자리는 KR 로 덮어쓰기 (2026-12-17)

에셋 스튜디오 대신 (Raw 로 뽑혀 .dat 가 되는 문제 · 같은 이름 덮어쓰기 문제 없음)
- 번들 앞머리(0 바이트 8개)는 알아서 처리 → 「앞머리 고친 사본」 필요 없음
- 저장 자리 = 번들 경로 그대로:  <out>\\res\\character\\sueyoi\\lpic_sueyoi\\lpic_sueyoi.png
  (CN 과 KR 은 번들 경로가 같음 → --roots 에서 뒤에 쓴 폴더(KR)가 같은 자리를 덮어씀 = 중국 심의 그림을 KR 로 교체)
- KR 의 「_ko_kr」 번들(예 lpic_florence_april_ko_kr.ab)은 이름에서 _ko_kr 을 빼고 CN 같은 자리에 덮어씀
- 그림 종류: Sprite(아틀라스에서 잘린 아이콘) · Texture2D(원본 판)
- 결과 목록: <out>\\_export_log.csv (번들 · 그림 이름 · 어느 폴더에서 왔는지 · 크기)

사용 (PC):
  pip install UnityPy pillow
  python export_images.py --out "D:\\pnc-ref\\05_images" ^
     --roots "D:\\pnc-ref\\00_raw\\cn\\data\\files\\bundles;D:\\pnc-ref\\00_raw\\kr\\files\\files\\bundles;D:\\pnc-ref\\00_raw\\kr\\files\\bundles" ^
     --include "res\\character;res\\images;res\\spriteatlas;res\\fairy;res\\uiprefabs"
  · --include 를 빼면 전부 (fx · 모델 텍스처까지라 아주 큼)
  · 중간에 끊겼으면 같은 명령에 --resume 을 붙이면 이미 뽑은 번들은 건너뜀 (첫 폴더(CN)만)
"""
import argparse, os, sys, glob, csv, re
import UnityPy


def load(path):
    raw = open(path, 'rb').read()
    if raw[:8] == b'\0' * 8 and raw[8:15] == b'UnityFS':
        raw = raw[8:]
    return UnityPy.load(raw)


def safe(n):
    return ''.join('_' if c in '<>:"/\\|?*' else c for c in str(n)).strip() or '_'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--roots', required=True, help='번들 폴더들, ; 로 구분 (뒤쪽이 앞쪽을 덮어씀)')
    ap.add_argument('--out', required=True)
    ap.add_argument('--include', default='', help='이 경로로 시작하는 번들만 (; 로 구분, 예 res\\character)')
    ap.add_argument('--resume', action='store_true')
    a = ap.parse_args()
    roots = [r for r in a.roots.split(';') if r]
    inc = [x.replace('\\', '/').strip('/').lower() for x in a.include.split(';') if x]
    os.makedirs(a.out, exist_ok=True)
    log = open(os.path.join(a.out, '_export_log.csv'), 'a', encoding='utf-8-sig', newline='')
    lw = csv.writer(log)
    for ri, root in enumerate(roots):
        files = glob.glob(os.path.join(root, '**', '*.ab'), recursive=True)
        files = [f for f in files if not inc or any(os.path.relpath(f, root).replace('\\', '/').lower().startswith(p) for p in inc)]
        tag = ['CN', 'KR', 'KR2', 'R4'][min(ri, 3)]
        print(tag, root, '번들', len(files), file=sys.stderr)
        n = 0
        for i, f in enumerate(sorted(files), 1):
            rel = os.path.relpath(f, root)[:-3]          # 확장자 .ab 뺀 번들 경로
            rel = re.sub(r'_ko_kr$', '', rel, flags=re.I)   # KR 의 한국판 번들(lpic_x_ko_kr.ab)은 CN 의 같은 번들(lpic_x.ab) 자리로 → 덮어씀
            dest_dir = os.path.join(a.out, rel)
            if a.resume and ri == 0 and os.path.isdir(dest_dir):
                continue
            try:
                env = load(f)
            except Exception as e:
                print('  못 엶', rel, str(e)[:60], file=sys.stderr); continue
            seen = {}
            for o in env.objects:
                if o.type.name not in ('Sprite', 'Texture2D'):
                    continue
                try:
                    d = o.read(); im = d.image
                except Exception:
                    continue
                if im is None or im.width == 0:
                    continue
                name = safe(d.m_Name)
                k = (o.type.name, name)
                seen[k] = seen.get(k, 0) + 1
                fn = name + ('' if seen[k] == 1 else '_%d' % seen[k]) + ('' if o.type.name == 'Sprite' else '.tex') + '.png'
                # Sprite = 이름.png · Texture2D = 이름.tex.png (아틀라스 판과 아이콘이 같은 이름이어도 안 겹치게)
                os.makedirs(dest_dir, exist_ok=True)
                im.save(os.path.join(dest_dir, fn))
                lw.writerow([rel.replace('\\', '/'), fn, tag, im.width, im.height]); n += 1
            if i % 200 == 0:
                print('  ', tag, i, '/', len(files), '· 그림', n, file=sys.stderr); log.flush()
        print(tag, '끝 · 그림', n, file=sys.stderr)
    log.close()


if __name__ == '__main__':
    main()

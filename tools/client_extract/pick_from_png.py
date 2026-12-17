"""뽑아 둔 PNG 폴더(export_images.py 결과)에서 사이트가 쓰는 그림만 골라 담기 (2026-12-17)

번들을 다시 열지 않고, 이미 뽑은 D:\\pnc-ref\\05_images 의 PNG 에서 고름 (KR 이 CN 을 이미 덮어쓴 상태)
  기준 목록: tools/cdn_manifest.json (pnc-item · 42lab-illust)
  결과:      <out>/<저장소>/<폴더>/<이름>.webp  (42lab-illust full/*.png 는 원본 그대로, web/*.webp 는 1600 으로 줄임)
  같은 이름이 여러 폴더에 있으면 → sort_images.py 의 RULES 로 고르고, 그래도 여럿이면 가장 큰 것 · collisions.csv 에 후보 전부
  못 찾은 것 → missing.txt  (손으로 만든 그림: 스킬 판 _frame* · 계급 아이콘 icon_bj/hj/qingtong/zs · 무장각인 fx 등
                             → get_missing.ps1 로 지금 사이트에서 그대로 내려받아 같은 폴더에 넣기)
사용 (PC):
  pip install pillow
  python pick_from_png.py --png "D:\\pnc-ref\\05_images" --manifest cdn_manifest.json --out "D:\\pnc-ref\\06_site"
  (--only pnc-item 또는 --only 42lab-illust 로 하나만)
"""
import argparse, json, os, re, sys, csv
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    from sort_images import RULES
except Exception:
    RULES = {}

WEB_SIZE = 1600


def index_png(root):
    idx = {}
    for dp, _, fs in os.walk(root):
        for f in fs:
            if not f.lower().endswith('.png'):
                continue
            stem = re.sub(r'\.(tex\.)?png$', '', f, flags=re.I)
            p = os.path.join(dp, f)
            rel = os.path.relpath(p, root).replace('\\', '/')
            idx.setdefault(stem.lower(), []).append({'path': p, 'rel': rel, 'tex': f.lower().endswith('.tex.png')})
    return idx


def size(c):
    if 'wh' not in c:
        try:
            with Image.open(c['path']) as im:
                c['wh'] = im.size
        except Exception:
            c['wh'] = (0, 0)
    return c['wh'][0] * c['wh'][1]


def pick(cands, folder):
    if len(cands) == 1:
        return cands[0], False
    for wd in RULES.get(folder, []):
        hit = [c for c in cands if wd in c['rel'].lower()]
        if hit:
            cands = hit
            break
    spr = [c for c in cands if not c['tex']]          # 잘린 Sprite 우선 (.tex.png 는 아틀라스 통째일 수 있음)
    cands = spr or cands
    return max(cands, key=size), len(cands) > 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--png', required=True)
    ap.add_argument('--manifest', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    print('PNG 훑는 중…', file=sys.stderr)
    idx = index_png(a.png)
    print('그림 이름', len(idx), file=sys.stderr)
    man = json.load(open(a.manifest, encoding='utf-8'))
    for proj in ('pnc-item', '42lab-illust'):
        if a.only and proj != a.only:
            continue
        outdir = os.path.join(a.out, proj)
        miss, coll, ok = [], [], 0
        for i, p in enumerate(man['files'][proj], 1):
            folder, name = (p.rsplit('/', 1) if '/' in p else ('', p))
            stem = name.rsplit('.', 1)[0]
            cands = idx.get(stem.lower(), [])
            if not cands:
                miss.append(p); continue
            c, amb = pick(cands, folder.split('/')[0])
            if amb:
                coll.append([p, c['rel']] + ['%s (%dx%d)' % (x['rel'], *x.get('wh', (0, 0))) for x in cands])
            dest = os.path.join(outdir, *p.split('/'))
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            try:
                im = Image.open(c['path'])
                if dest.lower().endswith('.png'):
                    im.save(dest, 'PNG')
                else:
                    if proj == '42lab-illust' and folder == 'web' and max(im.size) > WEB_SIZE:
                        im = im.resize((WEB_SIZE, round(im.height * WEB_SIZE / im.width)) if im.width >= im.height
                                       else (round(im.width * WEB_SIZE / im.height), WEB_SIZE), Image.LANCZOS)
                    im.save(dest, 'WEBP', quality=90, method=6)
                ok += 1
            except Exception as e:
                miss.append(p + '  # ' + str(e)[:80])
            if i % 300 == 0:
                print(proj, i, '/', len(man['files'][proj]), file=sys.stderr)
        os.makedirs(outdir, exist_ok=True)
        open(os.path.join(outdir, 'missing.txt'), 'w', encoding='utf-8').write('\n'.join(miss))
        with open(os.path.join(outdir, 'collisions.csv'), 'w', encoding='utf-8-sig', newline='') as w:
            cw = csv.writer(w); cw.writerow(['사이트 파일', '고른 그림', '후보들 →']); cw.writerows(coll)
        print(proj, '저장', ok, '· 못 찾음', len(miss), '· 같은 이름 여럿', len(coll), file=sys.stderr)


if __name__ == '__main__':
    main()

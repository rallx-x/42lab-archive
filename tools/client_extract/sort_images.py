"""번들(.ab)에서 사이트가 쓰는 그림만 「사이트 이름 · 폴더 그대로」 뽑기 (2026-12-17)

에셋 스튜디오로 뽑으면 파일이 한 폴더에 쏟아지고 같은 이름이 덮어써짐 → 이 스크립트는
  1) 번들 폴더를 훑어서 그림(Sprite · Texture2D) 이름 → [번들 경로, 크기] 목록(색인)을 만들고
  2) 기준 목록 tools/cdn_manifest.json 의 파일마다 맞는 그림을 골라
  3) <Out>/<저장소>/<폴더>/<이름>.webp 로 저장 (예: out/pnc-item/skill/abigail_skill.webp)
같은 이름이 여러 번들에 있으면 → 폴더별 번들 경로 규칙(RULES)으로 고르고, 그래도 여럿이면 가장 큰 그림을 쓰고
  collisions.csv 에 후보를 전부 적음 (눈으로 확인할 것). 못 찾은 것은 missing.txt.

번들 폴더 여러 개 (앞쪽 우선): --bundles "KR폴더;CN폴더" → 같은 그림이 둘 다 있으면 KR 것을 씀
  (중국판은 심의로 바뀐 그림이 있음 · KR 에 없는 그림만 CN 에서)
사용 (PC, 파이썬 + UnityPy):
  pip install UnityPy pillow
  python sort_images.py --bundles "D:\\pnc-ref\\00_raw\\kr\\files\\<번들 폴더>;D:\\pnc-ref\\00_raw\\cn\\data\\files\\bundles" --manifest cdn_manifest.json --out "D:\\pnc-ref\\04_assets\\cdn_new" --only pnc-item
  (처음 한 번 색인을 만들면 index.json 으로 저장 → 다음부터 --index index.json 으로 빨라짐)
주의: 손봐야 하는 그림(스킬 아이콘 여백 · 알고리즘 아이콘 크기 · 무장각인 판 조각 · 일러스트 1600 축소)은 여기서 하지 않음 → 뽑은 뒤 따로
"""
import argparse, json, os, sys, glob, csv
import UnityPy

# 사이트 폴더 → 번들 경로에 들어 있으면 우선하는 낱말 (앞쪽일수록 우선). 맞는 게 없으면 모든 후보 중 가장 큰 것
RULES = {
    'skill': ['skillicon', 'skill'],
    'arma': ['specweapon', 'armainscripta'],
    'buff': ['buff', 'exploration'],
    'xy': ['exploration', 'buff'],
    'grid': ['exploration', 'grid'],
    'fx': ['buff', 'exploration'],
    'fn': ['exploration', 'chip'],
    'commander': ['commander'],
    'fairy': ['fairy'],
    'npic': ['character_npic'],                                 # 인형 카드 세로 그림 256×512 (_rectify = 중국 심의판, 안 씀)
    'oasis': ['oasis'],
    '': ['itemicon', 'commonicon', 'item', 'common', 'icon'],   # pnc-item 맨 위 (아이템 · 가구 · 알고리즘 등)
    'full': ['character'], 'web': ['character'],                # 42lab-illust (lpic_*)
}


def load(path):
    raw = open(path, 'rb').read()
    if raw[:8] == b'\0' * 8 and raw[8:15] == b'UnityFS':   # 뉴럴 클라우드 번들 앞머리 0 x8
        raw = raw[8:]
    return UnityPy.load(raw)


def build_index(roots):
    idx = {}
    files = [(r, ri, f) for ri, r in enumerate(roots) for f in glob.glob(os.path.join(r, '**', '*.ab'), recursive=True)]
    for i, (root, ri, f) in enumerate(files, 1):
        try:
            env = load(f)
        except Exception:
            continue
        rel = os.path.relpath(f, root).replace('\\', '/')
        for o in env.objects:
            if o.type.name not in ('Sprite', 'Texture2D'):
                continue
            try:
                d = o.read()
                name = d.m_Name
                if o.type.name == 'Sprite':
                    r = d.m_Rect; w, h = int(r.width), int(r.height)
                else:
                    w, h = d.m_Width, d.m_Height
            except Exception:
                continue
            idx.setdefault(name, []).append({'root': ri, 'bundle': rel, 'type': o.type.name, 'path_id': o.path_id, 'w': w, 'h': h})
        if i % 200 == 0:
            print('색인', i, '/', len(files), file=sys.stderr)
    return idx


def pick(cands, folder):
    top = min(c.get('root', 0) for c in cands)          # 앞쪽 번들 폴더(KR) 우선
    cands = [c for c in cands if c.get('root', 0) == top]
    if len(cands) == 1:
        return cands[0], False
    words = RULES.get(folder, [])
    for wd in words:
        hit = [c for c in cands if wd in c['bundle'].lower()]
        if hit:
            cands = hit
            break
    sprites = [c for c in cands if c['type'] == 'Sprite']   # 아틀라스에서 잘린 Sprite 를 우선 (Texture2D 는 아틀라스 통째일 수 있음)
    cands = sprites or cands
    best = max(cands, key=lambda c: c['w'] * c['h'])
    return best, len(cands) > 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--bundles', required=True)
    ap.add_argument('--manifest', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--only', default='')
    ap.add_argument('--index', default='')
    a = ap.parse_args()
    roots = [r for r in a.bundles.split(';') if r]
    if a.index and os.path.exists(a.index):
        idx = json.load(open(a.index, encoding='utf-8'))
    else:
        idx = build_index(roots)
        json.dump(idx, open(a.index or os.path.join(a.out, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    man = json.load(open(a.manifest, encoding='utf-8'))
    cache = {}
    for proj, files in man['files'].items():
        if a.only and proj != a.only:
            continue
        if not files or files == ['bgm.json'] or proj in ('42lab-voice', '42lab-bgm'):
            continue
        outdir = os.path.join(a.out, proj)
        os.makedirs(outdir, exist_ok=True)
        miss, coll, ok = [], [], 0
        for p in files:
            folder, name = (p.rsplit('/', 1) if '/' in p else ('', p))
            stem = name.rsplit('.', 1)[0]
            cands = idx.get(stem, [])
            if not cands:
                miss.append(p); continue
            c, amb = pick(cands, folder.split('/')[0])
            if amb:
                coll.append([p, ['KR', 'CN', '3'][c.get('root', 0)] + ':' + c['bundle']] + [['KR', 'CN', '3'][x.get('root', 0)] + ':' + x['bundle'] + ' (%dx%d)' % (x['w'], x['h']) for x in cands])
            dest = os.path.join(outdir, *p.split('/'))
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            try:
                env = cache.get(c['bundle']) or load(os.path.join(roots[c.get('root', 0)], c['bundle']))
                cache = {c['bundle']: env}
                obj = next(o for o in env.objects if o.path_id == c['path_id'])
                im = obj.read().image
                fmt = 'PNG' if dest.lower().endswith('.png') else 'WEBP'
                im.save(dest, fmt, **({'quality': 90, 'method': 6} if fmt == 'WEBP' else {}))
                ok += 1
            except Exception as e:
                miss.append(p + '  # ' + str(e)[:80])
        open(os.path.join(outdir, 'missing.txt'), 'w', encoding='utf-8').write('\n'.join(miss))
        with open(os.path.join(outdir, 'collisions.csv'), 'w', encoding='utf-8-sig', newline='') as w:
            cw = csv.writer(w); cw.writerow(['사이트 파일', '고른 번들', '후보들 →']); cw.writerows(coll)
        print(proj, '저장', ok, '· 못 찾음', len(miss), '· 같은 이름 여럿', len(coll), file=sys.stderr)


if __name__ == '__main__':
    main()

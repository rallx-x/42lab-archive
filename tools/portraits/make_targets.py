#!/usr/bin/env python3
"""42LAB 용: 지금 프사 파일마다 어느 스탠딩 그림에서 자를지 목록 만들기 (같은 파일 이름으로 갈아끼우기)

사용:
  python make_targets.py --image-map <42LAB>/data/image_map.json --src <스탠딩 그림 폴더>
                         [--episodes <42LAB>/data/ko/episodes] [--out targets.json] [--usage usage.json]

- image_map 의 {키: assets/portraits/<프사>.webp} 에서, 같은 프사를 가리키는 키 중 스탠딩 그림 이름(…_avg)을 고름
  (스탠딩 폴더에 실제로 있는 것 우선, 여럿이면 회차에서 가장 많이 말한 것)
- 결과 targets.json {프사 이름: 스탠딩 그림 이름} → faces.py --targets
- usage.json [{pic, name, units}] → review 페이지의 목록 (대사가 많은 프사부터)
- 스탠딩을 못 찾은 프사는 화면에 출력 (카드로 만들거나 손으로 정함)
"""
import argparse, collections, glob, json, os

ap = argparse.ArgumentParser()
ap.add_argument('--image-map', required=True)
ap.add_argument('--src', required=True)
ap.add_argument('--episodes')
ap.add_argument('--out', default='targets.json')
ap.add_argument('--usage', default='usage.json')
a = ap.parse_args()

im = json.load(open(a.image_map, encoding='utf-8'))
im = im.get('portraits', im)
have = {os.path.splitext(f)[0] for f in os.listdir(a.src) if f.lower().endswith(('.png', '.webp'))}

# 회차에서 스탠딩 그림(path)마다 대사 수 · 화자 이름
lines = collections.Counter()
names = collections.defaultdict(collections.Counter)
if a.episodes:
    for f in glob.glob(os.path.join(a.episodes, '*.json')):
        d = json.load(open(f, encoding='utf-8'))
        img_of = {}
        def walk(ns):
            for n in ns:
                for c in (n.get('stage') or {}).get('characters', []):
                    img_of[(n.get('ref'), c.get('imgId'))] = c.get('path')
                for o in n.get('options', []):
                    walk(o.get('path', []))
        walk(d.get('timeline', []))
        for ref, b in d.get('blocks', {}).items():
            sp = b.get('speaker') or {}
            for fc in sp.get('faces') or []:
                p = img_of.get((ref, fc.get('imgId')))
                if p:
                    n = len(b.get('units', [])) or 1
                    lines[p] += n
                    names[p][sp.get('name') or sp.get('rawName') or ''] += n

by_portrait = collections.defaultdict(list)
for key, path in im.items():
    stem = os.path.splitext(os.path.basename(str(path)))[0]
    by_portrait[stem].append(key)

targets, usage, lost = {}, [], []
for stem, keys in sorted(by_portrait.items()):
    cands = [k for k in keys if k in have] or [k for k in keys if k.endswith('_avg') and k in have]
    if not cands and stem in have:
        cands = [stem]
    if not cands:
        lost.append((stem, keys[:4]))
        continue
    # 42LAB: 기본 모습 우선 — <프사>_avg > <프사>(기본 스킨 그림) > 나머지 중 대사 많은 것
    #        (예: sol_avg 가 없으면 다른 스킨 sol_b2_avg 대신 기본 그림 sol)
    if stem + '_avg' in have:
        best = stem + '_avg'
    elif stem in have:
        best = stem
    else:
        best = max(cands, key=lambda k: lines.get(k, 0))
    targets[stem] = best
    total = sum(lines.get(k, 0) for k in keys)
    nm = names[best].most_common(1)[0][0] if names[best] else next((k for k in keys if not k.endswith('_avg')), stem)
    usage.append({'pic': stem, 'src': best, 'name': nm, 'units': total})
usage.sort(key=lambda x: -x['units'])
json.dump(targets, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
json.dump(usage, open(a.usage, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('프사', len(by_portrait), '· 스탠딩 찾음', len(targets), '· 못 찾음', len(lost))
for s, k in lost[:30]:
    print('  못 찾음:', s, '←', k)

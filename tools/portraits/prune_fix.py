#!/usr/bin/env python3
"""고친 값(face_fix.json) 중 원본 그림이 바뀐 프사는 지우기 (2026-12-17)
  python prune_fix.py --fix face_fix.json --faces faces.json --targets targets.json
- faces.json 에 적힌 예전 원본 ≠ targets.json 의 새 원본 → 그 프사의 고친 값은 다른 그림 기준이라 버림 (다시 고쳐야 함)
"""
import argparse, json, os
ap = argparse.ArgumentParser()
ap.add_argument('--fix', required=True)
ap.add_argument('--faces', required=True)
ap.add_argument('--targets', required=True)
a = ap.parse_args()
if not (os.path.exists(a.fix) and os.path.exists(a.faces)):
    raise SystemExit(0)
fix = json.loads(open(a.fix, encoding='utf-8-sig').read().strip() or '{}')
old = json.load(open(a.faces, encoding='utf-8'))
new = json.load(open(a.targets, encoding='utf-8'))
gone = [k for k in list(fix) if k in old and len(old[k]) > 4 and k in new and old[k][4] != new[k]]
for k in gone:
    del fix[k]
json.dump(fix, open(a.fix, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('원본이 바뀌어 다시 고칠 프사', len(gone), ':', ' '.join(gone))

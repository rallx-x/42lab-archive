#!/usr/bin/env python3
"""스탠딩 그림에서 얼굴을 찾아 정사각형 프사로 자르기 (16LAB 에서 쓴 방식, 경로를 값으로 받게 만든 판)

사용:
  python faces.py --src <스탠딩 그림 폴더> --out <프사 폴더> [--targets targets.json] [--fix face_fix.json]
                  [--size 128] [--log faces.json] [이름 …]

  --src      스탠딩 그림 폴더 (png · webp, 투명 배경). 그림 이름 = 파일 이름(확장자 뺀 것)
  --out      프사를 저장할 폴더. 기존 파일은 덮어씀
  --targets  {프사 이름: 스탠딩 그림 이름} — 42LAB 처럼 프사 파일 이름(sol)과 스탠딩 이름(sol_avg)이 다를 때.
             make_targets.py 로 만듦. 없으면 스탠딩 그림마다 같은 이름으로 저장
  --fix      {프사 이름: [가운데x, 가운데y, 한 변]} 손으로 고친 값 (review 페이지에서 복사). 있으면 그 값 우선
  --log      자른 값 기록 {프사 이름: [x, y, 한 변, 방식]} (review 페이지가 읽음). 기본 faces.json
  이름 …     이 프사들만 다시 자름 (나머지 기록은 유지)

방식:
  1) 얼굴 인식 — lbpcascade_animeface (이 폴더의 xml). 그림 아래쪽 절반은 무시, 크고 위에 있는 얼굴 하나
     자르기 = 얼굴 폭 × 1.75, 세로 가운데 = 얼굴 위에서 58% (머리카락까지)
  2) 못 찾으면 어림 — 불투명한 부분 맨 위 9% 띠의 가로 중앙 = 머리, 한 변 = 그림 높이 × 16%
  3) --fix 값이 있으면 그것
필요: pip install pillow numpy "opencv-python-headless<5"   (OpenCV 5 에는 CascadeClassifier 가 없음)
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image
try:
    import cv2
except ImportError:
    sys.exit('pip install "opencv-python-headless<5" 먼저 실행하세요')

ap = argparse.ArgumentParser()
ap.add_argument('--src', required=True)
ap.add_argument('--out', required=True)
ap.add_argument('--targets')
ap.add_argument('--fix')
ap.add_argument('--log', default='faces.json')
ap.add_argument('--size', type=int, default=128)
ap.add_argument('--cascade', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lbpcascade_animeface.xml'))
ap.add_argument('only', nargs='*')
a = ap.parse_args()

det = cv2.CascadeClassifier(a.cascade)
if det.empty():
    sys.exit('lbpcascade_animeface.xml 을 읽지 못했어요: ' + a.cascade)
os.makedirs(a.out, exist_ok=True)

def load_json(p, default):
    return json.loads(open(p, encoding='utf-8-sig').read().strip() or 'null') or default if p and os.path.exists(p) else default

srcs = {os.path.splitext(f)[0]: os.path.join(a.src, f) for f in os.listdir(a.src) if f.lower().endswith(('.png', '.webp'))}
targets = load_json(a.targets, None) or {n: n for n in srcs}
FIX = load_json(a.fix, {})
LOG = load_json(a.log, {}) if a.only else {}

def figure_box(alpha):
    ys, xs = np.where(alpha > 40)
    return (xs.min(), ys.min(), xs.max(), ys.max()) if len(ys) else None

def detect(img):
    rgba = np.array(img.convert('RGBA'))
    alpha = rgba[:, :, 3]
    box = figure_box(alpha)
    if box is None:
        return None
    x0, y0, x1, y1 = box
    fh = y1 - y0
    bg = np.full(rgba.shape[:2] + (3,), 160, np.uint8)          # 회색 바탕에 얹어서 찾기
    al = alpha[:, :, None] / 255.0
    rgb = (rgba[:, :, :3] * al + bg * (1 - al)).astype(np.uint8)
    gray = cv2.equalizeHist(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY))
    ms = int(max(24, fh * 0.05))
    best = None
    for (x, y, w, h) in det.detectMultiScale(gray, scaleFactor=1.05, minNeighbors=4, minSize=(ms, ms)):
        cy = y + h / 2
        if cy > y0 + fh * 0.5:                                     # 아래쪽 절반은 무시
            continue
        score = w * h * (1.5 - (cy - y0) / fh)                     # 크고 위에 있을수록
        if best is None or score > best[0]:
            best = (score, x, y, w, h)
    if best:
        _, x, y, w, h = best
        return int(x + w / 2), int(y + h * 0.58), int(w * 1.75), 'detect'
    band = alpha[y0:y0 + max(8, int(fh * 0.09)), :] > 40           # 어림: 맨 위 띠 = 머리
    cx = int(np.median(np.where(band)[1])) if band.any() else (x0 + x1) // 2
    side = int(max(fh * 0.16, 90))
    return cx, y0 + int(side * 0.55), side, 'guess'

stat = {'detect': 0, 'guess': 0, 'fix': 0, 'missing': 0}
for out_name, src_name in sorted(targets.items()):
    if a.only and out_name not in a.only:
        continue
    p = srcs.get(src_name)
    if not p:
        stat['missing'] += 1
        print('스탠딩 그림 없음:', out_name, '←', src_name)
        continue
    img = Image.open(p)
    if out_name in FIX:
        cx, cy, side = FIX[out_name][:3]
        how = 'fix'
    else:
        r = detect(img)
        if r is None:
            stat['missing'] += 1
            continue
        cx, cy, side, how = r
    stat[how] += 1
    LOG[out_name] = [int(cx), int(cy), int(side), how, src_name]
    half = side / 2
    crop = img.convert('RGBA').crop((int(cx - half), int(cy - half), int(cx + half), int(cy + half)))
    crop.resize((a.size, a.size), Image.LANCZOS).save(os.path.join(a.out, out_name + '.webp'), 'WEBP', quality=86)
json.dump(LOG, open(a.log, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('완료', stat, '→', a.out)

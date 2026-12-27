"""소리 파일 목록 (2026-12-27) — 게임 폴더 전체에서 소리 파일만 폴더별로 적음. 원본은 읽기만 함
- 춤 영상(music_live 등) 음악 찾기용: live · idol · music · stage · concert · song · 24idol 이름은 ★ 표시
사용: python sound_list.py
결과: D:\\pnc-ref\\pv\\sound_all.txt (화면에는 ★ 표시된 것과 폴더 요약만)
"""
import argparse,os,collections
ap=argparse.ArgumentParser()
ap.add_argument('--kr',default=r'D:\pnc-ref\00_raw\kr')
ap.add_argument('--cn',default=r'D:\pnc-ref\00_raw\cn')
ap.add_argument('--out',default=r'D:\pnc-ref\pv\sound_all.txt')
a=ap.parse_args()
EXT=('.acb','.awb','.wem','.bnk','.ogg','.wav','.mp3','.hca','.adx','.m4a','.flac','.aac')
STAR=('live','idol','music','stage','concert','song','dance','sing','vocal','24idol','carnival','anniversary')
lines=[];stars=[];summ=collections.Counter()
for tag,root in (('kr',a.kr),('cn',a.cn)):
    if not os.path.isdir(root):lines.append(f'[{tag}] 폴더 없음: {root}');continue
    for dp,dn,fn in os.walk(root):
        dn.sort()
        for f in sorted(fn):
            if not f.lower().endswith(EXT):continue
            p=os.path.join(dp,f);rel=os.path.relpath(p,root);mb=os.path.getsize(p)/1048576
            summ[(tag,os.path.dirname(rel))]+=1
            l=f'[{tag}] {rel}\t{mb:.2f}MB';lines.append(l)
            if any(k in f.lower() for k in STAR):stars.append(l)
os.makedirs(os.path.dirname(a.out),exist_ok=True)
open(a.out,'w',encoding='utf-8').write('\n'.join(lines))
print('== 폴더별 개수 ==')
for (t,d),n in sorted(summ.items()):print(f'[{t}] {d}  {n}개')
print(f'\n== ★ 음악 후보 {len(stars)}개 ==');[print(' ',s) for s in stars[:150]]
print(f'\n전체 {len(lines)}개 → {a.out}')

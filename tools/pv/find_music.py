"""PV 음악 찾기 (2026-12-27) — 이름에 PV 가 없는 음악을 길이로 찾음. 소리를 풀지 않고 길이만 읽어서 빠름
- audios 폴더의 .awb 전부(목소리 Voice 폴더 제외)를 vgmstream 으로 길이 · 곡 이름만 읽음
- 찾는 영상 길이(초)와 ±4초 안인 곡을 후보로 보여 줌. 전체 곡 길이 표는 music_len.txt
사용: python find_music.py
"""
import argparse,glob,os,re,subprocess,sys
ap=argparse.ArgumentParser()
ap.add_argument('--src',default=r'D:\pnc-ref\00_raw\kr\files\files\media\audios')
ap.add_argument('--cli',default=r'D:\pnc-ref\pv\vgmstream\vgmstream-cli.exe')
ap.add_argument('--out',default=r'D:\pnc-ref\pv\music_len.txt')
ap.add_argument('--tol',type=float,default=4)
a=ap.parse_args()
WANT={'cpt00_pv':108.5,'cpt00_nc_op':91.5,'cpt06_op':110.0,'23steinsgate_pv':148.0,'22ca_op':135.0,'carnival23_op':120.0}
def meta(p,s=None):
    cmd=[a.cli,'-m']+(['-s',str(s)] if s else [])+[p]
    t=subprocess.run(cmd,capture_output=True,text=True,errors='ignore').stdout
    m=re.search(r'play duration: \d+ samples \((\d+):([\d.]+) seconds\)',t);d=int(m[1])*60+float(m[2]) if m else 0
    n=re.search(r'stream name: (.*)',t);c=re.search(r'stream count: (\d+)',t)
    return d,(n[1].strip() if n else ''),(int(c[1]) if c else 1)
rows=[]
files=sorted(glob.glob(os.path.join(a.src,'*.awb')))
print(f'곡 파일 {len(files)}개 읽는 중 …',flush=True)
for i,f in enumerate(files):
    d,n,c=meta(f);base=os.path.splitext(os.path.basename(f))[0]
    rows.append((base,n,d))
    for s in range(2,min(c,40)+1):
        d2,n2,_=meta(f,s);rows.append((base+f'#{s}',n2,d2))
rows=[r for r in rows if r[2]>0]
open(a.out,'w',encoding='utf-8').write('\n'.join(f'{d:7.1f}초  {b}  {n}' for b,n,d in sorted(rows,key=lambda r:-r[2])))
for v,vd in WANT.items():
    c=sorted([r for r in rows if abs(r[2]-vd)<=a.tol],key=lambda r:abs(r[2]-vd))
    print(f'\n[{v}  {vd}초] 후보 {len(c)}개');[print(f'   {d:.1f}초  {b}  ({n})') for b,n,d in c[:12]]
print(f'\n전체 {len(rows)}곡 길이 표 → {a.out}')

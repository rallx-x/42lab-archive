"""PV 영상 찾기 (2026-12-27) — 게임 폴더의 영상(.usm)을 폴더별로 목록만 뽑음. 원본은 읽기만 함
- 궁극기(UltSkill) 폴더는 뺌 (이미 뽑음)
- 각 영상의 길이 · 크기 · 소리 들어 있는지 · 화면 크기를 적음 → 결과를 채팅에 붙여 주면 어떤 게 PV 인지 같이 고름
준비: python -m pip install wannacri   (궁극기 때 이미 깔았으면 그대로)
사용: python survey.py            (기본 경로: D:\\pnc-ref\\00_raw\\kr · cn)
     python survey.py --kr "다른경로" --cn "다른경로"
결과: D:\\pnc-ref\\pv\\survey.txt (화면에도 같이 나옴)
"""
import argparse,os,sys
KEY=0x00BF323EBFE0BA
ap=argparse.ArgumentParser()
ap.add_argument('--kr',default=r'D:\pnc-ref\00_raw\kr\files\files\media\videos')
ap.add_argument('--cn',default=r'D:\pnc-ref\00_raw\cn\data\files\media\videos')
ap.add_argument('--out',default=r'D:\pnc-ref\pv\survey.txt')
a=ap.parse_args()
try:
    from wannacri.usm import Usm
except Exception:
    Usm=None;print('wannacri 없음 → 길이 · 소리 정보 없이 이름 · 크기만 적어요 (python -m pip install wannacri)')
def info(p):
    if not Usm:return ''
    for enc in ('gbk','latin-1'):
        try:u=Usm.open(p,key=KEY,encoding=enc);break
        except UnicodeDecodeError:continue
        except Exception as e:return 'ERR '+type(e).__name__
    else:return 'ERR enc'
    return f"영상 {len(u.videos or [])} · 소리 {len(u.audios or [])}"
lines=[]
for tag,root in (('kr',a.kr),('cn',a.cn)):
    if not os.path.isdir(root):lines.append(f'[{tag}] 폴더 없음: {root}');continue
    for dp,dn,fn in os.walk(root):
        dn.sort()
        if os.path.basename(dp).lower()=='ultskill':dn[:]=[];continue
        vids=sorted(f for f in fn if f.lower().endswith(('.usm','.mp4','.webm')))
        if not vids:continue
        rel=os.path.relpath(dp,root);lines.append(f'\n[{tag}] {rel}  ({len(vids)}개)')
        for f in vids:
            p=os.path.join(dp,f);mb=os.path.getsize(p)/1048576
            lines.append(f'  {f}\t{mb:.1f}MB\t{info(p) if f.lower().endswith(".usm") else ""}')
os.makedirs(os.path.dirname(a.out),exist_ok=True)
open(a.out,'w',encoding='utf-8').write('\n'.join(lines))
print('\n'.join(lines));print(f'\n저장: {a.out}')

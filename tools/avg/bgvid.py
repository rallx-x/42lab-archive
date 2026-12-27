"""연출 보기 영상 배경 .usm → .webm (2026-12-27) — 원본은 읽기만 함
- 대상: 스토리에서 쓰는 영상 4개 (avg/cpt00_broken 유리 깨짐 · avg/sum23_blackhole_loop 블랙홀 · avg/cpt00_field 들판 · avg/lightning 번개)
- 게임 media 폴더 전체(한섭 → 중섭)에서 이름으로 찾음. 키 · 방식은 궁극기 · PV 와 같음
- 결과를 PV 올린 폴더(D:\\pnc-ref\\pv\\final) 안 avg 폴더에 넣음 → 그 폴더 통째로 42lab-pv 에 다시 올리면 됨
- 투명 배경(알파) 채널이 따로 있는지도 적어 줌 (있으면 다음 단계에서 같이 합쳐야 함)
준비: python -m pip install wannacri imageio-ffmpeg
사용: python bgvid.py
"""
import argparse,os,shutil,subprocess,sys,tempfile
KEY=0x00BF323EBFE0BA
NAMES=['cpt00_broken','sum23_blackhole_loop','cpt00_field','lightning']
ap=argparse.ArgumentParser()
ap.add_argument('--roots',nargs='*',default=[r'D:\pnc-ref\00_raw\kr',r'D:\pnc-ref\00_raw\cn'])
ap.add_argument('--out',default=r'D:\pnc-ref\pv\final\avg')
a=ap.parse_args()
try:
    import imageio_ffmpeg;FF=imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    FF=shutil.which('ffmpeg') or sys.exit('ffmpeg 없음: python -m pip install imageio-ffmpeg')
from wannacri.usm import Usm,OpMode
os.makedirs(a.out,exist_ok=True)
found={}
for root in a.roots:
    for dp,dn,fn in os.walk(root):
        for f in fn:
            b,ext=os.path.splitext(f)
            if ext.lower()=='.usm' and b.lower() in NAMES and b.lower() not in found:found[b.lower()]=os.path.join(dp,f)
for n in NAMES:
    p=found.get(n)
    if not p:print('없음',n);continue
    head=open(p,'rb').read(4_000_000)
    alpha='@ALP' in head.decode('latin-1')
    dst=os.path.join(a.out,n+'.webm')
    try:
        with tempfile.TemporaryDirectory() as tmp:
            ivf=os.path.join(tmp,'v.ivf');u=None
            for enc in ('gbk','latin-1'):
                try:u=Usm.open(p,key=KEY,encoding=enc);break
                except UnicodeDecodeError:continue
            with open(ivf,'wb') as fo:
                for pk in u.videos[0].stream(OpMode.DECRYPT,u.video_key):fo.write(pk if type(pk) is not tuple else pk[0])
            r=subprocess.run([FF,'-v','error','-y','-i',ivf,'-c','copy',dst],capture_output=True,text=True)
            res='실패 '+r.stderr[:150] if r.returncode else f'{os.path.getsize(dst)/1048576:.1f}MB'
    except Exception as e:res='실패 '+repr(e)[:150]
    print('완료' if not res.startswith('실패') else '실패',n,'|',res,'| 투명 채널:','있음' if alpha else '없음','|',os.path.relpath(p,os.path.dirname(a.roots[0])),flush=True)
print('\n→',a.out)

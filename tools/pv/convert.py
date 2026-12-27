"""PV 영상 .usm → .webm (2026-12-27) — 원본은 읽기만 함
- 대상: avg 폴더의 PV · OP 11편. 한섭 KO_KR(한국어 글자판) · 기본판 둘 다 (기본판은 한섭 → 없으면 중섭)
- 키 · 방식은 궁극기와 같음 (VP9 그대로 옮겨 담기 → 화질 손실 없음)
- Cloudflare 파일 한도(25MB)를 넘는 것만 VP9 로 다시 압축해서 24MB 안으로 맞춤 (시간이 좀 걸려요)
- 영상 안에 소리가 없어서(목록에서 소리 0) 소리 파일 후보도 같이 찾아서 적음 → sound.txt
사용: python convert.py
결과: D:\\pnc-ref\\pv\\webm  (+ D:\\pnc-ref\\pv\\sound.txt)
"""
import argparse,os,re,shutil,subprocess,sys,tempfile
KEY=0x00BF323EBFE0BA
PV=['cpt00_pv','cpt00_nc_op','22ca_op','sum22_pv','cptWin21_pv','carnival23_op','cpt06_op','sum23_pv','23steinsgate_pv','music_live','anniversary24_pv']
ap=argparse.ArgumentParser()
ap.add_argument('--kr',default=r'D:\pnc-ref\00_raw\kr\files\files\media')
ap.add_argument('--cn',default=r'D:\pnc-ref\00_raw\cn\data\files\media')
ap.add_argument('--out',default=r'D:\pnc-ref\pv\webm')
ap.add_argument('--max-mb',type=float,default=24)
a=ap.parse_args()
try:
    import imageio_ffmpeg;FF=imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    FF=shutil.which('ffmpeg') or sys.exit('ffmpeg 없음: python -m pip install imageio-ffmpeg')
from wannacri.usm import Usm,OpMode
os.makedirs(a.out,exist_ok=True)
def dur(p):
    e=subprocess.run([FF,'-i',p],capture_output=True,text=True).stderr
    m=re.search(r'Duration: (\d+):(\d+):([\d.]+)',e)
    return int(m[1])*3600+int(m[2])*60+float(m[3]) if m else 0
def conv(usm,dst):
    with tempfile.TemporaryDirectory() as tmp:
        ivf=os.path.join(tmp,'v.ivf');raw=os.path.join(tmp,'raw.webm')
        u=None
        for enc in ('gbk','latin-1'):
            try:u=Usm.open(usm,key=KEY,encoding=enc);break
            except UnicodeDecodeError:continue
        with open(ivf,'wb') as f:
            for pk in u.videos[0].stream(OpMode.DECRYPT,u.video_key):f.write(pk if type(pk) is not tuple else pk[0])
        r=subprocess.run([FF,'-v','error','-y','-i',ivf,'-c','copy',raw],capture_output=True,text=True)
        if r.returncode:return '실패(영상) '+r.stderr[:120]
        mb=os.path.getsize(raw)/1048576
        if mb<=a.max_mb:shutil.move(raw,dst);return f'{mb:.1f}MB (그대로)'
        d=dur(raw) or 60;kbps=int(a.max_mb*8*1024*0.93/d)
        print(f'   {mb:.1f}MB → 다시 압축 중 ({kbps}kbps, {d:.0f}초) …',flush=True)
        r=subprocess.run([FF,'-v','error','-y','-i',raw,'-c:v','libvpx-vp9','-b:v',f'{kbps}k','-deadline','good','-cpu-used','2','-row-mt','1','-an',dst],capture_output=True,text=True)
        if r.returncode:return '실패(압축) '+r.stderr[:120]
        return f'{os.path.getsize(dst)/1048576:.1f}MB (다시 압축)'
ok=bad=0
for n in PV:
    for tag,src in ((n+'_KO_KR',[os.path.join(a.kr,'videos','avg',n+'_KO_KR.usm')]),(n,[os.path.join(a.kr,'videos','avg',n+'.usm'),os.path.join(a.cn,'videos','avg',n+'.usm')])):
        p=next((x for x in src if os.path.isfile(x)),None)
        if not p:print('없음',tag);continue
        try:res=conv(p,os.path.join(a.out,tag+'.webm'))
        except Exception as e:res='실패 '+repr(e)[:150]
        print(('실패 ' if res.startswith('실패') else '완료 ')+tag,'|',res,flush=True)
        if res.startswith('실패'):bad+=1
        else:ok+=1
# 소리 후보 찾기: media 아래(videos 제외)에서 PV 이름과 닮은 소리 파일
keys=['pv','_op','ca','steins','anniversary','carnival','sum22','sum23','cpt00','cpt06','win21','music_live','live']
lines=[]
for tag,root in (('kr',a.kr),('cn',a.cn)):
    base=os.path.dirname(root)
    for dp,dn,fn in os.walk(base):
        if os.path.basename(dp).lower()=='videos':dn[:]=[];continue
        for f in fn:
            fl=f.lower()
            if fl.endswith(('.acb','.awb','.wem','.bnk','.ogg','.wav','.mp3','.hca','.adx')) and any(k in fl for k in keys):
                lines.append(f'[{tag}] {os.path.relpath(os.path.join(dp,f),base)}\t{os.path.getsize(os.path.join(dp,f))/1048576:.1f}MB')
sp=os.path.join(os.path.dirname(a.out),'sound.txt');open(sp,'w',encoding='utf-8').write('\n'.join(lines))
print(f'\n완료 {ok} · 실패 {bad} → {a.out}\n소리 후보 {len(lines)}개 → {sp}')
for l in lines[:60]:print(' ',l)

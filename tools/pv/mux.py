"""PV 영상 + 음악 합치기 (2026-12-27) — 편집 프로그램 필요 없음 (변환 때 깐 ffmpeg 로 자동)
- 영상 화질은 그대로 (옮겨 담기), 음악만 Opus 128k 로 붙임. 영상 길이에 맞춰 자름
- 짝: 이름으로 정한 표 + 후보가 여럿이면 길이가 가장 비슷한 것. 표에 없는 영상은 길이 차 2초 안의 음악을 찾아봄
- 합친 뒤 24MB 를 넘으면 그만큼만 영상을 다시 압축
사용: python mux.py
결과: D:\\pnc-ref\\pv\\final\\*.webm  + 짝 표 (화면)
"""
import argparse,glob,os,re,shutil,subprocess,sys
ap=argparse.ArgumentParser()
ap.add_argument('--webm',default=r'D:\pnc-ref\pv\webm')
ap.add_argument('--audio',default=r'D:\pnc-ref\pv\audio')
ap.add_argument('--out',default=r'D:\pnc-ref\pv\final')
ap.add_argument('--max-mb',type=float,default=24)
a=ap.parse_args()
try:
    import imageio_ffmpeg;FF=imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    FF=shutil.which('ffmpeg') or sys.exit('ffmpeg 없음: python -m pip install imageio-ffmpeg')
MAP={'22ca_op':['Mus_PV_EV3_Carnival'],'sum22_pv':['Mus_PV_EV22Summer_Recrisis'],'cptWin21_pv':['Mus_PV_EV2_Winter'],
     'carnival23_op':['Mus_PV_EV23Carnival'],'sum23_pv':['Mus_PV_23Summer'],'anniversary24_pv':['Mus_PV_24Ani'],'music_live':['Mus_EV_23Dance'],
     # 2026-12-27 길이 찾기로 정함: SG 148.0 = 148.0 · OP 91.5 = 91.5 · cpt06 은 확인 필요(Mus_PV_Summer 109.9)
     '23steinsgate_pv':['Mus_EV_23SG_PV'],'cpt00_nc_op':['Mus_OP'],'cpt06_op':['Mus_PV_Summer']}
def dur(p):
    e=subprocess.run([FF,'-i',p],capture_output=True,text=True,errors='ignore').stderr
    m=re.search(r'Duration: (\d+):(\d+):([\d.]+)',e);return int(m[1])*3600+int(m[2])*60+float(m[3]) if m else 0
aud={}
for w in sorted(glob.glob(os.path.join(a.audio,'*.wav'))):
    n=os.path.basename(w).split('__')[0];aud.setdefault(n,(w,dur(w)))
os.makedirs(a.out,exist_ok=True);used=set();rows=[]
for v in sorted(glob.glob(os.path.join(a.webm,'*.webm'))):
    vn=os.path.splitext(os.path.basename(v))[0];key=vn.replace('_KO_KR','');vd=dur(v)
    cands=[c for c in MAP.get(key,[]) if c in aud]  # 길이로 맞추기는 빼기 (cpt00 에 다른 곡이 들어감 · 사용자 확인)
    if not cands:rows.append((vn,vd,'-','-','음악 없음 (영상만 복사)'));shutil.copy(v,os.path.join(a.out,vn+'.webm'));continue
    c=min(cands,key=lambda c:abs(aud[c][1]-vd));used.add(c);w,ad=aud[c];dst=os.path.join(a.out,vn+'.webm')
    r=subprocess.run([FF,'-v','error','-y','-i',v,'-i',w,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','libopus','-b:a','128k','-t',f'{vd:.3f}',dst],capture_output=True,text=True,errors='ignore')
    if r.returncode:rows.append((vn,vd,c,ad,'실패 '+r.stderr[:100]));continue
    mb=os.path.getsize(dst)/1048576;note=f'{mb:.1f}MB'
    if mb>a.max_mb:
        kbps=int((a.max_mb*8*1024*0.93)/vd)-128;tmp=dst+'.tmp.webm';print(f'   {vn} {mb:.1f}MB → 영상 다시 압축 ({kbps}kbps) …',flush=True)
        r=subprocess.run([FF,'-v','error','-y','-i',v,'-i',w,'-map','0:v:0','-map','1:a:0','-c:v','libvpx-vp9','-b:v',f'{kbps}k','-deadline','good','-cpu-used','2','-row-mt','1','-c:a','libopus','-b:a','128k','-t',f'{vd:.3f}',tmp],capture_output=True,text=True,errors='ignore')
        if r.returncode:note='실패(압축) '+r.stderr[:100]
        else:os.replace(tmp,dst);note=f'{os.path.getsize(dst)/1048576:.1f}MB (다시 압축)'
    rows.append((vn,vd,c,ad,note));print('완료',vn,'+',c,note,flush=True)
print('\n== 짝 표 ==  영상 / 영상 길이 / 음악 / 음악 길이 / 결과')
for vn,vd,c,ad,note in rows:print(f'  {vn}  {vd:.1f}초  ←  {c}  {ad if ad=="-" else f"{ad:.1f}초"}  · {note}')
left=[c for c in aud if c not in used]
if left:print('\n짝 없는 음악:',', '.join(f'{c} {aud[c][1]:.1f}초' for c in left))
print(f'\n→ {a.out}  (영상 몇 개 틀어서 소리가 맞는지 봐 주세요)')

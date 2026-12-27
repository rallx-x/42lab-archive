"""PV · 춤 음악 꺼내기 (2026-12-27) — .acb/.awb → .wav (+ 영상 길이 비교표). 원본은 읽기만 함
- 대상: 이름이 Mus_PV_ 로 시작하는 것 전부 + Mus_EV_23Dance (춤 영상 음악 후보)
- 도구: vgmstream (게임 소리 풀기 공개 도구) 을 처음 한 번 github 에서 받아 D:\\pnc-ref\\pv\\vgmstream 에 둠
- 암호가 걸려 있으면 궁극기 영상 키로 시도 (.hcakey). 소리가 지지직거리면 알려 주세요 → 다른 키 찾기
사용: python sound_conv.py
결과: D:\\pnc-ref\\pv\\audio\\*.wav  · 마지막에 「음악 길이 / 영상 길이」 표
"""
import argparse,glob,os,re,shutil,subprocess,sys,tempfile,urllib.request,zipfile
KEY=0x00BF323EBFE0BA
ap=argparse.ArgumentParser()
ap.add_argument('--src',default=r'D:\pnc-ref\00_raw\kr\files\files\media\audios')
ap.add_argument('--src2',default=r'D:\pnc-ref\00_raw\cn\data\files\media\audios')
ap.add_argument('--out',default=r'D:\pnc-ref\pv\audio')
ap.add_argument('--webm',default=r'D:\pnc-ref\pv\webm')
ap.add_argument('--pat',nargs='*',default=['Mus_PV_','Mus_EV_23Dance'])
a=ap.parse_args()
base=os.path.dirname(a.out);vdir=os.path.join(base,'vgmstream');cli=os.path.join(vdir,'vgmstream-cli.exe')
if not os.path.isfile(cli):
    print('vgmstream 받는 중 …',flush=True);os.makedirs(vdir,exist_ok=True);z=os.path.join(vdir,'v.zip')
    urllib.request.urlretrieve('https://github.com/vgmstream/vgmstream/releases/latest/download/vgmstream-win64.zip',z)
    zipfile.ZipFile(z).extractall(vdir);os.remove(z)
if not os.path.isfile(cli):sys.exit('vgmstream-cli.exe 를 못 찾았어요: '+vdir)
try:
    import imageio_ffmpeg;FF=imageio_ffmpeg.get_ffmpeg_exe()
except Exception:FF=shutil.which('ffmpeg')
def dur(p):
    if not FF:return 0
    e=subprocess.run([FF,'-i',p],capture_output=True,text=True,errors='ignore').stderr
    m=re.search(r'Duration: (\d+):(\d+):([\d.]+)',e);return int(m[1])*3600+int(m[2])*60+float(m[3]) if m else 0
os.makedirs(a.out,exist_ok=True)
src=a.src if os.path.isdir(a.src) else a.src2
acbs=sorted(f for f in glob.glob(os.path.join(src,'*.acb')) if any(os.path.basename(f).startswith(p) for p in a.pat))
print(f'대상 {len(acbs)}개 ({src})')
rows=[]
for acb in acbs:
    n=os.path.splitext(os.path.basename(acb))[0]
    with tempfile.TemporaryDirectory() as tmp:
        for ext in ('.acb','.awb'):
            p=os.path.join(src,n+ext)
            if os.path.isfile(p):shutil.copy(p,tmp)
        open(os.path.join(tmp,'.hcakey'),'wb').write(KEY.to_bytes(8,'big'))
        # 소리는 .awb 쪽에 들어 있음 (.acb 는 이름표만) → .awb 를 열고, 없으면 .acb
        tgt=os.path.join(tmp,n+'.awb');tgt=tgt if os.path.isfile(tgt) else os.path.join(tmp,n+'.acb')
        r=subprocess.run([cli,'-S','0','-o',os.path.join(a.out,n+'__?s.wav'),tgt],capture_output=True,text=True,errors='ignore')
    outs=sorted(glob.glob(os.path.join(a.out,n+'__*.wav')))
    if not outs:print('실패',n,(r.stderr or r.stdout)[-200:]);continue
    for o in outs:
        d=dur(o);rows.append((os.path.basename(o),d));print(f'완료 {os.path.basename(o)}  {d:.1f}초',flush=True)
print('\n== 영상 길이 ==')
for v in sorted(glob.glob(os.path.join(a.webm,'*.webm'))):print(f'  {os.path.basename(v)}  {dur(v):.1f}초')
print(f'\n음악 {len(rows)}개 → {a.out}  (들어 보고 지지직거리면 알려 주세요)')

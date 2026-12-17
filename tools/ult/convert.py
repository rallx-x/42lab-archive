"""궁극기 영상 .usm → .webm (2026-12-17)
- 키: 0x00BF323EBFE0BA (영상에서 되찾은 값, 샘플 ultskill1001 로 깨짐 없이 풀리는 것 확인)
- 영상은 VP9 그대로 옮겨 담기만 함 (다시 압축 X → 화질 손실 없음, 소리 없음)
준비: python -m pip install wannacri imageio-ffmpeg
사용: python convert.py --src D:\\pnc-ref\\ult\\usm --out D:\\pnc-ref\\ult\\webm
"""
import argparse,glob,os,shutil,subprocess,sys,tempfile
KEY='0x00BF323EBFE0BA'
ap=argparse.ArgumentParser();ap.add_argument('--src',required=True);ap.add_argument('--out',required=True);a=ap.parse_args()
try:
    import imageio_ffmpeg;FF=imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    FF=shutil.which('ffmpeg') or sys.exit('ffmpeg 없음: python -m pip install imageio-ffmpeg')
os.makedirs(a.out,exist_ok=True)
ok=bad=0
for usm in sorted(glob.glob(os.path.join(a.src,'*.usm'))):
    name=os.path.splitext(os.path.basename(usm))[0];dst=os.path.join(a.out,name+'.webm')
    with tempfile.TemporaryDirectory() as tmp:
        w=subprocess.run([sys.executable,'-m','wannacri','extractusm',usm,'-o',tmp,'--key',KEY],capture_output=True,text=True,encoding='utf-8',errors='replace')
        files=[f for f in glob.glob(os.path.join(tmp,'**','*'),recursive=True) if os.path.isfile(f)]
        ivf=[f for f in files if f.lower().endswith(('.ivf','.264','.h264','.m2v','.vp9'))] or [f for f in files if '\\videos\\' in f or '/videos/' in f]
        if not ivf:
            err=(w.stderr or w.stdout or '').strip().splitlines()
            print('실패(풀기)',name,'| 나온 파일:',[os.path.basename(f) for f in files],'|',(err[-1] if err else '')[:200]);bad+=1;continue
        r=subprocess.run([FF,'-v','error','-y','-i',ivf[0],'-c','copy',dst],capture_output=True,text=True)
        chk=subprocess.run([FF,'-v','error','-i',dst,'-f','null','-'],capture_output=True,text=True)
        if r.returncode or chk.stderr.strip():print('실패(영상)',name,(r.stderr or chk.stderr)[:120]);bad+=1
        else:ok+=1
print(f'완료 {ok} · 실패 {bad} → {a.out}')

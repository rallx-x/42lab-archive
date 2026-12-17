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
        # 파일 이름 글자 깨짐으로 wannacri 명령이 조용히 실패하는 일이 있어 → 라이브러리로 직접 꺼내서 우리 이름으로 저장
        ivf=os.path.join(tmp,'v.ivf')
        try:
            from wannacri.usm import Usm,OpMode
            u=None
            for enc in ('gbk','latin-1'):
                try:u=Usm.open(usm,key=int(KEY,16),encoding=enc);break
                except UnicodeDecodeError:continue
            if not u.videos:raise RuntimeError('영상 없음')
            with open(ivf,'wb') as f:
                for pk in u.videos[0].stream(OpMode.DECRYPT,u.video_key):
                    f.write(pk if type(pk) is not tuple else pk[0])
        except Exception as e:
            print('실패(풀기)',name,'|',repr(e)[:200]);bad+=1;continue
        ivf=[ivf]
        r=subprocess.run([FF,'-v','error','-y','-i',ivf[0],'-c','copy',dst],capture_output=True,text=True)
        chk=subprocess.run([FF,'-v','error','-i',dst,'-f','null','-'],capture_output=True,text=True)
        if r.returncode or chk.stderr.strip():print('실패(영상)',name,(r.stderr or chk.stderr)[:120]);bad+=1
        else:ok+=1
print(f'완료 {ok} · 실패 {bad} → {a.out}')

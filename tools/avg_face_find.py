# 스토리 표정 위치 찾기 — 몸 그림 안 얼굴 그림 자리를 그림 맞추기로 찾음. NOBODY=1 이면 몸 없는 인형을 일반 스탠딩(lpic_<이름>)에 맞춤 (nobody.txt)
# 채택: 점수 ≥0.75 또는 (≥0.45 이고 크기/가로 ≥0.08) → data/avg_face.json [x,y,크기,가로,세로]
import cv2,numpy as np,re,json,sys,urllib.request,collections
from concurrent.futures import ThreadPoolExecutor
L=open(sys.argv[1]).read().split('\n');B='https://42lab-res-art.pages.dev/'
faces=collections.defaultdict(list);bodies={}
for l in L:
    m=re.match(r'res/character/([^/]+)/face/\1_face_(\d+)\.webp$',l.strip())
    if m:faces[m[1]].append(int(m[2]))
    m=re.match(r'res/character/([^/]+)/lpic_\1/lpic_\1\.webp$',l.strip())
    if m:bodies[m[1]]=l.strip()
def get(u):
    d=urllib.request.urlopen(urllib.request.Request(B+u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read();return cv2.imdecode(np.frombuffer(d,np.uint8),cv2.IMREAD_UNCHANGED)
def fl(im):
    if im.ndim==2:return im
    if im.shape[2]==3:return cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    a=im[:,:,3:4]/255.;return cv2.cvtColor((im[:,:,:3]*a+255*(1-a)).astype(np.uint8),cv2.COLOR_BGR2GRAY)
def one(n):
    try:
        b=get(bodies[n]);bc=fl(b)
        ys=np.where(b[:,:,3].max(1)>20)[0] if b.ndim==3 and b.shape[2]==4 else np.where((bc<250).any(1))[0];top=int(ys.min()) if len(ys) else 0
        reg=bc[:min(bc.shape[0],top+1000)];sm=cv2.resize(reg,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
        best=(-1,)
        for fid in sorted(faces[n])[:4]:
            f=get(f'res/character/{n}/face/{n}_face_{fid}.webp');fg=fl(f);W=fg.shape[1]
            for s in np.arange(0.2,2.6,0.03):
                t=cv2.resize(fg,None,fx=s/2,fy=s/2,interpolation=cv2.INTER_AREA)
                if t.shape[0]>=sm.shape[0] or t.shape[1]>=sm.shape[1] or t.shape[0]<8:continue
                r=cv2.matchTemplate(sm,t,cv2.TM_CCOEFF_NORMED);_,mx,_,loc=cv2.minMaxLoc(r)
                if mx>best[0]:best=(mx,s,loc,fid,fg)
        mx,s,loc,fid,fg=best;best=(-1,)
        for s2 in np.arange(s-.04,s+.041,.004):
            t=cv2.resize(fg,None,fx=s2,fy=s2,interpolation=cv2.INTER_AREA);x0=max(0,loc[0]*2-40);y0=max(0,loc[1]*2-40)
            sub=reg[y0:y0+t.shape[0]+80,x0:x0+t.shape[1]+80]
            if sub.shape[0]<t.shape[0] or sub.shape[1]<t.shape[1]:continue
            r=cv2.matchTemplate(sub,t,cv2.TM_CCOEFF_NORMED);_,m2,_,l2=cv2.minMaxLoc(r)
            if m2>best[0]:best=(m2,t.shape[1],(x0+l2[0],y0+l2[1]))
        m2,w,(x,y)=best;return n,[int(x),int(y),int(w),fid,round(float(m2),3),b.shape[1],b.shape[0]]
    except Exception as e:return n,str(e)
import os
if os.environ.get('NOBODY'):
    for n in open('nobody.txt').read().split():
        b=n[:-4]
        if b not in('max2','sold'):bodies[n]=f'res/character/{b}/lpic_{b}/lpic_{b}.webp'
    todo=[n for n in open('nobody.txt').read().split() if n in bodies]
else:todo=[n for n in bodies if n in faces]
out={}
with ThreadPoolExecutor(8) as ex:
    for i,(n,v) in enumerate(ex.map(one,todo)):
        out[n]=v;print(i,n,v,flush=True)
json.dump(out,open(os.environ.get('OUT','facepos.json'),'w'))

"""스테이지 로그 만들기 (2026-12-31) — 탐색 지도 「이상 구역」 이벤트 글 · 선택지를 기록 > 그 외 > 스테이지 로그로.
쓰는 법: CFG=<configs 풀어 둔 폴더> python3 build.py <lang: zh|tw>
- 게임 표: event(글) · event_choice(선택지, group = 이벤트 번호) · event_replace_txt(스테이지별로 바뀌는 글) · sector(구역 이름)
- 스테이지 번호 = 구역 번호 * 1000 + 순서. 스테이지별 글이 있으면 그 구역 폴더에, 없는 기본 글은 「공통 이벤트」에 100번 단위로
- 위치(어느 지도 어느 칸)와 「이벤트 ↔ 선택지」 짝은 게임 설정에 없음(지도 데이터 쪽) → 선택지는 스테이지별 / 공통으로 따로 모아 보여 줌
  (choice.group 은 이벤트 번호가 아님: 예 이벤트 201 드 레이시 장면의 선택지는 22번)
"""
import os,sys,re,json,collections
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','client_extract'))
import cfg
from vm import clean
LANG=sys.argv[1];C=os.environ['CFG'];ROOT=os.path.join(os.path.dirname(__file__),'..','..')
W={'ko':dict(shelf='스테이지 로그',common='공통 이벤트',stage='스테이지',opt='선택지',opts='선택지 목록',ev='이벤트',note='탐색 지도 「이상 구역」 등에서 나오는 이벤트 글과 선택지. 구역별로 정리했고, 지도 위 정확한 위치는 없음.'),
   'ja':dict(shelf='ステージログ',common='共通イベント',stage='ステージ',opt='選択肢',opts='選択肢一覧',ev='イベント',note='探索マップの「異常エリア」などで発生するイベントの文章と選択肢。セクター別に整理（マップ上の位置は含まない）。'),
   'en':dict(shelf='Stage Log',common='Common Events',stage='Stage',opt='Option',opts='Options',ev='Event',note='Event text and options from exploration maps (e.g. Anomaly nodes), sorted by sector. Exact map positions are not included.'),
   'zh':dict(shelf='关卡记录',common='通用事件',stage='关卡',opt='选项',opts='选项一览',ev='事件',note='探索地图中「异常区域」等事件的文本与选项。按扇区整理，不含具体地图位置。'),
   'tw':dict(shelf='關卡記錄',common='通用事件',stage='關卡',opt='選項',opts='選項一覽',ev='事件',note='探索地圖中「異常區域」等事件的文字與選項。依扇區整理，不含具體地圖位置。')}[LANG]
L=cfg.loc()
def T(v):
    if not isinstance(v,int):return v if isinstance(v,str) else ''
    x=L.get(v);return x if isinstance(x,str) else (x or {}).get('text','') if isinstance(x,dict) else ''
def tidy(s):
    s=re.sub(r'</?(?:color|b|i|size)[^>]*>','',s or '',flags=re.I);return s.strip()
ld=lambda t:{k:clean(v) for k,v in cfg.root(C+f'/LuaConfigs.{t}.lua')[0].items()}
ev=ld('event');ch=ld('event_choice');rp=ld('event_replace_txt');se=ld('sector');sa=ld('story_avg')
byg=collections.defaultdict(list)
for k,c in ch.items():
    if isinstance(k,int):byg[c.get('group')].append(k)
stname={}
for s in sa.values():
    if s.get('set_place') and s.get('name') and s['set_place'] not in stname:stname[s['set_place']]=tidy(T(s['name']) or s['name'])
def bad(t):return not t or t in('废弃','廢棄','폐기','廃棄','Discarded','Abandoned')
def ctext(c,t):
    ex=tidy(T(c.get('exDescribe')));return t+(' '+ex if ex and ex not in t else '')
def entries_common():
    items=[]
    for k in sorted(x for x in ev if isinstance(x,int)):
        t=tidy(T(ev[k].get('event_txt')))
        if bad(t):continue
        items.append((k,t,[]))
    return items
var=collections.defaultdict(list);seen=collections.defaultdict(set)
for k in sorted(x for x in ev if isinstance(x,int)):
    for st,v in sorted((rp.get(ev[k].get('replace_txt')) or {}).items()):
        st=int(st);t=tidy(T(v))
        if bad(t) or t in seen[st]:continue
        seen[st].add(t);var[st].append((k,t,[]))
# 스테이지별 선택지 (그 스테이지용 글이 있는 것만)
stch=collections.defaultdict(list);cseen=collections.defaultdict(set)
for k in sorted(x for x in ch if isinstance(x,int)):
    for st,v in sorted((rp.get(ch[k].get('replace_txt')) or {}).items()):
        st=int(st);t=tidy(T(v))
        if bad(t) or t in cseen[st]:continue
        cseen[st].add(t);stch[st].append(ctext(ch[k],t))
def episode(eid,title,items,opts=()):
    blocks={};tl=[];n=0
    def add(kind,text):
        nonlocal n;n+=1;bid=f'{eid}#{n}'
        blocks[bid]={'id':bid,'act':n,'kind':kind,'units':[{'uid':bid,'rawText':text,'displayText':text,'spans':[{'text':text}]}],'next':None}
        if tl:blocks[tl[-1]['ref']]['next']=bid
        tl.append({'ref':bid,'stage':{'backgrounds':[],'characters':[]}})
    nch=0
    for k,t,cs in items:
        add('scene',f"{W['ev']} {k}");add('narration',t)
        for c in cs:add('narration','▶ '+c);nch+=1
    if opts:
        add('scene',W['opts'])
        for c in opts:add('narration','▶ '+c)
    blocks[tl[-1]['ref']]['end']=True
    d={'schema':'42lab-viewer/0.1','lang':LANG,'episode':eid,'meta':{'title':title,'description':None,'storyAvgId':None,'storyAvgType':None},
       'start':tl[0]['ref'],'timeline':tl,'blocks':blocks,'worldRecords':{},'report':{'blocks':len(blocks),'unreachedActs':[],'warnings':[]}}
    json.dump(d,open(os.path.join(ROOT,'data',LANG,'episodes',eid+'.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    first=items[0][1] if items else opts[0]
    return {'id':eid,'title':title,'description':first[:60].replace('\n',' ')+('…' if len(first)>60 else ''),'units':len(blocks),'choices':0}
    return {'id':eid,'title':title,'description':items[0][1][:60].replace('\n',' ')+('…' if len(items[0][1])>60 else ''),'units':len(blocks),'choices':0}
import glob
for f in glob.glob(os.path.join(ROOT,'data',LANG,'episodes','stagelog_*.json')):os.remove(f)
p=os.path.join(ROOT,'data',LANG,'index.json');idx=json.load(open(p,encoding='utf-8'))
ep2g={e['id']:g['title'] for g in idx['groups'] if not g['id'].startswith('other:stagelog') for e in g['episodes']}
scr=collections.defaultdict(list)
for s_ in sa.values():
    if s_.get('set_place') and s_.get('script_id'):scr[s_['set_place']].append(s_['script_id'])
groups=[];byt={}
# 구역별 (이름 앞에 이어지는 스토리 이름)
bysec=collections.defaultdict(list)
for st in set(var)|set(stch):bysec[st//1000].append(st)
for gi,sec in enumerate(sorted(bysec)):
    r=se.get(sec);sn=tidy(T(r['name'])) if r else str(sec)
    story=next((ep2g[x] for st in sorted(bysec[sec]) for x in scr.get(st,[]) if x in ep2g),None)
    if story and story!=sn:sn=f'{story} · {sn}'
    eps=[]
    for no,st in enumerate(sorted(bysec[sec]),1):
        nm=stname.get(st);title=f"{W['stage']} {st%1000}"+(f' · {nm}' if nm else '')
        e=episode(f'stagelog_{st}',title,var.get(st,[]),stch.get(st,[]));e.update(order=no,no=no);eps.append(e)
    if sn in byt:
        g=byt[sn];base=len(g['episodes'])
        for e in eps:e.update(order=base+e['order'],no=base+e['no'])
        g['episodes']+=eps;continue
    groups.append({'id':f'other:stagelog-{sec}','category':'other','title':sn,'shelf':W['shelf'],'order':90+gi*0.001,'note':W['note'],'shelfFolder':True,'episodes':eps});byt[sn]=groups[-1]
# 공통
com=entries_common();chunks=collections.OrderedDict()
for it in com:chunks.setdefault(it[0]//100,[]).append(it)
eps=[]
for no,(h,items) in enumerate(chunks.items(),1):
    a,b=items[0][0],items[-1][0];e=episode(f'stagelog_common_{h:02d}',f"{W['ev']} {a}–{b}",items);e.update(order=no,no=no);eps.append(e)
# 공통 선택지 (기본 글, 같은 글은 한 번만) — 200개씩
cs=[];cs_seen=set()
for k in sorted(x for x in ch if isinstance(x,int)):
    t=tidy(T(ch[k].get('describe')))
    if bad(t):continue
    t=ctext(ch[k],t)
    if t in cs_seen:continue
    cs_seen.add(t);cs.append(t)
for j in range(0,len(cs),200):
    no=len(eps)+1;e=episode(f'stagelog_choice_{j//200:02d}',f"{W['opts']} {j+1}–{min(j+200,len(cs))}",[],cs[j:j+200]);e.update(order=no,no=no);eps.append(e)
groups.insert(0,{'id':'other:stagelog-common','category':'other','title':W['common'],'shelf':W['shelf'],'order':89.9,'note':W['note'],'shelfFolder':True,'episodes':eps})
idx['groups']=[g for g in idx['groups'] if not g['id'].startswith('other:stagelog')]+groups
open(p,'w',encoding='utf-8').write(json.dumps(idx,ensure_ascii=False,separators=(',',':')))
print(LANG,'groups',len(groups),'episodes',sum(len(g['episodes']) for g in groups),'common events',len(com),'stage variants',sum(len(v) for v in var.values()))

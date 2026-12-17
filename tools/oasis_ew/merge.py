"""전자대항(3xxx) 레벨별 효과를 data/<언어>/oasis.json 에 넣기.
원본: pnc-dps 계산기의 data/all/ew_buildings.json · attribute.json (사용자 계산기, 게임 설정에서 뽑은 값)
- target: 1 수위 · 2 사수 · 3 전사 · 4 해결사 · 5 치료사
- numType 2 = 값/10 %
oasis.py 로 oasis.json 을 다시 만들면 이 스크립트도 다시 돌리기.
"""
import json,os
H=os.path.dirname(os.path.abspath(__file__));R=os.path.join(H,'..','..')
ew=json.load(open(os.path.join(H,'ew_buildings.json'),encoding='utf-8'))['buildings']
nt=json.load(open(os.path.join(H,'attribute.json'),encoding='utf-8'))['numType']
E={b['id']:b['effects'] for b in ew}
for lang in ['ko','en','ja','tw','zh']:
    p=os.path.join(R,'data',lang,'oasis.json');d=json.load(open(p,encoding='utf-8'))
    names=json.load(open(os.path.join(R,'data',lang,'arma.json'),encoding='utf-8'))['attrs']
    n=0
    for b in d['buildings']:
        if b['id'] in E:
            b['ew']=[{'cls':e['target'],'attr':names.get(str(e['attr']),str(e['attr'])),'pct':nt.get(str(e['attr']))==2,'v':e['values']} for e in E[b['id']]];n+=1
    json.dump(d,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    print(lang,n)

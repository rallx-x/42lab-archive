// v1.9.37 스토리 연출 재현 (AVG 뷰어) 1단계 — tools/AVG_VIEWER.md
// 무대 1920×1080 기준, 창 크기에 맞춰 같은 비율로 줄임. 장면 = 회차 timeline[].stage (배경 · 스탠딩 · 자리 · 어둡게)
// 재생: 글자 찍기 × 배속(1~10) · 자동 · 로그 · 스킵(요약 창) · 이전/다음편 · 전체화면. 연출 움직임(imgTween) · 표정은 다음 단계
(function(){
const A=window.AVG_API;if(!A)return;
const {el,nick,toast,cleanTags,episodeNeighbors,episodeDisplayContext,get,set}=A;const L=s=>(window.L||String)(s);
const gz=A.gz,profGender=A.profGender,bgmPlay=A.bgmPlay,openEpisode=A.openEpisode;
const ART='https://42lab-res-art.pages.dev/res/';
const SPEEDS=[1,2,3,5,10];
const POS_X={1:230,2:560,3:960,4:1360,5:1690};
const bgURL=p=>ART+'images/avg/'+p+'.webp';
const charName=p=>/^prof_[fm]_avg$/.test(p)?(profGender()==='m'?'prof_m_avg':'prof_f_avg'):p;
// 스토리 몸 그림이 빈 껍데기(다른 그림을 가리킴)인 인형: 실제로 얹히는 그림 (그림 맞추기로 확인)
const BODY_ALIAS={octogen_avg:'octogen_p2',max2_avg:'max'};
// v1.9.48 max2 = 흑백 얼굴만 있는 맥스 → 기본 스탠딩 1번 몸을 흑백 · 조금 어둡게 (얼굴도 같이)
const BODY_TINT={max2_avg:'grayscale(1) brightness(.85)'};
const charURL=p=>{p=charName(p);p=BODY_ALIAS[p]||p;return ART+'character/'+p+'/lpic_'+p+'/lpic_'+p+'.webp'};
// v1.9.38 표정: data/avg_face.json = 이름 → [x, y, 크기, 몸 그림 가로, 세로] (몸 그림 안 얼굴 자리, 그림 맞춰 찾은 값)
let FACE=null;const faceLoad=()=>FACE?Promise.resolve(FACE):fetch(new URL('/data/avg_face.json',location.origin).href).then(r=>r.ok?r.json():{}).catch(()=>({})).then(j=>FACE=j);
// v1.9.38 자리 · 크기: 게임 그림 프리팹 CommonPicController.posData.AvgHero1~5 (tools/illust_pos_all.json → data/avg_pos.json)
//  = 이름 → 자리 1~5 마다 [x, y, 가로, 세로, 배율(−면 좌우 반전)]. 기준점(무대 가운데 위 몇 px)과 배율은 게임 화면 보고 맞춤 → AVG_Y0 · AVG_S
let POS=null;const posLoad=()=>POS?Promise.resolve(POS):fetch(new URL('/data/avg_pos.json',location.origin).href).then(r=>r.ok?r.json():{}).catch(()=>({})).then(j=>POS=j);
// 게임 캡처 5장으로 맞춤 (2026-12-27): 가운데 = (960+x, 540−y) 그대로, 크기 = 그 그림의 HeroList 크기 (AvgHero 크기 ×1.9 보다 잘 맞음, 오차 ±4%)
const AVG_S=1,AVG_Y0=540;
// 프리팹 값이 없는 그림(일반 스탠딩으로 대신한 인형 등) → 교수 그림 값
const posOf=(o,id)=>{const t=(POS&&(POS[o.avgName]||POS[o.name]||POS.prof_f_avg))||null;const r=t?t[(id||3)-1]||t[2]:[0,-400,1024,1024,1];return r};
// 그림 파일이 가로로 눌려 저장된 인형: 게임에선 옆으로 늘려서 그림 (에오스: 게임 캡처로 1.525배 확인)
const STRETCH={eos_avg:1.525,eos_shadow_avg:1.525};
function layoutChar(o){const f=FACE&&FACE[o.name];const W=(o.im.naturalWidth||(f&&f[3]/(STRETCH[o.name]||1))||2048)*(STRETCH[o.name]||1),H=o.im.naturalHeight||(f&&f[4])||2048;const r=posOf(o,3);const BOX=Math.abs(r[2])*AVG_S;const k=Math.min(BOX/W,BOX/H);
 o.box=BOX;o.w.style.width=o.w.style.height=BOX+'px';o.w.style.marginLeft=(-BOX/2)+'px';
 o.fit.style.width=W*k+'px';o.fit.style.height=H*k+'px';o.fit.style.left=(BOX-W*k)/2+'px';o.fit.style.top=(BOX-H*k)/2+'px';
 if(f){const kk=W/f[3];Object.assign(o.face.style,{left:f[0]*kk*k+'px',top:f[1]*kk*k+'px',width:f[2]*kk*k+'px',height:f[2]*kk*k+'px'})}}
function setFace(o,id){if(!o||o.isBg)return;if(o.w.classList.contains('miss')){if(id&&o.faceId!==+id){o.faceId=+id;soloFace(o)}return}const f=FACE&&FACE[o.name];id=f&&id?+id:0;if(o.faceId===id)return;o.faceId=id;
 if(!id){o.face.removeAttribute('src');o.face.hidden=true;return}
 o.face.hidden=true;o.face.onload=()=>{if(o.faceId===id)o.face.hidden=false};o.face.onerror=()=>{o.face.hidden=true};o.face.src=ART+'character/'+o.name+'/face/'+o.name+'_face_'+id+'.webp'}
// 몸 그림 없이 얼굴만 있는 인형(솔 · 윌로우 등): 점선 상자 안에 얼굴 그림
function soloFace(o){if(!o||!o.w.classList.contains('miss'))return;let im=o.w.querySelector('.avg-solo');if(!im){im=new Image();im.className='avg-solo';im.alt='';im.onerror=()=>im.remove();o.w.append(im)}
 const id=o.faceId||1;const u=ART+'character/'+o.name+'/face/'+o.name+'_face_'+id+'.webp';if(im.src!==u)im.src=u}
function facesFrom(pg){const m=pg.faces||{};for(const c of (pg.stage&&pg.stage.characters)||[]){const o=S.imgs.get(c.imgId);if(o)setFace(o,m[c.imgId])}}
const S={};// 지금 상태
window.avgJump=i=>{if(!root)return;while(S.pages.length<=i&&S.q.length){S.i=S.pages.length;expand();if(S.pages.length<=S.i)break}S.i=Math.min(i,S.pages.length-1);S.prevI=-9;show()};// 확인용: n번째 줄로
window.avgFindBlock=id=>{const b=S.d&&S.d.blocks[id];for(let i=0;i<3000;i++){if(S.pages.length<=i){S.i=S.pages.length;expand();if(S.pages.length<=i)return -1}if(S.pages[i].b===b)return i}return -1};
window.avgFind=t=>{for(let i=0;i<3000;i++){if(S.pages.length<=i){S.i=S.pages.length;expand();if(S.pages.length<=i)return -1}if((S.pages[i].text||"").includes(t))return i}return -1};
let root=null;
function plain(unit){unit=typeof gz==='function'?gz(unit):unit;const arr=unit.spans||[{text:unit.displayText||''}];return arr.map(p=>p.professorName?nick():(p.text||'')).join('')}
function whoName(b){const w=b.speaker||{};if(b.kind!=='dialogue')return '';if(w.nameSpans)return w.nameSpans.map(x=>x.professorName?nick():x.text||'').join('');if(w.isProfessor&&w.professorVariant!=='role'&&w.professorVariant!=='joint')return nick();return w.name||nick()}
const goodSummary=t=>!!t&&t.trim().length>=8&&!/해금$|解放$|unlock/i.test(t.trim());

// 대본 펼치기: timeline 노드 → 한 화면(page)씩. 선택지는 고르면 그 갈래 노드를 앞에 끼워 넣음
function expand(){
 while(S.q.length&&!S.pages[S.i]){
  const n=S.q.shift();
  if(n.choice){S.pages.push({choice:n,stage:S.lastStage,faces:S.faceMem||{}});break}
  if(n.ref){const b=S.d.blocks[n.ref];if(n.stage){S.lastStage=n.stage;
    // 표정은 바뀔 때만 적혀 있음 → 무대에 있는 동안 이어 감, 나가면 지움
    const mem={},old=S.faceMem||{};for(const c of n.stage.characters||[])mem[c.imgId]=c.faceId||old[c.imgId]||0;S.faceMem=mem}if(n.bgm)S.pendingBgm=n.bgm;
   {const pv=b&&b.stageRaw&&b.stageRaw.ppv;const f=Object.assign({sat:0,rgb:0},S.fxMem);if(pv&&pv.cg&&pv.cg.saturation!=null)f.sat=pv.cg.saturation;if(pv&&pv.rRgbSTween)f.rgb=pv.rRgbSTween.isShow?(pv.rRgbSTween.blurRadius||0):0;S.fxMem=f}
   if(b)for(const u of b.units||[]){const t=plain(u);if(!t.trim())continue;S.pages.push({b,u,text:t,name:whoName(b),stage:n.stage||S.lastStage,faces:S.faceMem||{},fx:S.fxMem,bgm:n.bgm||null,kind:b.kind})}}
 }
}
function open(id){
 const d=(A.data&&A.current===id)?A.data:null;
 if(!d){toast('회차를 먼저 열어 주세요');return}
 close(true);
 Object.assign(S,{defs:null,imgs:new Map(),tw:[],prevI:-1,faceMem:null,fxMem:null,id,d,q:[...(d.timeline||[])],pages:[],i:0,lastStage:null,typing:null,auto:get('avgAuto',false),speed:+get('avgSpeed',1)||1,timer:0,shown:0,chars:[]});
 if(!SPEEDS.includes(S.speed))S.speed=1;
 build();expand();const go=()=>{if(S.id!==id||!root)return;if(!get('avgSetup',0)){openSetup(true);return}S.started=1;show()};if(FACE&&POS)go();else Promise.all([faceLoad(),posLoad()]).then(go);
 const cue=d.meta?.bgm||(d.timeline||[]).find(n=>n.bgm)?.bgm;if(cue&&typeof bgmPlay==='function'&&get('avgBgm',true))bgmPlay(cue);
 document.addEventListener('keydown',onKey);addEventListener('resize',fit);
}
function build(){
 root=el('div','avg');root.setAttribute('role','dialog');root.setAttribute('aria-label',L('연출 보기'));
 const stage=el('div','avg-stage');S.stage=stage;S.flash=el('div','avg-flash');
 S.bg=el('div','avg-bg');S.cl=el('div','avg-chars');
 const box=el('div','avg-box');S.nm=el('div','avg-name');S.tx=el('div','avg-text');S.next=el('span','avg-next','▼');box.append(S.nm,S.tx,S.next);S.box=box;
 const bar=el('div','avg-bar');
 const btn=(cls,label,fn,txt)=>{const b=el('button','avg-btn '+cls);b.type='button';b.title=L(label);b.setAttribute('aria-label',L(label));b.textContent=txt||L(label);b.onclick=e=>{e.stopPropagation();fn(b)};bar.append(b);return b};
 S.bPrev=btn('prev','이전편',()=>goEp(-1),'◀◀');
 S.bAuto=btn('auto','자동',()=>{S.auto=!S.auto;set('avgAuto',S.auto);syncBar();if(S.auto&&!S.typing)schedule()});
 S.bSpd=btn('spd','배속',()=>{S.speed=SPEEDS[(SPEEDS.indexOf(S.speed)+1)%SPEEDS.length];set('avgSpeed',S.speed);syncBar()});
 btn('log','로그',openLog);
 btn('skip','스킵',skip);
 S.bNext=btn('next','다음편',()=>goEp(1),'▶▶');
 btn('set','설정',()=>openSetup(false),'⚙');
 btn('fs','전체화면',fullscreen,'⛶');
 btn('x','닫기',()=>close(),'✕');
 S.choiceBox=el('div','avg-choices');
 S.panel=el('div','avg-panel hidden');
 stage.append(S.bg,S.cl,S.flash,box,S.choiceBox,bar,S.panel);
 stage.onclick=()=>advance();
 root.append(stage);document.body.append(root);document.body.classList.add('avg-open');fit();syncBar();
}
function fit(){if(!root)return;const k=Math.min(innerWidth/1920,innerHeight/1080);S.stage.style.setProperty('--k',k)}
function syncBar(){if(!root)return;S.bAuto.classList.toggle('on',S.auto);S.bSpd.textContent='×'+S.speed;
 const n=typeof episodeNeighbors==='function'?episodeNeighbors(S.id):{};S.bPrev.disabled=!n.prev;S.bNext.disabled=!n.next}
// ---- 무대: 그림 하나 = imgId 하나 (회차 stageRaw.images 선언). 상태 = 보임(alpha) · 자리(posId) · 어둡게 · 크기 · 위치 · 뒤집기
function defs(){if(S.defs)return S.defs;const m=new Map();
 for(const b of Object.values(S.d.blocks||{})){let ims=b.stageRaw?.images;if(!ims)continue;if(!Array.isArray(ims))ims=Object.values(ims);for(const im of ims)if(im&&im.imgId!=null&&!m.has(im.imgId))m.set(im.imgId,im)}
 return S.defs=m}
function node(id,hint){let o=S.imgs.get(id);if(o)return o;
 const def=defs().get(id)||hint||{};const path=def.imgPath||hint?.path;if(!path)return null;
 // 종류: 2 배경 · 1 · 4 전체 화면 배경(콜라보 · 특수) · 3 인물 · 5 영상 효과(번개 등)
 // 번개(lightning)는 영상 대신 검정 번쩍임 · 나머지 영상(유리 깨짐 · 들판 · 블랙홀)은 사이트 안 webm 을 배경으로 반복 재생
 if(def.imgType===5&&/lightning/.test(path)){const w=el('div','avg-fxl');w.style.zIndex=String(300+(def.order||0));S.cl.append(w);
  o={id,isBg:true,isFx:true,w,path,alpha:0,posId:3,dark:false,scale:1,pos:[0,0],flip:false};S.imgs.set(id,o);apply(o,0);return o}
 if(def.imgType===5){const w=el('div','avg-bgw avg-vidw');const v=document.createElement('video');v.className='avg-bgimg';v.muted=true;v.loop=true;v.playsInline=true;v.preload='auto';v.setAttribute('muted','');v.setAttribute('playsinline','');
  v.src=new URL('/assets/video/'+path+'.webm',location.origin).href;v.onerror=()=>w.classList.add('miss');w.style.zIndex=String(def.order??Math.min(id,90));w.append(v);S.bg.append(w);
  o={id,isBg:true,isVid:true,w,v,path,alpha:0,posId:3,dark:false,scale:1,pos:[0,0],flip:false};S.imgs.set(id,o);apply(o,0);return o}
 const isBg=def.imgType===2||def.imgType===1||def.imgType===4||(!!hint&&hint._bg);
 const w=el('div',isBg?'avg-bgw':'avg-char');const im=new Image();im.alt='';im.decoding='async';
 if(isBg){im.className='avg-bgimg';im.src=bgURL(path);im.onerror=()=>w.classList.add('miss');w.style.zIndex=String(def.order??Math.min(id,90))}
 else{const cp=def.imgPathBoy&&profGender()==='m'?def.imgPathBoy:path;im.src=charURL(cp);im.onerror=()=>{
  // 스토리용 몸 그림이 없으면 일반 스탠딩(lpic_<이름>)으로 한 번 더 (솔 · 윌로우 등 20명)
  const base=charName(cp).replace(/_avg$/,'');if(!im.dataset.std&&base!==charName(cp)){im.dataset.std='1';im.src=ART+'character/'+base+'/lpic_'+base+'/lpic_'+base+'.webp';return}
  w.classList.add('miss');w.dataset.name=path.replace(/_avg$/,'');soloFace(S.imgs.get(id))};w.style.zIndex=String(100+(id%100))}
 let fit=null,face=null;if(isBg)w.append(im);else{fit=el('div','avg-fit');face=new Image();face.className='avg-face';face.alt='';face.hidden=true;fit.append(im,face);w.append(fit)}
 (isBg?S.bg:S.cl).append(w);
 o={id,isBg,w,path,im,fit,face,faceId:0,name:isBg?'':charName(def.imgPathBoy&&profGender()==='m'?def.imgPathBoy:path),avgName:isBg?'':charName(path),alpha:0,posId:3,dark:false,scale:1,pos:[0,0],flip:false};S.imgs.set(id,o);if(!isBg&&BODY_TINT[o.name])fit.style.filter=BODY_TINT[o.name];if(!isBg){layoutChar(o);im.addEventListener('load',()=>layoutChar(o))}apply(o,0);void w.offsetWidth;return o}
function apply(o,dur){const w=o.w;
 if(o.isVid){if(o.alpha>0.01){if(o.v.paused)o.v.play().catch(()=>{})}else if(!dur)o.v.pause()}
 // 번쩍임(번개)은 광과민성 때문에 검정으로 · 최대 70% · 0.25초보다 빠르게 안 바뀜 (움직임 줄이기 켜면 30%)
 // 게임 번개 영상은 켜져 있는 동안 가끔 번쩍이는 영상 → 켜질 때 한 번만 검정으로 어두워졌다 돌아옴(화면을 계속 덮지 않음)
 if(o.isFx){w.style.opacity='0';const on=o.alpha>0.05;if(on&&!o.lit&&dur!==0)pulse(RM()?.2:.55,1.1);o.lit=on;return}
 w.style.transitionDuration=(dur||0)+'s';
 w.style.opacity=String(o.alpha);
 if(!o.isBg){const r=posOf(o,o.posId);const B=o.box||Math.abs(r[2])*AVG_S;w.style.setProperty('--x',(960+r[0])+'px');w.style.top=(AVG_Y0-r[1]-B/2)+'px';o.pflip=r[4]<0}
 w.classList.toggle('dark',!!o.dark);
 w.style.setProperty('--tf','translate('+o.pos[0]+'px,'+(-o.pos[1])+'px) scale('+((!!o.flip!==!!o.pflip)?-o.scale:o.scale)+','+o.scale+')')}
// 바로 맞추기 (되감기 · 로그 · 이어 보기): timeline 의 그 줄 상태
function syncTo(st){st=st||{backgrounds:[],characters:[]};
 const pathId=new Map([...defs()].filter(([,d])=>d.imgType===2||d.imgType===1||d.imgType===4).map(([id,d])=>[d.imgPath,id]));
 const on=new Map();
 (st.backgrounds||[]).forEach((p,i)=>{const id=pathId.get(p)??('bg:'+p);const o=node(id,{path:p,_bg:true,imgType:2});if(o){o.w.style.zIndex=String(i+1);on.set(id,{})}});
 for(const c of st.characters||[]){const o=node(c.imgId,{path:c.path,imgType:3});if(o)on.set(c.imgId,c)}
 for(const o of S.imgs.values()){const c=on.get(o.id);if(c){o.alpha=1;if(!o.isBg){o.posId=c.posId||3;o.dark=!!c.dark}}else o.alpha=0;o.scale=1;o.pos=[0,0];o.w.classList.remove('shake');apply(o,0)}
 S.bgKey=JSON.stringify(st)}
// 연출 재생: stageRaw.imgTween = [{imgId, delay, duration, alpha, posId, isDark, shake, scale[], pos[], rot[], dissolve}]
function tween(list){let end=0;const k=1/S.speed;
 for(const t of list||[]){if(!t||typeof t!=='object'||t.imgId==null)continue;const o=node(t.imgId);if(!o)continue;
  const delay=(+t.delay||0)*k,dur=(+t.duration||0)*k;end=Math.max(end,delay+dur);
  const run=()=>{if(!root)return;
   if(t.alpha!=null)o.alpha=+t.alpha;if(t.posId!=null&&!o.isBg)o.posId=t.posId;if(t.isDark!=null)o.dark=!!t.isDark;
   if(Array.isArray(t.scale))o.scale=+t.scale[0]||1;if(Array.isArray(t.pos))o.pos=[+t.pos[0]||0,+t.pos[1]||0];if(Array.isArray(t.rot))o.flip=Math.abs(+t.rot[1]||0)>=90;
   // 자리 이동은 순간이동 대신 미끄러지게, 처음 나타날 때 자리는 바로
   apply(o,dur);
   if(t.shake&&!RM()){o.w.style.setProperty('--shk',(t.shakeIntensity||t.shakeIntesity||2)*6+'px');o.w.style.setProperty('--shd',Math.max(.15,dur||.4)+'s');o.w.classList.remove('shake');void o.w.offsetWidth;o.w.classList.add('shake')}};
  if(delay>0)S.tw.push(setTimeout(run,delay*1000));else run()}
 return end}
function clearTw(){(S.tw||[]).forEach(clearTimeout);S.tw=[]}
// 흰 바탕(1)도 검정으로 (번쩍임 방지)
function bgColor(c){S.stage.style.background={1:'#000000',2:'#000000',3:'#000000'}[c]||'#0b0c10'}
// 화면 효과 단계 (처음 들어올 때 고름): on 기본 · low 약하게 · off 끄기. 기기에서 「움직임 줄이기」를 켜 두면 최소 low
const FXV=()=>{const v=get('avgFx','on');return v==='off'?0:(v==='low'||matchMedia('(prefers-reduced-motion: reduce)').matches)?1:2};
const RM=()=>FXV()<2;
// 화면 효과 (ppv): 채도(cg.saturation) · 방사 흐림(rRgbSTween) 은 이어지는 상태, 초점 흐림(dofTween) 은 한 번
function fxApply(f,dur){const sat=Math.max(0,(100+(f&&f.sat||0))/100),bl=FXV()?Math.min(6,(f&&f.rgb||0)*6):0;
 for(const L2 of [S.bg,S.cl]){L2.style.transition='filter '+(dur||0)+'s';L2.style.filter=(sat!==1?'saturate('+sat+') ':'')+(bl?'blur('+bl+'px)':'')||'none'}}
function dof(t){if(RM())return;const d=Math.max(.3,(t.duration||1)/S.speed),f=S.pages[S.i]&&S.pages[S.i].fx,sat=Math.max(0,(100+(f&&f.sat||0))/100);S.bg.style.transition='none';S.bg.style.filter='saturate('+sat+') blur('+(t.startValue||1)*8+'px)';void S.bg.offsetWidth;fxApply(f,d)}
// 타격 효과(FXP_AVG_Hit…): 하얀 번쩍임 대신 검정으로 살짝 어두워졌다 돌아옴 + 작은 흔들림
function pulse(op,d){if(!S.flash||!FXV())return;const f=S.flash;f.style.transition='opacity .12s';f.style.opacity=String(op);clearTimeout(S.pt);S.pt=setTimeout(()=>{f.style.transition='opacity '+(d/Math.min(S.speed,2))+'s';f.style.opacity='0'},140)}
function hit(){pulse(RM()?.15:.4,.45);
 if(!RM()){S.cl.classList.remove('shake');S.cl.style.setProperty('--shk','8px');S.cl.style.setProperty('--shd','.3s');void S.cl.offsetWidth;S.cl.classList.add('shake')}}
function show(){
 clearTimeout(S.timer);clearTimeout(S.typeWait);clearTw();expand();const pg=S.pages[S.i];
 S.choiceBox.replaceChildren();S.choiceBox.classList.remove('on');
 if(!pg){end();return}
 // 바로 앞 줄에서 한 칸 넘어왔고 그 블록의 첫 줄이면 → 연출 재생, 아니면 → 그 줄 상태로 바로
 const step=S.prevI===S.i-1,first=pg.b&&pg.u&&(pg.b.units||[])[0]===pg.u,sr=pg.b?.stageRaw;S.prevI=S.i;
 let wait=0;
 if(step&&first&&sr&&(sr.imgTween||sr.bgColor!=null)){if(sr.bgColor!=null)bgColor(sr.bgColor);wait=tween(sr.imgTween)}
 else if(!(step&&!first))syncTo(pg.stage);
 if(step&&first&&sr){fxApply(pg.fx,sr.ppv&&sr.ppv.rRgbSTween?(sr.ppv.rRgbSTween.duration||.6)/S.speed:.4);if(sr.ppv&&sr.ppv.dofTween)dof(sr.ppv.dofTween);
  if(sr.effect&&JSON.stringify(sr.effect).includes('Hit'))hit()}
 else if(!(step&&!first))fxApply(pg.fx,0);
 facesFrom(pg);
 if(pg.choice){showChoice(pg);return}
 if(pg.bgm&&typeof bgmPlay==='function'&&get('avgBgm',true)&&A.bgmPlaying!==pg.bgm)bgmPlay(pg.bgm);
 S.box.classList.toggle('narr',!pg.name);S.box.classList.toggle('action',pg.kind==='action');S.nm.textContent=pg.name;
 // 연출이 길면 글자는 조금 뒤에 (최대 1.2초)
 S.tx.textContent='';S.next.classList.remove('on');const tw=Math.min(wait,1.2);if(tw>0.05)S.typeWait=setTimeout(()=>type(pg.text),tw*1000);else type(pg.text);
}
function type(t){S.full=t;S.shown=0;S.tx.textContent='';S.next.classList.remove('on');clearInterval(S.typing);
 const cps=40*S.speed,step=Math.max(1,Math.round(cps/60));
 S.typing=setInterval(()=>{S.shown=Math.min(t.length,S.shown+step);S.tx.textContent=t.slice(0,S.shown);if(S.shown>=t.length)doneTyping()},1000/60)}
function doneTyping(){clearInterval(S.typing);S.typing=null;S.tx.textContent=S.full;S.next.classList.add('on');if(S.auto)schedule()}
function schedule(){clearTimeout(S.timer);const ms=Math.max(600,(900+S.full.length*55)/S.speed);S.timer=setTimeout(()=>{if(S.auto&&!S.panelOpen)advance()},ms)}
function advance(){if(!root||S.panelOpen)return;const pg=S.pages[S.i];if(pg&&pg.choice)return;if(S.typing){doneTyping();return}S.i++;show()}
function back(){if(S.i>0){S.i--;while(S.i>0&&S.pages[S.i].choice)S.i--;show()}}
function showChoice(pg){
 const n=pg.choice,info=S.d.blocks[n.choice]?.choice,opts=(info?.options||[]).filter(o=>!o.exit||true);
 S.tx.textContent='';S.nm.textContent='';S.box.classList.add('narr');S.next.classList.remove('on');
 S.choiceBox.classList.add('on');
 for(const o of opts){const g=typeof gz==='function'?gz(o):o;const b=el('button','avg-opt',String(g.displayText||g.rawText||L('선택')).trim());b.type='button';
  b.onclick=e=>{e.stopPropagation();const path=((n.options||[]).find(x=>x.index===o.index)||{}).path||[];
   const said=String(g.displayText||g.rawText||'').trim();
   const extra=[];if(said&&!o.exit)extra.push({sel:said});
   S.pages.splice(S.i+1);S.q=[...path,...(n.continueAt===null?[]:S.q)];
   if(said&&!o.exit){S.pages.push({b:{kind:'dialogue',speaker:{isProfessor:true}},text:said.replace(/^\(([\s\S]*)\)$/,'$1'),name:/^\(.*\)$/.test(said)?'':nick(),stage:pg.stage,kind:'dialogue'})}
   S.i++;show()};
  S.choiceBox.append(b)}
}
function end(){
 S.box.classList.add('narr');S.nm.textContent='';S.tx.textContent=L('— 기록 끝 —');S.next.classList.remove('on');
 const n=episodeNeighbors(S.id);const row=el('div','avg-endrow');
 if(n.next){const b=el('button','avg-opt',L('다음편')+' ▶');b.type='button';b.onclick=e=>{e.stopPropagation();goEp(1)};row.append(b)}
 const c=el('button','avg-opt',L('닫기'));c.type='button';c.onclick=e=>{e.stopPropagation();close()};row.append(c);
 S.choiceBox.replaceChildren(row);S.choiceBox.classList.add('on');
}
// 스킵 = 끝까지 → 요약 글이 있으면 요약 창, 없으면 바로 다음편 / 이전 · 다음편 = 요약 없이 바로
function skip(){const t=S.d.meta?.description||'';if(goodSummary(t))openSummary(t);else goEp(1,true)}
function openSummary(t){const p=panel(L('회차 요약'));const ctx=typeof episodeDisplayContext==='function'?episodeDisplayContext(S.id):{};
 p.append(el('div','avg-sum-ep',ctx.breadcrumb||''),el('h4','',ctx.title||''),el('p','avg-sum',cleanTags(t)));
 const cast=[...new Set(S.d.timeline.flatMap(n=>(n.stage?.characters||[]).map(c=>c.path)))].slice(0,10);
 if(cast.length){const r=el('div','avg-sum-cast');for(const c of cast){const im=new Image();im.alt='';im.src=charURL(c);im.onerror=()=>im.remove();r.append(im)}p.append(r)}
 const row=el('div','avg-endrow');const n=episodeNeighbors(S.id);
 if(n.next){const b=el('button','avg-opt',L('다음편')+' ▶');b.type='button';b.onclick=()=>goEp(1);row.append(b)}
 const c=el('button','avg-opt',L('계속 보기'));c.type='button';c.onclick=closePanel;row.append(c);p.append(row)}
function goEp(dir,fromSkip){const n=episodeNeighbors(S.id);const id=dir>0?n.next:n.prev;if(!id){if(fromSkip){S.i=S.pages.length;S.q=[];end()}return}
 const keep={auto:S.auto};close(true);Promise.resolve(openEpisode(id)).then(()=>{if(A.current===id)open(id)})}
function panel(title){closePanel();S.panelOpen=true;S.panel.replaceChildren();S.panel.classList.remove('hidden');clearTimeout(S.timer);
 const h=el('div','avg-panel-head');h.append(el('strong','',title));const x=el('button','avg-btn','✕');x.type='button';x.onclick=e=>{e.stopPropagation();closePanel()};if(!S.panelLock)h.append(x);
 const body=el('div','avg-panel-body');S.panel.append(h,body);S.panel.onclick=e=>e.stopPropagation();return body}
// 처음 들어올 때: 교수 · 화면 효과(광과민성)를 꼭 골라야 닫힘. 막대의 ⚙ 로 다시 열기
function openSetup(first){S.panelLock=!!first;root.classList.toggle('locked',!!first);const body=panel(L('연출 보기 설정'));const pick={g:first?null:get('profGender',null),fx:first?null:get('avgFx',null)};
 const row=(title,note,key,opts)=>{const sec=el('div','avg-set');sec.append(el('h4','',L(title)));if(note)sec.append(el('p','avg-set-note',L(note)));const r=el('div','avg-set-opts');
  for(const [v,lab,sub] of opts){const b=el('button','avg-set-opt'+(pick[key]===v?' on':''));b.type='button';b.append(el('strong','',L(lab)));if(sub)b.append(el('small','',L(sub)));b.onclick=e=>{e.stopPropagation();pick[key]=v;r.querySelectorAll('.avg-set-opt').forEach(x=>x.classList.toggle('on',x===b));sync()};r.append(b)}
  sec.append(r);body.append(sec)};
 // 교수: 사용자 창과 같은 모양 (이름 + 모습 그림 두 장)
 {const sec=el('div','avg-set');sec.append(el('h4','',L('교수')));const nr=el('label','avg-set-name');nr.append(el('span','',L('교수 이름')));const nm=el('input');nm.type='text';nm.maxLength=16;nm.placeholder=L('교수');nm.value=get('nickname','')||'';nm.onclick=e=>e.stopPropagation();nm.onkeydown=e=>e.stopPropagation();nr.append(nm);sec.append(nr,el('p','avg-set-note',L('대사 속 「교수」 호칭이 이 이름으로 바뀌어 표시됩니다.')));
  const r=el('div','avg-set-profs');for(const [v,img,lab] of [['f','prof_a','여성 교수'],['m','prof_b','남성 교수']]){const b=el('button','avg-set-prof'+(pick.g===v?' on':''));b.type='button';b.title=L(lab);b.setAttribute('aria-label',L(lab));const im=new Image();im.alt='';im.src=new URL('/assets/img/'+img+'.webp',location.origin).href;b.append(im);
   b.onclick=e=>{e.stopPropagation();pick.g=v;r.querySelectorAll('.avg-set-prof').forEach(x=>x.classList.toggle('on',x===b));sync()};r.append(b)}
  sec.append(el('div','avg-set-sub',L('교수 모습')),r);body.append(sec);pick.nm=nm}
 row('화면 효과','광과민성 발작 주의: 번쩍이는 연출은 모두 검정으로 바꿔 두었어요. 불편하면 줄이거나 꺼 주세요.','fx',[['on','기본','검정 번쩍임 · 흔들림 · 흐림'],['low','약하게','번쩍임을 더 옅게 · 흔들림 없음'],['off','끄기','번쩍임 · 흔들림 · 흐림 모두 없음']]);
 const ok=el('button','avg-set-ok',L('확인'));ok.type='button';body.append(ok);
 function sync(){ok.disabled=!(pick.g&&pick.fx)}sync();
 ok.onclick=e=>{e.stopPropagation();if(ok.disabled)return;const nv=pick.nm.value.trim(),gChanged=pick.g!==get('profGender','f')||(nv||'')!==(get('nickname','')||'');set('profGender',pick.g);if(nv)set('nickname',nv);set('avgFx',pick.fx);set('avgSetup',1);S.panelLock=false;root.classList.remove('locked');closePanel();
  if(gChanged&&S.id){const i=S.i;open(S.id);if(i)window.avgJump(i)}else{fxApply(S.pages[S.i]&&S.pages[S.i].fx,0);if(!S.started){S.started=1;show()}}}}
function closePanel(){S.panelOpen=false;if(S.panel)S.panel.classList.add('hidden');if(S.auto&&!S.typing)schedule()}
function openLog(){const p=panel(L('로그'));
 for(let k=0;k<=Math.min(S.i,S.pages.length-1);k++){const pg=S.pages[k];if(pg.choice)continue;const r=el('button','avg-log-row');r.type='button';if(pg.name)r.append(el('b','',pg.name));r.append(el('span','',pg.text));if(k===S.i)r.classList.add('now');
  r.onclick=()=>{closePanel();S.i=k;show()};p.append(r)}
 requestAnimationFrame(()=>{const now=p.querySelector('.now');if(now)now.scrollIntoView({block:'center'})})}
function fullscreen(){const f=document.fullscreenElement;if(f)document.exitFullscreen?.();else root.requestFullscreen?.().catch(()=>{})}
function onKey(e){if(!root)return;const k=e.key;
 if(k==='Escape'){if(S.panelLock)return;if(S.panelOpen)closePanel();else if(!document.fullscreenElement)close();return}
 if(S.panelOpen)return;
 if(k===' '||k==='Enter'){e.preventDefault();advance()}else if(k==='ArrowLeft'){e.preventDefault();back()}else if(k==='ArrowRight'){e.preventDefault();advance()}
 else if(k==='a'||k==='A'){S.bAuto.click()}else if(k==='l'||k==='L'){openLog()}else if(k==='f'||k==='F'){fullscreen()}}
function close(silent){clearInterval(S.typing);clearTimeout(S.timer);S.typing=null;document.removeEventListener('keydown',onKey);removeEventListener('resize',fit);
 if(document.fullscreenElement&&root&&root.contains(document.fullscreenElement))document.exitFullscreen?.();
 if(root){root.remove();root=null;document.body.classList.remove('avg-open')}clearTw();clearTimeout(S.typeWait);S.imgs=new Map();S.bgKey=null}
window.avgOpen=open;
})();

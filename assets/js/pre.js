// v1.9.35 첫 화면 번쩍임 막기: app.js(뒤에 불러옴)보다 먼저 저장된 테마를 body 에 붙임. app.js 의 currentTheme 과 같은 규칙
(function(){try{
 var g=function(k){try{var v=localStorage.getItem('42lab.'+k);return v===null?null:JSON.parse(v)}catch(e){return null}};
 var SKY=[['sky01','04:30'],['sky02','05:45'],['sky03','06:30'],['sky04','07:30'],['sky05','10:30'],['sky06','14:30'],['sky07','17:00'],['sky08','18:10'],['sky09','18:40'],['sky10','20:30']];
 var BASE={sky01:'dark',sky02:'dark',sky03:'dark',sky04:'light',sky05:'light',sky06:'light',sky07:'light',sky08:'dark',sky09:'dark',sky10:'dark'};
 var ok=['light','dim','dark','system'].concat(SKY.map(function(x){return x[0]}));
 var b=g('brightness'),m;if(b==='dim')m='dark';else if(b&&b!=='custom')m=b;else{var t=g('theme');m=t==='dim'?'dark':(ok.indexOf(t)>=0?t:'sky10')}
 if(m==='system'){var d=new Date(Date.now()+9*3600e3),n=d.getUTCHours()*60+d.getUTCMinutes();m='sky10';for(var i=0;i<SKY.length;i++){var p=SKY[i][1].split(':');if(n>=(+p[0])*60+(+p[1]))m=SKY[i][0]}}
 document.body.className=BASE[m]?BASE[m]+' '+m:m;
}catch(e){}})();

import {state} from './kingdom.js';
import {sprite} from './lumi-art.js';
import {smooth} from './lumi-motion.js';
import {slot} from './journey.js';

// v103: 첫 화면은 '왕국 광장'이에요. 광장에서 두 마을, 루미네 집, 미션 캠프 중 한 곳을 고르고,
// 마을에 들어가면 그 마을의 게임만 보여요. 배경은 그림이고 루미와 이름표, 건물만 위에 얹어요.
const ART='scene-art/town/';
const by=id=>document.getElementById(id),home=by('roomEntrance'),lobby=by('lobby');
const elm=(tag,cls,parent,text)=>{
 const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;
 if(tag==='button')el.type='button';
 parent?.append(el);return el;
};

// 새 게임을 연결할 때는 아래 목록에서 open:false를 지우고 이름을 바꾸면 문이 열려요.
const GAMES={
 chess:{name:'체스',place:'새벽 종탑 안뜰',town:'duel'},
 reversi:{name:'리버시',place:'해달 정원',town:'duel'},
 gomoku:{name:'오목',place:'다섯송이 꽃밭',town:'duel'},
 go:{name:'바둑',place:'대숲 연못',town:'duel'},
 janggi:{name:'장기',place:'기와골 한옥 마을',town:'duel'},
 workshop:{name:'보석 공방',place:'호박등 광산 공방',town:'duel'},
 maze:{name:'보물 미로',place:'별등 탐험길',town:'explore'},
 memory:{name:'짝맞추기',place:'별먼지 다락방',town:'explore'},
 coloring:{name:'색칠하기',place:'무지개 화실',town:'explore'},
 jigsaw:{town:'explore',open:false},
 music:{town:'explore',open:false},
 bakery:{town:'explore',open:false}
};
const PLAZA={
 duel:{name:'대결 마을',place:'누구랑 겨뤄 볼까?'},
 explore:{name:'탐험 마을',place:'혼자서 떠나 볼까?'},
 kingdom:{name:'루미네 집',place:'내 왕국 꾸미기'},
 camp:{name:'미션 캠프',place:'오늘은 뭘 해 볼까?'}
};
const TITLES={plaza:'왕국 광장',duel:'대결 마을',explore:'탐험 마을'};

// 좌표는 모두 원본 그림의 픽셀이에요. 가로 그림 2576×1449, 세로 그림 1449×2576.
// spot: 루미가 서는 곳 / via: 광장이나 마을 입구에서 그곳까지 걷는 길 / tag: 이름표 자리
// plot: 건물이 서는 집터 [가운데 x, 가운데 y, 반지름]
const SCENES={
 plaza:{
  wide:{size:[2576,1449],start:[1288,1130],lumi:300,crop:[.07,.03,.1],spots:{
   duel:{spot:[470,905],via:[[950,1060],[740,1000]],tag:[432,1010],hit:[110,240,590,760]},
   explore:{spot:[2195,870],via:[[1640,1060],[1880,985]],tag:[2150,985],hit:[1880,290,680,700]},
   kingdom:{spot:[985,600],via:[[985,960],[925,830],[1010,690]],tag:[950,655],hit:[745,175,445,470]},
   camp:{spot:[1665,600],via:[[1590,960],[1650,830],[1560,690]],tag:[1650,665],hit:[1390,215,480,440]}}},
  tall:{size:[1449,2576],start:[725,2010],lumi:285,crop:[.09,.1,.13],spots:{
   duel:{spot:[352,1430],via:[[520,1790],[440,1620]],tag:[330,1530],hit:[50,790,510,700]},
   explore:{spot:[1185,1390],via:[[940,1790],[1030,1590]],tag:[1130,1500],hit:[870,880,570,640]},
   kingdom:{spot:[490,795],via:[[500,1790],[500,1610],[610,1440],[728,1250],[728,1010],[640,890]],tag:[450,858],hit:[180,330,515,490]},
   camp:{spot:[1060,805],via:[[950,1790],[950,1610],[840,1440],[728,1250],[728,1010],[850,890]],tag:[1060,878],hit:[780,395,510,460]}}}
 },
 duel:{
  wide:{size:[2576,1449],start:[1288,1385],lumi:235,crop:[.14,.03,.02],spots:{
   chess:{plot:[680,652,245],spot:[850,765],via:[[1288,1190],[1010,1080],[960,960],[1060,865]]},
   reversi:{plot:[1288,600,236],spot:[1370,715],via:[[1288,1190],[1010,1080],[960,960],[1070,850],[1200,790]]},
   gomoku:{plot:[1896,652,245],spot:[1730,765],via:[[1288,1190],[1566,1080],[1616,960],[1516,865]]},
   go:{plot:[557,1055,293],spot:[790,1200],via:[[1080,1325],[930,1260]]},
   janggi:{plot:[1288,985,282],spot:[1420,1140],via:[[1288,1215]]},
   workshop:{plot:[2020,1055,293],spot:[1790,1200],via:[[1500,1325],[1650,1260]]}}},
  tall:{size:[1449,2576],start:[725,2395],lumi:230,crop:[.06,.18,.06],spots:{
   chess:{plot:[434,815,220],spot:[590,960],via:[[728,2150],[728,1560],[728,1060]]},
   reversi:{plot:[1015,815,220],spot:[865,960],via:[[728,2150],[728,1560],[728,1060]]},
   gomoku:{plot:[345,1300,253],spot:[530,1470],via:[[728,2150],[728,1600]]},
   go:{plot:[1104,1300,253],spot:[930,1470],via:[[728,2150],[728,1600]]},
   janggi:{plot:[322,1920,277],spot:[430,2200],via:[[560,2370]]},
   workshop:{plot:[1125,1920,277],spot:[1040,2200],via:[[900,2370]]}}}
 },
 explore:{
  wide:{size:[2576,1449],start:[1288,1385],lumi:235,crop:[.2,.06,.03],spots:{
   jigsaw:{plot:[752,638,207],spot:[880,745],via:[[1240,1190],[1035,1075],[950,960],[1050,825]]},
   music:{plot:[1288,528,200],spot:[1288,640],via:[[1240,1190],[1035,1075],[950,960],[1050,825],[1200,770]]},
   bakery:{plot:[1823,638,207],spot:[1690,745],via:[[1240,1190],[1035,1075],[950,960],[1050,825],[1240,775],[1500,790]]},
   maze:{plot:[604,985,230],spot:[735,1130],via:[[1110,1290],[920,1215]]},
   memory:{plot:[1288,953,226],spot:[1370,1080],via:[[1260,1220],[1300,1120]]},
   coloring:{plot:[1967,985,232],spot:[1840,1130],via:[[1450,1285],[1640,1210]]}}},
  tall:{size:[1449,2576],start:[725,2445],lumi:230,crop:[.1,.19,.05],spots:{
   jigsaw:{plot:[552,897,210],spot:[600,1070],via:[[740,2150],[740,1700],[740,1260]]},
   music:{plot:[1077,910,210],spot:[1020,1080],via:[[740,2150],[740,1700],[740,1260],[880,1175]]},
   bakery:{plot:[396,1415,224],spot:[470,1610],via:[[740,2150],[740,1720],[620,1680]]},
   maze:{plot:[1087,1415,224],spot:[1010,1610],via:[[740,2150],[740,1720],[870,1690]]},
   memory:{plot:[390,1960,233],spot:[470,2180],via:[[720,2330],[620,2290]]},
   coloring:{plot:[1100,1960,233],spot:[1020,2180],via:[[740,2330],[870,2260]]}}}
 }
};
const petSizes={chick:.31,cat:.39,bunny:.42,fox:.4,unicorn:.5,babydragon:.45};

// ---------- 화면 뼈대 ----------
const board=elm('section','town',home),backdrop=elm('div','town-backdrop',board),map=elm('section','town-map',board);
map.setAttribute('aria-label','왕국 광장');
const frame=elm('div','town-frame',map);
const picture=elm('img','town-picture',frame);picture.alt='';picture.decoding='async';
const layer=elm('div','town-spots',frame);
const pet=elm('img','town-pet',frame);pet.alt='';pet.hidden=true;
const hero=elm('div','town-hero',frame);hero.setAttribute('aria-hidden','true');
const veil=elm('div','town-veil',board);veil.setAttribute('aria-hidden','true');
const top=elm('div','town-top',board);
const back=elm('button','town-back',top,'‹ 광장');back.onclick=()=>show('plaza');
const title=elm('h2','town-title',top);
const bar=elm('div','town-bar',board);
const resume=elm('button','town-resume',bar);
const list=elm('button','town-list',bar,'게임 목록');
const tip=elm('p','town-tip',board);tip.setAttribute('aria-live','polite');tip.hidden=true;

const makeDialog=(cls,label)=>{
 const d=elm('dialog','town-menu '+cls,home);d.setAttribute('aria-label',label);
 elm('h2','',d,label);
 const grid=elm('div','town-grid',d);
 const close=elm('button','town-close',d,'닫기');close.onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 return {d,grid};
};
const catalog=makeDialog('town-catalog','게임 목록');
for(const [id,g] of Object.entries(GAMES)){
 if(g.open===false)continue;
 const b=elm('button','',catalog.grid);
 const im=elm('img','',b);im.alt='';im.loading='lazy';im.src=ART+'house-'+id+'.webp';
 elm('span','',b,g.name);
 b.onclick=()=>finish(id);
}
list.onclick=()=>catalog.d.showModal();
const camp=makeDialog('town-camp','미션 캠프');
const missions={};
for(const [id,name] of [['map','모험 지도'],['daily','오늘의 퍼즐']]){
 const b=elm('button','mission '+id,camp.grid);
 elm('span','mission-art',b).setAttribute('aria-hidden','true');
 elm('strong','',b,name);missions[id]=elm('small','',b);
 b.onclick=()=>{camp.d.close();document.querySelector('.'+id+'-door').click()};
}

// ---------- 상태 ----------
let scene='plaza',tall=null,active=false,raf=0,last=0;
let at='start',pos=null,yaw=0,walk=null,trail=[],petFacing=1;
const lastGame=()=>slot('last-game');
const plan=()=>SCENES[scene][tall?'tall':'wide'];
const spots=new Map();

function build(){
 const p=plan(),[w,h]=p.size;
 spots.clear();layer.replaceChildren();
 picture.src=backdropUrl(scene,tall);
 backdrop.style.backgroundImage='url('+backdropUrl(scene,tall)+')';
 board.dataset.scene=scene;
 map.setAttribute('aria-label',TITLES[scene]);
 title.textContent=TITLES[scene];
 back.hidden=scene==='plaza';title.hidden=scene==='plaza';
 // 뒤에 있는 건물부터 그려야 앞 건물이 겹친 자리에서 먼저 눌려요.
 for(const [id,s] of Object.entries(p.spots).sort(([,a],[,b])=>(a.plot?.[1]??0)-(b.plot?.[1]??0))){
   const info=GAMES[id]??PLAZA[id],closed=info.open===false;
   const b=elm('button','town-spot'+(s.plot?' house':' gate')+(closed?' closed':''),layer);
   b.dataset.place=id;
   if(s.plot){
     const [cx,cy,r]=s.plot,size=1.68*r;
     b.style.cssText=`left:${(cx-size/2)/w*100}%;top:${(cy+.46*r-size)/h*100}%;width:${size/w*100}%;height:${size/h*100}%`;
     const im=elm('img','town-house',b);im.alt='';im.src=ART+'house-'+id+'.webp';im.style.zIndex=Math.round((cy+.46*r)/10);
   }else{
     const [x,y,bw,bh]=s.hit;
     b.style.cssText=`left:${x/w*100}%;top:${y/h*100}%;width:${bw/w*100}%;height:${bh/h*100}%`;
   }
   const plate=elm('span','town-plate',b);
   if(closed)elm('strong','',plate,'곧 열려요');
   else{elm('strong','',plate,info.name);elm('small','',plate,info.place)}
   if(s.tag){
     const [x,y,bw,bh]=s.hit;
     plate.style.left=(s.tag[0]-x)/bw*100+'%';plate.style.top=(s.tag[1]-y)/bh*100+'%';
   }
   b.setAttribute('aria-label',closed?'준비 중인 건물 · 곧 열려요':info.name+' · '+info.place);
   b.onclick=()=>go(id);
   spots.set(id,b);
 }
 if(scene==='plaza'){
   const hint=elm('button','town-hint',layer,'오늘의 퍼즐이 기다려요!');
   const [x,y,bw]=p.spots.camp.hit;
   hint.style.left=(x+bw*.42)/w*100+'%';hint.style.top=(y-14)/h*100+'%';
   hint.onclick=()=>document.querySelector('.daily-door').click();
 }
 refresh();
}
const backdropUrl=(s,t)=>ART+s+(t?'-tall':'-wide')+'.webp';
function refresh(){
 const st=state();
 const hint=layer.querySelector('.town-hint');
 if(hint)hint.hidden=!document.querySelector('.daily-door.ready');
 for(const id of ['map','daily'])missions[id].textContent=document.querySelector('.'+id+'-door small')?.textContent??'';
 camp.grid.querySelector('.daily').classList.toggle('ready',!!document.querySelector('.daily-door.ready'));
 const size=petSizes[st.pet];
 if(!size)pet.removeAttribute('src');
 else if(pet.dataset.pet!==st.pet)pet.src='pet-'+st.pet+'-wear.png';
 pet.dataset.pet=size?st.pet:'';
 pet.hidden=!size;
 const id=lastGame().read(),g=GAMES[id];
 resume.hidden=scene!=='plaza'||!g||g.open===false;
 if(g){resume.textContent='';elm('span','',resume,'▶').setAttribute('aria-hidden','true');elm('b','',resume,g.name);resume.append(' 이어서 하기');resume.onclick=()=>finish(id)}
}
document.addEventListener('kingdom:change',refresh);

// ---------- 크기 맞추기 ----------
function layout(){
 // 머리글 높이는 기기마다 달라서, 남은 화면 높이에 딱 맞춰요.
 const room=innerHeight-(board.getBoundingClientRect().top+scrollY);
 if(room>200)board.style.height=Math.round(room)+'px';
 const W=map.clientWidth,H=map.clientHeight;
 if(!W||!H)return;
 const next=W/H<1;
 if(next!==tall){
   const keep=at;
   tall=next;stop();build();
   at=plan().spots[keep]?keep:'start';pos=spotOf(at);
 }
 const p=plan(),[w,h]=p.size,[cx,ct,cb]=p.crop;
 // 화면을 가득 채우되, 건물이 잘리지 않는 만큼만 가장자리를 잘라요. 남는 곳은 흐린 배경이 채워요.
 const scale=Math.min(Math.max(W/w,H/h),W/(w*(1-cx)),H/(h*(1-ct-cb)));
 const fw=w*scale,fh=h*scale,over=fh-H;
 frame.style.width=fw+'px';frame.style.height=fh+'px';
 frame.style.left=(W-fw)/2+'px';
 frame.style.top=(over>0?-over*ct/(ct+cb):-over)+'px';
 board.classList.toggle('open-sky',over<-2);board.classList.toggle('open-side',fw<W-2);
 frame.classList.toggle('compact',fw<700||H<430);
 paint();
}
const spotOf=id=>id==='start'?plan().start:plan().spots[id]?.spot??plan().start;

// ---------- 루미와 반려동물 그리기 ----------
function depth(y){const [,h]=plan().size;return scene==='plaza'?.62+.42*y/h:.8+.25*y/h}
function paint(name='Idle',phase=0){
 if(!pos||tall===null)return;
 const p=plan(),[w,h]=p.size,size=p.lumi*depth(pos[1]);
 hero.style.cssText=`left:${pos[0]/w*100}%;top:${pos[1]/h*100}%;width:${size/w*100}%;z-index:${walk||scene==='plaza'?400:Math.round(pos[1]/10)+8}`;
 sprite(hero,name,phase,yaw);
 const ratio=petSizes[pet.dataset.pet];
 if(!ratio)return;
 let q=[pos[0]+size*.42,pos[1]+size*.05],hop=0;
 if(walk&&trail.length){
   const target=performance.now()-620;
   q=(trail.find(t=>t.now>=target)??trail.at(-1)).p;
   if(Math.hypot(q[0]-pos[0],q[1]-pos[1])<size*.3)q=[q[0]+size*.22,q[1]+size*.04];
   hop=Math.abs(Math.sin(performance.now()/150))*.06;
   const dx=pos[0]-(paint.prior??pos[0]);if(Math.abs(dx)>.5)petFacing=dx>0?-1:1;paint.prior=pos[0];
 }else petFacing=1;
 pet.style.cssText=`left:${q[0]/w*100}%;top:${q[1]/h*100}%;width:${size*ratio/w*100}%!important;transform:translate(-50%,${-92-hop*100}%) scaleX(${petFacing});z-index:${walk||scene==='plaza'?399:Math.round(pos[1]/10)+7}`;
}

// ---------- 걷기 ----------
function pathTo(id){
 const p=plan(),end=p.spots[id],from=p.spots[at];
 const forward=[...end.via,end.spot];
 if(walk||!from)return [pos,...forward.slice(nearest(forward,pos))];
 // 다른 건물 앞에 서 있으면, 두 길이 갈라지는 곳까지만 되돌아가요.
 const backward=[...from.via].reverse();
 for(let i=0;i<backward.length;i++){
   const j=end.via.findIndex(v=>v[0]===backward[i][0]&&v[1]===backward[i][1]);
   if(j>=0)return [pos,...backward.slice(0,i+1),...forward.slice(j+1)];
 }
 return [pos,...backward,...(scene==='plaza'?[p.start]:[]),...forward];
}
function nearest(points,from){
 let best=0,score=Infinity;
 points.forEach((q,i)=>{const d=Math.hypot(q[0]-from[0],q[1]-from[1]);if(d<score){score=d;best=i}});
 return best;
}
function go(id){
 if(!SCENES[scene]?.wide.spots[id])return finish(id);
 if(walk?.id===id||at===id||!smooth())return finish(id);
 const points=pathTo(id),parts=[];
 let length=0;
 for(let i=1;i<points.length;i++){
   const d=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
   if(d>1){parts.push({a:points[i-1],b:points[i],d,from:length});length+=d}
 }
 if(!parts.length)return finish(id);
 trail=[];paint.prior=undefined;
 // 산책하듯 걸어요: 1초에 제 키의 1.3배쯤. 아주 먼 길만 조금 서둘러서 4초 안에 도착해요. 한 번 더 누르면 바로 들어가요.
 walk={id,parts,length,start:performance.now(),time:Math.min(4000,Math.max(900,length/(plan().lumi*1.3)*1000+350))};
 for(const [key,b] of spots)b.toggleAttribute('data-going',key===id);
 say(GAMES[id]?.open===false?'':'한 번 더 누르면 바로 들어가요');
}
function stop(){walk=null;trail=[];for(const b of spots.values())b.removeAttribute('data-going')}
// 출발·도착 15%만 부드럽게 하고, 그 사이는 같은 빠르기로 걸어요.
function stride(t){const e=.15,top=1/(1-e);return t<e?top*t*t/(2*e):t>1-e?1-top*(1-t)**2/(2*e):top*(t-e/2)}
function step(now){
 const t=Math.min(1,(now-walk.start)/walk.time),eased=stride(t),dist=eased*walk.length;
 const part=walk.parts.findLast(p=>p.from<=dist)??walk.parts[0],u=Math.min(1,(dist-part.from)/part.d);
 pos=[part.a[0]+(part.b[0]-part.a[0])*u,part.a[1]+(part.b[1]-part.a[1])*u];
 yaw=Math.round(Math.atan2(part.b[0]-part.a[0],part.b[1]-part.a[1])*4/Math.PI)*Math.PI/4;
 trail.push({now,p:pos});while(trail.length>90)trail.shift();
 paint('HomeWalk',dist/(plan().lumi*1.15)%1);
 if(t<1)return;
 const id=walk.id;yaw=0;stop();at=id;paint();
 finish(id);
}
let tipTimer;
function say(text,keep=1500){
 clearTimeout(tipTimer);tip.textContent=text;tip.hidden=!text;
 if(text)tipTimer=setTimeout(()=>{tip.hidden=true},keep);
}

// ---------- 들어가기 ----------
function finish(id){
 catalog.d.close();
 if(SCENES[scene].wide.spots[id]){at=id;pos=spotOf(id);yaw=0}
 stop();if(active)paint();
 if(GAMES[id]?.open===false)return say('아직 준비하고 있대. 조금만 기다려 줘!',2600);
 say('');
 if(id==='duel'||id==='explore')return show(id);
 if(id==='camp'){refresh();return camp.d.showModal()}
 if(id==='map'||id==='daily'||id==='kingdom')return document.querySelector('.'+id+'-door').click();
 enter(id);
}
function enter(id){
 const card=document.querySelector('#lobby [data-game="'+id+'"]');
 if(card){card.click();by('resumeBoard').click()}
 else document.querySelector('#lobby [data-activity="'+id+'"]').click();
}
let switching;
function show(next,{quick=false,focus}={}){
 clearTimeout(switching);
 const swap=()=>{
   const from=scene;
   scene=next;stop();say('');
   if(tall===null)return;
   build();
   at=focus&&plan().spots[focus]?focus:next==='plaza'&&plan().spots[from]?from:'start';
   pos=spotOf(at);yaw=0;layout();
   board.classList.remove('veiled');
   if(!quick)(next==='plaza'?spots.get(at):back)?.focus({preventScroll:true});
 };
 if(quick||!smooth()||!active){swap();board.classList.remove('veiled');return}
 board.classList.add('veiled');
 const im=new Image();im.src=backdropUrl(next,tall);
 const ready=im.decode?.().catch(()=>{})??Promise.resolve();
 switching=setTimeout(()=>Promise.race([ready,new Promise(r=>setTimeout(r,900))]).then(swap),230);
}

function tick(now){
 if(!active)return;
 raf=requestAnimationFrame(tick);
 if(walk)return step(now);
 if(now-last<90)return;
 last=now;paint('Idle',smooth()?now%4800/4800:0);
}
// 게임을 하고 나오면 그 게임이 있는 마을로, 다른 화면에서 나오면 광장으로 돌아와요.
function remember(){
 const game=!by('gameView').hidden?by('lobbyFeature').dataset.feature:!by('activityView').hidden?by('activityView').dataset.game:null;
 if(!GAMES[game])return;
 lastGame().write(game);
 landing={scene:GAMES[game].town,focus:game};
}
let landing=null;
function visible(){
 const on=!lobby.hidden&&!home.hidden;
 if(!on)remember();
 if(active===on)return;
 active=on;cancelAnimationFrame(raf);
 if(!on){stop();say('');return}
 if(landing)show(landing.scene,{quick:true,focus:landing.focus});
 landing=null;
 layout();refresh();raf=requestAnimationFrame(tick);
}
const monitor=new MutationObserver(visible);
for(const id of ['roomEntrance','lobby','gameView','activityView'])monitor.observe(by(id),{attributes:true,attributeFilter:['hidden']});
for(const id of ['kingdomView','adventureView']){
 const v=by(id);
 if(v)new MutationObserver(()=>{if(!v.hidden)landing={scene:'plaza',focus:id==='kingdomView'?'kingdom':'camp'}}).observe(v,{attributes:true,attributeFilter:['hidden']});
}
by('brandHome').addEventListener('click',()=>{
 landing=null;
 if(active)show('plaza');
 else queueMicrotask(()=>show('plaza',{quick:true}));
});
new ResizeObserver(()=>{if(active)layout()}).observe(map);
addEventListener('resize',()=>{if(active)layout()});
by('profile').addEventListener('change',()=>{landing=null;show('plaza',{quick:true});at='start';if(tall!==null)pos=spotOf(at);refresh()});
visible();
// 마을 그림은 광장이 뜬 뒤에 미리 받아 두어, 문을 열 때 기다리지 않게 해요.
addEventListener('load',()=>setTimeout(()=>{for(const s of ['duel','explore'])new Image().src=backdropUrl(s,tall)},1800));

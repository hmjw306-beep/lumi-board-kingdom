import {sprite} from './lumi-art.js';
import {journey,smooth,turn} from './lumi-motion.js';
import {availableStages,pairCounts} from './journey.js';
import {memoryStarLimit,mazeStarLimit} from './reward-rules.js';
// 모험 지도: 게임마다 단계를 길 위에 늘어놓고, 별 1~3개로 기록해요.
// 단계를 누르면 그 도전(연습·졸업 대국·컴퓨터 대국·퍼즐)이 바로 시작돼요.
import {state,activeProfile,leaveOtherScreens,starText,totalStars} from './kingdom.js';
import {mazeStages} from './treasure-maze.js';

const byId=id=>document.getElementById(id);
const CHESS_NAMES=['새싹','꼬마 기사','초보 기사','견습 기사','왕국 수비대','숙련 기사','왕실 기사','전략가','마스터','챔피언'];
const BOARD_NAMES=['새싹','입문','기초','초급','초급 도전','중급','중급 도전','상급','전략가','챔피언'];
const LEVELS=[1,2,3,4,5,6,7,8,9,10];
const STAR_RULES={
  board:['이기기','무르기 없이 이기기','무르기도 이동 안내도 없이 이기기'],
  reversi:['이기기','착수 안내 없이 이기기','안내 없이 10개 이상 차이로 이기기'],
};
export const GAMES=[
  {id:'chess',icon:'♞',name:'체스',type:'board',names:CHESS_NAMES},
  {id:'gomoku',icon:'⚫',name:'오목',type:'board',names:BOARD_NAMES},
  {id:'go',icon:'⚪',name:'바둑',type:'board',names:BOARD_NAMES},
  {id:'janggi',icon:'🏯',name:'장기',type:'board',names:BOARD_NAMES},
  {id:'reversi',icon:'🔄',name:'리버시',type:'reversi'},
  {id:'workshop',icon:'💎',name:'보석 공방',type:'workshop'},
  {id:'maze',icon:'🗝️',name:'보물 미로',type:'maze'},
  {id:'memory',icon:'🃏',name:'짝맞추기',type:'memory'},
];

function nodesFor(game){
  if(game.type==='board')return [
    {kind:'practice',icon:'📖',title:'루미와 판 위 연습',desc:'루미가 알려 주는 대로 첫 수를 둬 봐요.'},
    {kind:'graduation',icon:'🎓',title:'졸업 대국',desc:'위치 표시 없이 쉬운 컴퓨터와 한 판을 끝까지 둬요.'},
    ...LEVELS.map(level=>({kind:'match',level,icon:String(level),title:'Lv.'+level+' '+game.names[level-1],
      desc:game.names[level-1]+' 컴퓨터를 이겨 봐요.'})),
  ];
  if(game.type==='reversi')return LEVELS.map(level=>({kind:'activity',level,icon:String(level),
    title:'Lv.'+level+' 컴퓨터',desc:'리버시 Lv.'+level+' 컴퓨터를 이겨 봐요.'}));
  if(game.type==='workshop')return ['입문','기본','도전'].map((title,i)=>({kind:'activity',level:i+1,icon:String(i+1),title,desc:'컴퓨터 '+title+' 단계를 이기면 별을 받아요. 점수 차가 클수록 별이 늘어요.'}));
  if(game.type==='maze')return mazeStages.map((stage,i)=>({kind:'activity',level:i+1,icon:String(i+1),
    title:stage.name.replace(/^\d+\.\s*/,''),desc:stage.tip}));
  return Array.from({length:pairCounts.length},(_,i)=>({kind:'activity',level:i+1,icon:String(i+1),
    title:'Lv.'+(i+1)+' · 카드 '+pairCounts[i]*2+'장',desc:'카드 '+pairCounts[i]*2+'장에서 같은 보물 짝을 모두 찾아요.'}));
}

function hasKey(key){try{return localStorage.getItem(key)!==null}catch{return false}}
function progress(game,st=state()){
  const pid=activeProfile().id;
  return nodesFor(game).map(node=>{
    let stars=0,done=false;
    if(node.kind==='practice')done=(()=>{try{return localStorage.getItem('ck-first-practice-'+pid+'-'+game.id)==='done'}catch{return false}})();
    else if(node.kind==='graduation')done=hasKey('ck-graduation-'+pid+'-'+game.id);
    else{stars=st.stars[game.id+':'+node.level]??0;done=stars>0}
    return {...node,stars,done};
  });
}
function current(list){const i=list.findIndex(n=>!n.done);return i<0?list.length:i}
export function nextChallenge(){
  const last=(()=>{try{return localStorage.getItem('ck-lobby-game')}catch{return null}})();
  const order=[...GAMES].sort((a,b)=>(b.id===last)-(a.id===last));
  for(const game of order){
    const list=progress(game), i=current(list);
    if(i<list.length)return {game,node:list[i]};
  }
  return null;
}

// ---------- 화면 ----------
const view=document.createElement('section');
view.id='adventureView';view.className='kingdom-lobby';view.hidden=true;
view.setAttribute('aria-labelledby','adventureTitle');
view.innerHTML=`
  <div class="room-heading"><button type="button" data-adventure-back>‹ 홈</button><h2 id="adventureTitle">🗺️ 모험 지도</h2><span class="adventure-stars" role="status"></span></div>
  <div class="adventure-games" role="tablist" aria-label="게임 고르기"></div>
  <p class="adventure-tip"></p>
  <div class="adventure-map"><svg class="map-path" aria-hidden="true" preserveAspectRatio="none"><path class="verge"/><path class="paving"/><path class="road"/><path class="road-done"/></svg><div class="map-nodes"></div></div>`;
byId('activityView').after(view);
const tabsEl=view.querySelector('.adventure-games');
const mapEl=view.querySelector('.adventure-map');
let gameId='chess';

const ROW=118, PAD=70;
const xAt=i=>50+30*Math.sin(i*1.2);
let walkFrame;
// One vector landscape for the entire chapter, including bends between nodes.
function landscape(points){
  const height=points.at(-1)[1]+PAD;
  const land=document.createElement('div');
  land.className='map-meadow';land.setAttribute('aria-hidden','true');
  const art=[`<svg width="100%" height="100%" viewBox="0 0 640 ${height}" preserveAspectRatio="none">
   <defs>
    <linearGradient id="sod" x2="0.4" y2="1"><stop stop-color="#ecf3a5"/><stop offset=".3" stop-color="#c6e08e"/><stop offset=".91" stop-color="#99c976"/><stop offset="1" stop-color="#85b971"/></linearGradient>
    <linearGradient id="water57" x2="1" y2=".2"><stop stop-color="#84dede"/><stop offset=".52" stop-color="#6bc4d5"/><stop offset="1" stop-color="#a3e8e2"/></linearGradient>
    <linearGradient id="bank57" x2="1" y2=".4"><stop stop-color="#7cb89a"/><stop offset=".6" stop-color="#b5d981"/><stop offset="1" stop-color="#d6e895"/></linearGradient>
   </defs>
   <rect width="640" height="${height}" fill="url(#bank57)"/>`];
  const props=[],bridges=[];
  // Sample the very same cubic as the road in the 640-unit terrain viewBox.
  function crossing(i){
    const [x,y]=points[i],prev=points[i-1][0],mid=(x+prev)*3.2;
    const river=u=>y-ROW/2+12*Math.sin((u-mid)/70);
    const bank=[];
    for(let u=-10;u<=650;u+=5)bank.push(u+','+river(u));
    const deck=[];
    for(let k=0;k<=120;k++){
      const t=k/120,u=6.4*(prev+(x-prev)*t*t*(3-2*t));
      const v=y-ROW+ROW*(1.5*t*(1-t)+t**3);
      if(Math.abs(v-river(u))<27)deck.push(u.toFixed(2)+','+v.toFixed(2));
    }
    const planks=[['#71432e',41],['#f4b456',36],['#643b2c',31],['#d78d48',27],['#ffe0a0',26]];
    bridges.push('<g class="trail-bridge" transform="scale(.15625 1)">'+planks.map(([color,w],n)=>
      `<path d="M${deck.join(' L')}" style="stroke:${color};stroke-width:${w};stroke-linecap:butt;${n===4?'stroke-dasharray:5 3':''}"/>`).join('')+'</g>');
    return 'M'+bank.join(' L');
  }
  for(const [i,[x,y]] of points.entries()){
    const sign=x>50?-1:1,cx=320+sign*(174+24*Math.sin(i*1.8));
    if(i%3===1){
      const d=crossing(i);
      for(const [stroke,width] of [['#84b474',58],['#e8d8a2',51],['#54a6b8',43],['url(#water57)',39],['#b6f4ec',2]])
        art.push(`<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none"/>`);
    }
    const rx=105+18*Math.cos(i),ry=48;
    for(const [dy,color] of [[17,'#63967755'],[12,'#916453'],[7,'#bd8667'],[3,'#83ac60'],[0,'url(#sod)']])
      art.push(`<ellipse cx="${cx}" cy="${y+dy}" rx="${rx}" ry="${ry}" fill="${color}"/>`);
    for(let j=0;j<16;j++){
      const xx=320+sign*(86+202*(.5+.5*Math.sin(i*23+j*14))),yy=y+36*Math.cos(33*i+j*9);
      art.push(`<ellipse cx="${xx}" cy="${yy}" rx="4" ry="2.3" fill="${['#eff2b8','#fff3b8','#94bf64','#fdc7a9'][j%4]}"/>`);
    }
    for(const [tile,left,dy,w] of [[[0,6,1,5,3,11,1,8][i%8],cx, -19,16],[1,cx+sign*80,0,10],[2,cx-sign*68,21,8]]){
      const el=document.createElement('span');
      el.className='town-piece';
      el.style.cssText='left:'+left/6.4+'%;top:'+(y+dy)+'px;width:'+w+'%;background-position:'+tile%4*100/3+'% '+Math.floor(tile/4)*50+'%';
      props.push(el);
    }
  }
  const road=mapEl.querySelector('.map-path');
  road.querySelectorAll('.trail-bridge').forEach(el=>el.remove());
  road.insertAdjacentHTML('beforeend',bridges.join(''));
  art.push('</svg>');land.innerHTML=art.join('');land.append(...props);mapEl.prepend(land);
  function avoidLabels(){
    const labels=Array.from(mapEl.querySelectorAll('.node-label,.node-disc,.node-stars'),e=>e.getBoundingClientRect());
    const rects=props.map(e=>e.getBoundingClientRect());
    rects.forEach((a,i)=>{
      props[i].style.visibility=labels.some(b=>b.width&&b.left<a.right+5&&a.left<b.right+5&&b.top<a.bottom+5&&a.top<b.bottom+5)?'hidden':'visible';
    });
  }
  mapObserver?.disconnect();
  mapObserver=new ResizeObserver(avoidLabels);mapObserver.observe(mapEl);
  requestAnimationFrame(avoidLabels);
}
let mapObserver;
function placeTraveler(points,index){
  cancelAnimationFrame(walkFrame);
  mapEl.querySelectorAll('.map-meadow,.lumi-actor,.maze-lumi-shadow').forEach(e=>e.remove());
  landscape(points);
  const el=document.createElement('div'),shadow=document.createElement('div');
  el.className='lumi-actor';el.setAttribute('aria-label','루미');el.setAttribute('role','img');
  shadow.className='maze-lumi-shadow';mapEl.append(shadow,el);
  const [x,y]=points[index],[a,b]=points[Math.max(0,index-1)];
  const offset=x>=50?-53:53;
  function point(t){
    const u=1-t;
    return [a+(x-a)*t*t*(3-2*t),b+(y-b)*(.5*3*t*u+t*t*t),offset*t*t*t];
  }
  const pixel=([x,y,dx])=>[x*mapEl.clientWidth/100+dx,y+10];
  const walk=journey(point,pixel,el.offsetWidth/2.72);
  let start,last,stop,yaw=0;
  function tick(now){
    if(view.hidden||!el.isConnected)return;
    start??=now;last??=now;
    const moving=smooth(),step=walk(moving&&index?now-start:1e6);
    const [left,top]=pixel(step.position);
    for(const item of [el,shadow]){item.style.left=left+'px';item.style.top=top+'px'}
    yaw=turn(yaw,step.yaw,now-last);last=now;
    if(step.end){
      stop??=now;
      const ms=now-stop;
      if(moving&&index&&ms<850)sprite(el,'Arrive',ms/850,0);
      else sprite(el,'Idle',moving?ms%4800/4800:0,0);
    }else sprite(el,'Walk',step.phase,yaw);
    if(moving)walkFrame=requestAnimationFrame(tick);
  }
  walkFrame=requestAnimationFrame(tick);
}
function renderMap(scrollToCurrent=false){
  const st=state();

  tabsEl.replaceChildren(...GAMES.map(game=>{
    const list=progress(game,st), earned=list.reduce((s,n)=>s+n.stars,0);
    const b=document.createElement('button');
    b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(game.id===gameId));
    b.innerHTML='<span aria-hidden="true"></span><strong></strong><small></small>';
    b.firstChild.textContent=game.icon;
    b.querySelector('strong').textContent=game.name;
    b.querySelector('small').textContent=list.every(n=>n.done)?'완주! ⭐'+earned:list.filter(n=>n.done).length+' / '+list.length;
    b.onclick=()=>{gameId=game.id;renderMap(true)};
    return b;
  }));
  const game=GAMES.find(g=>g.id===gameId), list=progress(game,st), at=current(list);
  const ranked=list.filter(node=>node.kind==='match'||node.kind==='activity');
  view.querySelector('.adventure-stars').textContent='별 '+ranked.reduce((sum,node)=>sum+node.stars,0)+' / '+ranked.length*3;
  view.querySelector('.adventure-tip').textContent=at<list.length
    ?'다음 도전: '+list[at].title+' · 지난 단계도 다시 도전해서 별을 더 모을 수 있어요.'
    :game.name+' 길을 모두 지났어요! 별 3개를 모두 모아 볼까요?';
  const sideLesson=list[1]?.kind==='graduation';
  const height=PAD*2+(list.length-1-Number(sideLesson))*ROW;
  mapEl.style.height=height+'px';
  const svg=mapEl.querySelector('.map-path');
  svg.setAttribute('viewBox','0 0 100 '+height);
  // 졸업 대국은 길 옆 갈래 칸이에요. 길과 겹치지 않게 연습 칸과 Lv.1 사이 길의 반대쪽에 놓아요.
  const pts=list.map((node,i)=>[xAt(i),PAD+(sideLesson&&i>1?i-1:i)*ROW]);
  if(sideLesson&&list.length>2){
    const mid=(pts[0][0]+pts[2][0])/2;
    pts[1]=[Math.min(86,Math.max(14,mid<50?mid+34:mid-34)),PAD+ROW*.5];
  }
  const main=pts.filter((_,i)=>list[i].kind!=='graduation');
  const d=main.map(([x,y],i)=>i?`C ${main[i-1][0]} ${y-ROW/2} ${x} ${main[i-1][1]+ROW/2} ${x} ${y}`:`M ${x} ${y}`).join(' ');
  svg.querySelectorAll('.verge,.paving,.road').forEach(e=>e.setAttribute('d',d));
  const doneUntil=Math.min(at,list.length-1);
  svg.querySelector('.road-done').setAttribute('d',d.split(' C ').slice(0,doneUntil+1).join(' C '));
  placeTraveler(main,Math.min(main.length-1,Math.max(0,doneUntil-(sideLesson&&doneUntil>0?1:0))));
  const playable=availableStages(st.stars,game.id,list.filter(node=>node.level).length);
  mapEl.querySelector('.map-nodes').replaceChildren(...list.map((node,i)=>{
    const open=node.level?playable[node.level-1]:i<=at;
    const status=game.type==='workshop'?'current':node.done?'done':open?'current':'locked';
    const b=document.createElement('button');
    b.type='button';b.className='map-node '+status+(node.kind==='graduation'?' optional-lesson':'');
    b.style.left=pts[i][0]+'%';b.style.top=pts[i][1]+'px';
    b.innerHTML='<span class="node-disc"><span class="node-icon"></span></span><span class="node-label"></span><span class="node-stars"></span>';
    b.querySelector('.node-icon').textContent=status==='locked'?'🔒':node.icon;
    b.querySelector('.node-label').textContent=node.title;
    const counted=node.kind==='match'||node.kind==='activity';
    b.querySelector('.node-stars').textContent=counted?starText(node.stars):node.done?'완료 ✓':'';
    b.setAttribute('aria-label',node.title+' · '+(status==='locked'?'잠김':counted?'별 '+node.stars+'개':node.done?'완료':'도전 가능'));
    b.onclick=()=>openNode(game,node,status);
    return b;
  }));
  if(scrollToCurrent){
    const target=mapEl.querySelectorAll('.map-node')[Math.min(at,list.length-1)];
    requestAnimationFrame(()=>target?.scrollIntoView({block:'center',behavior:'smooth'}));
  }
}

// ---------- 단계 안내 창 ----------
const sheet=document.createElement('dialog');
sheet.className='game-menu node-sheet';
sheet.setAttribute('aria-labelledby','nodeTitle');
sheet.innerHTML=`
  <div class="menu-heading"><div><p class="menu-caption" data-game></p><h2 id="nodeTitle"></h2></div><button type="button" class="menu-close" aria-label="닫기" data-close>×</button></div>
  <div class="node-body"><p data-desc></p><ol class="star-rules"></ol><p class="node-best" data-best></p></div>
  <div class="menu-footer"><p data-note></p><button type="button" class="menu-primary" data-go>도전하기 ›</button></div>`;
document.body.append(sheet);
sheet.querySelector('[data-close]').onclick=()=>sheet.close();
let pending=null;
function openNode(game,node,status){
  pending={game,node};
  Object.assign(sheet.dataset,{voiceGame:game.id,voiceKind:node.kind});
  sheet.querySelector('[data-game]').textContent=game.icon+' '+game.name;
  sheet.querySelector('#nodeTitle').textContent=node.title;
  sheet.querySelector('[data-desc]').textContent=node.desc;
  const counted=node.kind==='match'||node.kind==='activity';
  const rules=sheet.querySelector('.star-rules');
  rules.hidden=!counted;
  let goals=counted?(STAR_RULES[game.type]??[]):[];
  if(game.type==='memory')goals=['모든 짝 찾기','기회를 3번 이상 남기기',memoryStarLimit(pairCounts[node.level-1])+'번 안에 모든 짝 찾기'];
  if(game.type==='maze'){
    const stage=mazeStages[node.level-1];
    goals=stage.seals?['봉인과 열쇠, 보석을 모아 완주',(stage.starLimit+1)+'걸음 안에 완주',stage.starLimit+'걸음 최단 경로']:['보물 상자 열기',stage.gem?'전망대 보석 챙기기':'상자에 도착하면 추가 별',stage.limit?mazeStarLimit(stage)+'걸음 안에 도착하기':'걸음 제한 없이 완주하기'];
  }
  rules.replaceChildren(...goals.map((text,i)=>{
    const li=document.createElement('li');
    li.textContent=starText(i+1).replace(/☆/g,'')+' '+text;
    li.classList.toggle('earned',node.stars>i);
    return li;
  }));
  sheet.querySelector('[data-best]').textContent=counted?(node.stars?'내 기록 '+starText(node.stars):'아직 별이 없어요'):(node.done?'이미 마쳤어요. 다시 해도 좋아요!':'');
  const go=sheet.querySelector('[data-go]');
  go.disabled=status==='locked';
  go.textContent=node.done?'다시 도전 ›':'도전하기 ›';
  sheet.querySelector('[data-note]').textContent=status==='locked'?'앞 단계를 먼저 깨면 열려요.':'';
  sheet.showModal();
}
sheet.querySelector('[data-go]').onclick=()=>{
  if(!pending)return;
  const {game,node}=pending;
  sheet.close();
  closeAdventure(false);
  if(game.type==='board')document.dispatchEvent(new CustomEvent('adventure:start',{detail:{game:game.id,kind:node.kind,level:node.level}}));
  else document.dispatchEvent(new CustomEvent('adventure:activity',{detail:{id:game.id,level:node.level}}));
};

// ---------- 열고 닫기 ----------
export function openAdventure(id){
  leaveOtherScreens();
  if(id)gameId=id;
  else{const next=nextChallenge();if(next)gameId=next.game.id}
  byId('lobby').hidden=true;
  view.hidden=false;
  window.scrollTo(0,0);
  renderMap(true);
  view.querySelector('[data-adventure-back]').focus({preventScroll:true});
}
function closeAdventure(showLobby=true){
  if(view.hidden)return;
  mapObserver?.disconnect();cancelAnimationFrame(walkFrame);view.hidden=true;
  if(showLobby){byId('lobby').hidden=false;document.querySelector('[data-entrance]')?.click()}
}
view.querySelector('[data-adventure-back]').onclick=()=>closeAdventure();
byId('brandHome').addEventListener('click',()=>closeAdventure());
document.addEventListener('screen:leave',()=>closeAdventure(false));
document.addEventListener('adventure:open',()=>openAdventure());

// ---------- 로비 입구 문 ----------
const door=document.createElement('button');
door.type='button';door.className='side-door map-door';
document.querySelector('.kingdom-door').before(door);
door.onclick=()=>openAdventure();
function refreshDoor(){
  const st=state(), next=nextChallenge();
  door.innerHTML='<span class="side-icon" aria-hidden="true">🗺️</span><span class="side-copy"><strong>모험 지도</strong><small></small></span><span class="side-badge"></span>';
  door.querySelector('small').textContent=next?'다음: '+next.game.name+' · '+next.node.title:'모든 길을 지났어요!';
  door.querySelector('.side-badge').textContent='⭐ '+totalStars(st);
}
document.addEventListener('kingdom:change',()=>{refreshDoor();if(!view.hidden)renderMap()});
refreshDoor();

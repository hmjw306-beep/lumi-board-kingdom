// 왕국 키우기: 아이별 프로필, 보석 보상, 건물 짓기, 루미 꾸미기.
// 모든 데이터는 이 기기의 localStorage에만 저장돼요.
import {speakLumi} from './lumi.js';
import {playVictorySound, preparePlacementSound, playSfx} from './sound.js';
import {art} from './art.js';
import {burst,burstAt} from './fx.js';

const byId=id=>document.getElementById(id);
const MAX_PROFILES=4;
export const AVATARS=['🐰','🐻','🦊','🐼','🐯','🐸','🐧','🦁'];

// x, y: 풍경 안에서 건물 바닥의 위치(%). size: 기본 크기 대비 배율.
export const BUILDINGS=[
  {id:'cottage',icon:'🏡',name:'아늑한 오두막',cost:5,x:14,y:82,size:1},
  {id:'tree',icon:'🌳',name:'커다란 나무',cost:6,x:29,y:70,size:1.1},
  {id:'flowers',icon:'🌷',name:'튤립 꽃밭',cost:7,x:36,y:91,size:.8},
  {id:'fountain',icon:'⛲',name:'반짝 분수',cost:9,x:51,y:88,size:1},
  {id:'sheep',icon:'🐑',name:'양 목장',cost:10,x:82,y:90,size:.9},
  {id:'village',icon:'🏘️',name:'작은 마을',cost:12,x:71,y:73,size:1.1},
  {id:'tower',icon:'🏛️',name:'지혜의 도서관',cost:14,x:20,y:57,size:1.1},
  {id:'carousel',icon:'🎠',name:'회전목마',cost:16,x:65,y:91,size:.9},
  {id:'tent',icon:'🎪',name:'서커스 천막',cost:18,x:86,y:66,size:1},
  {id:'dragon',icon:'🐉',name:'용의 둥지',cost:22,x:88,y:40,size:1},
  {id:'rainbow',icon:'🌈',name:'무지개 다리',cost:25,x:68,y:36,size:1.3},
  {id:'castle',icon:'🏰',name:'루미의 왕국 성',cost:30,x:47,y:56,size:1.8},
];
export const HATS=[
  {id:'flower',icon:'🌸',name:'꽃 머리핀',cost:5},
  {id:'ribbon',icon:'🎀',name:'리본',cost:6},
  {id:'star',icon:'⭐',name:'별 장식',cost:7},
  {id:'tophat',icon:'🎩',name:'마술 모자',cost:9},
  {id:'crown',icon:'👑',name:'황금 왕관',cost:12},
];
export const PETS=[
  {id:'chick',icon:'🐥',name:'병아리',cost:6},
  {id:'cat',icon:'🐱',name:'고양이',cost:8},
  {id:'bunny',icon:'🐰',name:'토끼',cost:8},
  {id:'fox',icon:'🦊',name:'여우',cost:12},
  {id:'unicorn',icon:'🦄',name:'유니콘',cost:20},
  {id:'babydragon',icon:'🐲',name:'아기 용',cost:25},
];
// 건물을 6개 이상 지으면 왕국 전체의 계절을 바꿀 수 있어요. 다 지은 뒤에도 보석을 쓸 곳이 남아요.
export const THEMES=[
  {id:'spring',icon:'🌸',name:'봄 벚꽃 왕국',cost:15},
  {id:'summer',icon:'☀️',name:'여름 바닷가 왕국',cost:18},
  {id:'autumn',icon:'🍁',name:'가을 단풍 왕국',cost:20},
  {id:'winter',icon:'⛄',name:'겨울 눈꽃 왕국',cost:22},
];
const THEME_NEED=6, FESTIVAL_COST=10;
// 건물 키우기: 다 지은 뒤에도 보석을 쓸 목표가 이어지도록 건물마다 2·3단계가 있어요.
export const MAX_LEVEL=3;
export const levelOf=(st,id)=>st.built.includes(id)?(st.levels?.[id]??1):0;
export const upgradeCost=(b,level)=>b.cost*(level+1);
const wardrobeKinds=new Map([
  ...HATS.map(({id})=>[id,'hat']),
  ...PETS.map(({id})=>[id,'pet']),
]);
const wardrobeNames=new Map([...HATS,...PETS].map(({id,name})=>[id,name]));
const wardrobeImage=(id,worn=false)=>`<img class="clay-wardrobe-item" src="${wardrobeKinds.get(id)}-${id}${worn?'-wear':''}.png" alt="">`;

const CHEERS={
  win:['대단해! 보석을 모아서 왕국을 키워 보자.','멋진 한 판이었어!','역시 최고야!'],
  draw:['비겼어도 정말 잘 싸웠어!','팽팽한 승부였어!'],
  loss:['괜찮아, 끝까지 둔 것만으로도 멋져!','다음엔 꼭 이길 수 있어. 루미가 응원할게!','지면서 배우는 거야. 한 번 더 해 볼까?'],
};
const pick=list=>list[Math.floor(Math.random()*list.length)];
// 받침에 맞는 조사: josa('분수','이','가') → '분수가'
const josa=(word,withFinal,without)=>{
  const code=word.charCodeAt(word.length-1)-0xAC00;
  return word+(code>=0&&code<11172&&code%28?withFinal:without);
};

// ---------- 저장 ----------
function read(key,fallback){
  try{const value=JSON.parse(localStorage.getItem(key));return value??fallback}catch{return fallback}
}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function hasKey(key){try{return localStorage.getItem(key)!==null}catch{return false}}

function loadProfiles(){
  const saved=read('ck-profiles',null);
  if(Array.isArray(saved)&&saved.length)return {profiles:saved,fresh:false};
  // 예전 버전에서 쓰던 플레이어 1/2의 진도를 그대로 이어받아요.
  const profiles=[{id:'1',name:'플레이어 1',avatar:AVATARS[0]}];
  if(hasKey('ck-session-2'))profiles.push({id:'2',name:'플레이어 2',avatar:AVATARS[1]});
  return {profiles,fresh:true};
}
let {profiles,fresh:firstRun}=loadProfiles();
const saveProfiles=()=>write('ck-profiles',profiles);

const select=byId('profile');
function syncSelect(){
  const current=select.value;
  select.replaceChildren(...profiles.map(p=>new Option(p.avatar+' '+p.name,p.id)));
  select.value=profiles.some(p=>p.id===current)?current:profiles[0].id;
}
// app.js보다 먼저 실행되어, app.js가 저장된 프로필을 복원할 때 모든 선택지가 준비되어 있어요.
syncSelect();
{
  const active=(()=>{try{return localStorage.getItem('ck-active-profile')}catch{return null}})();
  if(active&&profiles.some(p=>p.id===active))select.value=active;
}
export const activeProfile=()=>profiles.find(p=>p.id===select.value)??profiles[0];

const emptyState=()=>({gems:0,built:[],owned:[],hat:null,pet:null,wins:0,games:0,lastWinDay:null,earned:0,
  stars:{},winsBy:{},bestLevel:{},family:0,graduated:[],daily:{last:null,streak:0,best:0,count:0},stickers:[],seenStickers:[],theme:null,festivals:0,levels:{}});
export function state(id=activeProfile().id){
  const base=emptyState(), saved=read('ck-kingdom-'+id,{});
  return {...base,...saved,daily:{...base.daily,...saved.daily}};
}
export function saveState(st,id=activeProfile().id){
  write('ck-kingdom-'+id,st);
  document.dispatchEvent(new CustomEvent('kingdom:change'));
}
export const totalStars=st=>Object.values(st.stars).reduce((sum,n)=>sum+n,0);

// ---------- 이번 주 목표 ----------
// 매주 월요일에 세 가지 목표가 바뀌어요. 하나에 보석 6개, 셋 다 하면 보석 10개와 스티커.
const WEEKLY_GEMS=6, WEEKLY_BONUS=10;
const WEEKLY_POOL=[
  {id:'maze',icon:'🗝️',text:'보물 미로 단계 3번 성공하기',need:3,match:e=>e.type==='win'&&e.id==='maze'},
  {id:'memory',icon:'🎁',text:'짝 맞추기 2번 성공하기',need:2,match:e=>e.type==='win'&&e.id==='memory'},
  {id:'board',icon:'♞',text:'컴퓨터와 대국해서 2번 이기기',need:2,match:e=>e.type==='win'&&e.level>0&&!e.puzzle&&e.id!=='workshop'},
  {id:'daily',icon:'🧩',text:'오늘의 퍼즐 3번 풀기',need:3,match:e=>e.type==='daily'},
  {id:'stars',icon:'🌟',text:'모험 지도 별 5개 새로 모으기',need:5,match:e=>e.type==='stars',amount:e=>e.n},
  {id:'workshop',icon:'💎',text:'보석 공방 한 판 끝까지 하기',need:1,match:e=>e.type==='finish'&&e.id==='workshop'},
  {id:'build',icon:'🏗️',text:'왕국 건물 짓거나 키우기 2번',need:2,match:e=>e.type==='build'},
  {id:'play',icon:'🏆',text:'아무 게임이나 5판 끝내기',need:5,match:e=>e.type==='finish'},
];
export function weekKey(date=new Date()){
  const d=new Date(date.getFullYear(),date.getMonth(),date.getDate());
  d.setDate(d.getDate()-((d.getDay()+6)%7));
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
export function weekly(st){
  const week=weekKey();
  if(st.weekly?.week!==week){
    const n=Math.floor(new Date(week).getTime()/604800000);
    const pool=WEEKLY_POOL.map(g=>g.id);
    const goals=[];
    for(let k=0;goals.length<3;k++){const id=pool[(n*5+k*3)%pool.length];if(!goals.includes(id))goals.push(id)}
    st.weekly={week,goals,progress:{},claimed:[]};
  }
  return st.weekly;
}
export const weeklyGoal=id=>WEEKLY_POOL.find(g=>g.id===id);
// 게임 결과·퍼즐·건물 이벤트를 받아 진행도를 올리고, 새로 달성한 목표를 돌려줘요.
export function weeklyEvent(st,event){
  const w=weekly(st),done=[];
  for(const id of w.goals){
    const goal=weeklyGoal(id);
    if(w.claimed.includes(id)||!goal.match(event))continue;
    w.progress[id]=Math.min(goal.need,(w.progress[id]??0)+(goal.amount?.(event)??1));
    if(w.progress[id]>=goal.need){
      w.claimed.push(id);st.gems+=WEEKLY_GEMS;st.earned+=WEEKLY_GEMS;done.push(goal);
      if(w.claimed.length===w.goals.length){st.gems+=WEEKLY_BONUS;st.earned+=WEEKLY_BONUS;st.weeklyAll=(st.weeklyAll??0)+1}
    }
  }
  return done;
}
export function announceWeekly(done,st){
  if(!done.length)return;
  const all=st.weekly.claimed.length===st.weekly.goals.length;
  setTimeout(()=>playSfx('goal'),1800);
  setTimeout(()=>toast('📅 이번 주 목표 달성! '+done.map(g=>g.text).join(', ')+' · 보석 +'+(done.length*WEEKLY_GEMS+(all?WEEKLY_BONUS:0))+(all?' · 이번 주 목표를 모두 해냈어요!':'')),1800);
}

// ---------- 스티커 ----------
const anyLevel=(st,n)=>Object.values(st.bestLevel).some(level=>level>=n);
export const STICKERS=[
  {id:'firstWin',icon:'🎉',name:'첫 승리',hint:'아무 게임이나 한 번 이기기',test:st=>st.wins>=1},
  {id:'chess',icon:'♞',name:'체스 기사',hint:'체스에서 이기기',test:st=>st.winsBy.chess>=1},
  {id:'gomoku',icon:'⚫',name:'오목 명수',hint:'오목에서 이기기',test:st=>st.winsBy.gomoku>=1},
  {id:'go',icon:'⚪',name:'바둑 친구',hint:'바둑에서 이기기',test:st=>st.winsBy.go>=1},
  {id:'janggi',icon:'🏯',name:'장기 장수',hint:'장기에서 이기기',test:st=>st.winsBy.janggi>=1},
  {id:'reversi',icon:'🔄',name:'뒤집기 달인',hint:'리버시에서 이기기',test:st=>st.winsBy.reversi>=1},
  {id:'maze',icon:'🗝️',name:'보물 탐험가',hint:'보물 미로 성공하기',test:st=>st.winsBy.maze>=1},
  {id:'memory',icon:'🃏',name:'기억력 왕',hint:'보물 짝맞추기 성공하기',test:st=>st.winsBy.memory>=1},
  {id:'graduate',icon:'🎓',name:'졸업생',hint:'졸업 대국 끝내기',test:st=>st.graduated.length>=1},
  {id:'guard',icon:'🛡️',name:'수비대 격파',hint:'컴퓨터 Lv.5 이기기',test:st=>anyLevel(st,5)},
  {id:'champion',icon:'🏆',name:'챔피언 격파',hint:'컴퓨터 Lv.10 이기기',test:st=>anyLevel(st,10)},
  {id:'stars10',icon:'⭐',name:'별 모으미',hint:'모험 지도 별 10개',test:st=>totalStars(st)>=10},
  {id:'stars30',icon:'🌟',name:'별빛 기사',hint:'모험 지도 별 30개',test:st=>totalStars(st)>=30},
  {id:'daily3',icon:'🔥',name:'3일 연속 퍼즐',hint:'오늘의 퍼즐 3일 연속 풀기',test:st=>st.daily.best>=3},
  {id:'daily7',icon:'📅',name:'퍼즐 박사',hint:'오늘의 퍼즐 7번 풀기',test:st=>st.daily.count>=7},
  {id:'family',icon:'👨‍👩‍👧',name:'가족 대국왕',hint:'가족 대국 5판 끝내기',test:st=>st.family>=5},
  {id:'grit',icon:'💪',name:'포기하지 않아',hint:'져도 다시 도전하기 (3번 지기)',test:st=>st.games-st.wins>=3},
  {id:'builder',icon:'🏡',name:'첫 건물',hint:'왕국에 건물 짓기',test:st=>st.built.length>=1},
  {id:'stylist',icon:'🎀',name:'멋쟁이 루미',hint:'루미 장식 사기',test:st=>st.owned.length>=1},
  {id:'kingdom',icon:'🏰',name:'왕국 완성',hint:'건물 12개 모두 짓기',test:st=>st.built.length>=BUILDINGS.length},
  {id:'seasons',icon:'🎨',name:'계절 화가',hint:'왕국 계절 테마 2개 모으기',test:st=>THEMES.filter(t=>st.owned.includes(t.id)).length>=2},
  {id:'festival',icon:'🎆',name:'축제의 왕',hint:'완성한 왕국에서 축제 3번 열기',test:st=>st.festivals>=3},
  {id:'weekly',icon:'📅',name:'주간 탐험가',hint:'이번 주 목표 3개 모두 해내기',test:st=>(st.weeklyAll??0)>=1},
];
const STICKER_GEMS=3;
/** 새로 모은 스티커를 st에 넣고(보석 포함) 목록을 돌려줘요. */
export function collectStickers(st){
  const fresh=STICKERS.filter(s=>!st.stickers.includes(s.id)&&s.test(st));
  for(const s of fresh){st.stickers.push(s.id);st.gems+=STICKER_GEMS;st.earned+=STICKER_GEMS}
  return fresh;
}
function announceStickers(list){
  list.forEach((s,i)=>setTimeout(()=>toast('📒 새 스티커! '+s.icon+' '+s.name+' · 💎 +'+STICKER_GEMS),i*2800));
}

// ---------- 보상 ----------
export const today=(offset=0)=>{const d=new Date();d.setDate(d.getDate()+offset);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const STAR_GEMS=2;

/** 대국·퍼즐 결과에 보석을 주고, 결과 화면에 넣을 요소를 돌려줘요.
 *  stars: 모험 지도 별(0~3). 컴퓨터 대국·퍼즐에서만 와요. */
export function rewardResult({kind='win',level=0,puzzle=false,id='game',stars=0}){
  if(!puzzle&&Number(level)===0)return document.createComment('가족 대국');
  const st=state();
  let gems;
  if(puzzle)gems=kind==='win'?2+Math.max(0,level-1):1;
  else if(level>0)gems=kind==='win'?3+Math.ceil(level/2):kind==='draw'?2:1;
  else gems=2; // 가족 대국: 끝까지 둔 두 사람 모두 잘했어요.
  // 같은 게임·같은 단계를 하루에 여러 번 반복하면 보석이 1개로 줄어요.
  // 쉬운 판만 되풀이하기보다 다른 게임이나 한 단계 위에 도전하도록 이끌어요.
  const day=today(), slot=id+':'+level;
  if(st.playDay!==day){st.playDay=day;st.plays={}}
  st.plays??={};
  st.plays[slot]=(st.plays[slot]??0)+1;
  const capped=st.plays[slot]>3&&gems>1;
  if(st.plays[slot]>3)gems=Math.min(gems,1);
  let bonus=0;
  if(kind==='win'&&st.lastWinDay!==today()){bonus=5;st.lastWinDay=today()}
  // 별: 더 좋은 기록을 내면 새로 얻은 별 하나마다 보석 2개.
  const previous=st.stars[slot]??0, newStars=Math.max(0,stars-previous);
  if(newStars)st.stars[slot]=stars;
  const starGems=newStars*STAR_GEMS;
  st.games++;
  if(!level&&!puzzle)st.family++;
  if(kind==='win'){
    st.wins++;
    st.winsBy[id]=(st.winsBy[id]??0)+1;
    if(level>0&&!puzzle)st.bestLevel[id]=Math.max(st.bestLevel[id]??0,level);
  }
  st.gems+=gems+bonus+starGems;st.earned+=gems+bonus+starGems;
  const weeklyDone=[...weeklyEvent(st,{type:'finish',id,level,puzzle}),
    ...(kind==='win'?weeklyEvent(st,{type:'win',id,level,puzzle}):[]),
    ...(newStars?weeklyEvent(st,{type:'stars',n:newStars}):[])];
  announceWeekly(weeklyDone,st);
  const stickers=collectStickers(st);
  saveState(st);
  return renderReward({gems,bonus,kind,st,stars,best:Math.max(previous,stars),newStars,starGems,stickers,capped});
}

/** 연습·졸업처럼 결과 화면 없이 보석을 줄 때 써요. tag는 스티커 기록용이에요. */
export function grant(amount,reason,tag){
  const st=state();
  st.gems+=amount;st.earned+=amount;
  if(tag?.startsWith('graduate:')&&!st.graduated.includes(tag))st.graduated.push(tag);
  const stickers=collectStickers(st);
  saveState(st);
  toast('💎 +'+amount+' · '+reason);
  if(stickers.length)setTimeout(()=>announceStickers(stickers),2800);
}

function nextGoal(st){
  const affordable=BUILDINGS.find(b=>!st.built.includes(b.id)&&b.cost<=st.gems);
  if(affordable)return {text:affordable.icon+' '+josa(affordable.name,'을','를')+' 지을 수 있어요!',ready:true};
  const next=BUILDINGS.filter(b=>!st.built.includes(b.id)).sort((a,b)=>a.cost-b.cost)[0];
  if(next)return {text:next.icon+' '+next.name+'까지 보석 '+(next.cost-st.gems)+'개 남았어요',ready:false};
  const grow=BUILDINGS.filter(b=>levelOf(st,b.id)<MAX_LEVEL).sort((a,b)=>upgradeCost(a,levelOf(st,a.id))-upgradeCost(b,levelOf(st,b.id)))[0];
  if(grow){
    const cost=upgradeCost(grow,levelOf(st,grow.id));
    const lv=levelOf(st,grow.id)+1;
    return {text:grow.icon+' '+(st.gems>=cost?josa(grow.name,'을','를')+' '+lv+'단계로 키울 수 있어요!':grow.name+' '+lv+'단계까지 보석 '+(cost-st.gems)+'개 남았어요'),ready:st.gems>=cost};
  }
  const theme=THEMES.find(t=>!st.owned.includes(t.id));
  if(theme)return {text:theme.icon+' '+theme.name+(st.gems>=theme.cost?'으로 바꿀 수 있어요!':'까지 보석 '+(theme.cost-st.gems)+'개 남았어요'),ready:st.gems>=theme.cost};
  return {text:'🎆 보석 '+FESTIVAL_COST+'개로 왕국 축제를 열 수 있어요!',ready:st.gems>=FESTIVAL_COST};
}

export const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function renderReward({gems,bonus,kind,st,stars,best,newStars,starGems,stickers,capped}){
  const box=document.createElement('div');
  box.className='reward-gain';
  const line=(className,text)=>{const p=document.createElement('p');p.className=className;p.textContent=text;box.append(p);return p};
  if(stars){
    const starRow=line('reward-stars','');
    starRow.setAttribute('aria-label','별 '+stars+'개');
    starRow.innerHTML=art('star').repeat(stars);
  }
  const total=gems+bonus+starGems+stickers.length*STICKER_GEMS;
  const amount=document.createElement('p');
  amount.className='reward-amount';
  amount.innerHTML='<i class="lumi-icon i1f48e" aria-hidden="true"></i> 보석 +<b></b>';
  amount.querySelector('b').textContent=total;
  amount.setAttribute('aria-label','보석 '+total+'개를 받았어요');
  box.append(amount);
  // 같은 판을 하루에 여러 번 하면 보석이 줄어드는 이유를 알려 줘요.
  if(capped)line('reward-note','오늘은 이 판에서 받을 보석을 거의 다 모았어요. 다른 단계나 게임에 도전하면 보석을 더 받아요!');
  return box;
}
// ---------- 알림 ----------
let toastTimer;
export function toast(text){
  let el=byId('kingdomToast');
  if(!el){el=document.createElement('div');el.id='kingdomToast';el.setAttribute('role','status');document.body.append(el)}
  el.textContent=text;
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  // 알림이 떠 있는 동안 왕국 말풍선("지금 지을 수 있어요!")은 잠시 숨겨서 글자가 겹치지 않게 해요.
  document.body.classList.add('toasting');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.classList.remove('show');document.body.classList.remove('toasting')},2600);
}

// ---------- 루미 꾸미기 ----------
/** 루미 그림 위에 모자와 펫을 겹쳐 보여줘요. */
function dressLumi(img){
  let wrap=img.parentElement;
  if(!wrap.classList.contains('lumi-wear')){
    wrap=document.createElement('span');
    wrap.className='lumi-wear';
    img.replaceWith(wrap);
    wrap.append(img);
    const hat=document.createElement('span');hat.className='wear-hat';hat.setAttribute('aria-hidden','true');
    const pet=document.createElement('span');pet.className='wear-pet';pet.setAttribute('aria-hidden','true');
    wrap.append(hat,pet);
  }
  return wrap;
}
function refreshLumi(){
  const st=state();
  const worn=[st.hat,st.pet].map(id=>wardrobeNames.get(id)).filter(Boolean);
  view.querySelector('[data-dress-worn]').textContent='지금 착용 중: '+(worn.join(', ')||'없어요');
  const previewStatus=view.querySelector('[data-dress-preview]');
  previewStatus.hidden=!dressPreview;
  previewStatus.querySelector('span').textContent=dressPreview?'미리 입어 보는 중: '+wardrobeNames.get(dressPreview.id):'';
  for(const button of view.querySelectorAll('[data-try-item]')){
    button.setAttribute('aria-pressed',String(button.dataset.tryItem===dressPreview?.id));
  }
  for(const wrap of document.querySelectorAll('.lumi-wear')){
    for(const slot of ['hat','pet']){
      const layer=wrap.querySelector('.wear-'+slot);
      const chosen=dressPreview?.slot===slot&&wrap.closest('.dress-stage')?dressPreview.id:st[slot];
      const item=wardrobeKinds.get(chosen)===slot?chosen:'';
      if(layer.dataset.item===item)continue;
      layer.dataset.item=item;
      layer.innerHTML=item?wardrobeImage(item,true):'';
    }
  }
}
for(const img of document.querySelectorAll('.room-entrance img, .lobby-lumi img'))dressLumi(img);

// ---------- 머리글: 프로필 칩과 보석 ----------
const header=document.querySelector('.kingdom-header');
select.closest('label').classList.add('profile-hidden');
const chip=document.createElement('button');
chip.type='button';chip.className='header-tool profile-chip';
const gemChip=document.createElement('button');
gemChip.type='button';gemChip.className='header-tool gem-chip';
byId('settings').before(chip,gemChip);
chip.onclick=()=>openProfiles();
gemChip.onclick=()=>openKingdom();

// ---------- 로비 입구: 내 왕국 문 ----------
const door=document.createElement('button');
door.type='button';door.className='kingdom-door';
document.querySelector('.room-doors').append(door);
door.onclick=()=>openKingdom();

let lastGems={id:null,n:0};
function refreshHeader(){
  const p=activeProfile(), st=state();
  chip.innerHTML='';
  const av=document.createElement('span');av.className='chip-avatar';av.textContent=p.avatar;av.setAttribute('aria-hidden','true');
  const nm=document.createElement('span');nm.className='chip-name';nm.textContent=p.name;
  chip.append(av,nm);
  chip.setAttribute('aria-label','플레이어: '+p.name+' · 바꾸기');
  gemChip.innerHTML='<span aria-hidden="true">💎</span> <b></b>';
  gemChip.querySelector('b').textContent=st.gems;
  // 보석이 늘면 머리말 보석 칸이 톡 튀어요(프로필이 같을 때만).
  if(lastGems.id===p.id&&st.gems>lastGems.n&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    gemChip.classList.remove('gem-bump');void gemChip.offsetWidth;gemChip.classList.add('gem-bump');
  }
  lastGems={id:p.id,n:st.gems};
  gemChip.setAttribute('aria-label','보석 '+st.gems+'개 · 내 왕국 열기');
  const goal=nextGoal(st);
  door.innerHTML=`<span class="door-scene" aria-hidden="true"></span><span class="door-copy"><strong></strong><small></small></span><span class="door-gems"><span aria-hidden="true">💎</span> <b></b></span>`;
  const shown=BUILDINGS.filter(b=>st.built.includes(b.id)).slice(-5);
  door.querySelector('.door-scene').innerHTML=shown.length?shown.map(b=>art(b.id)).join(''):'🌱';
  door.querySelector('strong').textContent=p.name+'의 왕국';
  const unseen=st.stickers.filter(id=>!st.seenStickers.includes(id)).length;
  door.querySelector('small').textContent='건물 '+st.built.length+' / '+BUILDINGS.length+' · '+(unseen?'📒 새 스티커 '+unseen+'장! · ':'')+goal.text;
  door.querySelector('.door-gems b').textContent=st.gems;
  door.classList.toggle('ready',goal.ready);
}

// ---------- 왕국 화면 ----------
const view=document.createElement('section');
view.id='kingdomView';view.className='kingdom-lobby';view.hidden=true;
view.setAttribute('aria-labelledby','kingdomTitle');
view.innerHTML=`
  <div class="room-heading"><button type="button" data-kingdom-back>‹ 광장</button><h2 id="kingdomTitle"></h2></div>
  <div class="kingdom-scene" aria-label="내 왕국 풍경"><div class="scene-sun" aria-hidden="true"></div><div class="scene-hill back" aria-hidden="true"></div><div class="scene-hill front" aria-hidden="true"></div><div class="scene-fx" aria-hidden="true"></div><div class="scene-plots"></div><button type="button" class="scene-empty">보석을 모아 첫 건물을 지어 봐요!</button></div>
  <section class="kingdom-weekly" aria-label="이번 주 목표"></section>
  <section class="kingdom-family" aria-label="가족 별 기록" hidden></section>
  <div class="kingdom-tabs" role="tablist">
    <button type="button" role="tab" data-tab="build" aria-selected="true">🏗️ 건물 짓기</button>
    <button type="button" role="tab" data-tab="dress" aria-selected="false">✨ 루미 꾸미기</button>
    <button type="button" role="tab" data-tab="stickers" aria-selected="false">📒 스티커북</button>
  </div>
  <div class="kingdom-panel" data-panel="build"></div>
  <div class="kingdom-panel" data-panel="dress" hidden>
    <div class="dress-stage">
      <div class="dress-landscape"><img src="lumi-guide.webp" alt="꾸민 루미" class="dress-lumi"></div>
      <p data-dress-worn aria-live="polite"></p>
      <div data-dress-preview hidden><span role="status"></span><button type="button" data-dress-reset>원래대로</button></div>
    </div>
    <div class="dress-shop"><h3>머리 장식</h3><div class="shop-grid" data-slot="hat"></div><h3>함께 다니는 친구</h3><div class="shop-grid" data-slot="pet"></div></div>
  </div>
  <div class="kingdom-panel" data-panel="stickers" hidden>
    <p class="sticker-summary"></p>
    <div class="sticker-grid"></div>
  </div>`;
byId('activityView').after(view);
dressLumi(view.querySelector('.dress-lumi'));
const plots=view.querySelector('.scene-plots');
let lastView=null, justBuilt=null;
let dressPreview=null;
function resetDressPreview(){
  if(!dressPreview)return;
  dressPreview=null;
  refreshLumi();
}
view.querySelector('[data-dress-reset]').onclick=resetDressPreview;

view.querySelector('[data-kingdom-back]').onclick=closeKingdom;
function showTab(name){
  if(name!=='dress')resetDressPreview();
  for(const t of view.querySelectorAll('[data-tab]'))t.setAttribute('aria-selected',String(t.dataset.tab===name));
  for(const panel of view.querySelectorAll('[data-panel]'))panel.hidden=panel.dataset.panel!==name;
  if(name==='stickers')markStickersSeen();
}
for(const tab of view.querySelectorAll('[data-tab]'))tab.onclick=()=>showTab(tab.dataset.tab);
// 스티커북을 열면 NEW 표시를 이번에만 보여 주고, 다음부터는 사라져요.
const showingNew=new Set();
function markStickersSeen(){
  const st=state();
  if(st.stickers.every(id=>st.seenStickers.includes(id)))return;
  for(const id of st.stickers)if(!st.seenStickers.includes(id))showingNew.add(id);
  st.seenStickers=[...st.stickers];
  write('ck-kingdom-'+activeProfile().id,st);
  refreshHeader();
}
function renderStickers(st){
  view.querySelector('.sticker-summary').textContent='모은 스티커 '+st.stickers.length+' / '+STICKERS.length+' · 스티커 하나마다 보석 '+STICKER_GEMS+'개';
  view.querySelector('.sticker-grid').replaceChildren(...STICKERS.map(s=>{
    const got=st.stickers.includes(s.id);
    const el=document.createElement('div');
    el.className='sticker'+(got?' got':'')+(got&&(!st.seenStickers.includes(s.id)||showingNew.has(s.id))?' new':'');
    el.innerHTML='<span class="sticker-icon" aria-hidden="true"></span><strong></strong><small></small>';
    // v100: 스티커마다 클레이 그림. 아직 못 모은 스티커는 흐린 회색 그림 위에 '?'를 띄워 무엇을 모을지 미리 보여 줘요.
    const icon=el.querySelector('.sticker-icon');
    icon.classList.add('sticker-art');
    icon.style.backgroundImage='url(scene-art/stickers/sticker-'+s.id+'.webp)';
    icon.textContent=got?'':'?';
    el.querySelector('strong').textContent=got?s.name:'???';
    el.querySelector('small').textContent=s.hint;
    el.setAttribute('aria-label',(got?s.name+' 스티커 · ':'아직 없는 스티커 · ')+s.hint);
    return el;
  }));
}

function card({id,icon,name,cost,level},status,action,label,tryOn){
  const c=document.createElement('div');
  c.className='shop-card '+status;
  if(level>1)c.dataset.level=level;
  const i=document.createElement(tryOn?'button':'span');i.className='shop-icon';
  i.innerHTML=wardrobeKinds.has(id)?wardrobeImage(id,true):art(id)||icon;
  if(tryOn){
    i.type='button';
    i.dataset.tryItem=id;
    i.setAttribute('aria-label',name+' 미리 보기');
    i.setAttribute('aria-pressed',String(dressPreview?.id===id));
    i.onclick=tryOn;
  }else i.setAttribute('aria-hidden','true');
  const n=document.createElement('strong');n.textContent=name;
  c.append(i,n);
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.disabled=!action;
  if(action)b.onclick=action;
  if(status==='locked')b.setAttribute('aria-label',name+' · '+(tryOn?label:'보석 '+cost+'개 필요'));
  c.append(b);
  if(tryOn&&status==='owned worn'){
    const badge=document.createElement('span');badge.className='dress-worn-badge';badge.textContent='착용 중';
    c.append(badge);
  }
  return c;
}

function openBuildPicker(){
  const st=state();
  const modal=document.createElement('dialog');
  modal.className='game-menu kingdom-build-picker';
  const heading=document.createElement('h2');heading.textContent='지을 건물을 골라요';
  const head=document.createElement('div');head.className='menu-heading';
  heading.id='kingdomBuildTitle';modal.setAttribute('aria-labelledby',heading.id);
  const close=document.createElement('button');close.type='button';close.className='menu-close';
  close.textContent='×';close.setAttribute('aria-label','닫기');close.onclick=()=>modal.close();
  head.append(heading,close);
  const list=document.createElement('div');list.className='kingdom-build-options';
  const available=BUILDINGS.filter(b=>!st.built.includes(b.id)).sort((a,b)=>a.cost-b.cost);
  for(const b of available){
    const ready=st.gems>=b.cost;
    list.append(card(b,ready?'ready':'locked',ready?()=>{modal.close();buildIt(b)}:null,'보석 '+b.cost+'개'));
  }
  modal.append(head,list);view.append(modal);
  modal.addEventListener('close',()=>modal.remove(),{once:true});
  modal.showModal();
}
view.querySelector('.scene-empty').onclick=openBuildPicker;
// 말풍선을 하늘에 띄우지 않고, 지금 지을 수 있는 빈 땅(없으면 가장 큰 빈 땅) 바로 위에 꼬리를 달아 붙여요.
function placeBuildHint(){
  const hint=view.querySelector('.scene-empty'),scene=view.querySelector('.kingdom-scene');
  if(!hint||hint.hidden||!scene)return;
  requestAnimationFrame(()=>{
    const plots=[...scene.querySelectorAll('.scene-plots button.plot')];
    if(!plots.length){hint.classList.remove('anchored');return}
    const st=state(),free=BUILDINGS.filter(b=>!st.built.includes(b.id));
    const pick=[...free].sort((a,b)=>a.cost-b.cost)[0];
    const target=plots[free.indexOf(pick)]||plots[0];
    const sr=scene.getBoundingClientRect(),pr=target.getBoundingClientRect();
    if(!sr.width||!pr.width)return;
    hint.style.setProperty('--hint-x',((pr.left+pr.width/2-sr.left)/sr.width*100).toFixed(2)+'%');
    hint.style.setProperty('--hint-y',((pr.top-sr.top)/sr.height*100).toFixed(2)+'%');
    hint.classList.add('anchored');
    scene.querySelectorAll('.plot.hinted').forEach(e=>e.classList.remove('hinted'));
    target.classList.add('hinted');
  });
}
addEventListener('resize',()=>placeBuildHint());
function renderKingdom(){
  const p=activeProfile(), st=state();
  byId('kingdomTitle').textContent=p.avatar+' '+p.name+'의 왕국';

  plots.replaceChildren(...BUILDINGS.map(b=>{
    const built=st.built.includes(b.id);
    const el=document.createElement(built?'span':'button');
    const level=levelOf(st,b.id);
    el.className='plot'+(built?' built lv'+level:'')+(b.id===justBuilt?' fresh':'');
    el.style.setProperty('--x',b.x+'%');el.style.setProperty('--y',b.y+'%');if(built)el.style.zIndex=Math.round(b.y);el.style.setProperty('--s',b.size*(1+(level>1?(level-1)*.12:0)));
    if(level>1)el.dataset.level='★'.repeat(level-1);
    el.innerHTML=built?art(b.id)||b.icon:'';
    if(built)el.setAttribute('aria-label',b.name+(level>1?' · '+level+'단계':''));
    else{el.type='button';el.setAttribute('aria-label','빈 땅 · 건물 목록 열기');el.onclick=openBuildPicker;}
    return el;
  }));
  const buildHint=view.querySelector('.scene-empty');
  const canBuild=BUILDINGS.some(b=>!st.built.includes(b.id)&&st.gems>=b.cost);
  buildHint.hidden=st.built.length===BUILDINGS.length||(!canBuild&&st.built.length>0);
  buildHint.textContent=canBuild?'지금 지을 수 있어요!':'보석을 모아 첫 건물을 지어 봐요!';
  buildHint.classList.toggle('ready',canBuild);
  placeBuildHint();
  const scene=view.querySelector('.kingdom-scene');
  scene.classList.toggle('complete',st.built.length===BUILDINGS.length&&!st.theme);
  if(scene.dataset.theme!==(st.theme??'')){
    scene.dataset.theme=st.theme??'';
    const fx=scene.querySelector('.scene-fx');
    fx.replaceChildren(...(st.theme&&st.theme!=='summer'?Array.from({length:16},(_,i)=>{
      const p=document.createElement('i');
      p.style.left=(i*6.3+Math.random()*4)+'%';
      p.style.animationDelay=(-Math.random()*9)+'s';
      p.style.animationDuration=(6+Math.random()*5)+'s';
      return p;
    }):[]));
  }
  justBuilt=null;

  const build=view.querySelector('[data-panel=build]');
  // 지금 지을 수 있는 것 → 모으는 중 → 완성 순서로 보여줘요.
  const order=b=>{
    if(!st.built.includes(b.id))return st.gems>=b.cost?0:1;
    const level=levelOf(st,b.id);
    return level>=MAX_LEVEL?4:st.gems>=upgradeCost(b,level)?2:3;
  };
  build.replaceChildren(...[...BUILDINGS].sort((a,b)=>order(a)-order(b)||a.cost-b.cost).map(b=>{
    if(st.built.includes(b.id)){
      const level=levelOf(st,b.id);
      const named={...b,level,name:b.name+' · '+level+'단계'};
      if(level>=MAX_LEVEL)return card(named,'owned',null,'최고 단계 ✓');
      const cost=upgradeCost(b,level);
      return card({...named,cost},st.gems>=cost?'ready upgrade':'locked upgrade',st.gems>=cost?()=>upgradeIt(b):null,(st.gems>=cost?'키우기 💎':'💎')+cost);
    }
    if(st.gems>=b.cost)return card(b,'ready',()=>buildIt(b),'짓기 💎'+b.cost);
    return card(b,'locked',null,'💎'+b.cost);
  }));
  const extraTitle=document.createElement('h3');
  extraTitle.className='build-extra-title';
  extraTitle.textContent=st.built.length<THEME_NEED?'🎨 계절 테마 · 건물을 '+THEME_NEED+'개 지으면 열려요':'🎨 왕국 계절 바꾸기';
  build.append(extraTitle,...THEMES.map(t=>{
    if(st.theme===t.id)return card(t,'owned worn',()=>useTheme(null),'기본으로');
    if(st.owned.includes(t.id))return card(t,'owned',()=>useTheme(t.id),'바꾸기');
    if(st.built.length<THEME_NEED)return card(t,'locked',null,'🔒 건물 '+THEME_NEED+'개');
    if(st.gems>=t.cost)return card(t,'ready',()=>buyTheme(t),'사기 💎'+t.cost);
    return card(t,'locked',null,'💎'+t.cost);
  }));
  if(st.built.length===BUILDINGS.length){
    const fest={id:'festival',icon:'🎆',name:'왕국 축제 열기'+(st.festivals?' ('+st.festivals+'번)':''),cost:FESTIVAL_COST};
    build.append(card(fest,st.gems>=FESTIVAL_COST?'ready festival':'locked festival',st.gems>=FESTIVAL_COST?holdFestival:null,'🎆 💎'+FESTIVAL_COST));
  }

  renderWeekly(st);
  renderFamily();
  renderStickers(st);
  for(const [slot,list] of [['hat',HATS],['pet',PETS]]){
    view.querySelector(`[data-slot=${slot}]`).replaceChildren(...list.map(item=>{
      const tryOn=()=>{
        dressPreview={slot,id:item.id};
        refreshLumi();
      };
      if(st[slot]===item.id)return card(item,'owned worn',()=>wear(slot,null),'벗기',tryOn);
      if(st.owned.includes(item.id))return card(item,'owned',()=>wear(slot,item.id),'착용하기',tryOn);
      if(st.gems>=item.cost)return card(item,'ready',()=>buyItem(slot,item),'사기 💎'+item.cost,tryOn);
      return card(item,'locked',null,'보석 '+(item.cost-st.gems)+'개 더',tryOn);
    }));
  }
}

function renderWeekly(st){
  const w=weekly(st);
  const box=view.querySelector('.kingdom-weekly');
  const head=document.createElement('h3');head.textContent='📅 이번 주 목표 · '+w.claimed.length+'/'+w.goals.length;
  const list=document.createElement('ul');
  for(const id of w.goals){
    const g=weeklyGoal(id),have=w.progress[id]??0,done=w.claimed.includes(id);
    const li=document.createElement('li');li.className=done?'done':'';
    li.innerHTML='<span class="wk-icon"></span><span class="wk-text"></span><span class="wk-bar"><i></i></span><b></b>';
    li.querySelector('.wk-icon').textContent=g.icon;
    li.querySelector('.wk-text').textContent=g.text;
    li.querySelector('.wk-bar i').style.width=Math.round(100*have/g.need)+'%';
    li.querySelector('b').textContent=done?'완료 ✓':have+'/'+g.need;
    list.append(li);
  }
  const note=document.createElement('p');note.className='wk-note';
  note.textContent='하나에 보석 '+WEEKLY_GEMS+'개, 셋 다 하면 보석 '+WEEKLY_BONUS+'개를 더 받아요. 월요일마다 새 목표가 나와요.';
  box.replaceChildren(head,list,note);
}
// 가족 별 기록: 서로 겨루기보다 '함께 모은 별'을 보여 줘요.
function renderFamily(){
  const box=view.querySelector('.kingdom-family');
  const people=profiles.map(p=>({p,st:state(p.id)}));
  box.hidden=people.length<2;
  if(box.hidden)return;
  const sum=people.reduce((n,{st})=>n+totalStars(st),0);
  const head=document.createElement('h3');head.textContent='👪 우리 가족이 함께 모은 별 '+sum+'개';
  const row=document.createElement('div');row.className='family-row';
  for(const {p,st} of people){
    const card=document.createElement('div');card.className='family-card'+(p.id===activeProfile().id?' me':'');
    card.innerHTML='<span class="fam-face"></span><strong></strong><small></small>';
    card.querySelector('.fam-face').textContent=p.avatar;
    card.querySelector('strong').textContent=p.name;
    card.querySelector('small').textContent='별 '+totalStars(st)+' · 건물 '+st.built.length;
    row.append(card);
  }
  box.replaceChildren(head,row);
}
// 방금 지은(키운) 건물 위에서 반짝임을 터뜨려요.
function sparkleBuilt(){
  setTimeout(()=>{
    const el=view.querySelector('.plot.fresh');
    if(el)burstAt(el,'combo');
  },650);
}
function celebrate(){
  if(!byId('sound')?.checked)return;
  preparePlacementSound();
  playVictorySound();
}
function buildIt(b){
  const st=state();
  if(st.built.includes(b.id)||st.gems<b.cost)return;
  st.gems-=b.cost;st.built.push(b.id);
  justBuilt=b.id;
  announceWeekly(weeklyEvent(st,{type:'build'}),st);
  const stickers=collectStickers(st);
  saveState(st);
  if(stickers.length)setTimeout(()=>announceStickers(stickers),1200);
  playSfx('build');sparkleBuilt();
  const done=st.built.length===BUILDINGS.length;
  speakLumi(done?'우와! 왕국이 완성됐어! 정말 멋진 왕이야!':josa(b.name,'이','가')+' 생겼어! 왕국이 점점 멋져지고 있어.');
  view.querySelector('.kingdom-scene').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function upgradeIt(b){
  const st=state(), level=levelOf(st,b.id);
  if(!level||level>=MAX_LEVEL)return;
  const cost=upgradeCost(b,level);
  if(st.gems<cost)return;
  st.gems-=cost;st.levels={...(st.levels??{}),[b.id]:level+1};
  justBuilt=b.id;
  announceWeekly(weeklyEvent(st,{type:'build'}),st);
  const stickers=collectStickers(st);
  saveState(st);
  if(stickers.length)setTimeout(()=>announceStickers(stickers),1200);
  playSfx('build');sparkleBuilt();
  speakLumi(josa(b.name,'이','가')+' '+(level+1)+'단계로 커졌어! 더 멋져졌다!');
  view.querySelector('.kingdom-scene').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function buyItem(slot,item){
  const st=state();
  if(st.owned.includes(item.id)||st.gems<item.cost)return;
  st.gems-=item.cost;st.owned.push(item.id);st[slot]=item.id;
  const stickers=collectStickers(st);
  saveState(st);
  if(stickers.length)setTimeout(()=>announceStickers(stickers),1200);
  celebrate();
  speakLumi(slot==='hat'?item.name+' 정말 마음에 들어! 고마워.':josa(item.name,'과','와')+' 함께 다니게 됐어!');
}
function buyTheme(t){
  const st=state();
  if(st.owned.includes(t.id)||st.gems<t.cost||st.built.length<THEME_NEED)return;
  st.gems-=t.cost;st.owned.push(t.id);st.theme=t.id;
  const stickers=collectStickers(st);
  saveState(st);
  if(stickers.length)setTimeout(()=>announceStickers(stickers),1200);
  celebrate();
  speakLumi('와! 왕국이 '+josa(t.name.replace(' 왕국',''),'으로','로')+' 바뀌었어!');
  view.querySelector('.kingdom-scene').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function useTheme(id){const st=state();st.theme=id;saveState(st)}
function holdFestival(){
  const st=state();
  if(st.gems<FESTIVAL_COST||st.built.length<BUILDINGS.length)return;
  st.gems-=FESTIVAL_COST;st.festivals=(st.festivals??0)+1;
  const stickers=collectStickers(st);
  saveState(st);
  if(stickers.length)setTimeout(()=>announceStickers(stickers),2600);
  const scene=view.querySelector('.kingdom-scene');
  scene.scrollIntoView({behavior:'smooth',block:'nearest'});
  celebrate();
  speakLumi('왕국 축제가 시작됐어! 모두 함께 신나게 놀자!');
  const colors=['capture','match','combo'];
  for(let i=0;i<7;i++)setTimeout(()=>{
    const r=scene.getBoundingClientRect();
    burst(r.left+r.width*(.15+Math.random()*.7),r.top+r.height*(.12+Math.random()*.3),colors[i%3],i===0?'축제다!':'');
  },400+i*450);
}
function wear(slot,id){
  const st=state();
  st[slot]=id;
  saveState(st);
}

export function leaveOtherScreens(){
  document.dispatchEvent(new CustomEvent('screen:leave'));
  document.querySelector('dialog.victory[open]')?.close();
  if(!byId('gameView').hidden)byId('backLobby').click();
  if(!byId('activityView').hidden)byId('activityBack').click();
}
export function openKingdom(tab){
  leaveOtherScreens();
  if(tab)showTab(tab);
  if(!view.hidden){renderKingdom();return}
  lastView=byId('lobby');
  lastView.hidden=true;
  view.hidden=false;
  renderKingdom();
  window.scrollTo(0,0);
  view.querySelector('[data-kingdom-back]').focus({preventScroll:true});
}
export function closeKingdom(){
  showingNew.clear();
  resetDressPreview();
  if(view.hidden)return;
  view.hidden=true;
  (lastView??byId('lobby')).hidden=false;
  document.querySelector('[data-entrance]')?.click();
}
byId('brandHome').addEventListener('click',closeKingdom);
document.addEventListener('screen:leave',()=>{if(!view.hidden){resetDressPreview();view.hidden=true}});

// ---------- 프로필 관리 ----------
const profileDialog=document.createElement('dialog');
profileDialog.className='game-menu profile-menu';
profileDialog.setAttribute('aria-labelledby','profileTitle');
profileDialog.innerHTML=`
  <div class="menu-heading"><div><p class="menu-caption">누가 할까요?</p><h2 id="profileTitle">플레이어 고르기</h2></div><button type="button" class="menu-close" aria-label="닫기" data-close>×</button></div>
  <div class="profile-list"></div>
  <form class="profile-edit" hidden>
    <h3 data-edit-title></h3>
    <label class="name-field">이름 <input name="playerName" maxlength="8" autocomplete="off" required></label>
    <fieldset><legend>얼굴 고르기</legend><div class="avatar-grid"></div></fieldset>
    <div class="edit-actions"><button type="button" data-cancel>취소</button><button type="submit" class="menu-primary">저장 ›</button></div>
  </form>`;
document.body.append(profileDialog);
profileDialog.querySelector('[data-close]').onclick=()=>profileDialog.close();
const list=profileDialog.querySelector('.profile-list');
const editForm=profileDialog.querySelector('.profile-edit');
const nameInput=editForm.querySelector('input[name=playerName]');
let editing=null, welcome=false;
profileDialog.addEventListener('close',()=>{
  if(!profileDialog.hasAttribute('data-welcome'))return;
  profileDialog.removeAttribute('data-welcome');
  welcome=false;
  if(editing?.needsWelcome){
    delete editing.needsWelcome;
    saveProfiles();
  }
});

function switchTo(id){
  if(select.value===id){profileDialog.close();return}
  const before=select.value;
  select.value=id;
  select.dispatchEvent(new Event('change'));
  if(select.value===before){toast('컴퓨터가 생각 중이에요. 잠시 후 다시 바꿔 주세요.');return}
  profileDialog.close();
  toast(activeProfile().avatar+' '+activeProfile().name+' 차례예요!');
}
function renderProfiles(){
  list.hidden=false;editForm.hidden=true;
  byId('profileTitle').textContent='플레이어 고르기';
  list.replaceChildren(...profiles.map(p=>{
    const st=state(p.id);
    const row=document.createElement('div');
    row.className='profile-row'+(p.id===select.value?' active':'');
    const pickBtn=document.createElement('button');
    pickBtn.type='button';pickBtn.className='profile-pick';
    pickBtn.innerHTML='<span class="pick-avatar" aria-hidden="true"></span><span class="pick-copy"><strong></strong><small></small></span>';
    pickBtn.querySelector('.pick-avatar').textContent=p.avatar;
    pickBtn.querySelector('strong').textContent=p.name+(p.id===select.value?' · 지금 플레이 중':'');
    pickBtn.querySelector('small').textContent='💎 '+st.gems+' · 건물 '+st.built.length+'/'+BUILDINGS.length+' · 승리 '+st.wins;
    pickBtn.onclick=()=>switchTo(p.id);
    const edit=document.createElement('button');
    edit.type='button';edit.className='profile-edit-btn';edit.textContent='수정';
    edit.setAttribute('aria-label',p.name+' 이름과 얼굴 바꾸기');
    edit.onclick=()=>openEditor(p);
    row.append(pickBtn,edit);
    return row;
  }));
  if(profiles.length<MAX_PROFILES){
    const add=document.createElement('button');
    add.type='button';add.className='profile-add';add.textContent='+ 새 플레이어 추가';
    add.onclick=()=>{
      // 부모님이 놀이 시간을 정해 두었다면 parent.js가 어른 확인을 먼저 받아요.
      const ask=new CustomEvent('profile:add',{cancelable:true,detail:{retry:()=>add.click()}});
      if(document.dispatchEvent(ask))openEditor(null);
    };
    list.append(add);
  }
}
function openEditor(p){
  editing=p;
  list.hidden=true;editForm.hidden=false;
  byId('profileTitle').textContent=welcome?'보드 왕국에 온 걸 환영해요!':'플레이어 고르기';
  editForm.querySelector('[data-edit-title]').textContent=welcome?'루미: 안녕! 네 이름을 알려 줄래?':p?'플레이어 바꾸기':'새 플레이어';
  editForm.querySelector('[data-cancel]').textContent=welcome?'나중에 할게요':'취소';
  const used=new Set(profiles.filter(o=>o!==p).map(o=>o.avatar));
  const chosen=p?.avatar??AVATARS.find(a=>!used.has(a))??AVATARS[0];
  nameInput.value=p&&!/^플레이어 \d$/.test(p.name)?p.name:'';
  editForm.querySelector('.avatar-grid').replaceChildren(...AVATARS.map(a=>{
    const l=document.createElement('label');
    l.innerHTML='<input type="radio" name="avatar"><span></span>';
    l.querySelector('input').value=a;
    l.querySelector('input').checked=a===chosen;
    l.querySelector('span').textContent=a;
    return l;
  }));
  nameInput.focus();
}
editForm.querySelector('[data-cancel]').onclick=()=>{
  if(welcome){welcome=false;saveProfiles();profileDialog.close();return}
  renderProfiles();
};
editForm.onsubmit=event=>{
  event.preventDefault();
  const name=nameInput.value.trim().slice(0,8);
  if(!name)return;
  const avatar=editForm.querySelector('input[name=avatar]:checked')?.value??AVATARS[0];
  let target=editing;
  if(target){target.name=name;target.avatar=avatar;delete target.needsWelcome}
  else{
    const id=String(Math.max(0,...profiles.map(o=>Number(o.id)||0))+1);
    target={id,name,avatar};
    profiles.push(target);
  }
  saveProfiles();
  syncSelect();
  refreshHeader();
  if(welcome){
    welcome=false;
    profileDialog.close();
    speakLumi('반가워, '+name+'! 게임에서 보석을 모아 너만의 왕국을 지어 보자.');
    return;
  }
  if(!editing)switchTo(target.id);
  else renderProfiles();
};
export const listProfiles=()=>profiles.map(p=>({...p}));
/** 이 기기에 저장된 한 아이의 기록 키를 모두 찾아요. */
export function profileKeys(id){
  const keys=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key==='ck-kingdom-'+id||key==='ck-session-'+id||key==='ck-usage-'+id
        ||key.startsWith('ck-graduation-'+id+'-')||key.startsWith('ck-first-practice-'+id+'-')
        ||key.startsWith('journey2:'+id+':'))keys.push(key);
      else if(key.startsWith('ck-school-')){
        const rest=key.slice(10);
        // 플레이어 1은 'ck-school-chess'처럼 번호 없이 저장돼요.
        if(id==='1'?!/^\d+-/.test(rest):rest.startsWith(id+'-'))keys.push(key);
      }
    }
  }catch{}
  return keys;
}
export function resetProfileProgress(id){
  if(!profiles.some(p=>p.id===id))return false;
  try{
    // Keep the child's play-time record so a new game cannot restart today's allowance.
    for(const key of profileKeys(id))if(key!=='ck-usage-'+id)localStorage.removeItem(key);
    return true;
  }catch{return false}
}
/** 마지막 플레이어를 지우면 놀이 시간 설정이 붙은 자리에 새 캐릭터를 만들어요. */
export function deleteProfile(id){
  if(!profiles.some(p=>p.id===id))return false;
  if(profiles.length===1){
    if(!resetProfileProgress(id))return false;
    const replacement={id,name:'플레이어 1',avatar:AVATARS[0],needsWelcome:true};
    try{localStorage.setItem('ck-profiles',JSON.stringify([replacement]))}
    catch{return false}
    profiles=[replacement];
    return 'welcome';
  }
  if(select.value===id){
    const other=profiles.find(p=>p.id!==id);
    select.value=other.id;
    select.dispatchEvent(new Event('change'));
    if(select.value===id)return false; // 컴퓨터가 생각 중이라 바꾸지 못했어요.
  }
  for(const key of profileKeys(id)){try{localStorage.removeItem(key)}catch{}}
  profiles=profiles.filter(p=>p.id!==id);
  saveProfiles();
  syncSelect();
  document.dispatchEvent(new CustomEvent('kingdom:change'));
  return true;
}

export function openProfiles(){
  welcome=false;
  renderProfiles();
  if(!profileDialog.open)profileDialog.showModal();
}

// ---------- 시작 ----------
document.addEventListener('kingdom:change',()=>{dressPreview=null;refreshHeader();refreshLumi();if(!view.hidden)renderKingdom()});
select.addEventListener('change',()=>document.dispatchEvent(new CustomEvent('kingdom:change')));
refreshHeader();
refreshLumi();
if(firstRun)saveProfiles();
const startingProfile=activeProfile();
if(startingProfile.needsWelcome||(firstRun&&!hasKey('ck-session-1')&&!hasKey('ck-active-profile'))){
  welcome=true;
  profileDialog.setAttribute('data-welcome','');
  profileDialog.showModal();
  openEditor(startingProfile);
}

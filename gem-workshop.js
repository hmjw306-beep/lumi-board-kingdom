import {preparePlacementSound,playPlacementSound,playSfx} from './sound.js';
import {slot} from './journey.js';
import {showVictory,openResultSelect} from './victory.js';

// [단계, 점수, 보너스 색, 다이아몬드·사파이어·에메랄드·루비·오닉스 비용]
const CARD_DATA=[[0,0,2,2,1,0,0,0],[0,0,0,0,0,0,2,1],[0,0,1,1,0,0,0,2],[0,0,4,0,0,2,1,0],[0,0,3,0,2,1,0,0],[0,0,2,0,0,0,3,0],[0,0,0,0,3,0,0,0],[0,0,1,0,0,0,0,3],[0,0,4,0,0,3,0,0],[0,0,3,3,0,0,0,0],[0,1,2,0,0,0,0,4],[0,1,0,0,0,4,0,0],[0,1,1,0,0,0,4,0],[0,1,4,0,4,0,0,0],[0,1,3,4,0,0,0,0],[0,0,2,1,1,0,1,1],[0,0,0,0,1,1,1,1],[0,0,1,1,0,1,1,1],[0,0,4,1,1,1,1,0],[0,0,3,1,1,1,0,1],[0,0,2,0,2,0,2,0],[0,0,0,0,2,0,0,2],[0,0,1,0,0,2,0,2],[0,0,4,2,0,2,0,0],[0,0,3,2,0,0,2,0],[0,0,2,1,3,1,0,0],[0,0,0,3,1,0,0,1],[0,0,1,0,1,3,1,0],[0,0,4,0,0,1,3,1],[0,0,3,1,0,0,1,3],[0,0,2,0,1,0,2,2],[0,0,0,0,2,2,0,1],[0,0,1,1,0,2,2,0],[0,0,4,2,2,0,1,0],[0,0,3,2,0,1,0,2],[0,0,2,1,1,0,1,2],[0,0,0,0,1,2,1,1],[0,0,1,1,0,1,2,1],[0,0,4,1,2,1,1,0],[0,0,3,2,1,1,0,1],[1,1,2,2,3,0,0,2],[1,1,0,0,0,3,2,2],[1,1,1,0,2,2,3,0],[1,1,4,3,2,2,0,0],[1,1,3,2,0,0,2,3],[1,1,2,3,0,2,3,0],[1,1,0,2,3,0,3,0],[1,1,1,0,2,3,0,3],[1,1,4,3,0,3,0,2],[1,1,3,0,3,0,2,3],[1,2,2,0,0,5,0,0],[1,2,0,0,0,0,5,0],[1,2,1,0,5,0,0,0],[1,2,4,5,0,0,0,0],[1,2,3,0,0,0,0,5],[1,2,2,4,2,0,0,1],[1,2,0,0,0,0,4,2],[1,2,1,2,0,1,1,4],[1,2,4,0,1,4,2,0],[1,2,3,1,4,2,0,0],[1,2,2,0,5,3,0,0],[1,2,0,0,0,0,5,3],[1,2,1,5,3,0,0,0],[1,2,4,0,0,5,3,0],[1,2,3,3,0,0,0,5],[1,3,2,0,0,6,0,0],[1,3,0,6,0,0,0,0],[1,3,1,0,6,0,0,0],[1,3,4,0,0,0,0,6],[1,3,3,0,0,0,6,0],[2,3,2,5,3,0,3,3],[2,3,0,0,3,3,5,3],[2,3,1,3,0,3,3,5],[2,3,4,3,3,5,3,0],[2,3,3,3,5,3,0,3],[2,4,2,0,7,0,0,0],[2,4,0,0,0,0,0,7],[2,4,1,7,0,0,0,0],[2,4,4,0,0,0,7,0],[2,4,3,0,0,7,0,0],[2,4,2,3,6,3,0,0],[2,4,0,3,0,0,3,6],[2,4,1,6,3,0,0,3],[2,4,4,0,0,3,6,3],[2,4,3,0,3,6,3,0],[2,5,2,0,7,3,0,0],[2,5,0,3,0,0,0,7],[2,5,1,7,3,0,0,0],[2,5,4,0,0,0,7,3],[2,5,3,0,0,7,3,0]];
const NOBLE_DATA=[[0,4,4,0,0],[0,0,4,4,0],[0,0,0,4,4],[4,0,0,0,4],[4,4,0,0,0],[3,3,3,0,0],[0,3,3,3,0],[0,0,3,3,3],[3,0,0,3,3],[3,3,0,0,3]];

// 실제 보드게임과 같은 2인 규칙: 보석 5색 4개씩 + 황금 5개, 단계별 카드 4장씩, 귀족 3명, 15점이면 그 라운드까지 마치고 끝나요.
export const GEMS=[
  {name:'다이아몬드',color:'#eef3fb'},
  {name:'사파이어',color:'#2f62d8'},
  {name:'에메랄드',color:'#1f9a5c'},
  {name:'루비',color:'#d0243f'},
  {name:'오닉스',color:'#2b2b33'},
  {name:'황금',color:'#f2b630'},
];
const GOLD=5, WIN=15, HAND_LIMIT=10, MAX_RESERVED=3, SHOWN=4, NOBLE_POINTS=3;
const COLORS=[0,1,2,3,4];
export const names=[
  ['꽃잎 반지','숲의 브로치','물방울 귀걸이','햇살 단추','딸기 펜던트','새싹 빗','별빛 단추','꿀빛 팔찌'],
  ['산호 목걸이','정원의 팔찌','호수의 왕관','해바라기 장식','벽난로 등불','잎사귀 왕홀','달빛 상자','황금 나침반'],
  ['여명의 왕관','숲의 보물함','하늘빛 왕홀','한낮의 등불','장미의 왕홀','봄의 관','바다의 등불','왕실의 해시계'],
];
// 새 카드 그림(jewels2.webp) 24장 이름이에요. 기존 names는 보물 짝맞추기 이름에도 쓰여서 그대로 둡니다.
export const moreNames=[
  ['눈꽃 머리핀','사파이어 물고기 브로치','네잎클로버 반지','체리 귀걸이','검은 고양이 펜던트','조개 진주함','무지개 구슬 팔찌','별사탕 열쇠고리'],
  ['파도 목걸이','나뭇잎 화관','하트 오르골','밤하늘 손거울','수정 깃펜','새장 펜던트','별자리 망원경','꽃 찻잔'],
  ['얼음 결정 왕관','사파이어 지구본','숲의 하프','불꽃 성배','별밤 시계','용의 보석 알','미니 보석 왕좌','왕실 보물 지도'],
];
// 그림마다 어울리는 보석 색(0 다이아몬드, 1 사파이어, 2 에메랄드, 3 루비, 4 오닉스, -1 금빛 소품)이에요.
// 카드 색에 맞는 그림을 먼저 쓰고, 판에 보이는 같은 단계 카드끼리는 그림이 겹치지 않게 골라요.
const ART_TAGS=[
  [3,2,1,-1,3,2,-1,-1,0,1,2,3,4,0,1,-1],
  [3,2,1,-1,-1,2,1,-1,1,2,3,4,0,2,1,3],
  [3,2,1,-1,3,0,1,-1,0,1,2,3,4,2,0,3],
];
const artName=(tier,slot)=>slot<8?names[tier][slot]:moreNames[tier][slot-8];
function artChoices(card){
  const tags=ART_TAGS[card.tier],pick=t=>tags.map((x,i)=>x===t?i:-1).filter(i=>i>=0);
  const rot=list=>list.map((_,k)=>list[(k+card.id)%list.length]);
  const own=rot(pick(card.color)),gold=rot(pick(-1)),rest=rot(tags.map((_,i)=>i).filter(i=>!own.includes(i)&&!gold.includes(i)));
  return [...own,...gold,...rest].map(slot=>card.tier*16+slot);
}
let shownArt=new Map();
function assignArt(state){
  const next=new Map();
  const ids=[...state.market.flat(),...state.players.flatMap(p=>p.reserved)].filter(id=>id!=null);
  const used=[new Set(),new Set(),new Set()];
  // 이미 판에 있던 카드는 그림을 유지해서, 새 카드가 들어와도 다른 카드 그림이 바뀌지 않아요.
  for(const id of ids){const art=shownArt.get(id);if(art!=null&&!used[CARDS[id].tier].has(art)){next.set(id,art);used[CARDS[id].tier].add(art)}}
  for(const id of [...ids].sort((a,b)=>a-b)){
    if(next.has(id))continue;
    const card=CARDS[id],art=artChoices(card).find(a=>!used[card.tier].has(a))??card.art;
    next.set(id,art);used[card.tier].add(art);
  }
  shownArt=next;
}
const artOf=card=>shownArt.get(card.id)??card.art;
const nameOf=card=>artName(card.tier,artOf(card)%16);
const NOBLE_NAMES=['새벽 공작','호수 백작','장미 부인','별빛 기사','바람 남작','등불 후작','은방울 공주','숲의 왕자','종탑 영주','바다 여왕'];
const levelNames=['입문','기본','도전'];
const label=i=>GEMS[i].name;
const total=list=>list.reduce((a,b)=>a+b,0);

const CARDS=(()=>{
  const seen=[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]];
  return CARD_DATA.map(([tier,points,color,...cost],id)=>{
    const art=artChoices({id,tier,color})[0],slot=art%16;seen[tier][color]++;
    return {id,tier,points,color,cost,art,name:artName(tier,slot)};
  });
})();
const NOBLES=NOBLE_DATA.map((need,id)=>({id,need,points:NOBLE_POINTS,name:NOBLE_NAMES[id]}));
const cardById=id=>CARDS[id];

function shuffle(list,random){
  for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  return list;
}
export function createWorkshop(random=Math.random){
  const decks=[0,1,2].map(t=>shuffle(CARDS.filter(c=>c.tier===t).map(c=>c.id),random));
  const market=decks.map(deck=>Array.from({length:SHOWN},()=>deck.pop()??null));
  const nobles=shuffle(NOBLES.map(n=>n.id),random).slice(0,3);
  const player=()=>({tokens:[0,0,0,0,0,0],bonus:[0,0,0,0,0],points:0,cards:[],reserved:[],nobles:[]});
  return {v:2,bank:[4,4,4,4,4,5],decks,market,nobles,players:[player(),player()],turn:0,round:1,
    pending:null,ending:false,done:false,last:null};
}
// 필요한 보석: 보너스를 빼고, 모자라면 황금으로 채워요.
export function bill(player,card){
  const pay=[0,0,0,0,0,0];
  for(const i of COLORS){
    const need=Math.max(0,card.cost[i]-player.bonus[i]);
    pay[i]=Math.min(need,player.tokens[i]);
    pay[GOLD]+=need-pay[i];
  }
  return pay;
}
export const affordable=(player,card)=>bill(player,card)[GOLD]<=player.tokens[GOLD];
const shortfall=(player,card)=>Math.max(0,bill(player,card)[GOLD]-player.tokens[GOLD]);
function combos(list,k){
  if(!k)return [[]];
  return list.flatMap((x,i)=>combos(list.slice(i+1),k-1).map(rest=>[x,...rest]));
}
const eligibleNobles=(state,player)=>state.nobles.filter(id=>NOBLES[id].need.every((n,i)=>player.bonus[i]>=n));

export function workshopMoves(state){
  if(state.done)return [];
  const player=state.players[state.turn];
  if(state.pending?.kind==='return')
    return [0,1,2,3,4,5].filter(i=>player.tokens[i]>0).map(gem=>({kind:'return',gem}));
  if(state.pending?.kind==='noble')
    return state.pending.options.map(id=>({kind:'noble',id}));
  const moves=[];
  const open=COLORS.filter(i=>state.bank[i]>0);
  for(const set of combos(open,Math.min(3,open.length)))if(set.length)moves.push({kind:'take',gems:set});
  for(const i of COLORS)if(state.bank[i]>=4)moves.push({kind:'take',gems:[i,i]});
  const shown=state.market.flat().filter(id=>id!=null);
  for(const id of [...shown,...player.reserved])if(affordable(player,cardById(id)))moves.push({kind:'buy',id});
  if(player.reserved.length<MAX_RESERVED){
    for(const id of shown)moves.push({kind:'reserve',id});
    for(const tier of [0,1,2])if(state.decks[tier].length)moves.push({kind:'reserve',deck:tier});
  }
  return moves.length?moves:[{kind:'pass'}];
}
const moveKey=m=>[m.kind,m.id,m.deck,m.gem,m.gems?.join(',')].join(':');
function refill(state,id){
  for(const [tier,row] of state.market.entries()){
    const at=row.indexOf(id);
    if(at>=0){row[at]=state.decks[tier].pop()??null;return true}
  }
  return false;
}
function finishTurn(state){
  const player=state.players[state.turn];
  if(total(player.tokens)>HAND_LIMIT){state.pending={kind:'return'};return}
  if(!state.pending||state.pending.kind==='return'){
    const options=eligibleNobles(state,player);
    state.pending=null;
    if(options.length>1){state.pending={kind:'noble',options};return}
    if(options.length===1)takeNoble(state,player,options[0]);
  }
  state.pending=null;
  if(player.points>=WIN)state.ending=true;
  if(state.turn===1){
    if(state.ending)state.done=true;
    else state.round++;
  }
  if(!state.done&&!workshopMoves({...state,turn:1-state.turn}).length)state.done=true;
  state.turn=1-state.turn;
}
function takeNoble(state,player,id){
  state.nobles=state.nobles.filter(n=>n!==id);
  player.nobles.push(id);player.points+=NOBLE_POINTS;
  state.lastNoble=id;
}
export function applyWorkshopMove(state,requested){
  const move=workshopMoves(state).find(m=>moveKey(m)===moveKey(requested));
  if(!move)return false;
  const player=state.players[state.turn];
  state.lastNoble=null;
  if(move.kind==='return'){
    player.tokens[move.gem]--;state.bank[move.gem]++;
    (state.last.returned??=[]).push(move.gem);
    if(total(player.tokens)>HAND_LIMIT)return true;
    finishTurn(state);return true;
  }
  if(move.kind==='noble'){
    takeNoble(state,player,move.id);
    state.pending={kind:'done'};finishTurn(state);return true;
  }
  state.last={move,player:state.turn};
  if(move.kind==='take')for(const i of move.gems){state.bank[i]--;player.tokens[i]++}
  if(move.kind==='reserve'){
    const id=move.deck!=null?state.decks[move.deck].pop():move.id;
    if(move.deck==null)refill(state,id);
    player.reserved.push(id);state.last.card=id;
    if(state.bank[GOLD]>0){state.bank[GOLD]--;player.tokens[GOLD]++;state.last.gold=true}
  }
  if(move.kind==='buy'){
    const card=cardById(move.id);
    bill(player,card).forEach((n,i)=>{player.tokens[i]-=n;state.bank[i]+=n});
    if(!refill(state,move.id))player.reserved=player.reserved.filter(id=>id!==move.id);
    player.cards.push(move.id);player.bonus[card.color]++;player.points+=card.points;
    state.last.card=move.id;
  }
  finishTurn(state);
  return true;
}
// 동점이면 산 카드가 적은 쪽이 이겨요.
export function winner(state){
  const [a,b]=state.players;
  if(a.points!==b.points)return a.points>b.points?0:1;
  if(a.cards.length!==b.cards.length)return a.cards.length<b.cards.length?0:1;
  return -1;
}

export function chooseWorkshopMove(state,level,random=Math.random){
  const me=state.players[state.turn], rival=state.players[1-state.turn];
  const moves=workshopMoves(state);
  if(state.pending?.kind==='noble')return {move:moves[0],why:'귀족이 방문했어요.'};
  if(state.pending?.kind==='return'){
    const want=targets(me).slice(0,2);
    const keep=i=>i===GOLD?9:want.reduce((s,{card})=>s+Math.max(0,card.cost[i]-me.bonus[i]),0);
    return {move:moves.sort((a,b)=>keep(a.gem)-keep(b.gem))[0],why:'보석이 10개를 넘어서 덜 필요한 보석을 돌려줬어요.'};
  }
  function targets(p){
    const ids=[...state.market.flat().filter(x=>x!=null),...p.reserved];
    return ids.map(id=>{const card=cardById(id);const gap=shortfall(p,card);
      const noble=state.nobles.some(n=>NOBLES[n].need[card.color]>p.bonus[card.color]);
      return {card,gap,value:(card.points+(noble?1:0)+.8)/Math.pow(1+gap,1.5)}}).sort((a,b)=>b.value-a.value);
  }
  const plan=targets(me), goal=plan[0]?.card;
  // 가장 가까운 카드 두 장의 가치를 합쳐 보석이 얼마나 쓸모 있는지 재요.
  function outlook(p){const t=targets(p);return (t[0]?.value??0)+(t[1]?.value??0)*.5}
  function score(move){
    if(move.kind==='buy'){
      const card=cardById(move.id);
      const noble=state.nobles.some(n=>{const need=NOBLES[n].need;return need[card.color]>me.bonus[card.color]&&need.every((x,i)=>me.bonus[i]+(i===card.color)>=x)});
      return {s:6+card.points*(level===2?3:2)+(noble?NOBLE_POINTS*3:0)+(me.points+card.points>=WIN?30:0),why:card.points?'점수를 얻고 할인 보너스도 챙겼어요.':'다음 카드를 싸게 살 보너스를 챙겼어요.'};
    }
    if(move.kind==='take'){
      const tokens=me.tokens.slice();for(const i of move.gems)tokens[i]++;
      const gain=outlook({...me,tokens})-outlook(me);
      const over=Math.max(0,total(tokens)-HAND_LIMIT);
      return {s:gain*12+move.gems.length*.15-over*4,why:goal?nameOf(goal)+'에 필요한 보석을 모았어요.':'보석을 모았어요.'};
    }
    if(move.kind==='reserve'){
      if(move.deck!=null)return {s:-1+(state.bank[GOLD]?0.5:0),why:'덮인 카드를 예약하고 황금을 받았어요.'};
      const card=cardById(move.id);
      const rivalWants=affordable(rival,card)&&card.points>=2;
      return {s:(level===2&&rivalWants?4+card.points:0)+(card===goal&&shortfall(me,card)<=2?1.8:0)+(state.bank[GOLD]?.6:0)-me.reserved.length*.8,
        why:rivalWants?'상대가 노리는 카드를 먼저 예약했어요.':'갖고 싶은 카드를 예약하고 황금을 받았어요.'};
    }
    return {s:-9,why:'할 수 있는 행동이 없어 넘겼어요.'};
  }
  // 입문은 자주 아무 행동이나 하고, 기본은 가끔 그래요.
  if(random()<([.55,.2,0][level]??0)){
    const easy=moves.filter(move=>move.kind==='take'&&total(me.tokens)+move.gems.length<=HAND_LIMIT||move.kind==='buy'&&!cardById(move.id).points);
    const move=(easy.length?easy:moves)[Math.floor(random()*(easy.length||moves.length))];
    return {move,why:score(move).why};
  }
  const noise=[4,1.2,.05][level]??1;
  return moves.map(move=>{const {s,why}=score(move);return {move,why,v:s+random()*noise}}).sort((a,b)=>b.v-a.v)[0];
}

const make=(tag,text='',className='')=>{
  const node=document.createElement(tag);
  node.textContent=text;
  if(className)node.className=className;
  return node;
};
function button(text,action,disabled=false){
  const node=make('button',text);
  node.type='button';node.onclick=action;node.disabled=disabled;
  return node;
}
function coin(i,n){
  const c=make('span','','mint sp-gem g'+i);
  c.append(make('i',''),make('b',String(n)));
  c.setAttribute('aria-label',label(i)+' '+n+'개');
  return c;
}
function gemRow(counts,{skipZero=false,colors=[0,1,2,3,4,5]}={}){
  const row=make('div','','workshop-gems');
  for(const i of colors){if(skipZero&&!counts[i])continue;row.append(coin(i,counts[i]))}
  if(!row.childNodes.length)row.append(make('span','없음'));
  return row;
}
// 단계마다 그림 16종: 앞 8종은 jewels.webp, 뒤 8종은 jewels2.webp의 같은 자리예요.
const artCell=art=>Math.floor(art/16)*8+art%8;
const artPosition=art=>(artCell(art)%6*20)+'% '+(Math.floor(artCell(art)/6)*100/3)+'%';
function describe(last,state){
  if(!last)return '';
  const {move}=last;
  const card=last.card!=null?cardById(last.card):null;
  if(move.kind==='take')return move.gems.length===2&&move.gems[0]===move.gems[1]?label(move.gems[0])+' 2개 받기':move.gems.map(label).join('·')+' 받기';
  if(move.kind==='buy')return nameOf(card)+' 구매';
  if(move.kind==='reserve')return (move.deck!=null?(['Ⅰ','Ⅱ','Ⅲ'][move.deck]+' 덮인 카드'):nameOf(card))+' 예약'+(last.gold?' · 황금 1개':'');
  return '넘기기';
}
const RULES=[
  '내 차례에는 아래 네 가지 중 하나만 해요.',
  '① 서로 다른 색 보석 3개 받기',
  '② 같은 색 보석 2개 받기 (그 색이 4개 이상 남았을 때만)',
  '③ 카드 1장 예약하고 황금 1개 받기 (예약은 3장까지, 덮인 카드도 예약할 수 있어요)',
  '④ 펼친 카드나 예약한 카드 구매하기 (황금은 어떤 색이든 대신 낼 수 있어요)',
  '산 카드의 보석 그림은 영원한 할인이 돼요. 같은 색 보석을 하나 덜 내요.',
  '보석은 10개까지만 가질 수 있어요. 넘으면 남는 만큼 돌려줘요.',
  '귀족 타일에 적힌 할인 보너스를 다 모으면 귀족이 찾아와 3점을 줘요. 한 차례에 한 명만 와요.',
  '누군가 15점이 되면 그 라운드를 마저 하고 끝나요. 점수가 같으면 카드를 적게 산 쪽이 이겨요.',
];

export function makeGemWorkshop(root){
  const save=slot('workshop');
  let state, timer, level=0, picked=[], lastComputer='', hintOn=false, noblesOpen=null, rivalOpen=false;
  // 처음 하는 아이는 입문 첫 판에서 루미가 매 차례 추천 행동을 알려 줘요.
  const guideKey=slot('workshop-guided');
  const guided=()=>level===0&&!guideKey.read();
  const tools=make('div','','activity-toolbar');
  const levelLabel=make('label','컴퓨터 난이도');
  const select=make('select');
  levelNames.forEach((name,i)=>select.add(new Option(name,i)));
  levelLabel.append(select);
  const fresh=()=>{clearTimeout(timer);sheet.close();level=Number(select.value);state=createWorkshop();picked=[];lastComputer='';render()};
  const hintButton=button('루미 힌트',()=>{hintOn=!hintOn;render()});
  hintButton.classList.add('sp-hint-button');
  // 넓은 화면에서는 카드를 누르면 크게 떠서 거기서 사거나 예약해요.
  const roomy=()=>document.body.classList.contains('play');
  const sheet=make('dialog','','game-menu sp-sheet');
  sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
  function openCard(id,reserved){
    const moves=state.turn===0&&!state.done&&!state.pending?workshopMoves(state):[];
    const card=cardById(id),me=state.players[0];
    const view=cardView(id,moves,{reserved,large:true});
    const lack=COLORS.map(i=>[i,Math.max(0,card.cost[i]-me.bonus[i]-me.tokens[i])]).filter(([,n])=>n);
    const can=moves.some(m=>m.kind==='buy'&&m.id===id);
    const say=state.turn!==0?'컴퓨터 차례예요. 조금만 기다려요.':can?(lack.length?'황금으로 모자란 만큼 내고 살 수 있어요!':'지금 살 수 있어요!')
      :'더 필요해요: '+lack.map(([i,n])=>label(i)+' '+n+'개').join(', ')+(me.tokens[GOLD]?' (황금 '+me.tokens[GOLD]+'개로 대신 낼 수 있어요)':'');
    const info=make('div','','sp-sheet-info');
    info.append(make('h2',nameOf(card)),make('p',(card.points?card.points+'점 · ':'')+label(card.color)+' 할인 +1','sp-sheet-gain'),
      make('p',say,'sp-sheet-say'+(can?' ready':'')),view.querySelector('.sp-actions'));
    view.querySelector('h4')?.remove();view.querySelector('.sp-need')?.remove();
    const close=button('닫기',()=>sheet.close());close.className='sp-sheet-close';
    info.append(close);
    sheet.setAttribute('aria-label',nameOf(card));
    sheet.replaceChildren(view,info);
    if(!sheet.open)sheet.showModal();
  }
  tools.append(levelLabel,button('새 게임',fresh),hintButton);
  const rules=make('details','','workshop-rules sp-rules');
  rules.append(make('summary','규칙 보기'));
  const list=make('ul');RULES.forEach(r=>list.append(make('li',r)));rules.append(list);
  const status=make('p','','activity-status');status.setAttribute('role','status');
  const computer=make('p','','workshop-computer');computer.setAttribute('aria-live','polite');
  const hintBox=make('div','','sp-hint-box');hintBox.setAttribute('aria-live','polite');hintBox.hidden=true;
  const table=make('div','','sp-table');
  root.classList.add('sp-root');
  root.append(tools,rules,status,computer,hintBox,table,sheet);
  const resume=save.read();
  level=resume?.level??0;select.value=String(level);
  const fits=resume?.state?.v===2;
  state=fits?resume.state:createWorkshop();
  lastComputer=fits?resume.lastComputer??'':'';
  // 난이도를 바꾸면 새 게임을 시작해요. 게임 중간에 단계를 바꿔 별을 받는 일을 막아요.
  select.onchange=fresh;

  function sound(card){
    if(document.getElementById('sound')?.checked)Promise.resolve(preparePlacementSound()).then(()=>playPlacementSound(card?'memory':'reversi')).catch(()=>{});
  }
  function play(move){
    if(state.turn!==0||state.done||!applyWorkshopMove(state,move))return;
    sheet.close();
    sound(move.kind==='buy');picked=[];hintOn=false;
    if(state.lastNoble!=null&&state.players[0].nobles.includes(state.lastNoble))setTimeout(()=>playSfx('goal'),250);
    render();
    if(state.turn===1&&!state.done)schedule();
    else if(state.done)finishGame();
  }
  function schedule(){
    timer=setTimeout(()=>{
      if(state.done||state.turn!==1)return;
      const choice=chooseWorkshopMove(state,level);
      const begin=!state.pending;
      if(!applyWorkshopMove(state,choice.move))return;
      if(begin){lastComputer='컴퓨터 · '+describe(state.last,state)+'. '+choice.why;sound(choice.move.kind==='buy')}
      if(state.lastNoble!=null)lastComputer+=' '+NOBLES[state.lastNoble].name+'이 컴퓨터를 찾아왔어요.';
      render();
      if(state.done)finishGame();
      else if(state.turn===1)schedule();
    },state.pending?300:800);
  }
  function finishGame(){
    if(level===0)guideKey.write({done:true});
    const w=winner(state);
    const [a,b]=state.players;
    showVictory({title:w===0?'내 승리!':w===1?'컴퓨터 승리':'무승부',
      detail:'내 점수 '+a.points+' · 컴퓨터 '+b.points+(a.points===b.points?' (산 카드 '+a.cards.length+'장 · '+b.cards.length+'장)':''),
      kind:w===0?'win':w===1?'loss':'draw',sound:document.getElementById('sound')?.checked,
      restartMatch:fresh,changeDifficulty:()=>{fresh();openResultSelect(select)},
      // 컴퓨터를 이기면 별 1개, 3점 차 이상 2개, 6점 차 이상 3개예요.
      reward:{level:level+1,id:'workshop',stars:w===0?1+(a.points-b.points>=3)+(a.points-b.points>=6):0}});
  }
  function cardView(id,moves,{reserved=false,mine=true,large=false}={}){
    const card=cardById(id);
    const me=state.players[0];
    const box=make('article','','sp-card tier'+card.tier);
    box.dataset.id=String(id);
    const buy=moves.find(m=>m.kind==='buy'&&m.id===id);
    const reserve=moves.find(m=>m.kind==='reserve'&&m.id===id);
    box.classList.toggle('affordable',Boolean(buy));
    // 그림은 점수 띠 아래 정사각형 칸에 통째로 보여요(위가 잘리거나 납작해지지 않게).
    const art=make('div','','sp-art');
    const pic=make('i','','jewel-art sp-art-img'+(artOf(card)%16>=8?' art2':''));
    pic.style.backgroundPosition=artPosition(artOf(card));
    art.append(pic);
    const top=make('div','','sp-card-top');
    top.append(make('strong',card.points?String(card.points):''),coin(card.color,'+1'));
    art.append(top);
    const cost=make('div','','sp-cost');
    for(const i of COLORS)if(card.cost[i]){
      const c=coin(i,card.cost[i]);
      if(mine&&me.bonus[i]+me.tokens[i]>=card.cost[i])c.classList.add('met');
      cost.append(c);
    }
    box.append(art,make('h4',nameOf(card)),cost);
    if(mine){
      const gap=shortfall(me,card);
      // 글자를 줄여요: 살 수 있는 카드만 '살 수 있어요', 1~2개 모자란 카드만 '조금만 더'를 보여 주고 나머지는 비워 둬요.
      if(buy)box.append(make('p','살 수 있어요!','sp-need ready'));
      else if(gap<=2)box.append(make('p','보석 '+gap+'개만 더','sp-need near'));
      const actions=make('div','','sp-actions');
      actions.append(button('구매',()=>play(buy),!buy));
      if(!reserved)actions.append(button('예약',()=>play(reserve),!reserve));
      box.append(actions);
    }
    if(mine&&!large){
      box.tabIndex=0;
      box.onclick=e=>{if(roomy()&&!e.target.closest('button'))openCard(id,reserved)};
      box.onkeydown=e=>{if(roomy()&&e.target===box&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openCard(id,reserved)}};
    }
    box.setAttribute('aria-label',nameOf(card)+' · '+card.points+'점 · '+label(card.color)+' 보너스 · 비용 '+COLORS.filter(i=>card.cost[i]).map(i=>label(i)+' '+card.cost[i]).join(', '));
    return box;
  }
  function nobleView(id){
    const noble=NOBLES[id];
    const tile=make('div','','sp-noble');
    tile.append(make('strong','👑 3점'),make('span',noble.name));
    const need=make('div','','sp-cost');
    for(const i of COLORS)if(noble.need[i])need.append(coin(i,noble.need[i]));
    tile.append(need);
    tile.setAttribute('aria-label',noble.name+' · 할인 보너스 '+COLORS.filter(i=>noble.need[i]).map(i=>label(i)+' '+noble.need[i]).join(', ')+' 필요 · 3점');
    return tile;
  }
  function playerView(p,i,moves){
    // 컴퓨터 공방은 점수만 한 줄로 보여 주고, 눌러야 자세히 펼쳐져서 아래 금고 띠가 카드를 덜 가려요.
    const panel=make(i===0?'section':'details','','sp-player'+(i===1?' rival':'')+(state.turn===i&&!state.done?' active':''));
    if(i===1){
      panel.open=Boolean(rivalOpen);
      panel.ontoggle=()=>{rivalOpen=panel.open};
      const head=make('summary','','');
      head.append(make('h3','컴퓨터 공방 · '+p.points+' / '+WIN+'점'),make('small','보석 '+total(p.tokens)+'개 · 카드 '+p.cards.length+'장 · 눌러서 보기','sp-label'));
      panel.append(head);
    }else panel.append(make('h3','내 공방 · '+p.points+' / '+WIN+'점'));
    // 가진 보석과 할인 보너스를 한 줄로: 보석 개수 옆에 산 카드 할인을 '+1'처럼 작게 붙여요.
    panel.append(make('p','보석 '+total(p.tokens)+' / '+HAND_LIMIT+' · 산 카드 '+p.cards.length+'장 (+는 할인)','sp-label'));
    const row=gemRow(p.tokens);
    row.classList.add('sp-holdings');
    [...row.children].forEach((c,k)=>{if(k<5&&p.bonus[k])c.append(make('em','+'+p.bonus[k],'sp-bonus'))});
    panel.append(row);
    if(p.nobles.length)panel.append(make('p','귀족 '+p.nobles.map(n=>NOBLES[n].name).join(', '),'sp-label'));
    if(p.reserved.length){
      panel.append(make('p','예약 카드 '+p.reserved.length+' / '+MAX_RESERVED,'sp-label'));
      const row=make('div','','sp-reserved');
      for(const id of p.reserved){
        if(i===0)row.append(cardView(id,moves,{reserved:true}));
        else row.append(make('div','덮인 카드','sp-back'));
      }
      panel.append(row);
    }
    return panel;
  }
  function bankView(moves){
    const bank=make('section','','sp-bank');
    const mine=state.turn===0&&!state.done&&!state.pending;
    bank.append(make('h3','보석 금고'));
    const takes=moves.filter(m=>m.kind==='take');
    const grid=make('div','','sp-bank-gems');
    for(const i of [0,1,2,3,4,5]){
      const count=picked.filter(g=>g===i).length;
      const pick=button('',()=>{
        if(count)picked=picked.filter(g=>g!==i);
        else picked=[...picked,i];
        render();
      });
      pick.append(coin(i,state.bank[i]),make('small',label(i)));
      pick.dataset.gem=i;
      pick.setAttribute('aria-pressed',String(Boolean(count)));
      if(count)pick.append(make('em','×'+count,'sp-picked'));
      const could=takes.some(m=>[...picked,i].every((g,k,arr)=>m.gems.filter(x=>x===g).length>=arr.filter(x=>x===g).length));
      pick.disabled=!mine||i===GOLD||(!count&&!could);
      if(i!==GOLD&&count===1&&takes.some(m=>m.gems.length===2&&m.gems[0]===i&&m.gems[1]===i)&&picked.length===1){
        pick.onclick=()=>{picked=[i,i];render()};
      }
      grid.append(pick);
    }
    bank.append(grid);
    if(mine){
      const chosen=takes.find(m=>m.gems.length===picked.length&&m.gems.every((g,k)=>[...picked].sort()[k]===[...m.gems].sort()[k]));
      const hint=picked.length?'고른 보석: '+picked.map(label).join(', '):'다른 색 3개, 또는 같은 색을 두 번 눌러 2개를 골라요.';
      bank.append(make('p',hint,'sp-hint'));
      const act=make('div','','sp-actions');
      act.append(button('보석 받기',()=>play(chosen),!chosen),button('다시 고르기',()=>{picked=[];render()},!picked.length));
      bank.append(act);
    }
    return bank;
  }
  function render(){
    assignArt(state);
    save.write(state.done?null:{state,level,lastComputer});
    const [me,ai]=state.players;
    const moves=state.turn===0&&!state.done?workshopMoves(state):[];
    status.textContent=state.done?'게임 끝 · 내 점수 '+me.points+' · 컴퓨터 '+ai.points
      :levelNames[level]+' · 라운드 '+state.round+(state.ending?' (마지막 라운드)':'')+' · '+(state.turn===0?'내 차례':'컴퓨터 차례')+' · 내 점수 '+me.points+' / '+WIN+' · 컴퓨터 '+ai.points;
    computer.textContent=lastComputer;computer.hidden=!lastComputer;
    table.replaceChildren();
    if(state.turn===0&&state.pending?.kind==='return'){
      const box=make('section','','sp-pending');
      box.append(make('h3','보석이 10개를 넘었어요 · '+(total(me.tokens)-HAND_LIMIT)+'개 돌려줘요'));
      const row=make('div','','sp-actions');
      for(const m of moves)row.append(Object.assign(button(label(m.gem)+' 돌려주기',()=>play(m)),{}));
      box.append(row);table.append(box);
    }
    if(state.turn===0&&state.pending?.kind==='noble'){
      const box=make('section','','sp-pending');
      box.append(make('h3','귀족 두 명이 오고 싶어 해요 · 한 명을 골라요'));
      const row=make('div','','sp-actions');
      for(const m of moves)row.append(button(NOBLES[m.id].name+' 맞이하기',()=>play(m)));
      box.append(row);table.append(box);
    }
    // 귀족은 접어 둘 수 있어요. 처음(입문)에는 펼쳐 두고, 한 번 접거나 펴면 그대로 기억해요.
    const nobles=make('details','','sp-nobles');
    nobles.open=roomy()||(noblesOpen??level===0);
    nobles.ontoggle=()=>{if(!roomy())noblesOpen=nobles.open};
    const ntitle=make('summary','','');
    ntitle.append(make('h3','귀족 '+state.nobles.length+'명'),make('small','할인 보너스를 모으면 찾아와 3점을 줘요','sp-label'));
    nobles.append(ntitle);
    const nrow=make('div','','sp-noble-row');
    state.nobles.forEach(id=>nrow.append(nobleView(id)));
    if(!state.nobles.length)nrow.append(make('p','모든 귀족이 떠났어요'));
    nobles.append(nrow);
    const market=make('section','','sp-market');
    for(const tier of [2,1,0]){
      const row=make('div','','sp-row tier'+tier);
      const deck=make('div','','sp-deck tier'+tier);
      const blind=moves.find(m=>m.kind==='reserve'&&m.deck===tier);
      deck.append(make('strong',['Ⅰ','Ⅱ','Ⅲ'][tier]),make('small','남은 카드 '+state.decks[tier].length));
      deck.append(button('덮인 카드 예약',()=>play(blind),!blind||Boolean(state.pending)));
      row.append(deck);
      for(const id of state.market[tier])row.append(id==null?make('div','','sp-card empty'):cardView(id,state.pending?[]:moves));
      market.append(row);
    }
    const side=make('div','','sp-side');
    side.append(bankView(moves),playerView(me,0,state.pending?[]:moves),playerView(ai,1,[]));
    table.append(nobles,market,side);
    showHint();
  }
  // 루미 힌트: 컴퓨터 '도전' 단계의 판단으로 지금 할 만한 행동을 골라, 이유와 함께 보여 주고 해당 버튼을 반짝여요.
  function showHint(){
    hintButton.setAttribute('aria-pressed',String(hintOn));
    const active=state.turn===0&&!state.done&&(hintOn||guided());
    hintBox.hidden=!active;
    if(!active)return;
    const {move,why}=chooseWorkshopMove(state,2,()=>0);
    let text;
    if(move.kind==='return')text=label(move.gem)+' 1개를 돌려줘요.';
    else if(move.kind==='noble')text=NOBLES[move.id].name+'을 맞이해요.';
    else text=describe({move,card:move.id??null},state)+'.';
    // 컴퓨터가 쓰는 '~했어요' 설명을 아이에게 권하는 말로 바꿔요.
    const advice=why.replace('모았어요','모을 수 있어요').replace('챙겼어요','챙길 수 있어요').replace('받았어요','받을 수 있어요')
      .replace('예약했어요','예약해 둘 수 있어요').replace('돌려줬어요','돌려줘요').replace('찾아왔어요','찾아와요').replace('방문했어요','찾아와요');
    hintBox.replaceChildren(make('strong',guided()?'처음이니까 루미가 도와줄게! ':'루미의 추천 · '),make('span',text+' '+advice));
    const mark=node=>node?.classList.add('sp-hinted');
    if(move.kind==='take')for(const g of new Set(move.gems))mark(table.querySelector('.sp-bank-gems [data-gem="'+g+'"]'));
    if(move.kind==='buy'||(move.kind==='reserve'&&move.id!=null)){
      const card=[...table.querySelectorAll('.sp-card')].find(c=>c.dataset.id===String(move.id));
      mark(card);mark(card?.querySelector('.sp-actions button:'+(move.kind==='buy'?'first-child':'last-child')));
    }
    if(move.kind==='reserve'&&move.deck!=null)mark(table.querySelector('.sp-deck.tier'+move.deck+' button'));
  }
  render();
  if(state.done)finishGame();
  else if(state.turn===1)schedule();
  return ()=>clearTimeout(timer);
}

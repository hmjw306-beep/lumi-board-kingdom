// 보물 미로 규칙. 게임 화면, 힌트, 단계 만들기가 모두 이 파일 하나를 같이 써요.
// stage: {map, flip, start, goal, items:{빈터:'key'|'gem'|'medal'}, block:[막힌 길], gate(열쇠 문), door(보석 문), ice, lava, fragile}
export const REGIONS={forest:'초록빛 숲',ruins:'잊힌 유적',glacier:'빙하 산맥',volcano:'화산 협곡',palace:'밤의 왕성'};
export function begin(stage){return {at:stage.start,spent:0,moves:0,got:[],broken:[]}}
export const has=(stage,state,kind)=>state.got.some(id=>stage.items[id]===kind);
export const left=(stage,state)=>Object.keys(stage.items).filter(id=>!state.got.includes(id));
export const lavaHot=state=>state.moves%2===1;
export const price=(stage,layout,i)=>stage.ice?.includes(i)?1:layout.edges[i].cost;
// 지금 서 있는 곳에서 고를 수 있는 길. why가 있으면 아직 지나갈 수 없는 까닭이에요.
export function offers(stage,layout,state){
  const list=[];
  layout.edges.forEach((edge,i)=>{
    if(edge.a!==state.at&&edge.b!==state.at||stage.block?.includes(i))return;
    const to=edge.a===state.at?edge.b:edge.a;
    let why='';
    if(state.broken.includes(i))why='broken';
    else if(stage.gate===i&&!has(stage,state,'key'))why='key';
    else if(stage.door?.includes(i)&&!has(stage,state,'gem'))why='gem';
    else if(stage.lava?.includes(i)&&lavaHot(state))why='lava';
    else if(to===stage.goal&&left(stage,state).length)why='chest';
    list.push({i,to,cost:price(stage,layout,i),why});
  });
  return list;
}
// 한 번 움직인 뒤의 모습. 얼음길로 도착한 빈터에서 얼음길이 하나 더 이어지면 끝까지 미끄러져요.
export function move(stage,layout,state,i){
  let next=state;const legs=[];let edge=i;
  for(let guard=0;guard<6;guard++){
    const offer=offers(stage,layout,next).find(o=>o.i===edge);
    if(!offer||offer.why)break;
    const got=stage.items[offer.to]&&!next.got.includes(offer.to)?[...next.got,offer.to]:next.got;
    legs.push({i:edge,from:next.at,to:offer.to,cost:offer.cost});
    next={at:offer.to,spent:next.spent+offer.cost,moves:next.moves,got,broken:stage.fragile?.includes(edge)?[...next.broken,edge]:next.broken};
    if(!stage.ice?.includes(edge)||next.at===stage.goal)break;
    const more=offers(stage,layout,next).filter(o=>o.i!==edge&&stage.ice.includes(o.i)&&!o.why);
    if(more.length!==1)break;
    edge=more[0].i;
  }
  if(!legs.length)return null;
  return {state:{...next,moves:state.moves+1},legs};
}
export const wait=state=>({...state,spent:state.spent+1,moves:state.moves+1});
// 지금 자리에서 보물 상자까지 가장 적은 걸음. {cost, first(다음에 고를 길, -1은 기다리기), turns}
export function solve(stage,layout,from=begin(stage)){
  const ids=Object.keys(stage.items),mask=s=>ids.reduce((m,id,k)=>s.got.includes(id)?m|1<<k:m,0);
  const key=s=>s.at+'|'+mask(s)+'|'+(stage.lava?.length?s.moves%2:0)+'|'+[...s.broken].sort().join();
  const best=new Map([[key(from),from.spent]]),buckets=[];
  const push=(s,first,turns,trail)=>(buckets[s.spent]??=[]).push({s,first,turns,trail});
  push(from,null,0,[]);
  for(let c=from.spent;c<buckets.length&&c<from.spent+140;c++)for(const {s,first,turns,trail} of buckets[c]??[]){
    if((best.get(key(s))??Infinity)<s.spent)continue;
    if(s.at===stage.goal&&left(stage,s).length===0)return {cost:s.spent-from.spent,first,turns,trail};
    const step=(n,i,to)=>{const k=key(n);if((best.get(k)??Infinity)<=n.spent)return;best.set(k,n.spent);push(n,first??i,turns+1,[...trail,i])};
    for(const o of offers(stage,layout,s))if(!o.why){const m=move(stage,layout,s,o.i);if(m)step(m.state,o.i)}
    if(stage.lava?.length&&lavaHot(s)&&offers(stage,layout,s).some(o=>o.why==='lava'))step(wait(s),-1);
  }
  return null;
}
export function mazeStars(stage,spent){return 1+(spent<=stage.star2)+(spent<=stage.star3)}

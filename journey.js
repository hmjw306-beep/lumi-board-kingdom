export function slot(game){
  const key='journey2:'+document.getElementById('profile').value+':'+game;
  return {
    read(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}},
    write(data){try{if(data)localStorage.setItem(key,JSON.stringify(data));else localStorage.removeItem(key)}
      catch{document.getElementById('activityTitle').title='저장 공간이 부족해요'}}
  };
}
export const pairCounts=[4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,24];
export const regions=['초록빛 숲','잊힌 유적','빙하 산맥','화산 협곡','밤의 왕성'];
// Least cost with collected seals in the state. The vault is terminal.
// 지역 장치: 화산 용암길(stage.lava)은 지금까지 움직인 횟수가 짝수일 때만, 궁전 별빛 문(stage.star)은 전망대 보석을 가진 뒤에만 지나가요.
// 유적 무너지는 다리(stage.fragile)는 최적 경로가 한 번만 지나가는 길에서 고르기 때문에 여기서는 따로 다루지 않아요.
export function solve(stage,edges){
  const targets=['key','peak',...stage.seals], full=(1<<targets.length)-1;
  const lava=new Set(stage.lava??[]),star=new Set(stage.star??[]);
  const links={};
  for(const i of stage.paths){
    const [a,b,,,gate]=edges[i];
    for(const [x,y] of [[a,b],[b,a]])(links[x]??=[]).push([y,stage.costs[i],gate,i]);
  }
  const queue=[[0,'start',0,[],0,[]]],best=new Map();
  for(let n=0;n<queue.length;n++){
    const [cost,x,mask,path,moves,used]=queue[n];
    if(cost>best.get(x+mask+'|'+moves%2))continue;
    for(const [y,w,gate,i] of links[x]){
      if((gate&&!(mask&1))||(y==='vault'&&mask!==full))continue;
      if(lava.has(i)&&moves%2)continue;
      if(star.has(i)&&!(mask&2))continue;
      const ix=targets.indexOf(y),next=ix<0?mask:mask|(1<<ix),id=y+next+'|'+(moves+1)%2;
      if((best.get(id)??Infinity)<=cost+w)continue;
      best.set(id,cost+w);
      queue.push([cost+w,y,next,[...path,y],moves+1,[...used,i]]);
    }
  }
  return queue.filter(q=>q[1]==='vault').sort((a,b)=>a[0]-b[0])[0];
}
const MECHANIC_TIPS=['',
  ' 금 간 다리(갈색 판자)는 한 번 지나가면 무너져요.',
  ' 하늘색 얼음길은 미끄러져서 1걸음이면 지나가요.',
  ' 주황 용암길은 한 번 움직일 때마다 열렸다 닫혔다 해요.',
  ' 보랏빛 별빛 문은 전망대 보석을 가진 뒤에 열려요.'];
// 지역 장치 붙이기: 최종 길 배치가 정해진 뒤에 호출해요. 최적 걸음 수와 별 기준을 새로 계산하고,
// 해답이 없으면 다른 길을 골라 다시 시도해요. 기존 여유 걸음(limit-starLimit)은 그대로 유지해요.
export function addMechanics(stage,edges,index){
  const chapter=stage.chapter;
  if(!chapter)return stage;
  const slack=stage.limit-stage.starLimit;
  for(let attempt=0;attempt<40;attempt++){
    let seed=7919+index*131+attempt*977;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=(list,n)=>{const pool=list.slice(),out=[];while(out.length<n&&pool.length)out.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);return out};
    const trial={...stage,costs:stage.costs.slice(),tip:stage.tip+MECHANIC_TIPS[chapter]};
    delete trial.ice;delete trial.lava;delete trial.star;delete trial.fragile;
    const plain=trial.paths.filter(j=>!edges[j][4]);
    if(chapter===2){trial.ice=pick(plain,3);for(const j of trial.ice)trial.costs[j]=1}
    if(chapter===3)trial.lava=pick(plain,3);
    if(chapter===4)trial.star=pick(plain.filter(j=>edges[j][0]!=='peak'&&edges[j][1]!=='peak'),2);
    const solved=solve(trial,edges);
    if(!solved)continue;
    const [optimal,,,,,used]=solved;
    if(chapter===1){
      const once=used.filter(j=>used.indexOf(j)===used.lastIndexOf(j)&&!edges[j][4]);
      if(once.length<2)continue;
      trial.fragile=pick(once,2);
    }
    // 장치가 실제 최적 경로에 영향을 주도록, 최소 하나는 최적 경로 위나 그 근처 길이 되게 해요.
    const marks=trial.fragile??trial.ice??trial.lava??trial.star;
    if(chapter>=3&&!marks.some(j=>used.includes(j))&&attempt<30)continue;
    // 장치 때문에 길이 너무 길어지지 않게: 원래 최적보다 25% 넘게 길어지면 다른 배치를 시도해요.
    if(optimal>Math.ceil(stage.starLimit*1.25)&&attempt<39)continue;
    trial.starLimit=optimal;
    trial.limit=optimal+slack;
    return trial;
  }
  return stage;
}
export function expeditions(edges){
  const pool=['ruins','ridge','mill','hollow','garden','orchard','cove','meadow','tower','ford','grove','terrace'];
  const seen=new Set();
  function build(i,attempt=0){
    const chapter=1+Math.floor(i/10);
    let seed=1231+i+attempt*71;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const options=pool.slice();
    const seals=Array.from({length:chapter},()=>options.splice(Math.floor(rand()*options.length),1)[0]);
    const stage={name:(i+11)+'. '+regions[chapter]+' · '+(i%10+1),chapter,seals,
      key:true,gate:true,gem:true,lockChest:true,requireGem:true,goal:'vault',extent:[10.3,6.6],
      tip:'금빛 봉인을 모두 모으세요. 방문 순서는 자유예요. 열쇠와 전망대 보석도 필요해요.',
      paths:edges.map((_,j)=>j).filter(j=>![3,15,16,24,29,32,35,39,42,43].includes(j)||rand()>.55),
      costs:edges.map(e=>e[2]+Math.floor(rand()*(chapter>2?3:2)))};
    const [optimal,,,path]=solve(stage,edges);
    const signature=path.join("-");
    if(seen.has(signature)&&attempt<80)return build(i,attempt+1);
    seen.add(signature);
    stage.starLimit=optimal;
    stage.limit=stage.starLimit+Math.max(4,10-chapter-Math.floor(i%10/2));
    return stage;
  }
  return Array.from({length:40},(_,i)=>build(i));
}
const hues=[188,356,145,42,272];
export function relicName(id){
  return ['청록','진홍','초록','황금','보라'][id%5]+' '+['마름모','삼각','육각','별','방패','달'][id%6];
}
export function relic(id){
  const points=['50,7 83,45 50,93 17,45','50,10 90,80 10,80','10,50 30,14 70,14 90,50 70,86 30,86','50,6 62,35 95,39 70,60 78,92 50,74 22,92 30,60 5,39 38,35','50,10 87,24 78,67 50,92 22,67 13,24','50,8 76,18 88,50 76,82 50,92 24,82 12,50 24,18'][id%6];
  const ring=points.split(' ');
  return '<svg viewBox="0 0 100 100" width="94%" aria-hidden="true"><polygon points="'+points+'" stroke="#ffda81" stroke-width="6"/>'+
    ring.map((p,i)=>'<polygon points="'+p+' '+ring[(i+1)%ring.length]+' 48,48" fill="hsl('+hues[id%5]+',86%,'+[73,36,58,27,45,77,55,88,53,40][i]+'%)"/>').join('')+
    '<polygon points="'+points+'" transform="translate(24 24) scale(.5)" fill="#fff3" stroke="#fffb" stroke-width="2"/><path fill="white" d="M38 22l2 10 9 2-9 2-2 10-2-10-9-2 9-2z"/></svg>';
}

export function availableStages(stars,id,count){
  let first=1;
  while(first<=count&&stars[id+':'+first]>0)first++;
  return Array.from({length:count},(_,i)=>i+1<=first||stars[id+':'+(i+1)]>0);
}

export function showStageLocks(select,available,preferred){
  for(const [index,option] of [...select.options].entries()){
    option.disabled=!available[index];
    if(option.disabled)option.textContent+=' · 잠김';
  }
  if(!available[preferred])preferred=available.lastIndexOf(true);
  select.selectedIndex=Math.max(0,preferred);
}

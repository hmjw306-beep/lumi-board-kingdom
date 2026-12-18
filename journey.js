export function slot(game){
  const key='journey2:'+document.getElementById('profile').value+':'+game;
  return {
    read(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}},
    write(data){try{if(data)localStorage.setItem(key,JSON.stringify(data));else localStorage.removeItem(key)}
      catch{document.getElementById('activityTitle').title='저장 공간이 부족해요'}}
  };
}
export const pairCounts=[4,5,6,7,8,9,10,11,12,13,14,15,16,18,20,21,22,24,27,30];
export const regions=['초록빛 숲','잊힌 유적','빙하 산맥','화산 협곡','밤의 왕성'];
// Least cost with collected seals in the state. The vault is terminal.
export function solve(stage,edges){
  const targets=['key','peak',...stage.seals], full=(1<<targets.length)-1;
  const links={};
  for(const i of stage.paths){
    const [a,b,,,gate]=edges[i];
    for(const [x,y] of [[a,b],[b,a]])(links[x]??=[]).push([y,stage.costs[i],gate]);
  }
  const queue=[[0,'start',0,[]]],best=new Map();
  for(let n=0;n<queue.length;n++){
    const [cost,x,mask,path]=queue[n];
    if(cost>best.get(x+mask))continue;
    for(const [y,w,gate] of links[x]){
      if((gate&&!(mask&1))||(y==='vault'&&mask!==full))continue;
      const ix=targets.indexOf(y),next=ix<0?mask:mask|(1<<ix),id=y+next;
      if((best.get(id)??Infinity)<=cost+w)continue;
      best.set(id,cost+w);
      queue.push([cost+w,y,next,[...path,y]]);
    }
  }
  return queue.filter(q=>q[1]==='vault').sort((a,b)=>a[0]-b[0])[0];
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
    stage.limit=stage.starLimit+Math.max(2,9-chapter-Math.floor(i%10/2));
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

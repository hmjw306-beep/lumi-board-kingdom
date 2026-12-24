// 바둑 컴퓨터: 둘 만한 곳마다 끝까지 빠르게 두어 보고, 가장 자주 이기는 곳을 골라요.
// 단계가 낮을수록 적게 읽고, 가끔 아무 데나 둬요. [아무 데나 둘 확률, 읽는 판 수]
export const goPlan=[[.95,20],[.9,20],[.82,20],[.82,40],[.74,50],[.64,70],[.5,110],[.3,160],[.14,220],[0,420]];
const KOMI=7.5;
function makeGame(size){
  const W=size+2,A=W*W,cells=new Int8Array(A).fill(3),mark=new Int32Array(A),stack=new Int32Array(A),dirs=[1,-1,W,-W],diag=[W+1,W-1,-W+1,-W-1];
  const points=[];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const p=(y+1)*W+x+1;points.push(p);cells[p]=0}
  let stamp=0,ko=-1;
  const free=p=>{ // 이 돌 무리에 숨 쉴 곳이 있나요? 없으면 stack 앞쪽에 무리가 남아요.
    const c=cells[p];stamp++;mark[p]=stamp;stack[0]=p;let n=1;
    for(let i=0;i<n;i++)for(const d of dirs){
      const q=stack[i]+d,v=cells[q];
      if(!v)return 0;
      if(v===c&&mark[q]!==stamp){mark[q]=stamp;stack[n++]=q}
    }
    return n;
  };
  const eye=(p,c)=>{
    for(const d of dirs){const v=cells[p+d];if(v!==c&&v!==3)return false}
    let bad=0,edge=0;
    for(const d of diag){const v=cells[p+d];if(v===3)edge=1;else if(v===3-c)bad++}
    return bad+edge<2;
  };
  function place(p,c){ // 잡은 돌 수, 둘 수 없으면 -1
    if(cells[p]||p===ko)return -1;
    cells[p]=c;let took=0,last=-1;
    for(const d of dirs){
      const q=p+d;
      if(cells[q]!==3-c)continue;
      const n=free(q);
      for(let i=0;i<n;i++){cells[stack[i]]=0;last=stack[i]}
      took+=n;
    }
    if(!took&&free(p)){cells[p]=0;return -1}
    ko=-1;
    if(took===1){let alone=true;for(const d of dirs)if(cells[p+d]===c||!cells[p+d]&&p+d!==last)alone=false;if(alone)ko=last}
    return took;
  }
  const liberties=p=>{
    const c=cells[p];stamp++;mark[p]=stamp;stack[0]=p;let n=1,libs=0,at=-1;
    for(let i=0;i<n;i++)for(const d of dirs){
      const q=stack[i]+d;
      if(mark[q]===stamp)continue;
      if(!cells[q]){mark[q]=stamp;libs++;at=q}
      else if(cells[q]===c){mark[q]=stamp;stack[n++]=q}
    }
    return [libs,at,n];
  };
  function lead(){ // 흑 집 - 백 집. 끝까지 둔 판이라 이웃만 보면 돼요.
    let s=0;
    for(const p of points){
      const v=cells[p];
      if(v===1)s++;else if(v===2)s--;
      else{let b=0,w=0;for(const d of dirs){if(cells[p+d]===1)b++;else if(cells[p+d]===2)w++}if(b&&!w)s++;else if(w&&!b)s--}
    }
    return s;
  }
  return {W,cells,points,place,eye,free,liberties,lead,get ko(){return ko},set ko(v){ko=v}};
}
const games=new Map();
export function chooseGoMove(grid,size,turn,{banned=-1,passes=0,level=1,random=Math.random}={}){
  if(!games.has(size))games.set(size,makeGame(size));
  const g=games.get(size),{W,cells,points}=g;
  const base=new Int8Array(cells.length).fill(3);
  points.forEach((p,i)=>base[p]=grid[i]);
  const ban=banned<0?-1:points[banned],load=()=>{cells.set(base);g.ko=ban};
  const stones=grid.reduce((n,v)=>n+(v?1:0),0),mid=(size+1)/2;
  const [loose,budget]=goPlan[level-1];
  load();
  // 1. 둘 수 있는 곳을 고르고, 눈에 띄는 까닭으로 점수를 매겨요.
  const list=[];
  const groups=new Map();
  for(const p of points)if(cells[p]&&!groups.has(p))groups.set(p,g.liberties(p));
  for(const p of points){
    if(cells[p]||g.eye(p,turn))continue;
    load();
    const took=g.place(p,turn);
    if(took<0)continue;
    const [libs,,mass]=g.liberties(p);
    let v=took*4;
    if(libs===1)v-=3+mass*2;
    let near=0;
    for(const d of [1,-1,W,-W]){
      const c=base[p+d];
      if(c===1||c===2){
        const [l,,m]=groups.get(p+d);
        if(c===turn&&l===1&&libs>1)v+=2+m*3;
        if(c!==turn&&l===2)v+=1+Math.min(m,5)*.6;
        near++;
      }
    }
    for(const d of [W+1,W-1,-W+1,-W-1,2,-2,2*W,-2*W])if(base[p+d]===1||base[p+d]===2)near+=.5;
    if(near)v+=1.2;
    const x=p%W,y=Math.floor(p/W),edge=Math.min(x,y,size+1-x,size+1-y);
    v+=edge===1?-2.2:edge===2?-.6:stones<size*2&&(edge===3||edge===4)?1.6:.3;
    if(stones<size)v-=(Math.abs(x-mid)+Math.abs(y-mid))*.04;
    list.push({p,v:v+random()*1.5,n:0,w:0,s:0});
  }
  const index=p=>(Math.floor(p/W)-1)*size+p%W-1;
  const settled=stones>=size*size/3;
  if(!list.length)return -1;
  if(random()<loose){
    // 낮은 단계는 가끔 한 수 쉬어서 아이에게 기회를 줘요.
    if(settled&&(passes||random()<([.4,.25,.12,.12,.06][level-1]??0)))return -1;
    // 가볍게 두는 수: 1단계는 일부러 아쉬운 자리를, 3단계부터는 바로 잡히는 자리만 피해서 골라요.
    list.sort((a,b)=>a.v-b.v);
    const mild=level===1?list.slice(0,Math.ceil(list.length*.45)):level===2?list.slice(0,Math.ceil(list.length*.75)):list.filter(m=>m.v>-3);
    const from=mild.length?mild:list;
    return index(from[Math.floor(random()*from.length)].p);
  }
  list.sort((a,b)=>b.v-a.v);
  const tries=list.slice(0,Math.max(6,Math.min(size===19?16:22,Math.round(budget/8))));
  if(settled)tries.push({p:-1,v:0,n:0,w:0,s:0});
  const empty=[];
  function rollout(first){
    load();
    if(first>=0)g.place(first,turn);else g.ko=-1;
    let c=3-turn,idle=0,last=first;
    empty.length=0;
    for(const p of points)if(!cells[p])empty.push(p);
    for(let k=0;k<size*size*2.2&&idle<2;k++){
      let done=false;
      // 방금 둔 돌이 단수면 잡아요.
      if(last>=0&&cells[last]===3-c&&random()<.8){
        const [l,at]=g.liberties(last);
        if(l===1&&g.place(at,c)>=0){last=at;done=true}
      }
      if(!done){
        const n=empty.length,start=Math.floor(random()*n);
        // 빈 곳 목록은 잡힌 자리까지 가끔 다시 만들어요.
        for(let i=0;i<n;i++){
          const p=empty[(start+i*7)%n]??-1;
          if(p<0||cells[p]||g.eye(p,c))continue;
          if(g.place(p,c)>=0){last=p;done=true;break}
        }
        if(!done||k%40===39){
          empty.length=0;for(const p of points)if(!cells[p])empty.push(p);
          if(empty.length%7===0)empty.push(-1);
        }
      }
      idle=done?0:idle+1;c=3-c;
    }
    const s=(g.lead()-KOMI)*(turn===1?1:-1);
    return s;
  }
  const started=globalThis.performance?.now?.()??0;
  let total=0;
  const score=m=>m.n?m.w/m.n+Math.max(-.12,Math.min(.12,m.s/m.n/size/size))+Math.max(-.1,Math.min(.1,m.v*.012)):0;
  for(let k=0;k<budget;k++){
    let pick=tries[0],best=-Infinity;
    for(const m of tries){
      const u=m.n?score(m)+.45*Math.sqrt(Math.log(total+1)/m.n):10+m.v*.01;
      if(u>best){best=u;pick=m}
    }
    const s=rollout(pick.p);
    pick.n++;total++;pick.s+=s;if(s>0)pick.w++;
    if(k%16===15&&(globalThis.performance?.now?.()??0)-started>420)break;
  }
  const seen=tries.filter(m=>m.n);
  const best=seen.sort((a,b)=>score(b)-score(a))[0]??tries[0];
  const rest=tries.find(m=>m.p===-1);
  // 상대가 쉬었고 더 둬도 달라지지 않으면 같이 쉬어서 판을 마쳐요.
  if(best.p===-1||passes&&rest?.n&&best.s/best.n<rest.s/rest.n+2)return -1;
  return index(best.p);
}

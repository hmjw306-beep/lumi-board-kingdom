import {matte} from './clay-3d.js';
import {octagon,disc,softShadow} from './clay-pieces.js';
import {clayBoard} from './game-stage.js';
import {janggiMoves, inJanggiCheck} from './janggi-rules.js';
import * as T from 'three';

const back=['車','馬','象','士','','士','象','馬','車'];
const spacing=.88;
// 단계마다 [가볍게 둘 확률, 평소 실력]이에요.
export const janggiPlan=[[.75,1],[.6,1],[.5,2],[.45,3],[.38,4],[.3,5],[.22,6],[.12,8],[.05,9],[0,10]];
// 말 점수. 낮은 단계에서는 이만큼 앞서면 바로 이겨요.
const worth={'車':13,'包':7,'馬':5,'象':3,'士':3,'卒':2,'兵':2};
export const janggiLead=level=>level<1?0:level<=3?15:level<=6?25:0;
export function createJanggiBoard(wood) {
  const root=new T.Group(), layer=new T.Group();
  root.add(layer);
  clayBoard(root,8.25,9.2,wood,'janggi');
  const ink=new T.MeshBasicMaterial({color:0x515169});
  const position=(x,y)=>[(x-4)*spacing,(y-4.5)*spacing];
  function line(x,y,a,b){
    const [sx,sz]=position(x,y),[ex,ez]=position(a,b);
    const mesh=new T.Mesh(new T.BoxGeometry(Math.hypot(ex-sx,ez-sz),.008,.023),ink);
    mesh.position.set((sx+ex)/2,.06,(sz+ez)/2);
    mesh.rotation.y=-Math.atan2(ez-sz,ex-sx);
    root.add(mesh);
  }
  for(let x=0;x<9;x++)line(x,0,x,9);
  for(let y=0;y<10;y++)line(0,y,8,y);
  for(const y of [0,7]){line(3,y,5,y+2);line(5,y,3,y+2)}
  // 실제 장기알처럼 왕은 크고, 졸·병과 사는 작아요.
  const SIZES={'楚':[.425,.27],'漢':[.425,.27],'士':[.32,.2],'卒':[.32,.2],'兵':[.32,.2]},NORMAL=[.375,.235];
  const bodies=new Map(),sizeOf=name=>SIZES[name]??NORMAL;
  function bodyOf(name){
    const [r,h]=sizeOf(name);
    if(!bodies.has(r))bodies.set(r,{body:octagon(r,h),top:disc(r*.83),shade:new T.PlaneGeometry(r*2.75,r*2.75).rotateX(-Math.PI/2),h});
    return bodies.get(r);
  }
  const shadow=softShadow();
  const sides=[null,matte(0x4c9f74),matte(0xd2615a)];
  const faces=new Map();
  const ring=new T.Mesh(new T.RingGeometry(.36,.43,8),new T.MeshBasicMaterial({color:0x583580,side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;
  root.add(ring);
  const lastMark=new T.Mesh(new T.RingGeometry(.41,.46,8),new T.MeshBasicMaterial({color:0x70400e}));
  lastMark.rotation.x=-Math.PI/2;
  root.add(lastMark);
  let grid,turn,selected,history,landing,winner,resultReason,mercy=0;
  const points=side=>grid.reduce((sum,piece)=>sum+(piece?.side===side?worth[piece.name]??0:0),0);
  function face(name,side){
    const key=side+name;
    if(faces.has(key))return faces.get(key);
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d');ctx.scale(2,2);
    const enamel=ctx.createRadialGradient(56,50,8,64,64,64);
    enamel.addColorStop(0,'#fffaf0');enamel.addColorStop(.82,'#fdeed2');enamel.addColorStop(1,'#efd6a8');
    ctx.fillStyle=enamel;ctx.fillRect(0,0,128,128);
    ctx.strokeStyle=ctx.fillStyle=side===1?'#005737':'#a2141c';

    ctx.lineWidth=3;ctx.beginPath();ctx.arc(64,64,58,0,Math.PI*2);ctx.stroke();
    ctx.font='900 121px "Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif';
    const m=ctx.measureText(name);
    const w=m.actualBoundingBoxRight+m.actualBoundingBoxLeft,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    ctx.translate(64,64);ctx.scale(82/(w||121),82/(h||121));
    const x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    ctx.lineWidth=3;ctx.strokeText(name,x,y);ctx.fillText(name,x,y);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const material=new T.MeshStandardMaterial({map:texture,roughness:.95,envMapIntensity:.1});
    faces.set(key,material);
    return material;
  }
  function lastDestination(){
    const previous=history.at(-1);
    if(!previous)return -1;
    return grid.findIndex((piece,i)=>piece?.side===previous.turn&&previous.grid[i]?.side!==previous.turn);
  }
  function draw(played){
    layer.clear();landing=undefined;ring.visible=selected!==null;
    if(ring.visible){const [x,z]=position(selected%9,Math.floor(selected/9));ring.position.set(x,.07,z)}
    const last=lastDestination();
    lastMark.visible=last>=0;
    if(last>=0){const [x,z]=position(last%9,Math.floor(last/9));lastMark.position.set(x,.11,z)}
    grid.forEach((p,i)=>{
      if(!p)return;
      const [x,z]=position(i%9,Math.floor(i/9));
      const kind=bodyOf(p.name),piece=new T.Group(),body=new T.Mesh(kind.body,sides[p.side]),top=new T.Mesh(kind.top,face(p.name,p.side));
      body.castShadow=body.receiveShadow=true;top.position.y=kind.h/2+.004;top.receiveShadow=true;piece.add(body,top);
      piece.userData.rest=.056+kind.h/2;piece.position.set(x,piece.userData.rest,z);layer.add(piece);
      const shade=new T.Mesh(kind.shade,shadow);shade.position.set(x-.03,.0625,z+.045);layer.add(shade);
      if(i===played)landing=piece;
    });
  }
  function reset(){
    grid=Array(90).fill(null);turn=1;selected=null;history=[];winner=0;resultReason='';
    for(const side of [1,2]){
      const row=y=>side===1?9-y:y;
      const put=(x,y,name)=>grid[row(y)*9+x]={name,side};
      back.forEach((name,x)=>{if(name)put(x,0,name)});
      put(4,1,side===1?'楚':'漢');
      put(1,2,'包');put(7,2,'包');
      for(let x=0;x<9;x+=2)put(x,3,side===1?'卒':'兵');
    }
    draw();
  }
  reset();
  return {
    root,reset,pointAt(x,y){const [px,pz]=position(x,y);return {x:px,z:pz}},get turn(){return turn},get winner(){return winner},
    get resultReason(){return resultReason},
    set mercy(lead){mercy=lead},get mercy(){return mercy},
    get points(){return [points(1),points(2)]},
    get lastDestination(){return lastDestination()},
    snapshot(){return {grid,turn,history,winner,resultReason}},
    restore(saved){
      reset();
      if(saved?.grid?.length!==90)return;
      ({grid,turn,history,winner,resultReason=''}=saved);
      draw();
    },
    computerPoint(stage){
      const value=worth,[loose,level]=janggiPlan[stage-1];
      const strength=(level-1)/9;
      const noise=9*(1-strength)**2+.08;
      const candidates=[];
      grid.forEach((piece,from)=>{
        if(piece?.side!==turn)return;
        for(const to of janggiMoves(grid,from)){
          const position=grid.slice();
          position[to]=piece;
          position[from]=null;
          const check=inJanggiCheck(position,3-turn);
          const center=4-Math.abs(to%9-4);
          const score=(value[grid[to]?.name]??0)*(.6+strength)+check*strength*2+
            center*strength*.12+Math.random()*noise;
          candidates.push({from,to,position,score,check});
        }
      });
      if(candidates.length&&Math.random()<loose){
        // 가볍게 두는 수: 큰 말을 잡을 수 있어도 지나칠 때가 많아요.
        const quiet=candidates.filter(({to})=>(value[grid[to]?.name]??0)<3);
        const {from,to}=(quiet.length?quiet:candidates)[Math.floor(Math.random()*(quiet.length||candidates.length))];
        selected=from;
        const [x,z]=position(to%9,Math.floor(to/9));
        return {x,z};
      }
      candidates.sort((a,b)=>b.score-a.score);
      const finalists=candidates.slice(0,Math.max(1,level-1));
      for(const candidate of finalists){
        if(level<3)break;
        let hasReply=false,danger=0;
        candidate.position.forEach((piece,from)=>{
          if(piece?.side!==3-turn)return;
          for(const to of janggiMoves(candidate.position,from)){
            hasReply=true;
            danger=Math.max(danger,value[candidate.position[to]?.name]??0);
          }
        });
        candidate.score+=!hasReply&&candidate.check?1000:-danger*((level-2)/8)*1.27;
      }
      finalists.sort((a,b)=>b.score-a.score);
      const best=finalists[0];
      if(!best)return null;
      selected=best.from;
      const [x,z]=position(best.to%9,Math.floor(best.to/9));
      return {x,z};
    },
    get selectedPoint(){
      if(selected===null)return null;
      const [x,z]=position(selected%9,Math.floor(selected/9));
      return {x,z};
    },
    legalPoints(showDanger=false){
      if(selected===null||winner)return [];
      return janggiMoves(grid,selected).map(i=>{
        const [x,z]=position(i%9,Math.floor(i/9));
        const point={x,z,capture:Boolean(grid[i])};
        if(showDanger){
          const trial=grid.slice();
          trial[i]=trial[selected];
          trial[selected]=null;
          point.attackers=[];
          trial.forEach((piece,from)=>{
            if(piece?.side!==3-turn||!janggiMoves(trial,from).includes(i))return;
            const [x,z]=position(from%9,Math.floor(from/9));
            point.attackers.push({index:from,x,z});
          });
          point.danger=point.attackers.length>0;
        }
        return point;
      });
    },
    play(point){
      if(winner)return {error:'대국을 마쳤어요.'};
      const x=Math.round(point.x/spacing+4),y=Math.round(point.z/spacing+4.5);
      if(x<0||x>8||y<0||y>9)return {};
      const i=y*9+x;
      if(grid[i]?.side===turn){
        selected=selected===i?null:i;
        draw();
        return {error:selected===null?'기물 선택을 해제했어요.':'이 기물이 갈 수 있는 점을 눌러 보세요.'};
      }
      if(selected===null||!janggiMoves(grid,selected).includes(i))return {error:'이 점으로는 갈 수 없어요. 기물의 이동법과 장군 상태를 확인해 보세요.'};
      history.push({grid:grid.slice(),turn,from:selected});
      const captured=Number(Boolean(grid[i]));
      const jump=['馬','象','包'].includes(grid[selected].name);
      grid[i]=grid[selected];grid[selected]=null;selected=null;turn=3-turn;draw(i);
      const check=inJanggiCheck(grid,turn);
      const hasReply=grid.some((p,i)=>p?.side===turn&&janggiMoves(grid,i).length);
      if(!hasReply){
        winner=check?3-turn:3;
        resultReason=check?'외통':'장군 상태가 아니면서 둘 수 있는 수가 없어요.';
      }else{
        const repeats=history.filter(prior=>prior.turn===turn&&prior.grid.every((piece,i)=>
          piece?.name===grid[i]?.name&&piece?.side===grid[i]?.side)).length;
        if(repeats>=2){winner=3;resultReason='같은 배치와 차례가 세 번 나왔어요.';}
        // 컴퓨터까지 두고 나서도 크게 앞서면 승리로 마쳐요.
        else if(mercy&&turn===1&&points(1)-points(2)>=mercy){winner=1;resultReason='말 점수가 '+mercy+'점 넘게 앞섰어요.';}
      }
      return {played:true,captured,check,jump,to:i,from:history.at(-1).from};
    },
    undo(){const prior=history.pop();if(!prior)return false;({grid,turn}=prior);selected=null;winner=0;resultReason='';draw();return true},
    positionLanding({x,z,height,lean}){
      if(!landing)return;
      landing.position.set(x,landing.userData.rest+height,z);
      landing.rotation.x=lean;
    },
  };
}





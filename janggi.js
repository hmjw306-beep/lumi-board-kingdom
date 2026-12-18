import {matte} from './clay-3d.js';
import {clayBoard} from './game-stage.js';
import {janggiMoves, inJanggiCheck} from './janggi-rules.js';
import * as T from 'three';

const back=['車','馬','象','士','','士','象','馬','車'];
const spacing=.88;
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
  const bodyGeometry=new T.CylinderGeometry(.374,.38,.23,8);
  const sides=[null,matte(0x138357),matte(0xbf3731)];
  const faces=new Map();
  const ring=new T.Mesh(new T.RingGeometry(.36,.43,8),new T.MeshBasicMaterial({color:0x583580,side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;
  root.add(ring);
  const lastMark=new T.Mesh(new T.RingGeometry(.41,.46,8),new T.MeshBasicMaterial({color:0x70400e}));
  lastMark.rotation.x=-Math.PI/2;
  root.add(lastMark);
  let grid,turn,selected,history,landing,winner,resultReason;
  function face(name,side){
    const key=side+name;
    if(faces.has(key))return faces.get(key);
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d');
    const enamel=ctx.createRadialGradient(48,38,5,64,64,66);
    enamel.addColorStop(0,'#fffbed');enamel.addColorStop(.76,'#f7e4b5');
    enamel.addColorStop(.91,'#e5c58b');enamel.addColorStop(1,'#97591e');
    ctx.fillStyle=enamel;ctx.fillRect(0,0,128,128);
    ctx.strokeStyle=ctx.fillStyle=side===1?'#005737':'#a2141c';

    ctx.lineWidth=6;ctx.beginPath();ctx.arc(64,64,60,0,Math.PI*2);ctx.stroke();
    ctx.font='900 121px "Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif';
    const m=ctx.measureText(name);
    const w=m.actualBoundingBoxRight+m.actualBoundingBoxLeft,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    ctx.translate(64,64);ctx.scale(95/(w||121),95/(h||121));
    const x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    ctx.lineWidth=3;ctx.strokeText(name,x,y);ctx.fillText(name,x,y);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const material=new T.MeshStandardMaterial({map:texture,roughness:.94});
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
      const piece=new T.Mesh(bodyGeometry,[sides[p.side],face(p.name,p.side),sides[p.side]]);
      piece.position.set(x,.17,z);piece.castShadow=piece.receiveShadow=true;layer.add(piece);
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
    get lastDestination(){return lastDestination()},
    snapshot(){return {grid,turn,history,winner,resultReason}},
    restore(saved){
      reset();
      if(saved?.grid?.length!==90)return;
      ({grid,turn,history,winner,resultReason=''}=saved);
      draw();
    },
    computerPoint(level){
      const value={'車':13,'包':7,'馬':5,'象':3,'士':3,'卒':2,'兵':2};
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
      }
      return {played:true,captured,check,jump,to:i,from:history.at(-1).from};
    },
    undo(){const prior=history.pop();if(!prior)return false;({grid,turn}=prior);selected=null;winner=0;resultReason='';draw();return true},
    positionLanding({x,z,height,lean}){
      if(!landing)return;
      landing.position.set(x,.17+height,z);
      landing.rotation.x=lean;
    },
  };
}





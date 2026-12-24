import {clayBoard} from './game-stage.js';
import {flower} from './clay-pieces.js';
import * as T from 'three';

import {chooseGoMove} from './go-ai.js';
// 오목 단계마다의 실력. 5단계부터 천천히 어려워져요.
export const gomokuPlan=[1,2,2.9,3.6,4.2,4.8,5.6,6.6,8,10];
export function createStoneBoard(mode, wood, black, white, size = mode === 'gomoku' ? 15 : 19,pebble) {

  if(mode==='go'){
    black=black.clone();
    white=white.clone();
    for(const stone of [black,white]){
      stone.roughness=.46;
      stone.envMapIntensity=.3;
      stone.metalness=0;
    }
    white.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float rim = 1.0 - smoothstep(.02,.71,abs(dot(normalize(vViewPosition),normal)));
        outgoingLight = mix(outgoingLight, vec3(.14,.16,.18), rim);
        #include <opaque_fragment>`);
    };
  }
  else{
    // 오목 돌: 은은한 윤기와 꽃무늬로 바둑돌과 다르게 보여요.
    black=black.clone();white=white.clone();
    for(const stone of [black,white]){stone.roughness=.48;stone.envMapIntensity=.3}
  }
  const lengthRatio = mode === 'go' ? 23.6 / 22 : 1;
  const step = 8 / (size - 1);
 
  const center = (size - 1) / 2;
  const worldX = i => (i - center) * step;
  const worldZ = i => worldX(i) * lengthRatio;
  const width = mode === 'go' ? 8 + Math.max(.55,step*1.12) : 9.2;
  const depth = mode === 'go' ? 8*lengthRatio+Math.max(.55,step*1.12) : 9.2;
  const root = new T.Group();
  const stoneLayer = new T.Group();
  const ink = new T.MeshBasicMaterial({color: mode==='gomoku'?0x865534:0x515169});
  root.add(stoneLayer);
  clayBoard(root,width,depth,wood,mode);
  const lineGeometry = new T.PlaneGeometry(8,.022);
  for(let i=0;i<size;i++){

    for(const vertical of [false,true]){
      const line = new T.Mesh(lineGeometry,ink);
      line.rotation.x = -Math.PI/2;
      if(vertical){line.rotation.z = Math.PI/2;line.scale.x=lengthRatio}
      line.position.set(vertical?worldX(i):0,.057,vertical?0:worldZ(i));
      root.add(line);
    }
  }
  const edge = size === 9 ? 2 : 3; const far = size - 1 - edge;
  const stars = mode === 'go' && size===19 ? [3,9,15].flatMap(x=>[3,9,15].map(y=>[x,y])) : [[edge,edge],[edge,far],[center,center],[far,edge],[far,far]];
  for(const [x,y] of stars){
    const dot = new T.Mesh(new T.CircleGeometry(.055,20),ink);
    dot.rotation.x = -Math.PI/2;
    dot.position.set(worldX(x),.059,worldZ(y));
    root.add(dot);
  }
  // One instanced contact layer for all stones, including dense 19x19 positions.
  const stamp=document.createElement('canvas');
  stamp.width=stamp.height=64;
  const brush=stamp.getContext('2d');
  const shade=brush.createRadialGradient(32,32,10,32,32,32);
  if(mode==='go')shade.addColorStop(.56,'#37252792');
  shade.addColorStop(0,mode==='go'?'#302028e0':'#331b0b9a');shade.addColorStop(1,'#331b0b00');
  brush.fillStyle=shade;brush.fillRect(0,0,64,64);
  const contacts=new T.InstancedMesh(new T.PlaneGeometry(step*(mode==='go'?1.39:1.16),step*(mode==='go'?1.39:1.16)).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp),transparent:true,depthWrite:false}),size*size);
  contacts.count=0;contacts.frustumCulled=false;root.add(contacts);
  const pose=new T.Matrix4();
  const stoneGeometry=pebble?pebble.clone().scale(step,step,step):new T.SphereGeometry(step*.45,40,26).scale(1,.36,1);
  const [petals,heart]=mode==='gomoku'?flower(step*.4):[];
  const bloom=mode==='gomoku'?[[0xf6b4c8,0xffd873],[0xf08fae,0xffc23f]].map(([a,b])=>[a,b].map(color=>new T.MeshStandardMaterial({color,roughness:.7,envMapIntensity:.15}))):null;
  // Only the moving stone needs its own mesh. Batch stationary stones by colour.
  const pools=mode==='go'?[black,white].map(material=>{
    const pool=new T.InstancedMesh(stoneGeometry,material,size*size);
    pool.frustumCulled=false;
    pool.count=0;pool.castShadow=pool.receiveShadow=true;
    root.add(pool);
    return pool;
  }):null;
  const halfHeight=step*(mode==='go'?.265:.153);
  if(mode==='go'){
    stoneGeometry.center();stoneGeometry.computeBoundingBox();
    const dim=stoneGeometry.boundingBox.getSize(new T.Vector3());
    stoneGeometry.scale(step*.9/dim.x,2*halfHeight/dim.y,step*.9/dim.z);
  }
  const rest=.056+halfHeight;
  let grid = Array(size*size).fill(0), turn = 1, history = [], winner = 0, landing, passes = 0, scoring = false, dead = new Set();
  const inside=(x,y)=> x>=0&&y>=0&&x<size&&y<size;
  const neighbors=i=>{
    const x=i%size,y=Math.floor(i/size);
    return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([a,b])=>inside(a,b)).map(([a,b])=>b*size+a);
  };
  function group(start,countLiberties=false){
    const stones=new Set([start]);
    let liberty=false;
    const empty=countLiberties?new Set():null;
    for(const i of stones) for(const n of neighbors(i)){
      if(!grid[n]){liberty=true;empty?.add(n)}
      else if(grid[n]===grid[start]) stones.add(n);
    }
    return {stones,liberty,liberties:empty?.size,empty};
  }
  // Anchor the mark to the stone so it moves with the landing animation.
  const lastMark=new T.Group();
  if(mode==='go'){
    const ring=(inner,outer,color,y)=>{
      const mesh=new T.Mesh(new T.RingGeometry(step*inner,step*outer,32),
        new T.MeshBasicMaterial({color,toneMapped:false}));
      mesh.rotation.x=-Math.PI/2;mesh.position.y=step*y;
      lastMark.add(mesh);
    };
    ring(.068,.233,0xfff3d8,.274);
    ring(.106,.196,0x70400e,.28);
  }
  // Read the finished position only. Never alter the winning move.
  const goldLine=mode==='gomoku'?new T.Mesh(new T.CylinderGeometry(.048,.048,1,12),new T.MeshBasicMaterial({color:0xffbc24,toneMapped:false})):null;
  if(goldLine)root.add(goldLine);
  function showFive(){
    goldLine.visible=root.userData.bloom=false;
    const n=history.at(-1)?.played;
    if(![1,2].includes(winner)||n==null)return;
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
      const ends=[-1,1].map(sign=>{
        let x=n%size,y=Math.floor(n/size);
        while(inside(x+dx*sign,y+dy*sign)&&grid[(y+dy*sign)*size+x+dx*sign]===winner){x+=dx*sign;y+=dy*sign}
        return new T.Vector3(worldX(x),rest+halfHeight+.022,worldZ(y));
      });
      const [a,b]=ends,length=a.distanceTo(b);
      if(length<3.99*step*Math.hypot(dx,dy))continue;
      goldLine.position.lerpVectors(a,b,.5);
      goldLine.scale.y=length+.27*step;
      goldLine.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
      goldLine.visible=root.userData.bloom=true;break;
    }
  }
  function draw(){
    if(goldLine)showFive();
    landing=undefined;
    lastMark.removeFromParent();
    stoneLayer.clear();contacts.count=0;
    if(pools)for(const pool of pools)pool.count=0;
    grid.forEach((color,i)=>{
      if(!color)return;
      const stone=new T.Mesh(stoneGeometry,color===1?black:white);
      stone.position.set(worldX(i%size),rest,worldZ(Math.floor(i/size)));
      stone.castShadow=stone.receiveShadow=true;
      if(bloom){
        const top=step*.45*.36-step*.014;
        for(const [geo,mat,y] of [[petals,bloom[color-1][0],top],[heart,bloom[color-1][1],top]]){const m=new T.Mesh(geo,mat);m.position.y=y;stone.add(m)}
      }
      if(dead.has(i))stone.scale.setScalar(.55);
      pose.makeScale(stone.scale.x,1,stone.scale.z);
      pose.setPosition(stone.position.x+step*(mode==='go'?-.074:.035),.061,stone.position.z+step*(mode==='go'?.073:.04));
      contacts.setMatrixAt(contacts.count++,pose);
      if(pools&&history.at(-1)?.played!==i){
        const pool=pools[color-1];
        stone.updateMatrix();pool.setMatrixAt(pool.count++,stone.matrix);
      }else stoneLayer.add(stone);
      if(history.at(-1)?.played===i){
        landing=stone;
        if(mode==='go'&&!dead.has(i)&&!scoring&&!winner)stone.add(lastMark);
      }
    });
    contacts.instanceMatrix.needsUpdate=true;
    if(pools)for(const pool of pools)pool.instanceMatrix.needsUpdate=true;
  }
  function play(point, preview=false, analyze=false){
    if(preview&&scoring)return {};
    if(winner)return {error:'이번 판이 끝났어요. 처음 배치를 눌러 다시 시작할 수 있어요.'};
    const x=Math.round(point.x/step+center),y=Math.round(point.z/(step*lengthRatio)+center);
    if(!inside(x,y))return {};
    const i=y*size+x;
    if(scoring){
      if(grid[i]){
        const remove=!dead.has(i);
        for(const j of group(i).stones)if(remove)dead.add(j);else dead.delete(j);
        draw();
      }
      return {error:'죽은 돌을 함께 확인한 뒤 계가 확정을 눌러 주세요.'};
    }
    if(grid[i])return {error:'이미 돌이 있는 곳이에요.'};
    const previous=grid.slice();
    grid[i]=turn;
    let captured=0,shape;
    if(mode==='go'){
      for(const n of neighbors(i)){
        if(!grid[n]||grid[n]===turn)continue;
        const enemy=group(n);
        if(!enemy.liberty)for(const s of enemy.stones){grid[s]=0;captured++}
      }
      const own=group(i,analyze);
      if(!own.liberty){grid=previous;return {error:'숨 쉴 빈 점이 없는 곳에는 둘 수 없어요.'}}
      if(history.at(-1)?.played!=null&&history.at(-1).grid.every((color,j)=>color===grid[j])){
        grid=previous;
        return {error:'패 때문에 같은 모양을 바로 되풀이할 수 없어요.'};
      }
      if(analyze){
        const seen=new Set();
        let threats=0;
        for(const n of neighbors(i)){
          if(!grid[n]||grid[n]===turn||seen.has(n))continue;
          const enemy=group(n,true);
          for(const stone of enemy.stones)seen.add(stone);
          if(enemy.liberties===1)threats+=Math.min(4,enemy.stones.size);
        }
        const connected=neighbors(i).filter(n=>grid[n]===turn).length;
        shape={liberties:own.liberties,size:own.stones.size,threats,connected};
      }
    }else if(!preview){
      for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
        let count=1;
        for(const sign of [-1,1]){
          for(let a=x+dx*sign,b=y+dy*sign;inside(a,b)&&grid[b*size+a]===turn;a+=dx*sign,b+=dy*sign)count++;
        }
        if(count>=5)winner=turn;
      }
      if(!winner&&grid.every(Boolean))winner=3;
    }
    if(preview){grid=previous;return {played:true,captured,shape}}
    history.push({grid:previous,turn,played:i,passes});
    passes=0;
    turn=3-turn;
    draw();
    return {played:true,captured};
  }
  function resetBoard(){grid.fill(0);history=[];turn=1;winner=0;passes=0;scoring=false;dead.clear();draw()}
  return {
    root,play,pointAt:(x,y)=>({x:worldX(x),z:worldZ(y)}),
    computerPoint(stage){
      if(mode==='go'){
        // 패: 방금 한 점을 잡혔다면 그 자리는 바로 되잡지 않아요.
        const last=history.at(-1),gone=last?.played==null?[]:last.grid.flatMap((color,i)=>color&&!grid[i]?[i]:[]);
        const i=chooseGoMove(grid,size,turn,{banned:gone.length===1?gone[0]:-1,passes,level:stage});
        const point=i<0?null:this.pointAt(i%size,Math.floor(i/size));
        return point&&play(point,true).played?point:null;
      }
      const level=gomokuPlan[stage-1],strength=(level-1)/9;
      const noise=10*(1-strength)**2+.08;
      const rescue=new Map();
      if(mode==='go'&&level>=5){
        const visited=new Set();
        grid.forEach((color,i)=>{
          if(color!==turn||visited.has(i))return;
          const chain=group(i,true);
          for(const stone of chain.stones)visited.add(stone);
          if(chain.liberties===1){
            const [escape]=chain.empty;
            rescue.set(escape,(rescue.get(escape)??0)+chain.stones.size);
          }
        });
      }
      // After a pass in a developed game, avoid filling already surrounded areas.
      const settled=new Set();
      if(mode==='go'&&passes&&grid.filter(Boolean).length>=size*size/3){
        const visited=new Set();
        grid.forEach((color,index)=>{
          if(color||visited.has(index))return;
          const region=new Set([index]),owners=new Set();
          for(const square of region)for(const n of neighbors(square)){
            if(grid[n])owners.add(grid[n]);else region.add(n);
          }
          for(const square of region){
            visited.add(square);
            if(owners.size===1)settled.add(square);
          }
        });
      }
      let best=null,bestScore=-Infinity;
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const point={x:worldX(x),z:worldZ(y)};
        const result=play(point,true,mode==='go');
        if(!result.played)continue;
        const distance=Math.abs(x-center)+Math.abs(y-center);
        let rating=Math.random()*noise-distance*(.018+strength*.055);
        if(mode==='go'){
          const {liberties,size:groupSize,threats,connected}=result.shape;
          if(settled.has(y*size+x)&&!result.captured&&!threats&&!rescue.has(y*size+x))continue;
          if(liberties>=2)rating+=Math.min(8,rescue.get(y*size+x)??0)*(level-4)*.85;
          rating+=result.captured*(3+strength*12);
          rating+=Math.min(liberties,7)*(.05+strength*.22);
          rating+=Math.min(connected,2)*strength*.55+threats*strength*2;
          if(liberties===1)rating-=Math.min(groupSize,6)*(1+strength*3.5);
        }else{
          for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
            for(const color of [turn,3-turn]){
              let count=1,open=0;
              for(const sign of [-1,1]){
                let a=x+dx*sign,b=y+dy*sign;
                while(inside(a,b)&&grid[b*size+a]===color){count++;a+=dx*sign;b+=dy*sign}
                if(inside(a,b)&&!grid[b*size+a])open++;
              }
              const own=color===turn;
              if(count>=5)rating+=own?18+strength*140:2+strength*85;
              else if(open)rating+=count**2*.3*(open===2?1.7:1)*(own?.65+strength*.5:.18+strength*.78);
            }
          }
        }
        if(rating>bestScore){best=point;bestScore=rating}
      }
      return best;
    },
    legalPoints(showDanger=false){
      const points=[];
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const point={x:worldX(x),z:worldZ(y)};
        const trial=play(point,true,showDanger);
        if(trial.played)points.push({...point,danger:trial.shape?.liberties===1});
      }
      return points;
    },
    // Visual markers only. Use the board's existing legality and area conventions.
    judgements(){
      const marks=[];
      if(mode!=='go')return marks;
      for(const i of dead)marks.push([i,'dead']);
      if(!winner&&!scoring){
        const last=history.at(-1);
        if(last?.played!=null){
          const i=last.grid.findIndex((c,j)=>c&&!grid[j]);
          if(i>=0&&play(this.pointAt(i%size,Math.floor(i/size)),true).error?.startsWith('패 때문에'))marks.push([i,'ko']);
        }
      }
      if(!winner)return marks;
      const seen=new Set();
      for(let i=0;i<grid.length;i++){
        if(seen.has(i)||(grid[i]&&!dead.has(i)))continue;
        const region=new Set([i]),border=new Set();
        for(const j of region)for(const n of neighbors(j)){
          if(grid[n]&&!dead.has(n))border.add(grid[n]);else region.add(n);
        }
        for(const j of region){seen.add(j);if(border.size===1&&!dead.has(j))marks.push([j,[...border][0]])}
      }
      return marks;
    },
    get size(){return size},
    get scoring(){return scoring},
    get passes(){return passes},
    snapshot(){return {grid:[...grid],turn,history,winner,passes,scoring,dead:[...dead]}},
    restore(saved){
      resetBoard();
      if(!saved||saved.grid?.length!==size*size)return;
      ({grid,turn,history,winner,passes,scoring}=saved);
      dead=new Set(saved.dead);
      draw();
    },
    pass(){
      if(mode!=='go'||scoring||winner)return '';
      history.push({grid:grid.slice(),turn,played:null,passes});
      turn=3-turn;
      scoring=++passes===2;
      lastMark.removeFromParent();
      return scoring?'죽은 돌을 눌러 표시하고 계가를 확정해 주세요.':'한 수 쉬었어요.';
    },
    resumePlay(){
      if(!scoring||winner)return false;
      while(history.at(-1)?.played===null)history.pop();
      passes=0;scoring=false;dead.clear();draw();
      return true;
    },
    score(){
      if(!scoring||winner)return '';
      const final=grid.map((color,i)=>dead.has(i)?0:color);
      const totals=[0,0,7.5],seen=new Set();
      final.forEach((color,i)=>{
        if(color){totals[color]++;return}
        if(seen.has(i))return;
        const region=new Set([i]),borders=new Set();
        for(const square of region)for(const n of neighbors(square)){
          if(final[n])borders.add(final[n]);else region.add(n);
        }
        for(const square of region)seen.add(square);
        if(borders.size===1)totals[[...borders][0]]+=region.size;
      });
      winner=totals[1]>totals[2]?1:2;
      scoring=false;
      return '흑 '+totals[1]+'점 · 백 '+totals[2]+'점 (덤 7.5점)';
    },
    get turn(){return turn},get winner(){return winner},
    undo(){const prior=history.pop();if(!prior)return false;({grid,turn,passes}=prior);winner=0;scoring=false;dead.clear();draw();return true},
    reset:resetBoard,
    sinkCaptured(before,after,fx){
      const removed=[];
      before.forEach((color,i)=>{
        if(color&&!after[i])removed.push({...this.pointAt(i%size,Math.floor(i/size)),color,y:rest});
      });
      fx.sink(stoneGeometry,[black,white],removed);
    },
    lift(height){if(landing)landing.position.y=rest+height},
  };
}









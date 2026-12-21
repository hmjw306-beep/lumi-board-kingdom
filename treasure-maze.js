import {state as profileState} from './kingdom.js';
import {sprite} from './lumi-art.js';
import {matte,studioLighting} from './clay-3d.js';
import {layout,curveStyle,crossings,drawDeck} from './path-art.js';
import {smooth,journey,turn} from './lumi-motion.js';
import {playSfx} from './sound.js';
import {stageActor} from './lumi-stage.js';
import {availableStages, showStageLocks, expeditions,solve,slot,addMechanics} from './journey.js';
import {createMazeScenery,mountainGeometry} from './maze-scenery.js';
import {mazeStarLimit} from './reward-rules.js';
import * as T from 'three';
import {openResultSelect,showVictory} from './victory.js';

const locations={
  start:[-5.5,.14,2.1,'출발','♧'],
  fork:[-3.7,.17,.8,'갈림길','•'],
  key:[-4.5,.31,-2.45,'열쇠','🗝️'],
  bridge:[-1.65,.26,-.8,'다리 입구','•'],
  bank:[1.75,.24,-.5,'강 건너편','🌉'],
  bend:[-2.8,.15,3,'강변','•'],
  ford:[2.2,.17,3.15,'여울','≈'],
  peak:[3.85,1.02,-2.65,'전망대 보석','💎'],
  grove:[-5.8,.18,-.65,'숲 입구','🌲'],
  ruins:[-3,.37,-3.7,'옛 성터','◆'],
  hollow:[-5.2,.21,-4.15,'숲속 막다른 길','•'],
  ridge:[2.2,.52,-2.95,'산허리','▲'],
  cove:[4.6,.18,3.65,'강가 쉼터','♧'],
  meadow:[-7.1,.17,4.25,'남쪽 들판','🌾'],
  creek:[-4.75,.16,5.15,'개울가','•'],
  mill:[-2.3,.2,5.5,'물레방아 길','◆'],
  ferry:[2.1,.18,5.6,'징검다리 건너편','≈'],
  garden:[5.1,.22,5.45,'잃어버린 정원','🌿'],
  gatehouse:[7,.23,3.6,'왕실 관문','◆'],
  terrace:[7.45,.32,.55,'돌계단','•'],
  tower:[7.65,.36,-2.25,'동쪽 탑','🏰'],
  orchard:[9.1,.21,4.9,'동쪽 과수원','🌳'],
  overlook:[9.15,.27,1.75,'왕국 전망길','•'],
  vault:[9.2,.27,-.8,'왕실 보물 상자','🎁'],
  goal:[5.25,.19,1.85,'보물 상자','🎁'],
};
export const routes=[
  ['start','fork',1,-.7],['fork','key',2,.8],['key','bridge',1,-.6],
  ['fork','bridge',2,.75],['bridge','bank',1,-.38,'gate'],
  ['fork','bend',2,.58],['bend','ford',3,.4],['ford','goal',3,.6],
  ['bank','goal',2,-.85],['bank','peak',3,.75],['peak','goal',3,-.8],
  ['start','grove',2,.35],['grove','key',2,.45],['grove','hollow',2,-.6],
  ['key','ruins',2,-.38],['ruins','bridge',2,.7],['fork','grove',2,.35],
  ['bank','ridge',2,-.3],['ridge','peak',2,.4],['ford','cove',2,.33],
  ['cove','goal',2,.32],['bank','ford',2,-.28],
  ['start','meadow',2,.4],['meadow','creek',2,.3],['bend','creek',2,-.4],
  ['creek','mill',2,.3],['mill','ferry',3,-.2],['ferry','ford',2,.35],
  ['ferry','garden',2,.4],['cove','garden',2,.3],['garden','gatehouse',2,.45],
  ['goal','gatehouse',2,-.42],['gatehouse','terrace',2,.4],
  ['peak','tower',3,.35],['tower','terrace',2,.4],['terrace','goal',2,-.32],
  ['garden','orchard',4,.3],['gatehouse','orchard',2,.3],
  ['orchard','overlook',2,.32],['terrace','overlook',2,.25],
  ['overlook','vault',2,.35],['tower','vault',3,-.25],
  ['mill','bend',3,.42],['bank','terrace',5,-.5],
];
export const mazeStages=[
  {name:'1. 보물 찾기',tip:'발자국을 골라 보세요. 막다른 길이라면 갈림길로 돌아와요.',paths:[0,3,4,8,16]},
  {name:'2. 열쇠 찾기',tip:'두 갈래 막다른 길을 살피고 열쇠를 챙겨 상자를 열어요.',paths:[0,1,2,3,4,5,6,7,8,16,47],key:true,lockChest:true},
  {name:'3. 지름길 열기',tip:'열쇠로 다리를 열거나, 문 없이 여울로 돌아가요.',paths:[0,1,2,3,4,5,6,7,8],key:true,gate:true},
  {name:'4. 걸음 아끼기',tip:'길 옆 숫자를 보고 8걸음 안에 상자에 도착해요.',paths:[0,1,2,3,4,5,6,7,8],key:true,gate:true,starLimit:7,limit:8},
  {name:'5. 보석 챙기기',tip:'상자에 가는 길에 산길로 올라 보석도 챙겨 볼까요?',paths:[0,3,4,5,6,7,8,9,10],gem:true,limit:13},
  {name:'6. 왕실 보물 도전',tip:'열쇠·다리·전망대를 살펴, 11걸음 안에 나만의 길을 골라요.',paths:[0,1,2,3,4,5,6,7,8,9,10],key:true,gate:true,gem:true,starLimit:11,limit:11},
  {name:'7. 왕국 숲 탐험',tip:'숲과 성터를 탐험해 열쇠와 보석을 모두 찾은 뒤 상자를 열어요.',paths:[0,2,3,4,5,6,8,10,11,12,13,14,15,16,17,18,19,20,21],key:true,gate:true,lockChest:true,gem:true,requireGem:true},
  {name:'8. 보석 원정',tip:'막다른 길을 피하고 열쇠와 보석을 챙겨 14걸음 안에 상자를 열어요.',paths:[0,2,3,4,5,6,8,10,11,12,13,14,15,16,17,18,19,20,21],key:true,gate:true,lockChest:true,gem:true,requireGem:true,starLimit:13,limit:14},
  {name:'9. 남쪽 정원 원정',tip:'열쇠와 보석을 챙기고, 18걸음 안에 남쪽 정원의 상자를 열어요.',paths:[0,2,3,4,5,6,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,35],key:true,gate:true,lockChest:true,gem:true,requireGem:true,starLimit:17,limit:18,goal:'garden',extent:[8.7,6.4],goalName:'남쪽 정원 보물 상자'},
  {name:'10. 왕국 대원정',tip:'과수원과 성터를 잇는 길을 살펴봐요. 열쇠와 보석을 챙겨 17걸음 안에 왕실 상자를 열어요.',paths:[0,2,3,4,5,6,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43],key:true,gate:true,lockChest:true,gem:true,requireGem:true,starLimit:16,limit:17,goal:'vault',extent:[10.3,6.6]},
];
// Generate the original missions first: their seeded seals and budgets depend on
// the original edge count. The four new roads only belong to later chapters.
const missions=expeditions(routes);
routes.push(
  ["hollow","ruins",2,-0.18],
  ["grove","meadow",3,0.62],
  ["start","bend",2,0.55],
  ["hollow","key",2,0.3]
);
// Each entry is [open road IDs, individual cost adjustments]. These layouts
// retain the original shortest solution length, including every seal.
const regionalRoads=[
  // Ruins
  [[0,1,2,4,5,6,8,9,11,13,14,17,19,20,21,22,23,24,25,26,28,30,32,33,36,38,40,41,44],{}], // 11
  [[0,1,2,4,5,6,8,9,11,13,14,18,20,21,22,23,24,25,26,27,28,30,32,33,36,38,40,41,44],{}], // 12
  [[0,1,2,4,5,6,8,9,11,13,14,17,20,21,22,23,24,25,26,27,28,30,32,33,36,38,40,41,44],{}], // 13
  [[0,1,2,4,5,6,8,9,11,12,13,14,17,18,19,20,22,23,24,25,26,28,30,32,33,36,38,40,41,44],{}], // 14
  [[0,1,2,4,5,6,8,9,11,13,14,17,19,20,21,22,23,24,25,26,28,30,32,33,36,38,40,41,44],{}], // 15
  [[0,1,2,4,5,6,8,9,11,13,14,18,19,21,22,23,24,25,26,27,30,32,33,34,36,38,40,41,44],{}], // 16
  [[0,1,2,4,5,6,8,9,11,13,14,17,20,21,22,23,24,25,26,27,30,33,34,36,38,39,40,41,44],{}], // 17
  [[0,1,2,4,5,6,8,9,11,12,13,14,17,18,20,21,22,23,24,25,26,28,30,32,33,36,38,40,41,44],{}], // 18
  [[0,1,2,4,5,6,9,11,13,14,15,18,19,20,21,22,23,24,25,26,27,28,30,32,33,36,38,40,41,44],{}], // 19
  [[0,1,2,4,5,6,8,9,11,13,14,17,19,21,22,23,24,25,26,27,28,30,32,33,36,38,40,41,44],{}], // 20
  // Glacier
  [[0,2,3,4,6,7,11,12,13,15,16,17,18,19,21,23,25,26,27,30,31,33,34,37,39,40,41,42,45],{}], // 21
  [[0,2,3,4,6,10,11,12,13,15,16,17,18,19,21,23,25,26,29,30,31,33,34,37,39,40,41,42,45],{}], // 22
  [[0,2,3,4,6,7,10,11,12,13,15,16,17,18,21,23,25,26,29,30,33,34,37,38,39,40,41,42,45],{}], // 23
  [[0,2,3,4,6,10,11,12,13,15,16,17,18,19,21,23,25,26,27,30,31,33,34,37,39,40,41,42,45],{}], // 24
  [[0,2,3,4,5,6,7,9,10,11,12,13,15,16,17,19,21,23,25,26,30,31,33,34,37,39,40,41,42,45],{"41":3}], // 25
  [[0,1,2,3,4,6,7,10,11,12,13,15,16,17,18,19,21,23,25,26,29,31,33,34,37,39,40,41,42,45],{}], // 26
  [[0,2,3,4,6,10,11,12,13,15,16,17,18,19,21,23,25,26,29,30,31,33,34,37,39,40,41,42,45],{}], // 27
  [[0,2,3,4,6,9,10,11,12,13,15,16,17,18,19,21,23,25,26,30,31,33,34,38,39,40,41,42,45],{}], // 28
  [[0,1,2,3,4,6,10,11,12,13,15,16,18,19,20,21,23,25,26,27,29,30,33,34,37,39,40,41,42,45],{}], // 29
  [[0,2,3,4,6,7,9,11,12,13,15,16,17,18,19,21,23,25,26,29,30,33,34,37,39,40,41,42,45],{"11":2}], // 30
  // Volcano
  [[1,2,4,5,6,8,9,11,12,13,14,15,17,20,21,22,23,25,26,27,32,33,34,36,37,38,40,41,46],{}], // 31
  [[1,2,4,5,6,9,11,12,13,14,15,17,19,20,22,23,25,26,27,28,29,32,33,36,37,38,40,41,46],{}], // 32
  [[0,1,2,4,5,6,8,9,10,11,12,13,14,15,17,19,22,23,25,26,28,29,32,33,34,36,38,40,41,46],{}], // 33
  [[1,2,4,5,6,8,9,10,11,13,14,15,17,20,22,23,25,26,28,31,32,33,34,37,38,40,41,46],{}], // 34
  [[1,2,4,5,6,9,10,11,12,13,14,15,17,19,20,22,23,24,25,26,27,28,33,34,36,37,38,40,41,46],{}], // 35
  [[1,2,4,5,6,9,10,11,12,13,14,15,17,19,21,22,23,25,26,27,28,32,33,34,37,38,40,41,46],{"12":1,"26":3}], // 36
  [[1,2,4,5,6,9,10,11,12,13,14,15,17,19,20,22,23,25,26,29,32,33,34,36,37,38,40,41,46],{}], // 37
  [[1,2,4,5,6,8,10,11,12,13,14,15,18,19,20,22,23,25,26,28,29,32,33,36,37,38,40,41,46],{}], // 38
  [[1,2,4,5,6,8,9,11,12,13,14,15,17,19,20,22,23,25,26,28,29,32,33,34,37,38,40,41,46],{"40":2}], // 39
  [[0,1,2,4,5,6,8,10,11,12,13,14,15,17,20,22,23,25,26,27,29,32,33,34,36,37,38,40,41,46],{}], // 40
  // Palace
  [[0,1,3,4,5,6,7,9,11,13,14,15,17,20,21,22,23,24,25,26,27,28,31,33,35,38,39,40,41,47],{"0":2,"1":1,"41":2}], // 41
  [[0,3,4,5,6,7,10,11,13,14,15,17,20,21,22,23,24,25,26,27,28,31,33,35,38,39,40,41,47],{"11":3}], // 42
  [[0,3,4,5,6,7,9,11,13,14,15,17,19,21,22,23,24,25,26,28,30,31,33,37,38,39,40,41,47],{"19":1}], // 43
  [[0,3,4,5,6,9,11,13,14,15,17,20,21,22,23,24,25,26,27,30,31,33,34,37,38,39,40,41,47],{"38":2,"40":1}], // 44
  [[0,3,4,5,6,9,11,13,14,15,18,20,21,22,23,24,25,26,27,30,31,33,34,35,37,38,40,41,47],{}], // 45
  [[0,3,4,5,6,11,13,14,15,17,18,20,21,22,23,24,25,26,27,28,31,33,34,37,38,39,40,41,47],{"11":2,"22":1,"34":2,"38":1}], // 46
  [[0,1,3,4,5,6,7,9,11,13,14,15,17,20,21,22,23,24,25,26,27,28,31,33,37,38,39,40,41,47],{"22":3,"28":2}], // 47
  [[0,3,4,5,6,7,11,13,14,15,17,18,20,22,23,24,25,26,28,30,31,33,35,37,38,39,40,41,47],{"47":1}], // 48
  [[0,3,4,5,6,10,11,13,14,15,17,20,21,22,23,24,25,26,27,28,30,31,33,37,38,39,40,41,47],{"10":4,"20":1,"21":2,"47":1}], // 49
  [[0,3,4,5,6,7,10,11,13,14,15,17,20,21,22,23,24,25,26,27,28,31,33,35,37,39,40,41,47],{"4":1}], // 50
];
const chapterPatterns=new Set();
missions.forEach((stage,index)=>{
  const [paths,adjustments]=regionalRoads[index];
  const costs=routes.map((route,i)=>adjustments[i]??stage.costs[i]??route[2]);
  // Keep the planned shortest route, then prune surplus loops by chapter.
  // Ruins favor the north court, Glacier the zigzag banks, Volcano the rim,
  // and Palace its central avenue. Preserve the original step budget.
  const accents=[
    [22,24,28,36,38,39],
    [3,6,17,25,34,38],
    [5,14,20,27,32,37],
    [11,17,21,25,29,36]
  ][stage.chapter-1];
  let open=paths.slice();
  for(const road of accents){
    const candidate=open.filter(id=>id!==road);
    const trial={...stage,paths:candidate,costs};
    const route=solve(trial,routes);
    if(route&&route[0]<=stage.starLimit)open=candidate;
  }
  const signature=roads=>roads.slice().sort((a,b)=>a-b).join(',');
  if(chapterPatterns.has(signature(open))){
    const reached=new Set(open.flatMap(id=>routes[id].slice(0,2)));
    const extra=routes.findIndex(([a,b],id)=>!open.includes(id)&&reached.has(a)&&reached.has(b)&&
      !chapterPatterns.has(signature([...open,id])));
    if(extra>=0)open.push(extra);
  }
  chapterPatterns.add(signature(open));
  mazeStages.push(addMechanics({...stage,paths:open,costs},routes,index));
});
function terrainHeight(x){
  return Math.max(0,Math.min(.39,(Math.abs(x)-1.01)*1.35));
}
function waypoint(id,region){
  const [baseX,y,baseZ]=locations[id];
  const [x,z]=layout(region,id)??[baseX,baseZ];
  return new T.Vector3(x,y+terrainHeight(x,z),z);
}
function routeCurve(a,b,bend,region=0){
  const start=waypoint(a,region),end=waypoint(b,region),dx=end.x-start.x,dz=end.z-start.z;
  bend=curveStyle(region,start,end,bend,a,b);
  const mid=start.clone().lerp(end,.5);
  mid.x-=dz*bend/Math.hypot(dx,dz);
  mid.z+=dx*bend/Math.hypot(dx,dz);
  const curve=new T.QuadraticBezierCurve3(start,mid,end);
  const samples=curve.getPoints(24);
  for(let i=1;i<samples.length-1;i++){
    const p=samples[i];
    p.y=Math.max(p.y,terrainHeight(p.x,p.z)+.12);
    if(a==='bridge'&&b==='bank')p.y+=.25*Math.sin(Math.PI*i/24)**2;
  }
  return new T.CatmullRomCurve3(samples);
}
function strip(curve,width,color,raise=0){
  const positions=[],indices=[],uvs=[];
  const length=curve.getLength();
  for(let i=0;i<=32;i++){
    const t=i/32,p=curve.getPoint(t),d=curve.getTangent(t);
    const half=width/(2*Math.hypot(d.x,d.z));
    positions.push(p.x-d.z*half,p.y+raise,p.z+d.x*half,p.x+d.z*half,p.y+raise,p.z-d.x*half);
    // 가로는 길 폭(0~1), 세로는 실제 길이를 따라가서 흙길 무늬가 늘어나지 않아요.
    uvs.push(0,t*length/width,1,t*length/width);
    if(i)indices.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  return new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.86}));
}
// 흙길 무늬: 고운 흙 알갱이, 작은 자갈, 가장자리로 갈수록 살짝 짙어지는 그늘. (색은 지역 길 색을 곱해요)
let dirtTexture=null;
function dirtMap(){
  if(dirtTexture)return dirtTexture;
  const c=document.createElement('canvas');c.width=128;c.height=256;
  const g=c.getContext('2d');
  g.fillStyle='#f2f2f2';g.fillRect(0,0,128,256);
  let s=12345;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  for(let i=0;i<1400;i++){
    const v=200+Math.floor(r()*70);g.fillStyle=`rgba(${v},${v},${v},.5)`;
    g.fillRect(r()*128,r()*256,1+r()*2,1+r()*2);
  }
  for(let i=0;i<26;i++){
    const x=14+r()*100,y=r()*256,w=3+r()*5,h=2+r()*3;
    for(const dy of [0,256,-256]){
      g.fillStyle='rgba(120,100,80,.28)';g.beginPath();g.ellipse(x+1,y+dy+1.5,w,h,0,0,7);g.fill();
      g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(x,y+dy,w,h,0,0,7);g.fill();
    }
  }
  const edge=g.createLinearGradient(0,0,128,0);
  edge.addColorStop(0,'rgba(90,70,50,.42)');edge.addColorStop(.16,'rgba(90,70,50,0)');
  edge.addColorStop(.84,'rgba(90,70,50,0)');edge.addColorStop(1,'rgba(90,70,50,.42)');
  g.fillStyle=edge;g.fillRect(0,0,128,256);
  dirtTexture=new T.CanvasTexture(c);
  dirtTexture.wrapS=T.ClampToEdgeWrapping;dirtTexture.wrapT=T.RepeatWrapping;
  dirtTexture.repeat.set(1,.5);dirtTexture.colorSpace=T.SRGBColorSpace;dirtTexture.anisotropy=4;
  return dirtTexture;
}
// 땅 표면의 손으로 빚은 점토 느낌: 아주 옅은 얼룩과 알갱이. (지역 땅색을 곱해요)
function clayMap(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');
  g.fillStyle='#f4f4f4';g.fillRect(0,0,512,512);
  let s=777;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  for(let i=0;i<220;i++){
    const x=r()*512,y=r()*512,rad=8+r()*34,v=r()<.5?255:215;
    const f=g.createRadialGradient(x,y,0,x,y,rad);
    f.addColorStop(0,`rgba(${v},${v},${v},.35)`);f.addColorStop(1,`rgba(${v},${v},${v},0)`);
    g.fillStyle=f;g.fillRect(x-rad,y-rad,rad*2,rad*2);
  }
  for(let i=0;i<5000;i++){const v=205+Math.floor(r()*50);g.fillStyle=`rgba(${v},${v},${v},.45)`;g.fillRect(r()*512,r()*512,1.4,1.4)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2.4);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
const river=new T.CatmullRomCurve3([
  new T.Vector3(-.24,.06,-8.85),new T.Vector3(.32,.06,-3.35),new T.Vector3(.11,.06,-2.3),
  new T.Vector3(.1,.06,.3),new T.Vector3(-.31,.06,2.8),new T.Vector3(.08,.06,5.92),
]);
const make=(tag,text='',className='')=>{
  const element=document.createElement(tag);element.textContent=text;
  if(className)element.className=className;
  return element;
};
function button(text,action,className=''){
  const btn=make('button',text,className);btn.type='button';btn.onclick=action;return btn;
}
export function makeTreasureMaze(root,{sound,placeSound}){
  const node=id=>waypoint(id,stage?.chapter??0);
  const save=slot('maze');
  let collected=[],backup=save.read(),broken=[],moves=0;
  function checkpoint(){
    save.write(done?null:{level:select.value,at,spent,key,gem,collected,broken,moves});
  }
  // 지역 장치: 유적 무너지는 다리, 빙하 얼음길, 화산 용암길, 궁전 별빛 문.
  const mechanic=i=>stage.fragile?.includes(i)?'fragile':stage.ice?.includes(i)?'ice':stage.lava?.includes(i)?'lava':stage.star?.includes(i)?'star':'';
  const lavaHot=()=>moves%2===1;
  const toolbar=make('div','','activity-toolbar'), select=make('select'), label=make('label','난이도');
  mazeStages.forEach(({name},index)=>select.add(new Option(name,index)));
  label.append(select);
  let vista=false,top=false;
  try{top=localStorage.getItem('lumi.maze.camera')==='top'}catch{}
  const views=['그림 지도(3D)','위에서 보기'].map((name,i)=>button(name,()=>{
    if(travel)return;
    top=i===1;vista=flat&&!top;
    try{localStorage.setItem('lumi.maze.camera',top?'top':'map')}catch{}
    setCamera();draw();
  }));
  toolbar.append(label,...views,button('처음부터',reset));
  const status=make('p','','activity-status maze-status');status.setAttribute('role','status');
  const field=make('div','','terrain-maze');
  const surface=make('canvas','','terrain-flat');
  const layer=make('div','','maze-waypoints');
  const avatar=make('div','','lumi-actor');
  avatar.setAttribute('role','img');
  avatar.setAttribute('aria-label','루미');
  const contactShadow=make('div','','maze-lumi-shadow');
  let actor,yaw=0,last=0,rest=0,joy=false;
  const scenery=[[.089,.89,1],[.75,.925,1]].map(([x,y,index])=>{
    const el=make('div','','town-piece path-prop');
    el.style.cssText='left:'+x*100+'%;top:'+y*100+'%;background-position:'+index*100/3+'% 0';
    layer.append(el);return {el,x,y};
  });
  function drawAvatar(position,name='Idle',phase=0,weight=1){
    const live=actor?.ready&&!flat;
    const render=live?'billboard':'sprite';
    if(avatar.dataset.render!==render){
      avatar.dataset.render=render;
      avatar.dataset.clip='';
      avatar.querySelector('.lumi-sprite-art')?.remove();
    }
    avatar.hidden=contactShadow.hidden=live&&!vista;
    if(!live||vista){
      const [x,y]=screen(position);
      avatar.style.transform=contactShadow.style.transform='translate3d('+x+'px,'+y+'px,0)';
      if(vista){
        const depth=y/field.clientHeight;
        for(const prop of scenery)prop.el.style.zIndex=depth<prop.y?3:1;
      }
    }
    if(live){
      if(avatar.dataset.clip!==name)avatar.dataset.clip=name;
      actor.paint(position,yaw,name,phase,weight,camera,vista,1.245,chestOpening||(done&&at===goalId()));
    }else sprite(avatar,name,phase,yaw);
  }
  const CHEST_MS=1900;
  function tick(now){
    if(disposed)return;
    frame=requestAnimationFrame(tick);
    const meshReady=Boolean(actor?.ready&&!flat&&!vista);
    if((field.dataset.meshReady==='true')!==meshReady){
      field.dataset.meshReady=String(meshReady);
      draw();
    }
    const enabled=smooth();
    if(!chestOpening&&!enabled&&!travel&&last===-1&&(!actor?.ready||avatar.dataset.render==="billboard"||flat))return;
    const dt=last>0?Math.min(80,now-last):16;
    last=enabled?now:-1;
    const front=vista||flat?0:Math.atan2(camera.position.x-target.x,camera.position.z-target.z);
    if(chestOpening){
      if(document.hidden){chestStart=null;return}
      chestStart??=now;
      const elapsed=now-chestStart;
      if(elapsed>=CHEST_MS){chestOpening=false;celebration.hidden=true;finish(true);return}
      if(!flat&&!vista&&actor?.ready&&now-lastChestFrame>48){
        const t=Math.min(1,elapsed/1100);
        hinge.rotation.x=-1.42*Math.min(1,t*2.8);
        prize.visible=true;
        prize.position.y=.61+Math.sin(t*Math.PI*.8)*1.22;
        prize.rotation.y=t*7;
        lastChestFrame=now;actor.cache(scene,camera);
      }
      drawAvatar(goalApproach??node(at),'Celebrate',Math.min(.99,elapsed/CHEST_MS));
      return;
    }
    if(travel){
      const trip=travel;
      if(!enabled){arrive(trip.id);return}
      trip.start??=now;
      const step=trip.sample(now-trip.start);
      trip.position=step.position;
      if(!trip.stop)yaw=turn(yaw,step.yaw,dt);
      if(!step.end){drawAvatar(step.position,'Walk',step.phase,step.weight);return}
      if(trip.id===goalId()){
        trip.stop??=now;
        yaw=turn(yaw,front,dt);
        if(now-trip.stop<80){drawAvatar(step.position,'Idle',0);return}
      }
      arrive(trip.id);
    }
    yaw=enabled?turn(yaw,front,dt):front;
    const elapsed=Math.max(0,now-rest),duration=joy?1250:850;
    if(enabled&&rest&&elapsed<duration)drawAvatar(goalApproach??node(at),joy?'Celebrate':'Arrive',elapsed/duration);
    else drawAvatar(goalApproach??node(at),'Idle',enabled?((now-rest-(rest?duration:0))%4800)/4800:0);
  }
  layer.append(contactShadow,avatar);
  const trails=make('canvas','','valley-paths');
  field.append(surface,trails,layer);
  const tip=make('p','','maze-tip');
  const choices=make('div','','maze-choices');
  root.append(toolbar,status,field,tip,choices);

  const scene=new T.Scene();
  // 지역마다 위는 밝고 아래로 갈수록 짙어지는 하늘을 그려요. 진한 단색은 톤 매핑에서 너무 어둡게 보여요.
  const skies=[['#eef7ff','#c9def3'],['#fff6e4','#f4d7aa'],['#f6fbff','#cfe6f8'],['#fff0e2','#f6c3a4'],['#f4efff','#cdc6ee']];
  const skyTextures=[];
  function skyFor(region){
    if(skyTextures[region])return skyTextures[region];
    const c=document.createElement('canvas');c.width=2;c.height=256;
    const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,256);
    grad.addColorStop(0,skies[region][0]);grad.addColorStop(1,skies[region][1]);
    g.fillStyle=grad;g.fillRect(0,0,2,256);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    return skyTextures[region]=tex;
  }
  scene.background=skyFor(0);
  const camera=new T.OrthographicCamera(-8,8,5.5,-5.5,.1,100);
  const target=new T.Vector3(0,.25,-.15);
  const colors={land:0xa5c98a,water:0x3fa8bc,wood:0xb78348};
  let renderer, flat=true, stage, at, spent, key, gem, done, travel, frame=0, disposed=false;
  try{
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setClearColor(0,0);actor=stageActor(renderer);
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.09;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    field.prepend(renderer.domElement);
    surface.hidden=true;flat=false;
    renderer.domElement.addEventListener('webglcontextlost',event=>{
      if(disposed)return;
      event.preventDefault();fallback();draw();
    });
  }catch{flat=true;vista=!top;views[0].textContent='그림 지도'}
  function fallback(){
    flat=true;vista=!top;
    if(renderer)renderer.domElement.hidden=true;
    views[0].textContent='그림 지도';
    setCamera();
  }
  const light=new T.HemisphereLight(0xfff6eb,0xb2aecb,1.63);
  const sun=new T.DirectionalLight(0xffebd5,2.15);sun.position.set(6,11,4);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:10,bottom:-10});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.012;
  sun.shadow.radius=4;
  const rim=new T.DirectionalLight(0xffdfad,.84);
  rim.position.set(-4,5,-7);
  scene.add(light,sun,rim);
  studioLighting(scene,sun,rim,rim,renderer)(true,false);
  function object(geometry,color,x,y,z){
    const mesh=new T.Mesh(geometry,matte(color));
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  function islandGeometry(width,depth,height,radius){
    const shape=new T.Shape();
    const x=-width/2,z=-depth/2;
    shape.moveTo(x+radius,z);
    shape.lineTo(x+width-radius,z);shape.quadraticCurveTo(x+width,z,x+width,z+radius);
    shape.lineTo(x+width,z+depth-radius);shape.quadraticCurveTo(x+width,z+depth,x+width-radius,z+depth);
    shape.lineTo(x+radius,z+depth);shape.quadraticCurveTo(x,z+depth,x,z+depth-radius);
    shape.lineTo(x,z+radius);shape.quadraticCurveTo(x,z,x+radius,z);
    const geometry=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelThickness:.12,bevelSize:.18,bevelSegments:6,steps:8,curveSegments:8});
    geometry.rotateX(-Math.PI/2);
    // 판 옆면을 흙 단면처럼: 위쪽은 밝은 겉흙, 아래로 갈수록 짙은 층이 물결치듯 겹쳐요.
    const pos=geometry.attributes.position,colors=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const t=(y+.12)/(height+.24),wave=Math.sin(x*1.7+z*.9)*.05+Math.sin(x*4.1-z*2.3)*.02;
      const band=t+wave;
      const v=band>.82?1.12:band>.62?.98:band>.42?.9:band>.22?.82:.74;
      colors.set([v,v,v],i*3);
    }
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    return geometry;
  }
  const turf=[];
  // A continuous island base under both banks and the river bed.
  const island=object(islandGeometry(19.5,15.3,.67,1.1),0xa95d54,1.15,-.89,-1.15);
  island.material.vertexColors=true;
  const grassW=19.25,grassD=15.04;
  const grass=new T.PlaneGeometry(grassW,grassD,96,48);
  grass.rotateX(-Math.PI/2);
  const attr=grass.attributes.position;
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i)+1.15,z=attr.getZ(i)-1.15;
    const rim=Math.hypot(Math.max(0,Math.abs(x-1.15)-(grassW/2-1.18)),Math.max(0,Math.abs(z+1.15)-(grassD/2-1.18)));
    attr.setY(i,terrainHeight(x)-.055-Math.max(0,rim-1)*.20);
  }
  grass.computeVertexNormals();
  grass.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(attr.count*3).fill(1),3));
  turf.push(object(grass,0x83b766,1.15,0,-1.15));
  turf[0].material.vertexColors=true;
  const clayDetail=clayMap();
  turf[0].material.map=clayDetail;
  // 지역별 땅 그림(maze-ground-<지역>.webp)이 준비된 지역 번호를 여기에 적어요. 그림이 있으면 그 그림을 깔아요.
  const GROUND_ART=[0,1,2,3,4];
  const groundArt=[],groundReady=[];
  let groundRegion=-1;
  // 지역 땅 그림을 미리 불러 두고, 다 불러온 뒤에만 깔아요. (불러오는 중에 깔면 땅이 검게 보여요)
  for(const region of GROUND_ART){
    const tex=new T.TextureLoader().load(`maze-ground-${region}.webp`,()=>{
      groundReady[region]=true;
      if(groundRegion===region)applyGround(region);
    });
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;groundArt[region]=tex;
  }
  function applyGround(region){
    const has=!!groundReady[region];
    turf[0].material.map=has?groundArt[region]:clayDetail;
    turf[0].material.color.setHex(has?0xffffff:[0x98c976,0xd6b878,0xd2eaf8,0x8c7469,0xa99ad6][region]);
    turf[0].material.needsUpdate=true;
    return has;
  }
  function useGroundArt(region){
    groundRegion=region;
    return applyGround(region);
  }
  // 땅에 큰 얼룩(밝은 풀밭·짙은 웅덩이)과 가장자리 그늘을 넣어 한 가지 색으로 칠한 느낌을 없애요.
  function shadeGround(stageIndex,region,art=false){
    const col=grass.attributes.color,ox=stageIndex*1.7,oz=stageIndex*2.3;
    const warm=[[1.04,1.02,.92],[1.05,1,.9],[.97,1,1.05],[1.06,.97,.92],[1.02,.98,1.05]][region];
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),z=attr.getZ(i);
      const n=Math.sin(x*.55+ox)*Math.cos(z*.48-oz)*.5+Math.sin(x*1.3-z*.9+oz)*.3+Math.sin(x*2.7+z*2.1+ox*.5)*.12;
      const edge=Math.max(Math.abs(x)/(grassW/2),Math.abs(z)/(grassD/2));
      const shade=1+(art?n*.06:n*.2)-Math.max(0,edge-.74)*.45;
      const t=Math.max(0,n);
      col.setXYZ(i,shade*(1+(warm[0]-1)*t),shade*(1+(warm[1]-1)*t),shade*(1+(warm[2]-1)*t));
    }
    col.needsUpdate=true;
  }
  const pool=object(new T.PlaneGeometry(200,200),0x94b8ea,0,-.97,0);
  {
    // 판 바깥 바탕: 가운데는 밝고 멀어질수록 살짝 짙어지는 은은한 빛.
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d'),grad=g.createRadialGradient(128,128,8,128,128,128);
    grad.addColorStop(0,'#ffffff');grad.addColorStop(.07,'#ffffff');grad.addColorStop(.2,'#d6d6d6');grad.addColorStop(.45,'#b4b4b4');grad.addColorStop(1,'#a0a0a0');
    g.fillStyle=grad;g.fillRect(0,0,256,256);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    pool.material.map=tex;pool.material.needsUpdate=true;pool.receiveShadow=false;
  }
  pool.rotation.x=-Math.PI/2;pool.castShadow=false;pool.receiveShadow=false;
  // Ground the terrain in diffuse shadows instead of a hard silhouette.
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=768;shadowCanvas.height=512;
  const sc=shadowCanvas.getContext('2d');
  sc.filter='blur(19px)';
  sc.fillStyle='#24335299';
  sc.beginPath();sc.roundRect(103,78,537,353,34);sc.fill();
  const groundShadow=new T.Mesh(new T.PlaneGeometry(27,18),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shadowCanvas),depthWrite:false}));
  groundShadow.position.set(.62,-.951,.1);groundShadow.rotation.x=-Math.PI/2;scene.add(groundShadow);
  const extraCrossing=[];
  for(let i=0;i<5;i++){
    const p=routeCurve('mill','ferry',-.2).getPoint(.38+i*.06);
    extraCrossing.push(object(new T.CylinderGeometry(.17,.21,.09,6),0xabaf8d,p.x,p.y,p.z));
  }
  const water=strip(river,3.25,colors.water,-.04);
  const waterEnd=river.getPoint(1);
  const waterLip=object(new T.SphereGeometry(1,32,12),colors.water,waterEnd.x,.006,waterEnd.z);
  waterLip.scale.set(1.44,.015,.69);
  waterLip.castShadow=false;
  waterLip.material.roughness=.38;
  water.material.roughness=.38;
  scene.add(water);
  for(const [start,end,offset] of [[.12,.25,-.34],[.37,.51,.29],[.62,.72,-.18],[.78,.92,.44]]){
    const flow=new T.CatmullRomCurve3(Array.from({length:8},(_,i)=>{
      const p=river.getPoint(T.MathUtils.lerp(start,end,i/7));
      p.x+=offset;
      return p;
    }));
    scene.add(strip(flow,.025,0x96e0dc,-.033));
  }
  const ranges=[
    [-6.85,-4.55,2.85,1.02,.8],[-5.72,-4.88,3.55,1.18,.82],
    [-4.52,-4.93,2.74,.83,.64],[-3.62,-5.16,1.84,.65,.43],
    [2.33,-4.91,2.42,.88,.66],[3.64,-5.15,3.55,1.15,.62],
    [4.92,-5.11,2.86,.94,.63],[8.18,-4.83,2.57,.86,.74],
    [8.93,-4.37,1.68,.62,.61],
  ];
  const peaks=[];
  ranges.forEach(([x,z,height,width,depth],index)=>{
    const mountain=object(mountainGeometry(index+1,width,height,depth),0xffffff,x,terrainHeight(x,z)-.035,z);
    mountain.material.vertexColors=true;peaks.push(mountain);
  });
  const overlookProfile=[[0,0],[1.13,0],[1.33,.06],[1.36,.16],[1.24,.29],[1.02,.56],[.91,.75],[.79,.86],[0,.86]];
  const summit=object(new T.LatheGeometry(overlookProfile.map(([r,h])=>new T.Vector2(r,h)),24),0x669042,3.85,.65,-2.65);
  const firs=[];
  const firProfile=[[.09,0],[.28,.05],[.37,.13],[.37,.21],[.29,.33],[.15,.48],[0,.58]];
  const firTier=new T.LatheGeometry(firProfile.map(([r,h])=>new T.Vector2(r,h)),14);
  for(const [x,z,size] of [[-6,-.7,.9],[-5.9,3.7,.7],[-3.9,-3.45,.76],[-2.1,2.4,.57],[6,3.6,.64],[6.4,-.8,.7],[2,-3.1,.68],[4,3.85,.5],[-5.35,-3.8,.66]]){
    const base=terrainHeight(x);
    const fir=new T.Group();scene.add(fir);firs.push(fir);
    fir.attach(object(new T.CylinderGeometry(.06,.075,size*.55,7),0x805337,x,base+size*.24,z));
    for(let tier=0;tier<4;tier++){
      const branch=object(firTier,[0x39875c,0x4a9c5b,0x60b366,0x75be6b][tier],x,base+size*(.21+tier*.18),z);
      fir.attach(branch);branch.scale.setScalar(size*(1-tier*.155));
    }
  }
  // 길은 홈 화면처럼 넓고 부드러운 모래빛 흙길이에요. 테두리는 짙은 갈색 대신 한 톤 진한 모래색.
  // 지역마다 땅색과 잘 구별되는 길 색: 정원 모래길, 유적 회백색 돌길, 빙하 따뜻한 흙길, 화산 모래길, 궁전 크림색 길.
  const ROADS=[
    {color:0xe2b37c,rim:0x6f9c55,stripe:0xf0cf9e},
    {color:0xc4b49c,rim:0xb08e55,stripe:0xdcd0bc},
    {color:0xc9a07a,rim:0xa3bfd4,stripe:0xdcbc98},
    {color:0xd7a46c,rim:0x5f4a44,stripe:0xe8c090},
    {color:0xeccbb0,rim:0x8676b6,stripe:0xf6e0cc},
  ];
  const ROAD={w:.7,edge:.9,...ROADS[0]};
  const made=routes.map(([a,b,cost,bend,gate])=>{
    const curve=routeCurve(a,b,bend);
    const outline=strip(curve,ROAD.edge,ROAD.rim,-.011),path=strip(curve,ROAD.w,ROAD.color);
    path.material.map=dirtMap();
    scene.add(outline,path);
    return {a,b,cost,gate,curve,path,outline};
  });
  // Shared, bounded instance buffers. Stage changes only rewrite transforms and colours.
  let seed;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const sets=[
    [0xf598b9,0xffc2d4,0x69ae64,0x37865b,0xfff3ac],
    [0xe9b552,0xf9d581,0x91aa53,0x547338,0xffefa2],
    [0x92cffa,0xe9fbff,0x7ddcd6,0xe4f1fa,0xbfe6ff],
    [0xe76336,0xff9a54,0x944346,0x6e5650,0xffb04a],
    [0xa082e3,0xdba7f1,0x6f9a8e,0xa79fd6,0xffe7a8]
  ];
  const brush=new T.Object3D(),tint=new T.Color();
  const beds=[new T.SphereGeometry(1,9,6),new T.CylinderGeometry(.72,1,1,8),new T.DodecahedronGeometry(1),new T.ConeGeometry(1,1,8)].map(geo=>{
    const mesh=new T.InstancedMesh(geo,matte(0xffffff),1800);
    mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);return mesh;
  });
  function dab(kind,x,y,z,w,h,d,color,angle=0){
    const mesh=beds[kind];
    brush.position.set(x,y,z);brush.scale.set(w,h,d);brush.rotation.set(0,angle,0);brush.updateMatrix();
    mesh.setMatrixAt(mesh.count,brush.matrix);mesh.setColorAt(mesh.count++,tint.setHex(color));
  }
  function populate(region,clear,occupied,unit){
    const palette=sets[region];
    beds.forEach(m=>m.count=0);
    // Plant a canopy first, then fit flower drifts and pebbles into smaller gaps.
    // 나무를 먼저 충분히 심고(빈 땅이 많을수록 더 많이), 남은 틈에 꽃과 돌을 채워요.
    // 무작위로 흩뿌리면 색종이 조각처럼 보여서, 숲 자리 몇 곳을 정하고 그 둘레에 모아 심어요.
    const groves=Array.from({length:11},()=>[random()*17.2-7.3,random()*13.6-8.1,.9+random()*.9]);
    const meadows=Array.from({length:7},()=>[random()*17.2-7.3,random()*13.6-8.1,.7+random()*.6]);
    const near=([cx,cz,spread])=>[cx+(random()+random()+random()-1.5)*spread*1.15,cz+(random()+random()+random()-1.5)*spread];
    for(let i=0;i<1500;i++){
      const lone=random()<.3;
      const [x,z]=i<95?[random()*17.6-7.48,-7.95]:lone?[random()*17.6-7.48,random()*14.2-8.31]:near(i<900?groves[i%groves.length]:meadows[i%meadows.length]);
      const tree=i<900,r=tree?(i<430?.235+random()*.43:.2+random()*.28):.115+random()*.21;
      if(Math.abs(x)<1.46+r||x-r< -7.64||x+r>10.24||z-r< -8.54||z+r>6.24)continue;
      if(ranges.some(([a,b,,w],j)=>peaks[j].visible&&Math.hypot(a-x,b-z)<w+.32))continue;
      const y=terrainHeight(x),[u,v]=screen(new T.Vector3(x,y,z));
      const radius=r*unit,rect=[u-1.18*radius,v-radius*(tree?2.94:1.55),u+1.18*radius,v+radius*1.18];
      if(!(tree?clear(rect):(clear.low??clear)(rect))||occupied.some(([a,b,c,d])=>u>a-radius*.48&&u<c+radius*.48&&v>b-radius*.52&&v<d+radius*(tree?1.53:.4)))continue;
      occupied.push(rect);
      if(tree){
        const blossom=beds[1].count%3!==1;
        // 지역마다 나무 모양이 달라요: 정원 둥근 나무, 유적 사이프러스, 빙하 눈 덮인 전나무, 화산 그을린 나무, 궁전 둥근 정원수.
        if(region===1){
          dab(1,x,y+.35*r,z,.12*r,.7*r,.12*r,0x7a5236);
          for(let j=0;j<4;j++)dab(0,x+(j%2?.08:-.06)*r,y+(.95+j*.5)*r,z,(.5-j*.08)*r,.62*r,(.5-j*.08)*r,j%2?0x6f8f3e:0x5b7a34);
        }else if(region===2){
          dab(1,x,y+.3*r,z,.12*r,.6*r,.12*r,0x6b4a36);
          for(let j=0;j<3;j++){
            const h=y+(.75+j*.62)*r,w=(.82-j*.22)*r;
            dab(3,x,h,z,w,1.0*r,w,j%2?0x3f7f78:0x356f6a,i+j);
            dab(3,x,h+.22*r,z,w*.72,.55*r,w*.72,0xf4fbff,i+j);
          }
        }else if(region===3){
          dab(1,x,y+.62*r,z,.13*r,1.24*r,.13*r,0x3b2a26);
          for(let j=0;j<3;j++){
            const a=j*2.1+i;
            dab(1,x+Math.cos(a)*.32*r,y+1.25*r,z+Math.sin(a)*.32*r,.06*r,.6*r,.06*r,0x3b2a26,a);
            dab(0,x+Math.cos(a)*.5*r,y+1.55*r,z+Math.sin(a)*.5*r,.26*r,.22*r,.26*r,j===1?0xff8a3a:0x6b4a40);
          }
        }else if(region===4){
          dab(1,x,y+.75*r,z,.09*r,1.5*r,.09*r,0x7a5236);
          dab(0,x,y+1.7*r,z,.6*r,.6*r,.6*r,blossom?0x8f7fd0:0x6f9a8e);
          dab(0,x,y+.95*r,z,.34*r,.3*r,.34*r,blossom?0xb7a3ee:0x86b2a4);
          dab(1,x,y+.08*r,z,.42*r,.16*r,.42*r,0xd9cfe8);
        }else{
          dab(1,x,y+.66*r,z,.158*r,1.32*r,.158*r,0x854d36);
          for(let j=0;j<7;j++){
            const a=j*2.4,reach=j===0?0:r*.52;
            dab(0,x+Math.cos(a)*reach,y+(j===0?1.99:1.43+.18*(j%2))*r,z+Math.sin(a)*reach,.59*r,.61*r,.59*r,palette[(blossom?0:2)+(j%3===1?1:0)]);
          }
        }
      }else if(i%3===0){
        if(random()<.55)continue;
        dab(2,x,y+.32*r,z,r,.7*r,.72*r,region===2?0xdaf5ff:region===3?0x473536:0x9b9b90,i);
      }else{
        dab(0,x,y+.15*r,z,r,.36*r,.86*r,palette[3]);
        for(let j=0;j<6;j++){
          const a=j*2.4;
          dab(0,x+.63*r*Math.sin(a),y+.5*r,z+.56*r*Math.cos(a),.265*r,.255*r,.27*r,palette[j%2?4:1]);
        }
      }
      if(beds[0].count>1560)break;
    }
    for(const m of beds){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  }
  for(let i=0;i<38;i++){
    const p=river.getPoint(i/37);
    for(const side of [-1,1]){
      const rock=object(new T.IcosahedronGeometry(.12+(i%3)*.025,1),0x9ab6a3,p.x+side*.83,.1,p.z);
      rock.scale.y=.6;
    }
  }
  // Stone edging and small paving slabs follow the same curves as movement.
  function pave(edge){
    const paving=edge.paving??new T.Group();
    if(!edge.paving){scene.add(paving);edge.paving=paving}
    else{
      for(const part of paving.children){part.geometry.dispose();part.material.dispose()}
      paving.clear();
    }
    const length=edge.curve.getLength(),count=Math.ceil(length*4);
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,p=edge.curve.getPointAt(t),d=edge.curve.getTangentAt(t);
      const deck=edge.spans?.some(v=>Math.abs(v-t)*length<.75);
      const aboveGround=p.y-terrainHeight(p.x,p.z)>.35;
      // 땅 위에서는 홈 화면 길처럼 옅은 줄무늬만, 다리 위에서만 나무 판자를 깔아요.
      const wood=deck||aboveGround;
      const slab=object(new T.BoxGeometry(deck?.92:aboveGround?.74:.6,wood?.055:.014,deck?.235:wood?.2:.13),deck?0xdd944e:aboveGround?0xc9915e:ROAD.stripe,p.x,p.y+(wood?.025:.008),p.z);
      slab.rotation.y=Math.atan2(d.x,d.z);paving.attach(slab);
      slab.userData.skip=!wood;slab.userData.wood=wood;
      if(slab.userData.skip)slab.visible=false;
      if(deck)for(const side of [-1,1]){
        const curb=object(new T.BoxGeometry(.075,.15,.255),0x713c27,p.x+side*.43*d.z,p.y+.08,p.z-side*.43*d.x);
        curb.rotation.y=slab.rotation.y;paving.attach(curb);
      }
    }
  }
  made.forEach(pave);
  // 장치 길은 한눈에 구별되게: 금 간 다리(짙은 갈색, 판자 사이가 듬성듬성), 얼음길(하늘색 빛), 용암길(현무암 판자와 주황 빛), 별빛 문(보랏빛).
  const TINTS={fragile:0x7a5236,ice:0x7fd3ff,lava:0x4a3430,star:0xb48cff};
  const GLOW={ice:0x1d5a7a,lava:0xb83a08,star:0x4a2a99};
  function styleEdge(edge,i){
    const kind=mechanic(i),gone=broken.includes(i),hot=kind==='lava'&&lavaHot();
    edge.paving?.children.forEach((slab,n)=>{
      slab.userData.base??=slab.material.color.getHex();
      slab.material.color.setHex(kind?TINTS[kind]:slab.userData.base);
      slab.material.emissive?.setHex(kind==='ice'||kind==='star'?GLOW[kind]:0);
      slab.visible=!slab.userData.skip&&!gone&&!hot&&!(kind==='fragile'&&n%3===1);
    });
    const color=gone?0x5a4436:kind==='ice'?0x5cc4f5:kind==='star'?(gem?0xd9b8ff:0x8a6ad0):kind==='lava'?(hot?0xff4a10:0xff8a3a):kind==='fragile'?0x6b4a32:ROAD.color;
    edge.path.material.color.setHex(color);
    edge.path.material.emissive?.setHex(kind==='lava'?(hot?0xd83a00:0x8a2a00):kind?GLOW[kind]??0:0);
    edge.outline.material.color.setHex(kind==='lava'?0x2a1a18:kind==='ice'?0x3a8fc0:kind==='star'?0x5a3a9a:kind==='fragile'?0x714e34:ROAD.rim);
  }
  let lastPlan='';
  function arrangeRoads(){
    const region=stage.chapter??0,plan=region+'-'+stage.paths.join('.');
    if(plan===lastPlan)return;
    lastPlan=plan;
    Object.assign(ROAD,ROADS[region]);
    for(const edge of made)edge.paving?.children.forEach(slab=>{if(slab.userData.skip!==undefined&&!slab.userData.wood)slab.material.color.setHex(ROAD.stripe),slab.userData.base=ROAD.stripe});
    const peak=node('peak');summit.position.set(peak.x,.65,peak.z);
    // The overlook mound only appears when a route climbs it, so it never hides other paths.
    summit.visible=stage.paths.some(i=>routes[i][0]==='peak'||routes[i][1]==='peak');
    const edges=activeEdges();
    for(const i of stage.paths){
      if([4,6,26].includes(i))continue;
      const [a,b,,bend]=routes[i];
      made[i].curve=routeCurve(a,b,bend,region);
      made[i].spans=[];
    }
    const hits=crossings(edges.map(e=>e.curve.getPoints(40).map(p=>[p.x,p.z])));
    for(const {i,j,f,g} of hits){
      const upper=edges[i],curve=upper.curve;
      if(!upper.spans)continue;
      const rise=Math.max(.42,edges[j].curve.getPoint(g).y+.43-curve.getPoint(f).y);
      const center=curve.getPoint(f);
      let nearest=0,min=Infinity;
      for(let k=1;k<curve.points.length-1;k++){
        const p=curve.points[k],dist=p.distanceTo(center);
        if(dist<min){min=dist;nearest=k}
        p.y+=rise*(1+Math.cos(Math.PI*Math.min(1,dist/1.28)))/2;
      }
      curve.updateArcLengths();
      upper.spans.push(curve.getLengths(curve.points.length-1)[nearest]/curve.getLength());
    }
    for(const edge of edges){
      if(!edge.spans)continue;
      for(const [mesh,w,z] of [[edge.path,ROAD.w,0],[edge.outline,ROAD.edge,-.011]]){
        const tmp=strip(edge.curve,w,0,z);
        mesh.geometry.dispose();mesh.geometry=tmp.geometry;tmp.material.dispose();
      }
      pave(edge);
    }
  }
  const village=createMazeScenery(scene,terrainHeight);
  const shadeBanks=[];
  // Bake soft contact shadows to two transparent planes, one per bank.
  for(const [cx,width,height] of [[-4.52,6.7,.45],[5.85,9.25,.65]]){
    const base=document.createElement('canvas');base.width=512;base.height=768;
    const ink=base.getContext('2d');
    ink.scale(512/width,768/12.3);
    ink.translate(width/2-cx,5.8);
    function shade(x,z,radius){
      if(Math.abs(x-cx)>width/2)return;
      const fill=ink.createRadialGradient(x,z,0,x,z,radius);
      fill.addColorStop(0,'#16200eb0');fill.addColorStop(.54,'#16200e59');fill.addColorStop(1,'#16200e00');
      ink.fillStyle=fill;ink.fillRect(x-radius,z-radius,2*radius,2*radius);
    }

    const map=new T.CanvasTexture(base);
    shadeBanks.push(()=>{
      ink.clearRect(cx-width/2,-5.8,width,12.3);
      ranges.forEach(([x,z,,w],i)=>{if(peaks[i].visible)shade(x,z,w*1.64)});
      map.needsUpdate=true;
    });
    const ao=new T.Mesh(new T.PlaneGeometry(width,12.3),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    ao.rotation.x=-Math.PI/2;ao.position.set(cx,height+.009,.35);scene.add(ao);
  }
  let chestStart=null,chestOpening=false,lastChestFrame=0,goalApproach;
  const loot=new T.Group();
  scene.add(loot);
  function chestPart(w,h,d,color,x,y,z){
    const block=object(new T.BoxGeometry(w,h,d),color,x,y,z);
    loot.add(block);return block;
  }
  const chestBody=chestPart(.94,.51,.6,0x944126,0,.255,0);
  const lid=object(new T.CylinderGeometry(.301,.301,.95,16),0xb96732,0,.5,0);
  lid.rotation.z=Math.PI/2;loot.add(lid);
  const hinge=new T.Group();hinge.position.set(0,.51,-.285);loot.add(hinge);hinge.updateMatrixWorld(true);hinge.attach(lid);
  for(const x of [-.355,.355]){
    chestPart(.081,.54,.636,0xffc44e,x,.28,0);
    const hoop=object(new T.CylinderGeometry(.321,.321,.081,16),0xffc44e,x,.5,0);
    hoop.rotation.z=Math.PI/2;loot.add(hoop);hinge.attach(hoop);
  }
  chestPart(.975,.073,.65,0xf9b544,0,.49,0);
  chestPart(.19,.21,.086,0xffd85a,0,.42,.332);
  chestPart(.052,.079,.025,0x482417,0,.426,.386);
  loot.rotation.y=-.15;
  const prize=object(new T.OctahedronGeometry(.26),0x50efdc,0,.5,0);
  prize.material.emissive.setHex(0x19a894);loot.add(prize);prize.visible=false;
  const celebration=make('div','','maze-prize');celebration.innerHTML='<i class="lumi-icon i1f48e"></i>';
  celebration.hidden=true;layer.append(celebration);
  const chestPoint=()=>node(goalId());
  function openChest(){
    done=true;
    chestStart=null;
    chestOpening=true;
    celebration.hidden=false;plot(celebration,chestPoint());
    draw();setChoices();
  }
  const bridgeTiles=[];
  const crossing=made[4];
  for(let i=0;i<12;i++){
    const p=crossing.curve.getPoint(i/11);
    const tile=object(new T.BoxGeometry(.20,.10,.73),colors.wood,p.x,p.y-.015,p.z);
    bridgeTiles.push(tile);
  }
  // Wooden rails follow the planks over every river crossing.
  for(const idx of [4,6,26]){
    const edge=made[idx];
    for(const side of [-1,1]){
      let prev;
      for(let i=0;i<6;i++){
        const p=edge.curve.getPoint(.21+i*.116);
        p.z+=side*(idx===4 ? .345 : .255);p.y+=.19;
        const post=object(new T.CylinderGeometry(.038,.052,.43,8),0x925133,p.x,p.y,p.z);
        edge.paving.add(post);
        p.y+=.14;
        if(prev){
          const delta=p.clone().sub(prev),mid=prev.clone().lerp(p,.5);
          const rail=object(new T.CylinderGeometry(.031,.031,delta.length(),8),0xd38b53,mid.x,mid.y,mid.z);
          rail.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
          edge.paving.add(rail);
        }
        prev=p;
      }
    }
  }
  const bridgeGate=[
    object(new T.CylinderGeometry(.065,.08,.52,6),0x58392d,-1.15,.93,-1.37),
    object(new T.CylinderGeometry(.065,.08,.52,6),0x58392d,-1.15,.93,-.57),
    object(new T.BoxGeometry(.13,.13,.9),0xc55144,-1.15,.98,-.97),
  ];
  const fordRocks=[];
  for(let i=0;i<5;i++){
    const p=made[6].curve.getPoint(.37+i*.064);
    fordRocks.push(object(new T.CylinderGeometry(.16,.19,.08,6),0xabaf8d,p.x,p.y+.018,p.z));
  }
  // Regional landmarks sit on the far bank, away from interactive junctions.
  const landmarks=Array.from({length:5},()=>[]);
  let cluster,innerAnchor=false;
  function landmark(region,geo,color,x,y,z){
    const part=object(geo,color,x,y+terrainHeight(x),z);
    if(!cluster[region]){
      cluster[region]=new T.Group();cluster[region].userData.inner=innerAnchor;scene.add(cluster[region]);
      landmarks[region].push(cluster[region]);
    }
    cluster[region].attach(part);
    return part;
  }
  // 판 뒤쪽 세 곳에 더해 안쪽 빈자리 후보 다섯 곳에도 세워요. 길을 가리면 배치 단계에서 옮기거나 작게 줄이고, 자리가 없으면 숨겨요.
  for(const [k,[x,z]] of [[-6.6,-4.9],[1.94,-4.7],[8.65,-4.5],[-5.4,4.9],[3.4,5.2],[9.3,2.6],[-7.1,1.6],[6.6,-1.2]].entries()){
    cluster={};innerAnchor=k>=3;
    for(const dx of [-.48,.48]){
      landmark(1,new T.CylinderGeometry(.15,.21,1.35,9),0xd6b184,x+dx,.68,z);
      for(const h of [.14,1.32])landmark(1,new T.BoxGeometry(.48,.21,.48),0xfae0b1,x+dx,h,z);
    }
    landmark(1,new T.BoxGeometry(1.7,.26,.52),0xc89562,x,1.58,z).rotation.z=.06;
    // 유적: 기둥 위 이끼와 늘어진 덩굴, 발치의 무너진 돌
    for(const dx of [-.62,.3])landmark(1,new T.SphereGeometry(.16,7,5),0x7f9a46,x+dx,1.74,z+.12).scale.set(1.4,.6,1);
    landmark(1,new T.CylinderGeometry(.025,.025,.55,4),0x6f8a3c,x-.48,1.22,z+.27);
    landmark(1,new T.DodecahedronGeometry(.17),0xc9a576,x+.86,.12,z+.3).rotation.set(.4,.7,.2);
    for(let i=-2;i<=2;i++){
      const h=2.2-Math.abs(i)*.57;
      const shard=landmark(2,new T.OctahedronGeometry(.42),i%2?0x5ec9fc:0xc0efff,x+i*.3,h*.36,z+i%2*.2);
      shard.scale.y=h*1.42;shard.rotation.z=-i*.21;
      shard.material.roughness=.18;
    }
    // 빙하: 첨탑 발치의 눈 더미
    landmark(2,new T.SphereGeometry(.75,10,6),0xf2f9ff,x,.02,z+.05).scale.set(1.3,.28,.9);
    landmark(3,new T.CylinderGeometry(.48,1,1.24,9),0x513437,x,.6,z);
    for(let i=0;i<3;i++){
      const lava=landmark(3,new T.TorusGeometry(.43-i*.06,.08,6,12),0xff7934,x,1.22+i*.08,z);
      lava.rotation.x=Math.PI/2;lava.material.emissive.setHex(0xfe4512);
    }
    // 화산: 분화구 위로 피어오르는 연기 세 덩이
    for(let i=0;i<3;i++){
      const puff=landmark(3,new T.SphereGeometry(.26+i*.07,8,6),0xb9aca8,x+(i-1)*.12,1.62+i*.34,z-.05*i);
      puff.material.transparent=true;puff.material.opacity=.72-i*.16;puff.castShadow=false;
    }
    for(const dx of [-.54,0,.54]){
      const h=dx?1.22:2;
      landmark(4,new T.CylinderGeometry(.25,.32,h,8),0xab9ec9,x+dx,h/2,z);
      landmark(4,new T.ConeGeometry(.4,1,8),0x5578ae,x+dx,h+.47,z);
      landmark(4,new T.TorusGeometry(.29,.048,5,12),0xffc978,x+dx,h,z).rotation.x=Math.PI/2;
      landmark(4,new T.BoxGeometry(.1,.35,.08),0xffba47,x+dx,h-.3,z+.25).material.emissive.setHex(0xffac37);
      // 궁전: 탑 꼭대기 깃발
      landmark(4,new T.CylinderGeometry(.015,.015,.42,4),0x8a7a5a,x+dx,h+1.15,z);
      landmark(4,new T.BoxGeometry(.24,.13,.02),dx?0xe85a7a:0xffc94a,x+dx+.13,h+1.28,z).rotation.y=.25;
    }
  }
  const pins={};
  const costs=make('div','','maze-costs');layer.append(costs);
  for(const [id,point] of Object.entries(locations)){
    const pin=button('',()=>moveTo(id),'maze-pin');
    pin.dataset.node=id;
    pin.setAttribute('aria-label',point[3]);
    layer.append(pin);pins[id]=pin;
  }
  function activeEdges(){return stage.paths.map(index=>made[index])}
  function offers(){
    return activeEdges().filter(edge=>edge.a===at||edge.b===at).map(edge=>({
      edge,id:edge.a===at?edge.b:edge.a,forward:edge.a===at,
    }));
  }
  const goalId=()=>stage.goal??'goal';
  const extent=()=>stage.extent??[7.7,5.55];
  const locationName=id=>id===goalId()&&stage.goalName?stage.goalName:
    id==='goal'&&stage.goal?'오래된 광장':locations[id][3];
  function lockReason(option){
    if(option?.id===goalId()&&stage.seals?.some(id=>!collected.includes(id)))return '봉인 필요';
    if(!option)return '';
    const index=made.indexOf(option.edge),kind=mechanic(index);
    if(broken.includes(index))return '무너진 다리';
    if(kind==='lava'&&lavaHot())return '용암이 흘러요';
    if(kind==='star'&&!gem)return '별빛 문 · 보석 필요';
    const chest=option.id===goalId();
    if(!key&&(option.edge.gate&&stage.gate||chest&&stage.lockChest))return '열쇠 필요';
    if(chest&&stage.requireGem&&!gem)return '보석 필요';
    return '';
  }
  const locked=option=>Boolean(lockReason(option));
  let deckCache;
  function setCamera(){
    deckCache=null;
    views.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===(top?1:0))));
    field.classList.toggle('valley',vista);
    trails.hidden=!vista;
    surface.hidden=vista||!flat;
    if(renderer){
      const canvas=renderer.domElement;
      canvas.hidden=flat;
      if(vista&&canvas.parentNode!==avatar)avatar.append(canvas);
      if(!vista&&canvas.parentNode!==field)field.prepend(canvas);
    }
    const narrow=field.clientWidth<630;
    camera.position.set(top?0:narrow?2.3:5.3,top?18:narrow?22:16,top?.01:14);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const width=field.clientWidth,height=field.clientHeight;
    if(!width||!height)return;
    const aspect=width/height;
    const frame=new T.Box2();
    // Fit the visible platforms and the upper mountain silhouette in camera space.
    for(const x of [-8,10.65]){
      for(const z of [-8.96,6.7]){
        const base=new T.Vector3(x,-.95,z).applyMatrix4(camera.matrixWorldInverse);
        const turf=new T.Vector3(x,.65,z).applyMatrix4(camera.matrixWorldInverse);
        frame.expandByPoint(base);frame.expandByPoint(turf);
      }
    }
    for(const [x,z,height,width] of ranges){
      for(const offset of [-width,width]){
        frame.expandByPoint(new T.Vector3(x+offset,height+.65,z).applyMatrix4(camera.matrixWorldInverse));
      }
    }
    const size=frame.getSize(new T.Vector2()),center=frame.getCenter(new T.Vector2());
    const w=Math.max(size.x,size.y*aspect)/2+.64,h=w/aspect;
    Object.assign(camera,{left:center.x-w,right:center.x+w,top:center.y+h,bottom:center.y-h});
    camera.updateProjectionMatrix();
    clearLanes(width,height);
    surface.width=width;surface.height=height;
    if(renderer&&!flat){
      if(vista){renderer.setPixelRatio(1);renderer.setSize(192,192,false);return}
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
      renderer.setSize(width,height,false);
    }
  }
  // Test the projected silhouette, not just the trunk. Re-evaluate after rotation or resize.
  function clearLanes(width,height){
    const unit=width/(camera.right-camera.left);
    const scale=vista?Math.min(136,Math.max(78,innerWidth*.12)):unit*3.15;
    const lanes=[],roads=[];
    for(const {curve} of activeEdges()){
      const count=Math.max(32,Math.ceil(curve.getLength()*12));
      for(let i=0;i<=count;i++){
        const [x,y]=screen(curve.getPointAt(i/count));
        const pin=i===0||i===count?(width<580?21:28):Math.max(5,unit*.34);
        // 나무는 루미 몸이 가려지지 않을 만큼만 떨어뜨리고, 낮은 꽃·돌은 길 바로 옆까지 놓아요.
        const half=Math.max(pin,.22*scale);
        lanes.push([x-half,y-Math.max(pin,.66*scale),x+half,y+pin,y]);
        const low=Math.max(pin*.7,.135*scale);
        roads.push([x-low,y-low,x+low,y+low]);
      }
    }
    // Bucket the projected road and moving actor envelopes instead of rescanning
    // thousands of path samples for every candidate on later maps.
    function bucket(boxes){
      const map=new Map();
      for(const box of boxes)for(let i=box[0]>>5;i<=box[2]>>5;i++){
        if(!map.has(i))map.set(i,[]);
        map.get(i).push(box);
      }
      return map;
    }
    const buckets=bucket(lanes),roadBuckets=bucket(roads);
    function test(map,[l,t,r,b],front=false){
      if(l<0||t<0||r>width||b>height)return false;
      for(let i=l>>5;i<=r>>5;i++){
        const list=map.get(i);
        // front: 길보다 뒤쪽(화면 위)에 밑동이 있는 물체는 루미를 가릴 수 없으니 통과시켜요.
        if(list)for(const box of list)if(box[0]<r&&l<box[2]&&box[1]<b&&t<box[3]&&(!front||b>box[4]-4))return false;
      }
      return true;
    }
    const clear=rect=>test(buckets,rect,true)&&test(roadBuckets,rect);
    clear.low=rect=>test(roadBuckets,rect);
    if(vista){
      for(const {el,x,y} of scenery){
        const w=width*.1;
        el.style.display=!(stage===mazeStages[40]&&x===.75)&&clear([x*width-w/2,y*height-.86*w,x*width+w/2,y*height+.14*w])?'block':'none';
      }
      return;
    }
    const objects=[...landmarks[stage.chapter??0],...village.userData.props,...firs];
    const region=stage.chapter??0;
    seed=(Number(select.value)+1)*7919;
    const occupied=[];
    // The ridge uses the same projected clearance test as the village.
    for(const [i,peak] of peaks.entries()){
      const box=peak.userData.bounds??=new T.Box3().setFromObject(peak);
      const projected=new T.Box2();
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])
        projected.expandByPoint(new T.Vector2(...screen(new T.Vector3(x,y,z))));
      const rect=[projected.min.x,projected.min.y,projected.max.x,projected.max.y];
      peak.visible=(!region||![0,4,7,8].includes(i))&&clear(rect);
      if(peak.visible)occupied.push(rect);
    }
    shadeBanks.forEach(paint=>paint());
    const [ox,oy]=screen(new T.Vector3());
    const [ux,uy]=screen(new T.Vector3(1,0,0));
    const [vx,vy]=screen(new T.Vector3(0,0,1));
    let seeded=false;
    for(const obj of objects){
      if(!seeded&&obj.userData.canopy){
        populate(region,clear,occupied,unit);
        seeded=true;
      }
      obj.visible=false;
      if(obj.userData.inside===false)continue;
      const box=obj.userData.bounds??=new T.Box3().setFromObject(obj);
      const projected=new T.Box2();
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
        projected.expandByPoint(new T.Vector2(...screen(new T.Vector3(x,y,z))));
      }
      const {min,max}=projected;
      const center=box.getCenter(new T.Vector3());
      const jitter=random()*Math.PI*2;
      const candidates=[[0,0]];
      // 안쪽 건물은 뒤쪽 줄로 보내지 않고 그 근처에서 크기를 줄여 가며 자리를 찾아요.
      if(!obj.userData.canopy&&!obj.userData.inner)for(const x of [-5.92,-2.65,3.21,6.31,8.76])
        if(center.x*x>0)candidates.push([x-center.x,-7.43-center.z]);
      // Search outward on the same bank before omitting an obstructing prop.
      if(!obj.userData.base){
        for(const r of [.85,1.65,2.55,3.45,4.4])for(let j=0;j<12;j++)
          candidates.push([r*Math.cos(j*Math.PI/6+jitter),r*Math.sin(j*Math.PI/6+jitter)]);
      }
      // Keep the region recognisable even when later routes occupy both banks.
      const regional=landmarks[stage.chapter??0].includes(obj);
      if(regional&&!obj.userData.inner)for(const x of [-6.7,-4.3,-2.25,2.4,5.8,7.5,9.3])
        if(center.x*x>0)for(const z of [-7.92,-7.1,-5.08,-6.23])candidates.push([x-center.x,z-center.z]);
      if(obj.userData.inner){
        // 판 전체를 1.1칸 간격으로 훑어, 원래 자리에서 가까운 빈자리부터 시도해요.
        const grid=[];
        for(let gx=-7;gx<=10;gx+=1.1)for(let gz=-6.2;gz<=5.6;gz+=1.1)grid.push([gx-center.x,gz-center.z]);
        grid.sort((p,q)=>Math.hypot(p[0],p[1])-Math.hypot(q[0],q[1]));
        candidates.splice(0,candidates.length,...grid);
      }
      const foot=screen(new T.Vector3(center.x,box.min.y,center.z));
      search:for(const shrink of (obj.userData.base?[1]:obj.userData.inner?[.7,.55,.44,.36]:regional?[1,.72,.51,.37]:[1,.72,.51]))for(const [dx,dz] of candidates){
        if(dx||dz){
          if(box.min.z+dz< (regional?-8.74:-8.56)||box.max.z+dz>6.16)continue;
          if(center.x<0?box.min.x+dx< -7.57||box.max.x+dx> -1.42:box.min.x+dx<1.52||box.max.x+dx>10.22)continue;
          if(!regional&&ranges.some(([x,z,,r])=>Math.hypot(center.x+dx-x,center.z+dz-z)<r+.55))continue;
        }
        const sx=dx*(ux-ox)+dz*(vx-ox),sy=dx*(uy-oy)+dz*(vy-oy);
        const ax=sx+(1-shrink)*foot[0],ay=sy+(1-shrink)*foot[1];
        const rect=[min.x*shrink+ax,min.y*shrink+ay,max.x*shrink+ax,max.y*shrink+ay];
        if(rect[0]<1||rect[1]<1||rect[2]>width-1||rect[3]>height-1||occupied.some(([a,b,c,d])=>a<rect[2]&&b<rect[3]&&c>rect[0]&&d>rect[1])||!clear(rect))continue;
        obj.scale.setScalar(shrink);
        obj.position.set(dx+center.x*(1-shrink),box.min.y*(1-shrink),dz+center.z*(1-shrink));
        obj.visible=true;occupied.push(rect);break search;
      }
    }
    if(!seeded)populate(region,clear,occupied,unit);
    if(renderer)renderer.shadowMap.needsUpdate=true;
  }
  // Normalized picture-map river centres, sampled every 10% of image height.
  // Draw paths, tap targets, the bridge deck and Lumi in the same coordinates.
  const riverProfiles=[
    [.61,.56,.62,.65,.57,.59,.64,.61,.50,.47,.51],
    [.61,.55,.61,.63,.55,.52,.60,.58,.44,.43,.47],
    [.60,.56,.64,.65,.60,.59,.64,.62,.49,.48,.54],
    [.60,.54,.59,.63,.55,.52,.57,.56,.47,.42,.46],
    [.60,.54,.58,.63,.55,.52,.60,.60,.48,.42,.47],
  ];
  function riverX(y){
    const profile=riverProfiles[stage.chapter??0];
    const row=Math.max(0,Math.min(10,y*10)),i=Math.min(9,Math.floor(row));
    return profile[i]+(row-i)*(profile[i+1]-profile[i]);
  }
  function screen(p){
    if(vista){
      const width=field.clientWidth,height=field.clientHeight;
      const far=stage.extent;
      const y=far ? .59+p.z*.054 : .61+p.z*.078;
      const x=.49+p.x*(p.x<0 ? (far ? .051 : .064) : (far ? .043 : .069));
      const influence=Math.max(0,Math.min(1,(.45-Math.abs(x-.49))/.35));
      return [width*(x+influence*(riverX(y)-.49)),height*(y-(p.y-.64)*.068)];
    }
    const v=p.clone().project(camera);
    return [(v.x+1)*field.clientWidth/2,(1-v.y)*field.clientHeight/2];
  }
  function plot(element,p){
    const [x,y]=screen(p);
    element.style.left=x+'px';element.style.top=y+'px';
  }
  function drawTrails(nearby){
    const w=field.clientWidth,h=field.clientHeight;
    const scale=Math.min(2,devicePixelRatio||1);
    trails.width=Math.round(w*scale);trails.height=Math.round(h*scale);
    const ctx=trails.getContext('2d');
    ctx.scale(scale,scale);
    const unit=Math.max(.64,Math.min(1.25,w/850));
    const edges=activeEdges();
    function stroke(path,width,color,dash=[]){
      ctx.strokeStyle=color;ctx.lineWidth=width*unit;
      ctx.setLineDash(dash.map(n=>n*unit));ctx.stroke(path);
    }
    for(const edge of edges){
      const offer=nearby.find(o=>o.edge===edge);
      const active=offer&&!locked(offer)&&!done;
      const path=new Path2D();
      const samples=edge.curve.getPoints(64).map(screen);
      samples.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
      ctx.lineCap='round';
      const width=edges.length>18?5:9;
      stroke(path,width+4,'#24170799');
      stroke(path,width+1,'#906034');
      stroke(path,width,active?'#ffe3a3':'#c99c64');
      stroke(path,width*.58,active?'#fff4b9':'#f4d698',[1,5]);
      if(edge.a!==edge.b&&locations[edge.a][0]*locations[edge.b][0]<0){
        const bridge=new Path2D();
        let began=false;
        for(const [x,y] of samples){
          if(Math.abs(x/w-riverX(y/h))>.062)continue;
          if(!began)bridge.moveTo(x,y);else bridge.lineTo(x,y);
          began=true;
        }
        ctx.lineCap='butt';
        stroke(bridge,22,'#180f09ee');stroke(bridge,19,'#ba8543');
        stroke(bridge,16,'#48260e');stroke(bridge,15,'#dfa760',[4,1.5]);
        stroke(bridge,12,'#ffdc94aa',[1,4.5]);
      }
    }
    drawFlyovers(ctx,unit);
  }
  function drawFlyovers(ctx,unit){
    deckCache??=crossings(activeEdges().map(edge=>edge.curve.getPoints(64).map(screen)));
    for(const {x,y,angle} of deckCache)drawDeck(ctx,x,y,angle,unit);
  }
  function drawFallback(){
    const ctx=surface.getContext('2d');
    if(!ctx)return;
    const w=surface.width,h=surface.height;
    ctx.fillStyle='#163b38';ctx.fillRect(0,0,w,h);
    function polygon(points,color){
      ctx.beginPath();
      points.forEach((p,i)=>{const [x,y]=screen(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    const [mapX,mapZ]=extent();
    polygon([[-mapX,0,-mapZ],[mapX,0,-mapZ],[mapX,0,mapZ],[-mapX,0,mapZ]].map(p=>new T.Vector3(...p)),'#23674e');
    for(const [x,z,h] of [[-6,-4,2.2],[-3.3,-4.8,1.7],[2.8,-4.6,2.5],[5.75,-4.2,2.8]]){
      polygon([new T.Vector3(x-1.3,0,z),new T.Vector3(x,h,z),new T.Vector3(x+1.3,0,z)],'#405265');
    }
    function path(curve,color,width){
      ctx.beginPath();
      for(let i=0;i<=30;i++){
        const [x,y]=screen(curve.getPoint(i/30));i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    const unit=w/28;
    path(river,'#279bbf',unit*2.3);
    for(const i of stage.paths){
      const edge=made[i],kind=mechanic(i);
      if(broken.includes(i)||kind==='lava'&&lavaHot()){path(edge.curve,kind==='lava'?'#ff5a1e':'#6e5444',Math.max(5,unit*.62));continue}
      path(edge.curve,edge.gate?'#be945b':{fragile:'#a07a55',ice:'#bfe8ff',lava:'#e8a46c',star:'#d9c4ff'}[kind]??'#e8c68a',Math.max(5,unit*.62));
    }
    drawFlyovers(ctx,Math.max(.55,w/880));
  }
  // World-space footprints render with the map, behind the walking character.
  const footprintCanvas=document.createElement('canvas');
  footprintCanvas.width=footprintCanvas.height=128;
  const ink=footprintCanvas.getContext('2d');
  ink.scale(2,2);
  const halo=ink.createRadialGradient(32,32,18,32,32,32);
  halo.addColorStop(0,'#ffe78ccc');halo.addColorStop(1,'#ffe78c00');
  ink.fillStyle=halo;ink.fillRect(0,0,64,64);
  ink.fillStyle='#2f6b4f';ink.strokeStyle='#fff6c8';ink.lineWidth=3;
  ink.beginPath();ink.arc(32,32,21,0,Math.PI*2);ink.fill();ink.stroke();
  ink.fillStyle='#fff2b6';
  for(const [x,y,angle] of [[25,27,-.26],[39,37,.27]]){
    ink.beginPath();ink.ellipse(x,y,4.2,7.5,angle,0,Math.PI*2);ink.fill();
    ink.beginPath();ink.arc(x-2,y-9.5,2.6,0,Math.PI*2);ink.fill();
  }
  const footMap=new T.CanvasTexture(footprintCanvas);footMap.colorSpace=T.SRGBColorSpace;
  const footMaterial=new T.SpriteMaterial({map:footMap,transparent:true,depthWrite:false,depthTest:false});
  const worldFeet=new Map();
  for(const id of Object.keys(pins)){
    const foot=new T.Sprite(footMaterial);foot.visible=false;foot.scale.set(1,1,1);
    scene.add(foot);worldFeet.set(id,foot);
  }
  function draw(position){
    if(!stage)return;
    for(const bar of bridgeGate)bar.visible=Boolean(stage.gate&&!key);
    const nearby=offers();
    const ready=nearby.some(offer=>offer.id===goalId()&&!locked(offer)&&(!stage.limit||spent+offer.edge.cost<=stage.limit))&&!travel&&!done;
    chestBody.material.emissive.setHex(ready?0x773609:0x000000);
    lid.material.emissive.setHex(ready?0x9c4c12:0x000000);
    if(renderer&&(stage.lava||stage.fragile||stage.star))renderer.shadowMap.needsUpdate=true;
    for(const i of stage.paths){
      const edge=made[i],option=nearby.find(item=>item.edge===edge);
      edge.path.material.color.setHex(!option||done?0xd4b280:locked(option)?0xbb8357:0xffdd9e);
      styleEdge(edge,i);
    }

    for(const btn of views)btn.disabled=!!travel;
    if(vista)drawTrails(nearby);
    else if(flat)drawFallback();
    const adjacent=new Map(offers().map(offer=>[offer.id,offer]));
    const points=new Set(activeEdges().flatMap(edge=>[edge.a,edge.b]));
    for(const [id,pin] of Object.entries(pins)){
      pin.hidden=!points.has(id)||(id!==goalId()&&(id===at&&!travel||!adjacent.has(id)&&!stage.seals?.includes(id)&&id!=='key'&&id!=='peak'));
      const offer=adjacent.get(id);
      pin.disabled=!offer||Boolean(travel)||done;
      pin.classList.toggle('maze-pin-active',Boolean(offer)&&!travel&&!done);
      pin.classList.toggle('maze-pin-locked',Boolean(offer)&&locked(offer));
      const seal=stage.seals?.includes(id)&&!collected.includes(id);
      pin.classList.toggle('seal',!!seal);
      pin.setAttribute('aria-label',locationName(id)+(offer?' · '+offer.edge.cost+'걸음'+(locked(offer)?' · '+lockReason(offer):''):''));
      const target=id===goalId()?'chest':seal?'seal':id==='peak'&&!gem?'gem':id==='key'&&!key?'key':'';
      pin.dataset.mark=target;
      pin.classList.toggle('chest-ready',target==='chest'&&ready);
      const worldChest=target==='chest'&&!flat&&!vista&&actor?.ready;
      const foot=worldFeet.get(id);
      const worldFoot=!target&&offer&&!locked(offer)&&!travel&&!done&&!flat&&!vista;
      foot.visible=Boolean(worldFoot);
      foot.position.copy(node(id));foot.position.y+=.12;
      pin.classList.toggle('world-foot',Boolean(worldFoot));
      pin.classList.toggle('mesh-chest',Boolean(worldChest));
      pin.classList.toggle('opening',target==='chest'&&chestOpening);
      pin.classList.toggle('opened',target==='chest'&&!chestOpening&&chestStart!==null);
      pin.replaceChildren();
      if(target==='chest'&&!worldChest)pin.innerHTML='<span class="chest-box"><i></i></span>';
      else if(target!=='chest'&&offer&&!travel&&!done){
        pin.innerHTML=locked(offer)?'<i class="lumi-icon i1f512" aria-hidden="true"></i>':'<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M10 4c4 0 5 7 3 11-1 3-6 3-7 0C3 11 6 4 10 4Zm10 9c4-1 7 6 7 10 0 5-5 5-7 2-3-4-3-11 0-12Z"/></svg>';
      }else if(target==='key')pin.innerHTML='<i class="lumi-icon i1f5dd" aria-hidden="true"></i>';
      else if(target==='gem'||target==='seal')pin.innerHTML='<i class="lumi-icon i1f48e" aria-hidden="true"></i>';
      const junction=activeEdges().filter(e=>e.a===id||e.b===id).length>=3;
      pin.classList.toggle('junction',junction);
      if(junction)pin.setAttribute('aria-label',pin.getAttribute('aria-label')+' · 갈림길');
      const anchor=target==='chest'?chestPoint():node(id);
      if(target!=='chest'&&offer)anchor.y+=.04;
      if(target==='chest'&&worldChest)anchor.y+=.44;
      plot(pin,anchor);
    }
    costs.replaceChildren(...(travel||done?[]:nearby.map(({edge})=>{
      const chip=make('span',String(edge.cost),'maze-cost');
      const [x,y]=screen(edge.curve.getPointAt(.5));
      chip.style.left=x+'px';chip.style.top=(y-5)+'px';
      return chip;
    })));
    if(!vista&&!flat){
      try{actor.cache(scene,camera)}
      catch{fallback();draw();return}
    }
    drawAvatar(position??travel?.position??goalApproach??node(at));
  }
  function setStatus(message){
    const count=stage.limit?'남은 걸음 '+Math.max(0,stage.limit-spent)+' / '+stage.limit:spent+'걸음 이동';
    status.textContent=[message,count,stage.seals?"봉인 "+collected.length+"/"+stage.seals.length+" "+stage.seals.filter(x=>!collected.includes(x)).map(locationName).join(" "):"",stage.key?(key?'열쇠 있음':'열쇠 없음'):'',stage.gem?(gem?'보석 1 / 1':'보석 0 / 1'):''].filter(Boolean).join(' · ');
  }
  // 용암길이 막혀 있으면 1걸음을 쓰고 한 번 기다릴 수 있어요(용암이 식어요).
  function canWait(){return !done&&offers().some(offer=>mechanic(made.indexOf(offer.edge))==='lava'&&lavaHot())}
  function wait(){
    if(travel||done||!canWait())return;
    if(stage.limit&&spent+1>stage.limit){setStatus('남은 걸음이 없어 기다릴 수 없어요');return}
    spent++;moves++;
    setStatus('용암이 식었어요. 이제 지나갈 수 있어요');
    checkpoint();setChoices();draw();
  }
  function setChoices(){
    choices.replaceChildren(...offers().map(({id,edge,forward})=>{
      const offer={id,edge,forward};
      const why=locked(offer)?lockReason(offer):'';
      const control=button(locationName(id)+' · '+edge.cost+'걸음'+(why?' · '+(why==='열쇠 필요'||why==='봉인 필요'||why==='보석 필요'?'🔒':why):''),()=>moveTo(id));
      control.disabled=Boolean(travel)||done;
      return control;
    }));
    if(canWait()){
      const control=button('용암이 식을 때까지 기다리기 · 1걸음',wait,'maze-wait');
      control.disabled=Boolean(travel);
      choices.append(control);
    }
  }
  function finish(won){
    done=true;checkpoint();setChoices();draw();
    showVictory({
      title:won?'보물을 찾았어요!':'걸음이 부족해요',
      detail:won?'보물 상자에 '+spent+'걸음 만에 도착했어요.'+(stage.gem?(gem?' 전망대 보석도 찾았어요!':' 전망대 보석은 다음에 도전해요.'):''):
        '남은 걸음으로 이어진 길을 갈 수 없어요. 출발 전에 지름길과 열쇠를 살펴보세요.',
      kind:won?'win':'loss',icon:won?'🎁':'⌛',sound:sound(),
      restartMatch:reset,changeDifficulty:()=>openResultSelect(select),difficultyText:'단계 바꾸기',againText:'다시 도전',question:'같은 정원을 다시 탐험할까요?',reviewText:'지도 살펴보기',
      reward:{puzzle:true,level:select.selectedIndex+1,id:'maze',
        stars:won&&stage.seals?1+(spent<=stage.starLimit+1)+(spent<=stage.starLimit):won?1+(!stage.gem||gem)+(spent<=mazeStarLimit(stage)):0},
    });
  }
  function arrive(id){
    rest=performance.now();joy=id==='key'&&!key||id==='peak'&&!gem||stage.seals?.includes(id)&&!collected.includes(id);
    if(joy)setTimeout(()=>playSfx('pickup'),120);
    travel=null;at=id;
    if(id==='key'&&renderer)renderer.shadowMap.needsUpdate=true;
    if(id==='key')key=true;
    if(id==='peak')gem=true;
    if(stage.seals?.includes(id)&&!collected.includes(id))collected.push(id);
    placeSound();
    setStatus(id==='key'?'열쇠를 얻었어요':id==='peak'?'보석을 찾았어요':locationName(id)+'에 도착');
    if(id===goalId()){openChest();return}
    if(stage.limit&&!offers().some(offer=>!locked(offer)&&spent+offer.edge.cost<=stage.limit)&&!(canWait()&&spent+1<=stage.limit)){finish(false);return}
    checkpoint();setChoices();draw();
  }
  function moveTo(id){
    if(travel||done)return;
    const option=offers().find(offer=>offer.id===id);
    if(option?.id===goalId()&&stage.seals?.some(id=>!collected.includes(id)))return '봉인 필요';
    if(!option)return;
    if(locked(option)){
      playSfx('nope');
      const why=lockReason(option);
      setStatus({'봉인 필요':'금빛 봉인을 모두 모아야 해요','보석 필요':'먼저 전망대 보석을 찾아요','무너진 다리':'다리가 무너져서 다시 건널 수 없어요',
        '용암이 흘러요':'지금은 용암이 흘러요. 다른 길로 가거나 한 번 기다려요','별빛 문 · 보석 필요':'별빛 문은 전망대 보석이 있어야 열려요'}[why]??'먼저 열쇠를 찾아요');
      return;
    }
    if(stage.limit&&spent+option.edge.cost>stage.limit){playSfx('nope');setStatus('이 길은 남은 걸음으로 갈 수 없어요');return}
    spent+=option.edge.cost;moves++;
    const crossed=made.indexOf(option.edge);
    if(mechanic(crossed)==='fragile'&&!broken.includes(crossed))broken.push(crossed);
    const curve=option.edge.curve;
    const distance=id===goalId()?Math.max(.45,1-.95/curve.getLength()):1;
    // 반올림 때문에 u가 1을 살짝 넘으면 곡선 끝을 벗어나 멈추므로 0~1로 묶어요.
    const pathPoint=u=>{u=Math.min(1,Math.max(0,u));return curve.getPointAt(Math.min(1,Math.max(0,option.forward?u*distance:1-u*distance)))};
    goalApproach=id===goalId()?pathPoint(1):undefined;
    if(!smooth()){arrive(id);return}
    const picture=vista||flat;
    travel={id,position:pathPoint(0),sample:journey(pathPoint,picture?screen:p=>[p.x,p.z],picture?avatar.offsetWidth/2.72:1.245)};
    setChoices();setStatus('이동 중');draw();
  }
  function reset(){
    chestStart=null;chestOpening=false;lastChestFrame=0;goalApproach=undefined;celebration.hidden=true;prize.visible=false;hinge.rotation.x=0;
    cancelAnimationFrame(frame);rest=last=yaw=0;frame=requestAnimationFrame(tick);
    if(renderer)renderer.shadowMap.needsUpdate=true;
    stage=mazeStages[Number(select.value)];at='start';spent=0;key=false;gem=false;done=false;travel=null;
    collected=[];broken=[];moves=0;
    if(backup){({at,spent,key,gem,collected}=backup);broken=backup.broken??[];moves=backup.moves??0;backup=null}
    checkpoint();
    arrangeRoads();
    loot.position.copy(chestPoint());
    const chapter=stage.chapter??0;
    field.dataset.region=chapter;
    for(const patch of turf)patch.material.color.setHex([0x83b766,0xaebb77,0xb8e0db,0xb79767,0x8293b0][chapter]);

    // Make room on the ridge for the local towers, arches and ice spires.
    peaks.forEach((peak,i)=>peak.visible=!chapter||![0,4,7,8].includes(i));
    landmarks.forEach((parts,i)=>parts.forEach(part=>part.visible=i===chapter));
    const art=useGroundArt(chapter);
    for(const mesh of turf)mesh.material.color.setHex(art?0xffffff:[0x98c976,0xd6b878,0xd2eaf8,0x8c7469,0xa99ad6][chapter]);
    pool.material.color.setHex([0xc4daf2,0xf0d6b2,0xc8def2,0xf0c8b4,0xd6d0f2][chapter]);
    // 판 옆면도 지역에 맞춰요: 흙, 사암, 얼음, 현무암, 궁전 석재.
    // 산도 지역 빛깔로 물들여요(정점 색에 곱해져요).
    for(const peak of peaks)peak.material.color.setHex([0xffffff,0xf3d9b0,0xdcecff,0x9a7f78,0xd4cbf2][chapter]);
    island.material.color.setHex([0xa95d54,0xb98a55,0x9cc3e2,0x4e3f3c,0x8a7fb8][chapter]);
    summit.material.color.setHex([0x669042,0xc29a58,0xe6f1fb,0x5e4c48,0x8f7fc4][chapter]);
    for(const mesh of [water,waterLip])mesh.material.color.setHex([colors.water,0x3f9e98,0x74bfe2,0xe8682c,0x6f83cf][chapter]);
    shadeGround(Number(select.value),chapter,art);
    scene.background=skyFor(chapter);
    sun.color.set([0xffebd5,0xffd399,0xc3ebff,0xff9664,0xbfbaff][chapter]);
    made.forEach((edge,i)=>edge.cost=stage.costs?.[i]??routes[i][2]);
    const use=new Set(stage.paths);

    for(const rock of extraCrossing)rock.visible=use.has(26);
    for(const [i,edge] of made.entries())edge.path.visible=edge.outline.visible=edge.paving.visible=use.has(i);
    for(const tile of bridgeTiles)tile.visible=use.has(4);
    for(const rock of fordRocks)rock.visible=use.has(6);
    tip.textContent=(stage.chapter?'갈림길 표지에서만 방향을 바꿀 수 있어요. 나무다리 위에서는 그대로 건너요. ':'')+stage.tip+(stage.limit?' · 완주 '+stage.limit+'걸음 이내 / 별 3개 '+(stage.gem?'보석을 챙겨 ':'')+mazeStarLimit(stage)+'걸음 이내':'');setStatus(at==='start'?'출발':locationName(at)+'에서 이어하기');setCamera();setChoices();draw();
  }
  select.onchange=reset;
  const observer=new ResizeObserver(()=>{setCamera();draw()});
  observer.observe(field);
  if(backup)select.value=backup.level;else select.selectedIndex=slot("maze-level").read()??(document.getElementById("journeyMode").value==="knight"?10:0);
  showStageLocks(select,availableStages(profileState().stars,'maze',select.options.length),select.selectedIndex);
  reset();
  return ()=>{
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();
    scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
    actor?.dispose();renderer?.dispose();
    renderer?.forceContextLoss();
  };
}

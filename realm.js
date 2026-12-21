import {state,levelOf} from './kingdom.js';
import {nextChallenge} from './adventure.js';
import {sprite} from './lumi-art.js';
import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {miniature,tower,garden,village,skyBadge,blossom,matte,studioLighting} from './clay-3d.js';
import {smooth} from './lumi-motion.js';
import {stageActor} from './lumi-stage.js';
import {slot} from './journey.js';

const games=[
 ['chess','체스','새벽 종탑 안뜰',0x99bed2,0xf8eddd],
 ['reversi','리버시','해달 정원',0x9a9fdb,0xf2b48c],
 ['gomoku','오목','다섯송이 꽃밭',0xbed18f,0xf2b8c6],
 ['go','바둑','대숲 연못',0x85a778,0x8fc7c2],
 ['janggi','장기','기와골 한옥 마을',0x6e8cab,0xd2a867],
 ['workshop','보석 공방','호박등 광산 공방',0xbc8069,0xd9893b],
 ['maze','보물 미로','별등 탐험길',0xaed4bf,0xffe08a],
 ['memory','짝맞추기','별먼지 다락방',0xc59588,0xead9b8]
];
const signs=[['map','모험 지도'],['daily','오늘의 퍼즐'],['kingdom','내 왕국']];
const by=id=>document.getElementById(id),home=by('roomEntrance'),lobby=by('lobby');
const elm=(tag,cls,parent,text)=>{
 const el=document.createElement(tag);el.className=cls;el.textContent=text??'';parent.append(el);return el;
};
const board=elm('section','realm',home),map=elm('section','realm-map',board);
map.setAttribute('aria-label','루미의 왕국 지도');
const frame=elm('div','realm-frame',map),hero=elm('div','realm-hero',frame);
hero.setAttribute('aria-hidden','true');
const bar=elm('footer','realm-bar',board),list=elm('button','realm-list',bar,'게임 목록');
const tip=elm('span','realm-tip',bar,'가고 싶은 동네를 눌러 봐!');
tip.setAttribute('aria-live','polite');
const dialog=elm('dialog','realm-menu',home),menu=elm('div','realm-grid',dialog);
dialog.setAttribute('aria-label','게임 목록');
const close=elm('button','realm-close',dialog,'닫기');
close.onclick=()=>dialog.close();list.onclick=()=>travel?finish(travel.id):dialog.showModal();
function enter(id){
 dialog.close();
 if(signs.some(([k])=>k===id))return document.querySelector('.'+id+'-door').click();
 const card=document.querySelector('#lobby [data-game="'+id+'"]');
 if(card){card.click();by('resumeBoard').click()}
 else document.querySelector('#lobby [data-activity="'+id+'"]').click();
}
const buttons=new Map(), props=new Map();
for(const [id,name,place,color] of [...games,...signs]){
 const b=elm('button',place?'realm-place':'realm-sign',frame);
 b.dataset.place=id;
 if(place){
   b.style.setProperty('--local','#'+color.toString(16));
   elm('strong','',b,name);elm('small','',b,place);
 }else b.textContent=name;
 if (id==='kingdom'||id==='daily'||id==='map') {
   const prop=elm('span','realm-prop '+id,b);
   prop.setAttribute('aria-hidden','true');
   props.set(id,prop);
 }
 let lastTouch = -Infinity;
 b.addEventListener('pointerup',event=>{
   if(event.pointerType!=='touch'||!event.isPrimary)return;
   const hit=document.elementFromPoint(event.clientX,event.clientY);
   if(hit?.closest('[data-place]')!==b)return;
   lastTouch=performance.now();
   go(id);
 });
 b.onclick=event=>{
   if(event.detail&&performance.now()-lastTouch<450)return;
   go(id);
 };
 buttons.set(id,b);
 const shortcut=elm('button','',menu,name);shortcut.onclick=()=>finish(id);
}

const vec=(x,z,y=.07)=>new T.Vector3(x,y,z);
const TAU=Math.PI*2;
// Roads and traversals share the maze's curved, bidirectional graph structure.
function plan(tall){
 const points={plaza:vec(0,0)},roads=[];
 const locations=tall?[[-4,-9],[4,-9],[-4.4,3],[4.4,3],[-4.4,-3.45],[4.4,-3.45],[-4,8.3],[4,8.3]]:
   [[-8.36,-5.08],[-2.88,-5.36],[2.88,-5.36],[8.36,-5.08],[-9,.37],[9,.37],[-5.64,5.35],[5.64,5.35]];
 const nodes=tall?{north:[0,-6.1],south:[0,6.05],west:[-1.7,0],east:[1.7,0]}:
   {north:[0,-2.5],south:[0,3.1],west:[-5.6,-1.33],east:[5.6,-1.33]};
 for(const [id,[x,z]] of Object.entries(nodes))points[id]=vec(x,z);
 games.forEach(([id],i)=>{
   const [x,z]=locations[i];
   points[id]=vec(x-Math.sign(x)*(tall?1.83:1.92),z+(z<0?.95:-.84));
 });
 points.map=vec(...(tall?[0,-4.2]:[-3.65,1.94]));
 points.daily=vec(...(tall?[0,3.36]:[3.65,1.94]));
 points.kingdom=vec(0,tall?10:7.33);
 function road(a,b,bend=0){
   const p=points[a],q=points[b],mid=p.clone().lerp(q,.5);
   mid.x+=bend*(q.z-p.z);mid.z-=bend*(q.x-p.x);
   const curve=new T.CatmullRomCurve3([p,mid,q]);
   roads.push({a,b,curve,cost:curve.getLength()});
 }
 for(const k of ['west','east'])road('plaza',k,.06);
 if(tall){
   road('plaza','map');road('map','north');road('plaza','daily');road('daily','south');
 }else{
   road('plaza','north');road('plaza','south');
   road('plaza','map',.12);road('plaza','daily',-.12);
 }
 road('south','kingdom');
 const hubs=tall?['north','north','west','east','west','east','south','south']:['west','north','map','daily','west','east','south','south'];
 games.forEach(([id],i)=>road(hubs[i],id,i%2?.1:-.1));
 // Anchor the props to the open lawn beside the central paths.
 // Keep the approach nodes unchanged for walking and saved locations.
 const signs=tall?{map:vec(-1.67,-4.87),daily:vec(1.78,4.62)}
   :{map:vec(-2.8,.17),daily:vec(2.9,.45)};
 return {points,roads,locations,signs};
}
function route(from,to){
 const queue=[{key:from,cost:0,steps:[]}],visited=new Set();
 while(queue.length){
   queue.sort((a,b)=>a.cost-b.cost);
   const {key,cost,steps}=queue.shift();
   if(key===to)return steps;
   if(visited.has(key))continue;
   visited.add(key);
   for(const e of graph.roads)if(e.a===key||e.b===key){
     const forward=key===e.a;
     queue.push({key:forward?e.b:e.a,cost:cost+e.cost,steps:[...steps,{...e,forward}]});
   }
 }
}
function structure(index){
 const [id,,,base,trim]=games[index],g=new T.Group();
 function put(o,x=0,y=0,z=0,s=1){o.position.set(x,y,z);o.scale.setScalar(s);g.add(o);return o}
 put(miniature((add,oval,drum,brick)=>{
   drum(base,0,.09,0,1.54,.18,1.48);
   drum(id==='go'?trim:0xffeac1,0,.19,0,1.42,.09);
   if(id==='chess'){
     drum(base,0,2.89,0,.045,.73);
     brick(0x6ea2c6,.29,3.12,0,.57,.32,.1);
     oval(0xffc666,0,3.31,0,.088,.088,.088);
   }
   if(id==='janggi'){
     for(const x of [-1,1]){
      drum(0x9b4934,x,.7,.87,.038,1);
      oval(0xff9c45,x,1,.87,.21,.32,.21);
      drum(trim,x,1.29,.87,.17,.08);
     }
   }
   if(['workshop','memory','maze','gomoku'].includes(id)){
     const wall=id==='workshop'?0xd69e77:0xffefce;
     brick(wall,0,.88,0,1.94,1.35,1.44);
     const roof=new T.Shape();roof.moveTo(-1,0);roof.lineTo(0,.89);roof.lineTo(1,0);roof.closePath();
     add(new T.ExtrudeGeometry(roof,{depth:1.42,bevelEnabled:false}),wall,0,1.5,-.71);
     for(const side of [-1,1]){
       for(let i=-3;i<=3;i++)add(new RoundedBoxGeometry(1.63,.16,.303,2,.07),id==='gomoku'?trim:base,side*.57,1.98,i*.27,0,0,-side*.695);
       brick(0xa76e4a,side*.85,.86,.735,.115,1.34,.132);
       brick(0xce8855,side*.611,1.02,.75,.335,.45,.086);
       brick(0xffdb87,side*.611,1.02,.8,.235,.312,.05);
     }
     brick(0x754436,0,.642,.77,.66,.86,.11);
     oval(0x754436,0,1.065,.77,.33,.28,.061);
     brick(trim,0,2.51,0,.22,.2,2.1);
     if(id==='workshop'){
       for(let j=0;j<5;j++)add(new T.OctahedronGeometry(.274),[0x7dcad9,0xfda43e,0xd079b4][j%3],.58+j*.19,.41+j%2*.24,.98);
       brick(0x874a3d,-.68,2.16,-.45,.38,.84,.42);
       brick(trim,-.68,2.63,-.45,.48,.15,.53);
     }
     if(id==='memory')for(let j=0;j<3;j++){
       brick(0x916347,.87,.36+.23*j,.98,.84,.22,.42);
       brick(trim,.87,.36+.23*j,1.22,.69,.16,.06);
       oval(0xb37e34,.87,.36+.23*j,1.29,.08,.06,.05);
     }
     if(id==='maze'||id==='memory'){
       const star=new T.Shape();
       for(let i=0;i<10;i++){
         const a=TAU*i/10+Math.PI/2,r=i%2?.17:.36;
         star[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
       }
       add(new T.ExtrudeGeometry(star,{depth:.1,bevelSize:.025,bevelThickness:.03}),0xffc34c,0,1.83,.83);
     }
   }
 }));
 if(id==='chess'){put(tower(true),0,.22);for(const x of [-1,1])put(tower(false),x,.21,.16,.59)}
 if(id==='janggi')put(village(id,true),0,.21,0,1.31);
 if(id==='go'){put(garden(true),-.4,.19,-.2,.92);put(garden(false),.59,.22,.35,.75)}
 if(id==='gomoku'){
   put(village(id,true),0,.24,1.32,.8);
   for(let j=-2;j<=2;j++)put(blossom(),j*.46,.36,1.05,.56);
 }
 if(id==='reversi'){
   for(const a of [-1,1]){
     put(village(id,a<0),a*.62,.22,0,.81);
     put(skyBadge(a<0),a*.64,1.4,0,1.19).rotation.x=.68;
   }
 }
 return g;
}
function makeScene(){
 const world=new T.Scene(),sun=new T.DirectionalLight();
 world.add(sun,new T.HemisphereLight());
 studioLighting(world,sun,{}, {},renderer)(true,false);
 sun.castShadow=true;sun.position.set(11,21,-7);
 Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:55});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);
 sun.shadow.normalBias=.021;sun.shadow.radius=4;
 const w=tall?13.38:22.68,d=tall?21.7:15.7;
 const slab=(x,y,z,colour,h,rad,dx=0,dz=0)=>{
   const mesh=new T.Mesh(new RoundedBoxGeometry(x,h,z,4,rad),matte(colour));
   mesh.position.set(dx,y,dz);mesh.receiveShadow=true;mesh.castShadow=true;world.add(mesh);
 };
 slab(w-.35,-.74,d-.28,0xb27c60,1.14,.49);
 slab(w,-.34,d,0xaad07b,.68,.32);
 const ground=miniature((add,oval,drum,brick)=>{
   for(let j=0;j<34;j++)oval(0xe4b788,(j/34-.485)*(w-.88),-.89+.08*Math.sin(j*3),d/2-.14,.106+.039*(j%4),.105,.062);
   drum(0xd59a61,0,.044,0,1.68,.09);
   drum(0xffdc9f,0,.102,0,1.58,.065);
   drum(0xffefcd,0,.146,0,1.26,.045);
   for(let i=0;i<18;i++)oval(0xfdf0cb,1.411*Math.cos(TAU*i/18),.14,1.411*Math.sin(TAU*i/18),.071,.02,.071);
   const samples=[];
   for(const {curve,cost,b} of graph.roads){
     const n=Math.ceil(cost/.29);
     for(let i=0;i<=n;i++){
       const p=curve.getPointAt(i/n),v=curve.getTangentAt(i/n),rot=Math.atan2(v.x,v.z);
       samples.push(p);
       if(Math.hypot(p.x,p.z)<1.45)continue;
       const bridge=b==='kingdom'&&p.z>graph.points.kingdom.z-2.55;
       add(new RoundedBoxGeometry(bridge?1.39:.77,.087,.327,1,.04),bridge?0xc8854f:i%3===0?0xf1c788:0xffdda4,p.x,.045,p.z,0,rot);
       if(bridge&&i%3===0)for(const side of [-1,1]){
         drum(0x885033,.71*side,.35,p.z,.081,.7);
         drum(0xffd56e,.71*side,.71,p.z,.087,.09);
       }
     }
   }
   const bridgeEnd=graph.points.kingdom.z;
   // 성 앞 연못은 네모 대신 둥근 연못이에요(테두리는 한 톤 진한 물빛).
   add(new T.CylinderGeometry(1,1,.05,56).scale(2.42,1,1.06),0x4aa8b8,0,.012,bridgeEnd-1.18);
   add(new T.CylinderGeometry(1,1,.05,56).scale(2.28,1,.96),0x6cc7d2,0,.026,bridgeEnd-1.18);
   for(const s of [-1,1]){
     brick(0x935935,s*.71,.51,bridgeEnd-1.15,.085,.1,2.42);
     for(let i=0;i<4;i++)oval(0xc2f1ea,s*(1.06+.32*(i%3)),.066,bridgeEnd-.49-i*.38,.18,.014,.028);
   }
   let seed=49;
   const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const planted=[];
   for(let i=0;i<520;i++){
     const x=(rand()-.5)*(w-1.15),z=(rand()-.5)*(d-1.24);
     const tree=i<150,r=tree?.27+.34*rand():.115+.128*rand();
     if(Math.hypot(x,z)<2.05||Math.abs(x)<2.8&&z>bridgeEnd-3||
        graph.locations.some(([a,b])=>Math.hypot(a-x,b-z)<1.55+r||Math.abs(a-x)<2.17&&z>b&&z-b<2.63)||
        samples.some(p=>Math.hypot(x-p.x,z-p.z)<.61+r)||
        planted.some(([a,b,c])=>Math.hypot(a-x,b-z)<c+r))continue;
     planted.push([x,z,r]);
     if(tree){
       const pink=i%5===0;
       drum(0x855240,x,r*.75,z,.11,r*1.5);
       for(let j=0;j<5;j++){
         const a=j*2.43;
         oval(pink?[0xf28ea9,0xffb9cb][j%2]:[0x549756,0x74ad54,0x92c963][j%3],x+Math.cos(a)*r*.49,r*(j?1.89:2.47),z+Math.sin(a)*r*.49,r*.76,r*.83,r*.76);
       }
     }else{
       oval(0x73af62,x,.085,z,r,.13,r);
       for(let j=0;j<3;j++)oval([0xffdd77,0xfffaf0,0xff8eac][(i+j)%3],x+.118*Math.cos(j*2),.232,z+.12*Math.sin(j*2),.08,.071,.08);
     }
     if(planted.length>105)break;
   }
 });
 world.add(ground);
 graph.locations.forEach(([x,z],index)=>{
   const block=structure(index);
   block.rotation.y=x>0?-.23:.23;
   block.position.set(x,0,z);world.add(block);
 });
 return world;
}
let cruise,tall,graph,camera,renderer,actor,world,current='plaza',travel,yaw=0,last=0,raf=0;
let active=false,disabled=false,cachedSize="";
const storage=()=>slot('realm-location');
function place(){return storage().read()||'plaza'}
function project(p){
 const v=p.clone().project(camera);
 return [(v.x+1)*50,(1-v.y)*50];
}
function showSprite(p,name,phase){
 const [x,y]=project(p);
 hero.style.left=x+'%';hero.style.top=y+'%';
 sprite(hero,name,phase,yaw);
}
function destroyWorld(){
 world?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 world=null;
}
function useImage(){
 disabled=true;
 if(renderer)renderer.domElement.hidden=true;
 hero.hidden=false;frame.classList.remove('live');
}
function layout(){
 const next=map.clientWidth/map.clientHeight<.99;
 const change=next!==tall;
 if(!map.clientWidth||!map.clientHeight)return;
 tall=next;
 const W=tall?14.45:24,H=tall?19.8:15.4;
 const width=Math.min(map.clientWidth,map.clientHeight*W/H);
 const height=Math.min(map.clientHeight,width*H/W*(tall&&map.clientWidth<=500?1.31:1));
 frame.style.width=width+'px';frame.style.height=height+'px';
 frame.classList.toggle('tall',tall);
 if(change){
   graph=plan(tall);
   cruise=Math.max(...[...buttons.keys()].map(id=>pathLength(route("plaza",id))))/(3-.3);
   if(travel){travel=null;tip.textContent="가고 싶은 동네를 눌러 봐!";for(const b of buttons.values())b.removeAttribute("aria-current")}
   current=graph.points[place()]?place():'plaza';
   camera=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,.1,100);
   camera.position.set(0,24,21);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   for(const [i,[id]] of games.entries()){
     const [x,z]=graph.locations[i],[u,v]=project(vec(x,z+(tall?2.0:1.59)));
     const b=buttons.get(id);b.style.left=u+'%';b.style.top=v+'%';
   }
   for(const [id] of signs){
     const [x,y]=project(graph.signs[id]??graph.points[id]),b=buttons.get(id);
     b.style.left=x+'%';b.style.top='calc('+y+'% + '+(id==='kingdom'?17:13)+'px)';
   }
   updateProps();
   destroyWorld();
 }
 if(!disabled){
   try{
     if(!renderer){
       renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
       renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
       renderer.shadowMap.autoUpdate=false;
       frame.prepend(renderer.domElement);
       renderer.domElement.addEventListener('webglcontextlost',useImage);
       actor=stageActor(renderer);
     }
     const size=[tall,Math.round(width),Math.round(height),devicePixelRatio].join("-");
     if(!change&&size===cachedSize){if(!travel)paint(graph.points[current],"Idle",0);return}
     renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
     renderer.setSize(Math.round(width),Math.round(height),false);
     world??=makeScene();
     renderer.shadowMap.needsUpdate=true;
     actor.cache(world,camera);
     cachedSize=size;
     frame.classList.add('live');
   }catch(err){console.warn('왕국 지도',err);useImage()}
 }
 paint(graph.points[current],'Idle',0);
}
function paint(p,name,phase){
 const scale=tall?1.04:1.17;
 if(!disabled&&actor?.ready){
   hero.hidden=true;
   const pos=p.clone();
   if(pos.length()<1.52)pos.y=.17;
   try{actor.paint(pos,yaw,name,phase,1,camera,false,scale);return}
   catch{useImage()}
 }
 hero.hidden=false;showSprite(p,name,phase);
}
function finish(id){
 clearTimeout(queuedTimer);travel=null;current=id;yaw=0;direction=0;
 storage().write(id);
 tip.textContent='가고 싶은 동네를 눌러 봐!';
 for(const b of buttons.values())b.removeAttribute('aria-current');
 if(graph)paint(graph.points[id],'Idle',0);
 enter(id);
}
const ramp=.3, greeting=.36;
let queuedTimer, direction=0, directionTime=0;
const pathLength=path=>path.reduce((total,edge)=>total+edge.cost,0);
function highlight(id){
 for(const [key,button] of buttons) {
   if(key===id)button.setAttribute('aria-current','true');
   else button.removeAttribute('aria-current');
 }
}
function fromRoad(at,id){
 const {edge,fraction}=at;
 const towardEnd=route(edge.forward?edge.b:edge.a,id);
 const towardStart=route(edge.forward?edge.a:edge.b,id);
 const remaining=edge.cost*(1-fraction), passed=edge.cost*fraction;
 return remaining+pathLength(towardEnd)<=passed+pathLength(towardStart)
   ? [{...edge,offset:fraction,cost:remaining},...towardEnd]
   : [{...edge,forward:!edge.forward,offset:1-fraction,cost:passed},...towardStart];
}
function go(id){
 if(travel?.id===id)return finish(id);
 if(!smooth()||(!travel&&current===id))return finish(id);
 highlight(id);
 clearTimeout(queuedTimer);
 const previous=travel;
 travel={id,at:previous?.at,position:previous?.position,destination:previous?.destination,requested:performance.now()};
 queuedTimer=setTimeout(()=>{if(travel?.id===id&&travel.start==null)finish(id)},1000);
 tip.textContent='한 번 더 누르면 바로 들어가요';
}
function begin(now){
 const path=(travel.at?fromRoad(travel.at,travel.id):route(travel.destination??current,travel.id)).filter(edge=>edge.cost>.00001);
 const length=pathLength(path), speed=cruise;
 const duration=Math.max(2*ramp,length/speed+ramp);
 Object.assign(travel,{path,length,speed:length/(duration-ramp),duration,start:now});
 clearTimeout(queuedTimer);
}
function follow(now){
 const t=(now-travel.start)/1000;
 const {duration,id,speed,path}=travel;
 if(t>=duration){
   travel.at=null;travel.destination=id;
   if(t>=duration+.2+greeting)return finish(id);
   paint(graph.points[id],t<duration+.2?'Idle':'Arrive',t<duration+.2?0:(t-duration-.2)/greeting);
   return;
 }
 const remaining=duration-t;
 const distance=speed*(t<ramp?t*t/(2*ramp):remaining<ramp?duration-ramp-remaining*remaining/(2*ramp):t-ramp/2);
 let local=distance;
 const edge=path.find(segment=>{
   if(local<=segment.cost)return true;
   local-=segment.cost;return false;
 });
 if(!edge){paint(graph.points[id],'Idle',0);return}
 const fraction=(edge.offset??0)+local/graph.roads.find(road=>road.curve===edge.curve).cost;
 const u=Math.max(0,Math.min(1,edge.forward?fraction:1-fraction));
 const p=edge.curve.getPointAt(u), tangent=edge.curve.getTangentAt(u);
 const target=(Math.round(Math.atan2(tangent.x,tangent.z)*4/Math.PI)+(edge.forward?0:4)+8)%8;
 if(direction!==target&&now-directionTime>=65){
   const delta=(target-direction+8)%8;
   direction=(direction+(delta<=4?1:7))%8;
   directionTime=now;
 }
 yaw=direction*Math.PI/4;
 travel.at={edge:{...edge,cost:graph.roads.find(road=>road.curve===edge.curve).cost},fraction};
 travel.position=p;
 const cycle=distance/cruise*10/8;
 paint(p,'HomeWalk',cycle%1);
}
function tick(now){
 if(!active)return;
 raf=requestAnimationFrame(tick);
 if(!graph||(!travel&&now-last<66))return;
 last=now;
 if(travel){
   if(travel.start==null){
     if(now-travel.requested>=1000)return finish(travel.id);
     if(!disabled&&!actor?.ready)return;
     begin(now);
   }
   follow(now);
 }else paint(graph.points[current],'Idle',smooth()?now%4800/4800:0);
}
function updateProps(){
 const castle=props.get('kingdom');
 // 홈 화면의 왕국은 실제 성 그림이에요. 성을 키우면 2·3단계 그림으로 바뀌어요.
 const st=state();
 castle.dataset.level=Math.max(1,levelOf(st,'castle'));
 castle.classList.toggle('empty',!st.built.length);
 props.get('daily').classList.toggle('unread',!!document.querySelector('.daily-door.ready'));
 const target=nextChallenge()?.game.id;
 if(camera&&graph?.points[target]){
   const [x,y]=project(graph.signs.map),[dx,dy]=project(graph.points[target]);
   props.get('map').style.setProperty('--arrow',Math.atan2(dy-y,dx-x)+'rad');
 }
}
document.addEventListener('kingdom:change',updateProps);
function visible(){
 const on=!lobby.hidden&&!home.hidden;
 if(active===on)return;
 active=on;cancelAnimationFrame(raf);
 if(!on){clearTimeout(queuedTimer);travel=null;highlight(null);return}
 layout();updateProps();raf=requestAnimationFrame(tick);
}
const monitor=new MutationObserver(visible);
for(const section of [home,lobby])monitor.observe(section,{attributes:true,attributeFilter:['hidden']});
new ResizeObserver(()=>{if(active)layout()}).observe(map);
by('profile').addEventListener('change',()=>{
 if(active){current=graph.points[place()]?place():'plaza';travel=null;yaw=0}
});
visible();

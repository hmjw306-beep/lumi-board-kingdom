import {availableStages} from './journey.js';
import {grant,state} from './kingdom.js';
import {boardEvent} from './fx.js';
import {createFlatBoard,drawChessSign} from './flat-board.js';
import {lightGameStage,createLandingAccent} from './game-stage.js';
import {recordingByLine} from './voices/recordings.js';
import {gomokuExercise} from './gomoku-practice.js';
import {goExercise} from './go-practice.js';
import {showVictory, hideVictory} from './victory.js';
import {createPracticeGuide} from './practice-guide.js';
import {janggiExercise} from './janggi-practice.js';
import {chessExercise, checkExercises} from './chess-practice.js';
import {computerChessMove, cancelChessOpponent} from './chess-opponent.js';
import {lumiSamples, speakLumi, stopLumi, praiseThenAdvance} from './lumi.js';
import {openSchool} from './school.js';
import {sculpt} from './clay-pieces.js';
import {boardView,rememberView} from './board-views.js';
import {createStoneBoard} from './stones.js';
import {createJanggiBoard,janggiLead} from './janggi.js';
import {districtHit, preparePlacementSound, playPlacementSound, previewPlacementSounds, stopPlacementPreview} from './sound.js';
import * as T from 'three';
import {Chess} from './vendor/chess.js';
let mode='chess';
const $=id=>document.getElementById(id), game=new Chess(), names={p:'폰',r:'룩',n:'나이트',b:'비숍',q:'퀸',k:'킹'};
let selected=null, markers=[], pieces=new Map(), animation=null, lesson=0, frames=0, last=performance.now(), samples=[], busy=false;
const scene=new T.Scene();scene.background=new T.Color('#11251f');scene.fog=new T.FogExp2('#11251f',.022);
const view=$('viewport');
const touchDevice=matchMedia('(pointer:coarse)').matches||
  (navigator.maxTouchPoints>1&&/Mac|iPad|iPhone/.test(navigator.platform));
const flatBoard=createFlatBoard(view);
const canvas=document.createElement('canvas');
view.prepend(canvas);
let renderer, flatMode=false, contextLost=false;
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.shadowMap.enabled=!touchDevice;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.25;
}catch(error){
  console.warn('WebGL startup failed',error);
}
function showFlatBoard(message){
  flatMode=true;
  view.dataset.view='flat';
  canvas.hidden=true;
  flatBoard.canvas.hidden=false;
  $('graphicsNote').hidden=true;
  syncViewChoices();
  $('quality').disabled=true;
}
function show3DBoard(){
  if(!renderer||contextLost)return;
  flatMode=false;
  delete view.dataset.view;
  $('graphicsNote').hidden=true;
  canvas.hidden=false;
  flatBoard.canvas.hidden=true;
  $('graphicsNote').hidden=true;
  syncViewChoices();
  $('quality').disabled=false;
  resize();
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  contextLost=true;
  showFlatBoard('3D 연결이 끊겨 2D로 바꿨어요. 지금 대국을 이어갈 수 있어요.');
});
canvas.addEventListener('webglcontextrestored',()=>{
  contextLost=false;
  syncViewChoices();
});
const viewpoints={front:[0,11.8,16.2],angle:[2.7,17,10],top:[0,18,.01],player:[-2.7,17,-10]};
let scenery,gardenView;
let selectedView='front';
const camera=new T.PerspectiveCamera(37,1,.1,100);
// 위에서 볼 때는 말을 낮게 눌러서 표시가 칸 가운데에 또렷하게 와요.
function squash(piece,top){
  const body=piece.getObjectByName('body');
  if(body?.userData.tall)body.scale.y=body.userData.tall*(top?.3:1);
}
function aimBoard(){
  scenery?.hide();
  const studio=$("gameView").classList.contains("clay-chess");
  camera.clearViewOffset();camera.near=.1;
  if(studio||['go','gomoku','janggi'].includes(view.dataset.district)){
    const top=selectedView==='top';
    for(const piece of pieces.values()){
      const sign=piece.getObjectByName('overhead');
      if(sign)sign.visible=studio&&top;
      squash(piece,studio&&top);
    }
    const layout=frameTable(camera,view,studio,top,selectedView==='player');
    if(layout&&renderer){scenery??=landscape(scene,contactTexture);scenery.layout(...layout)}
    return;
  }
  const framing=Math.max(1,1.21-(camera.aspect-.72)*.42);
  camera.position.set(...viewpoints[selectedView]).multiplyScalar(framing);
  camera.zoom=1;camera.far=100;
  camera.updateProjectionMatrix();
  camera.lookAt(0,.1,0);
  camera.updateMatrixWorld();
}
function syncViewChoices(){
  const activeGarden=!$('activityView').hidden&&$('activityView').dataset.game==='reversi';
  const picked=activeGarden?(gardenView?.choice??'flat'):flatMode?'flat':selectedView==='front'?'angle':selectedView;
  for(const id of Object.keys(viewpoints)){
    if(!$(id))continue;
    $(id).disabled=activeGarden?!gardenView?.available:!renderer||contextLost;
    $(id).setAttribute('aria-pressed',String(picked===id));
  }
  $('flatToggle').setAttribute('aria-pressed',String(picked==='flat'));
  for(const button of document.querySelectorAll('#viewPicker .view-choices button'))button.classList.toggle('active',button.getAttribute('aria-pressed')==='true');
  for(const button of $('chessViews').querySelectorAll('button')){
    const option=button.dataset.chessView;
    button.disabled=option!=='flat'&&(!renderer||contextLost);
    button.setAttribute('aria-pressed',String(flatMode?option==='flat':option===selectedView));
  }
}
aimBoard();
if(!renderer)showFlatBoard('이 기기에서 3D를 시작하지 못해 2D로 열었어요.');
else syncViewChoices();
if(touchDevice)$('quality').value='medium';
// 메모리가 2GB 이하이거나 코어가 2개 이하인 기기는 처음부터 가볍게 시작해요.
const lowEndDevice=(navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2);
if(lowEndDevice){$('quality').value='low';if(renderer)renderer.shadowMap.enabled=false}
scene.add(new T.HemisphereLight(0xffefcf,0x34594b,1.58));const key=new T.DirectionalLight(0xffe4b2,3.1);key.position.set(-6,12,5);key.castShadow=true;key.shadow.mapSize.set(touchDevice?1024:2048,touchDevice?1024:2048);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:35});key.shadow.bias=-.0003;key.shadow.normalBias=.025;key.shadow.radius=4;scene.add(key);const rim=new T.DirectionalLight(0xc3e3ff,1.8);rim.position.set(6,5,-8);scene.add(rim);const warm=new T.PointLight(0xffba54,70,25);warm.position.set(-9,5,-8);scene.add(warm);
// Shared clay playing surface. Janggi piece faces retain their original inks.
const light=clay(0xffedd0),ivory=clay(0xfff9ef),ebony=clay(0x273346);
function mesh(geo,mat,parent,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
function box(w,h,d,mat,parent,x=0,y=0,z=0){return mesh(new T.BoxGeometry(w,h,d),mat,parent,x,y,z)}
if(renderer&&!touchDevice){
  try{lightGameStage(renderer,scene)}
  catch(error){console.warn('3D lighting setup failed',error);showFlatBoard('3D 조명을 시작하지 못해 2D로 열었어요.')}
}
function clay(color){
  return new T.MeshStandardMaterial({color,roughness:.91,metalness:0});
}
const chessLight=matte(0xfff2db),chessDark=matte(0x708bb2);
chessDark.color.multiplyScalar(.64);
const chessFrame=matte(0x99BED2),chessInlay=matte(0xcf9e53);
const chessWhite=matte(0xffe4b4,.92,true),chessBlack=matte(0x2d4166,.88,true);
// Shade only the outer curve of the ivory pieces, keeping their centres warm.
chessWhite.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float edge = 1.0 - smoothstep(0.02, 0.38, abs(dot(normalize(vViewPosition), normal)));
    outgoingLight *= mix(vec3(1.),vec3(.31,.20,.12),edge);
    #include <opaque_fragment>`);
};
const chessWhiteTrim=matte(0xb57624,.85,true),chessBlackTrim=matte(0xe8ae48,.85,true);
function roundedRail(w,h,d,material,y){
  const geo=new T.BoxGeometry(w,h,d,24,4,24);
  const vertices=geo.attributes.position;
  const v=new T.Vector3(),q=new T.Vector3(),r=Math.min(h*.46,.115);
  const bounds=new T.Vector3(w/2-r,h/2-r,d/2-r);
  const low=bounds.clone().negate();
  for(let i=0;i<vertices.count;i++){
    v.fromBufferAttribute(vertices,i);q.copy(v).clamp(low,bounds);
    v.sub(q).setLength(r).add(q);
    vertices.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();
  mesh(geo,material,scene,0,y,0);
}
const contactTexture=(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  const shadow=ctx.createRadialGradient(32,32,12,32,32,31);
  shadow.addColorStop(0,'rgba(28,19,15,.72)');
  shadow.addColorStop(.62,'rgba(28,19,15,.45)');
  shadow.addColorStop(1,'rgba(28,19,15,0)');
  ctx.fillStyle=shadow;
  ctx.fillRect(0,0,64,64);
  return new T.CanvasTexture(canvas);
})();
const chessContact=new T.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false});
const beforeChessBoard=scene.children.length;
roundedRail(9.98,.39,9.98,chessFrame,-.425);
box(9.87,.055,9.87,matte(0xffedd0),scene,0,-.206,0);
roundedRail(9.72,.19,9.72,chessFrame,-.105);
box(8.14,.043,8.14,chessInlay,scene,0,-.01,0);
function pos(s){return new T.Vector3(s.charCodeAt(0)-100.5,.065,4.5-Number(s[1]))}
clayTiles(scene,chessLight,chessDark);
function label(text,x,z,rotation=0){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.font='65px Georgia';ctx.textAlign='center';ctx.fillStyle='#29384D';ctx.fillText(text,64,88);const m=mesh(new T.PlaneGeometry(.27,.27),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),scene,x,.079,z);m.rotation.set(-Math.PI/2,0,rotation)}
for(let i=0;i<8;i++){label('abcdefgh'[i],i-3.5,4.42);label('abcdefgh'[i],i-3.5,-4.42,Math.PI);label(String(8-i),-4.42,i-3.5);label(String(8-i),4.42,i-3.5,Math.PI)}
for(const x of [-4.42,4.42])for(const z of [-4.42,4.42]){
  mesh(new T.TorusGeometry(.194,.017,6,28),chessInlay,scene,x,.006,z).rotation.x=Math.PI/2;
  box(.185,.022,.185,chessInlay,scene,x,.004,z).rotation.y=Math.PI/4;
}
const chessBoardObjects=scene.children.slice(beforeChessBoard);
import {installGarden,landscape,pieceBatches,loadClay,matte,studioLighting,clayTiles,frameTable,createClayEffects} from './clay-3d.js';
const [models,goModel]=renderer?await Promise.all([loadClay('./studio.glb'),loadClay('./pebble.glb')]):[];
const pebble=goModel?.getObjectByName('pebble')?.geometry;
const effects3d=createClayEffects(scene);
const drawPieces3d=pieceBatches(scene);
const footGeometry=new T.PlaneGeometry(1.29,1.29);
const lighting3d=studioLighting(scene,key,rim,warm,renderer);
let leanStage=Boolean(lowEndDevice);
const signMaterials=new Map();
function overheadSign(type,color){
  const id=color+type;
  if(!signMaterials.has(id)){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d');
    // 흰 말은 크림색 바탕에 갈색 그림, 검은 말은 남색 바탕에 금빛 그림
    const [ground,line]=color==='w'?['#fff4df','#8a5524']:['#2c3f63','#f3cf86'];
    drawChessSign(ctx,type,color==='w',64,64,104);
    ctx.globalCompositeOperation='source-in';ctx.fillStyle=line;ctx.fillRect(0,0,128,128);
    ctx.globalCompositeOperation='destination-over';
    ctx.fillStyle=ground;ctx.beginPath();ctx.arc(64,64,60,0,Math.PI*2);ctx.fill();
    ctx.globalCompositeOperation='source-over';ctx.strokeStyle=line;ctx.lineWidth=3;ctx.beginPath();ctx.arc(64,64,59,0,Math.PI*2);ctx.stroke();
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    signMaterials.set(id,new T.MeshBasicMaterial({map,transparent:true,toneMapped:false}));
  }
  const sign=new T.Mesh(new T.PlaneGeometry(.7,.7),signMaterials.get(id));
  sign.name='overhead';sign.position.y=.62;sign.rotation.x=-Math.PI/2;
  sign.visible=selectedView==='top';
  return sign;
}
function piece(type,color){
  const source=models&&(type==='p'||type==='b'?sculpt(type):models.getObjectByName(type));
  if(!source)return fallbackPiece(type,color);
  const g=new T.Group();
  const body=source.clone();
  body.name='body';
  body.scale.y*=type==='p'?.86:.76;
  body.userData.tall=body.scale.y;
  g.add(body);
  g.traverse(child=>{
    if(!child.isMesh)return;
    child.userData.sharedModel=true;
    const accent=child.material.name==='inlay';
    child.material=color==='w'?(accent?chessWhiteTrim:chessWhite):(accent?chessBlackTrim:chessBlack);
    child.castShadow=child.receiveShadow=true;
  });
  if(type==='n')g.rotation.y=color==='w'?.42:Math.PI+.42;
  const sign=overheadSign(type,color);
  sign.rotation.z=-g.rotation.y;
  g.add(sign);
  squash(g,selectedView==='top');
  const foot=new T.Mesh(footGeometry,chessContact);
  foot.userData.sharedModel=true;
  foot.position.set(-.045,0,.055);foot.name='contact';foot.rotation.x=-Math.PI/2;
  g.add(foot);
  return g;
}
// Turned Staunton-inspired bodies, sculpted knight silhouette and distinct crowns.
const profiles={p:[[0,0],[.29,0],[.32,.05],[.31,.12],[.23,.17],[.21,.23],[.14,.3],[.13,.51],[.19,.58],[.19,.64],[0,.67]],r:[[0,0],[.32,0],[.34,.08],[.3,.16],[.25,.21],[.23,.31],[.2,.69],[.27,.78],[.28,.87],[0,.87]],n:[[0,0],[.32,0],[.34,.07],[.31,.15],[.23,.22],[.23,.31],[0,.34]],b:[[0,0],[.32,0],[.34,.08],[.3,.16],[.24,.22],[.19,.34],[.13,.72],[.23,.81],[.23,.87],[0,.9]],q:[[0,0],[.34,0],[.36,.08],[.32,.16],[.25,.22],[.2,.35],[.14,.87],[.25,.97],[.26,1.04],[.19,1.09],[0,1.1]],k:[[0,0],[.35,0],[.37,.08],[.32,.17],[.26,.23],[.21,.36],[.15,.93],[.26,1.02],[.26,1.1],[.18,1.17],[0,1.19]]};
function fallbackPiece(type,color){const g=new T.Group(),mat=color==='w'?chessWhite:chessBlack,trim=color==='w'?chessWhiteTrim:chessBlackTrim;mesh(new T.LatheGeometry(profiles[type].map(p=>new T.Vector2(...p)),64),mat,g);mesh(new T.TorusGeometry(type==='p'?.282:.305,.017,8,64),trim,g,0,.12).rotation.x=Math.PI/2;
const contact=new T.Mesh(footGeometry,chessContact);
  contact.name="contact";contact.userData.sharedModel=true;
contact.rotation.x=-Math.PI/2;
g.add(contact);
const ball=(r,x,y,z)=>mesh(new T.SphereGeometry(r,32,24),mat,g,x,y,z);
if(type==='p')ball(.215,0,.78,0);
if(type==='r'){mesh(new T.CylinderGeometry(.29,.28,.13,48),mat,g,0,.89);for(let i=0;i<6;i++){let a=i*Math.PI/3;const m=box(.14,.17,.14,mat,g,Math.cos(a)*.23,1.02,Math.sin(a)*.23);m.rotation.y=-a}}
if(type==='b'){const h=ball(.22,0,1.06,0);h.scale.set(.8,1.38,.8);ball(.075,0,1.37,0);const slash=box(.025,.24,.3,trim,g,.06,1.14,0);slash.rotation.z=-.4}
if(type==='q'){mesh(new T.CylinderGeometry(.29,.17,.23,48),mat,g,0,1.18);for(let i=0;i<8;i++){const a=i*Math.PI/4;ball(.055,Math.cos(a)*.25,1.34,Math.sin(a)*.25)}ball(.105,0,1.44,0)}
if(type==='k'){ball(.14,0,1.28,0);box(.095,.36,.095,mat,g,0,1.53);box(.29,.085,.095,mat,g,0,1.57)}
if(type==='n'){const s=new T.Shape();s.moveTo(-.23,.3);s.bezierCurveTo(-.31,.64,-.23,1.03,-.1,1.25);s.lineTo(-.04,1.48);s.lineTo(.1,1.33);s.lineTo(.22,1.28);s.lineTo(.34,1.03);s.lineTo(.31,.9);s.lineTo(.12,.91);s.lineTo(.03,1.01);s.bezierCurveTo(.08,.78,.26,.62,.23,.3);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:.25,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.045,bevelThickness:.04});const h=mesh(geo,mat,g,0,0,-.125);h.rotation.y=color==='w'?Math.PI/2:-Math.PI/2;for(const side of [-1,1]){const eye=mesh(new T.SphereGeometry(.025,12,8),trim,h,.13,1.17,side===1?.28:-.03)}}return g}
const chessHistoryLayer=new T.Group();scene.add(chessHistoryLayer);
function rebuild(){wakeBoard();refreshChessMarks();for(const g of pieces.values()){scene.remove(g);g.traverse(node=>{if(!node.userData.sharedModel)node.geometry?.dispose()})}pieces.clear();game.board().flat().filter(Boolean).forEach(p=>{const g=piece(p.type,p.color);g.position.copy(pos(p.square));g.userData={square:p.square,type:p.type,color:p.color};scene.add(g);pieces.set(p.square,g)})}rebuild();
const studioBlue=new T.Color('#CDD6E4');
const panelShadow=new T.Mesh(new T.PlaneGeometry(15,15),new T.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.58,depthWrite:false}));
panelShadow.rotation.x=-Math.PI/2;panelShadow.position.set(-.24,-.75,.22);scene.add(panelShadow);
function showChessStudio(active){
  $('gameView').classList.toggle('clay-chess',active);
  chessHistoryLayer.visible=active;
  scene.background=studioBlue;
  scene.fog=null;
  key.position.set(active?6:-6,12,active?-5:5);
  key.intensity=active?2.4:3.1;
  rim.position.set(active?-5:6,5,active?5:-8);
  rim.intensity=active?1.3:1.8;
  warm.visible=!active;
  effects3d.clear();
  lighting3d(true,leanStage);
  view.classList.toggle('lean-stage',leanStage);
}
showChessStudio(true);
const landingAccent=createLandingAccent(scene);
let alternativeAccent;
const reducedPieceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const motionEnabled=()=>$('motion').checked&&!reducedPieceMotion.matches;
const rays=new T.Raycaster(),pointer=new T.Vector2();function clear(){
  const lifted=pieces.get(selected)?.getObjectByName('body');
  if(lifted){lifted.position.y=0;delete lifted.userData.picked}
  markers.forEach(m=>{scene.remove(m);if(!m.userData.sharedHint){m.geometry.dispose();m.material.dispose()}});markers=[];selected=null;$('dangerLegend').hidden=true}
// Persistent corner bars survive selection changes, including while in check.
function refreshChessMarks(){
  for(const item of chessHistoryLayer.children){item.geometry.dispose();item.material.dispose()}
  chessHistoryLayer.clear();
  chessHistoryLayer.visible=mode==='chess';
  if(mode!=='chess')return;
  function bar(square,dx,dz,w,h,color){
    const p=pos(square);
    const tag=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}));
    tag.rotation.x=-Math.PI/2;tag.position.set(p.x+dx,.078,p.z+dz);
    chessHistoryLayer.add(tag);
  }
  const last=game.history({verbose:true}).at(-1);
  if(last)for(const square of [last.from,last.to]){
    for(const dx of [-1,1])for(const dz of [-1,1]){
      bar(square,dx*.36,dz*.448,.24,.061,0x70400e);
      bar(square,dx*.448,dz*.36,.061,.24,0x70400e);
    }
  }
  const check=game.isCheck();
  $('turn').classList.toggle('in-check',check);
  if(check){
    const king=game.board().flat().find(p=>p&&p.type==='k'&&p.color===game.turn());
    for(const sign of [-1,1]){
      bar(king.square,sign*.43,0,.09,.96,0x951938);
      bar(king.square,0,sign*.43,.96,.09,0x951938);
    }
  }
}
function mark(s,color,ring=false,radius=.16){
  const p=pos(s);
  const selection=ring&&color===0x583580;
  const geometry=selection?new T.RingGeometry(.349,.49,64):ring?new T.RingGeometry(.33,.44,48):new T.CircleGeometry(radius,32);
  const marker=mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide,depthWrite:false}),scene,p.x,radius>.16?.086:.088,p.z);
  marker.material.toneMapped=false;
  if(selection){
    const edge=destinationMarker(p,new T.RingGeometry(.455,.49,64),
      new T.MeshBasicMaterial({color:0xfff6cb,toneMapped:false}),.091);
    edge.userData.sharedHint=false;
    markers.push(edge);
    marker.material.depthWrite=true;
    wakeBoard();
  }
  if(!ring){marker.material.transparent=true;marker.material.depthTest=false;marker.renderOrder=radius>.16?40:50;}
  marker.rotation.x=-Math.PI/2;
  marker.castShadow=marker.receiveShadow=false;
  markers.push(marker);
}
const dangerColor=0xe04643;
const chessDestinationOutline=new T.RingGeometry(.49,.53,4,1,Math.PI/4);
const janggiDestinationDot=new T.CircleGeometry(.168,28);
const janggiCaptureSquare=new T.RingGeometry(.42,.465,4,1,Math.PI/4);
const janggiMoveSignal=new T.MeshBasicMaterial({color:0x005344,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide});
const janggiCaptureSignal=new T.MeshBasicMaterial({color:0x81351c,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide});
const moveOutlineMaterial=new T.MeshBasicMaterial({color:0x005344,side:T.DoubleSide,depthWrite:false});
const captureOutlineMaterial=new T.MeshBasicMaterial({color:0xe9a84e,side:T.DoubleSide,depthWrite:false});
const dangerDot=new T.CircleGeometry(.095,24);
const attackerRing=new T.RingGeometry(.31,.36,32);
const dangerMaterial=new T.MeshBasicMaterial({color:dangerColor,side:T.DoubleSide,depthWrite:false});
function destinationMarker(point,geometry,material,height){
  const marker=new T.Mesh(geometry,material);
  marker.rotation.x=-Math.PI/2;
  marker.position.set(point.x,height,point.z);
  marker.userData.sharedHint=true;
  return marker;
}
function destinationMarkers(point,outline){
  const markers=[destinationMarker(point,outline,point.capture?captureOutlineMaterial:moveOutlineMaterial,.085)];
  if(point.danger)markers.push(destinationMarker(point,dangerDot,dangerMaterial,.092));
  return markers;
}
function markChessDestination(square,capture,danger){
  if(capture){
    mark(square,0x81351c,true);
    const border=destinationMarker(pos(square),chessDestinationOutline,chessCaptureEdge,.09);
    scene.add(border);markers.push(border);
  }else{
    mark(square,0x005344,false,.205);
  }
  if(danger)mark(square,0x951938,false,.099);
}
const chessCaptureEdge=new T.MeshBasicMaterial({color:0x81351c,side:T.DoubleSide,toneMapped:false});
function noviceHints(level){
  return !practiceMode&&!training&&level>=1&&level<=3;
}
function updateDangerLegend(enabled,text){
  $('dangerLegend').hidden=!enabled;
  $('dangerLegend').textContent=enabled?text:'';
}
function select(s){
  clear();
  const p=game.get(s);
  if(!p||p.color!==game.turn())return;
  selected=s;
  if(!flatMode&&motionEnabled()){
    const body=pieces.get(s)?.getObjectByName('body');
    if(body){body.userData.picked=performance.now();wakeBoard()}
  }
  mark(s,0x583580,true);
  if($('help').checked){
    const showDanger=game.turn()==='w'&&noviceHints(chessLevel);
    const destinations=new Map();
    const attackers=new Set();
    for(const move of game.moves({square:s,verbose:true})){
      const {to,captured,after}=move;
      const replies=showDanger?new Chess(after).moves({verbose:true}).filter(reply=>reply.captured&&(reply.to===to||reply.flags.includes('e')&&reply.to[0]===to[0]&&reply.from[1]===to[1])):[];
      for(const reply of replies)attackers.add(reply.from);
      const danger=replies.length>0;
      destinations.set(to,{capture:Boolean(captured),danger:danger||destinations.get(to)?.danger});
    }
    for(const [to,{capture,danger}] of destinations)markChessDestination(to,capture,danger);
    for(const from of attackers)mark(from,dangerColor,true);
    updateDangerLegend(attackers.size>0,'빨간 점 · 잡힐 수 있는 칸 / 빨간 원 · 잡을 수 있는 상대 기물');
    if(!destinations.size)$('moveInfo').textContent='이 기물은 지금 갈 수 있는 칸이 없어요.';
  }
  $('coachTitle').textContent=names[p.type]+'을 선택했어요';$('coachText').textContent={p:'폰은 앞으로 움직여요. 처음에는 두 칸도 갈 수 있고, 상대 기물은 대각선으로 잡아요.',n:'나이트는 ㄱ자 모양으로 점프해요. 다른 기물을 뛰어넘을 수 있어요.',b:'비숍은 대각선으로 움직여요. 다른 기물은 뛰어넘을 수 없어요.',r:'룩은 앞뒤와 양옆으로 곧게 움직여요.',q:'퀸은 직선과 대각선으로 자유롭게 움직여요.',k:'킹은 주변 한 칸으로 움직여요. 공격받는 칸에는 갈 수 없어요.'}[p.type]}
let chessDrawClaimed=false;
function chessDrawRules(){
  const fen=game.fen();
  const key=position=>position.split(' ').slice(0,4).join(' ');
  const current=key(fen);
  const history=game.history({verbose:true});
  const matches=Number(history.length>0&&key(history[0].before)===current)
    +history.filter(move=>key(move.after)===current).length;
  const halfMoves=Number(fen.split(' ')[4]);
  return {automatic:matches>=5||halfMoves>=150,claim:matches>=3||halfMoves>=100};
}
function chessResult(){
  if(game.isCheckmate())return {winner:game.turn()==='w'?2:1,reason:'체크메이트'};
  if(game.isStalemate())return {winner:3,reason:'스테일메이트'};
  if(game.isInsufficientMaterial())return {winner:3,reason:'기물 부족'};
  if(chessDrawClaimed)return {winner:3,reason:'무승부 청구'};
  if(chessDrawRules().automatic)return {winner:3,reason:'반복 또는 75수 규칙'};
  return null;
}
function chessOutcome(){
  const result=chessResult();
  return result?resultHeading(result.winner)+' · '+result.reason:'';
}
function status(){
  $('matchScore').hidden=true;
  view.classList.toggle('played',game.history().length>0);
  if(!game.isCheckmate())view.classList.remove('won');
  storeSession();
  const check=game.isCheck();
  const outcome=chessOutcome();
  if(outcome){
    completeTraining(outcome);
    $('coachTitle').textContent='대국이 끝났어요';
    $('coachText').textContent=outcome+'로 대국을 마쳤어요.';
    $('moveInfo').textContent='대국이 끝났어요.';
  }else if(!selected&&!practiceMode){
    $('coachTitle').textContent='기물을 골라 보세요';
    $('coachText').textContent='초록색으로 표시한 칸으로 움직일 수 있어요.';
  }
  $('drawChess').hidden=mode!=='chess'||Boolean(outcome)||!chessDrawRules().claim;
  $('turn').textContent=outcome||(game.turn()==='w'?'백':'흑')+'의 차례'+(check?' · 체크!':'');
  refreshChessMarks();
}
$('drawChess').onclick=()=>{
  if(mode!=='chess'||busy||chessOutcome()||!chessDrawRules().claim)return;
  clear();
  chessDrawClaimed=true;
  status();
  $('moveInfo').textContent='반복 또는 50수 규칙으로 무승부를 청구했어요.';
  showChessResult();
};
function pieceMotion(from,to,target,jump,capture){
  const distance=Math.hypot(to.x-from.x,to.z-from.z);
  return {from,to,target,jump,capture,distance,start:performance.now(),
    duration:Math.min(550,310+distance*41+(jump?65:0)),pose:{x:from.x,z:from.z,height:0,lean:0}};
}
function stepPieceMotion(motion,now){
  const progress=motionEnabled()?Math.min(Math.max(0,(now-motion.start)/motion.duration),1):1;
  const travel=Math.min(1,progress/.88);
  const eased=travel*travel*(3-2*travel);
  const lift=Math.sin(Math.PI*travel)*(motion.jump?.95:Math.min(.42,.22+motion.distance*.035));
  const bounce=progress>.88?.075*Math.sin(Math.PI*(progress-.88)/.12):0;
  Object.assign(motion.pose,{progress,
    x:motion.from.x+(motion.to.x-motion.from.x)*eased,
    z:motion.from.z+(motion.to.z-motion.from.z)*eased,
    height:progress===1?0:lift+bounce,
    lean:progress===1?0:Math.sin(Math.PI*travel)*.19,
  });
  return progress===1;
}
// 잡기·체크 효과를 기물이 내려앉은 자리에 띄워요(연습 중에는 수업 안내를 방해하지 않게 쉬어요).
function screenOf(point){
  if(flatMode)return flatBoard.screen(point);
  const rect=view.getBoundingClientRect();
  const v=new T.Vector3(point.x,(point.y??0)+.3,point.z).project(camera);
  return {x:rect.left+(v.x+1)/2*rect.width,y:rect.top+(1-v.y)/2*rect.height};
}
function showBoardFx(point,info){
  if(practiceMode||$('gameView').hidden||!(info.captured||info.check))return;
  const at=screenOf(point);
  if(at)boardEvent(at.x,at.y,info);
}
let flatImpact;
function landPiece(point,capture){
  if(!motionEnabled())return;
  wakeBoard();landingAccent.play(point,capture,!flatMode&&mode==='go'?8/(alternatives.go.size-1):0);
  flatImpact={x:point.x,z:point.z,start:performance.now(),capture};
}
function move(from,to,promotion){
  if(practiceMode!=='chess'&&chessOutcome())return false;
  if(practiceMode==='chess'&&activeChessExercise.to&&(from!==activeChessExercise.from||to!==activeChessExercise.to)){
    practiceMessage(activeChessExercise.retry??activeChessExercise.line);
    return false;
  }
  let m;
  try{m=game.move({from,to,promotion})}catch{return false}
  if(!m)return false;
  view.classList.add('played');
  storeSession();
  if(m.color==='w')consumeTrainingHint();
  if($('sound').checked)preparePlacementSound();
  const obj=pieces.get(from), end=pos(to);
  const raised=flatMode?0:obj?.getObjectByName('body')?.position.y??0;
  clear();

  function finish(){
    busy=false;
    if($('sound').checked)districtHit('chess',m.captured);
    landPiece(end,Boolean(m.captured));
    if(practiceMode==='chess'){advanceChessPractice();return}
    showBoardFx(end,{captured:Boolean(m.captured),check:game.isCheck()&&!game.isCheckmate(),who:chessLevel?(m.color==='w'?'me':'them'):'family'});
    rebuild();status();
    showChessResult();
    scheduleChessOpponent();
    try{localStorage.setItem('ck-preview',game.pgn())}catch{}
  }
  $('moveInfo').textContent=(m.color==='w'?'백':'흑')+' '+names[m.piece]+' · '+from+' → '+to;
  $('coachTitle').textContent='좋아요! 한 수를 두었어요';
  if(!chessOutcome())$('coachText').textContent='이제 '+(game.turn()==='w'?'하얀':'검은')+' 기물의 차례예요. 다른 기물도 선택해 보세요.';
  if(motionEnabled()&&obj){
    busy=true;
    animation={raised,heading:obj.rotation.y,...pieceMotion(obj.position.clone(),end,to,m.piece==='n',Boolean(m.captured)),obj,finish,taken:m.captured?{type:m.captured,color:m.color==='w'?'b':'w',square:m.flags.includes('e')?to[0]+from[1]:to}:null,victim:m.captured?pieces.get(m.flags.includes("e")?to[0]+from[1]:to):null};
  }else finish();
  return true;
}
function updateChessMotion(now){
  if(!animation){
    if(selected&&!flatMode){
      const b=pieces.get(selected)?.getObjectByName('body');
      if(b?.userData.picked!=null)b.position.y=.19*Math.sin(Math.min(1,Math.max(0,now-b.userData.picked)/140)*Math.PI/2);
    }
    return;
  }
  const a=animation,done=stepPieceMotion(a,now);
  if(a.victim&&!flatMode&&!a.capturedFx&&a.pose.progress>=.34){
    effects3d.fly(a.victim);a.victim.visible=false;a.capturedFx=true;
  }
  const {x,z,height,lean}=a.pose;
  if(a.jump&&!a.hoof&&a.pose.progress>.6&&$('sound').checked){
    playPlacementSound('hoof');a.hoof=true;
  }
  const travel=Math.min(1,a.pose.progress/.88);
  const arc=!flatMode&&travel<1?4*travel*(1-travel)*(a.jump?.95:Math.min(.42,.22+a.distance*.035)):height;
  const lift=arc+(!flatMode?a.raised*Math.max(0,1-a.pose.progress*4):0);
  a.obj.position.set(x,a.from.y+lift,z);
  const foot=a.obj.getObjectByName('contact');
  if(foot)foot.position.y=-lift;
  a.obj.rotation.set((a.to.z-a.from.z)*lean/a.distance,a.heading,-(a.to.x-a.from.x)*lean/a.distance);
  if(done){animation=null;a.finish()}
}
const boardPointers=new Set();
let down;
view.addEventListener('pointerdown',event=>{
  boardPointers.add(event.pointerId);
  down=boardPointers.size===1&&event.button===0?{id:event.pointerId,x:event.clientX,y:event.clientY}:undefined;
});
view.addEventListener('pointercancel',event=>{
  boardPointers.delete(event.pointerId);
  down=undefined;
});
view.addEventListener('pointerup',e=>{
  boardPointers.delete(e.pointerId);
  const start=down;
  down=undefined;
  if(practiceWaiting||busy||!start||start.id!==e.pointerId||Math.hypot(e.clientX-start.x,e.clientY-start.y)>(e.pointerType==='touch'?12:7))return;if(flatMode)drawFlatBoard(performance.now());const p=flatMode?flatBoard.point(e.clientX,e.clientY):projectBoardPoint(e);if(!p)return;if(mode!=='chess'){if(!practiceMode&&boardLevels[mode]&&alternatives[mode].turn===2&&!alternatives[mode].scoring)return;playAlternative(p);return}if(chessLevel&&game.turn()==='b')return;const f=Math.floor(p.x+4),r=8-Math.floor(p.z+4);if(f<0||f>7||r<1||r>8)return;const s='abcdefgh'[f]+r;if(s===selected){clear();if(!practiceMode)status();$('moveInfo').textContent='기물 선택을 해제했어요.';return}if(selected){const candidate=game.moves({square:selected,verbose:true}).find(m=>m.to===s);if(candidate){if(candidate.isPromotion()){choosePromotion(selected,s);return}if(move(selected,s))return;if(chessCheckStep>=0)return}if(practiceMode==='chess'&&s!==selected&&game.get(s)?.color!==game.turn()){practiceMessage(activeChessExercise.retry??activeChessExercise.line);return}}select(s)});
const promotionDialog=$('promotionChoice');
function choosePromotion(from,to){
  const position=game.fen();
  const glyphs=game.turn()==='w'?['♕','♖','♗','♘']:['♛','♜','♝','♞'];
  promotionDialog.querySelectorAll('[data-promote] span').forEach((icon,i)=>{icon.textContent=glyphs[i]});
  promotionDialog.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    const selectedPiece=event.submitter?.value;
    promotionDialog.close();
    if(selectedPiece&&mode==='chess'&&game.fen()===position)move(from,to,selectedPiece);
  };
  promotionDialog.showModal();
}
function projectBoardPoint(e){const rect=view.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);rays.setFromCamera(pointer,camera);const p=new T.Vector3();return rays.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.08),p);}
const viewPicker=$('viewPicker');
const inGarden=()=>!$('activityView').hidden&&$('activityView').dataset.game==='reversi';

$('viewPickerOpen').onclick=()=>{
  syncViewChoices();
  viewPicker.showModal();
  viewPicker.querySelector('[aria-pressed="true"]')?.focus();
};
$('viewPickerClose').onclick=()=>viewPicker.close();
function chooseBoardView(id){
  if(mode==='chess'&&id!=='flat'&&id!=='top')id='front';
  if(id==='flat')showFlatBoard('');
  else if(renderer&&!contextLost){
    selectedView=id;
    aimBoard();
    show3DBoard();
  }
}
for(const id of ['angle','top','player','flatToggle']){
  $(id).onclick=()=>{
    const choice=id==='flatToggle'?'flat':id;
    if(inGarden())gardenView?.choose(choice);
    else chooseBoardView(choice);
    rememberView(inGarden()?'reversi':mode,choice==='player'?'angle':choice);
    syncViewChoices();
    viewPicker.close();
  };
}
for(const button of $('chessViews').querySelectorAll('button')){
  button.onclick=()=>chooseBoardView(button.dataset.chessView);
}
$('viewPickerOpen').hidden=true;
try{$('sound').checked=localStorage.getItem('ck-placement-sound')!=='off'}catch{}
$('sound').onchange=()=>{
  try{localStorage.setItem('ck-placement-sound',$('sound').checked?'on':'off')}catch{}
  if($('sound').checked)preparePlacementSound();
  else stopPlacementPreview();
};
$('soundPreview').onclick=()=>{if($('sound').checked)previewPlacementSounds()};
$('undo').onclick=()=>{if(busy||training)return;hideVictory();if(savedChessExercise){restoreChessExercise();return}if(savedBoardPractice){restoreBoardPractice();return}practiceMode=null;if(mode!=='chess'){stopBoardSearch();if(boardLevels[mode]&&alternatives[mode].turn===1)alternatives[mode].undo();if(alternatives[mode].undo())refreshAlternative('한 수를 되돌렸어요');return}abortChessSearch();chessDrawClaimed=false;if(chessLevel&&game.turn()==="w")game.undo();game.undo();clear();rebuild();status();$('moveInfo').textContent='한 수를 되돌렸어요'};$('reset').onclick=()=>{if(busy||training)return;hideVictory();if(savedChessExercise){restoreChessExercise();return}if(savedBoardPractice){restoreBoardPractice();return}practiceMode=null;if(mode!=='chess'){stopBoardSearch();alternatives[mode].reset();refreshAlternative('처음 배치로 돌아왔어요');return}abortChessSearch();chessDrawClaimed=false;game.reset();clear();rebuild();status();$('moveInfo').textContent='처음 배치로 돌아왔어요'};
$('lesson').onclick=()=>{if(busy)return;abortChessSearch();chessDrawClaimed=false;game.reset();clear();rebuild();select('e2');$('coachTitle').textContent='첫 번째 미션 · 폰의 첫걸음';$('coachText').textContent='보라색으로 표시한 폰을 초록색 e4 칸으로 옮겨 보세요. 처음에는 두 칸 갈 수 있어요.'};$('settings').onclick=()=>$('options').showModal();$('close').onclick=()=>$('options').close();$('help').onchange=()=>{if(selected)select(selected)};$('quality').onchange=()=>{if(!renderer||flatMode)return;const q=$('quality').value;renderer.shadowMap.enabled=q!=='low';key.shadow.mapSize.set(q==='high'?2048:1024,q==='high'?2048:1024);if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null}resize()};
function resize(){const width=view.clientWidth,height=view.clientHeight;if(!width||!height)return;if(renderer&&!flatMode){
    const quality=$('quality').value;
    const target=quality==='high'?2:quality==='medium'?(touchDevice&&['chess','go'].includes(view.dataset.district)?1.35:1.65):1.15;
    const pixelLimit=touchDevice?1850000:3500000;
    const lean=leanStage&&['chess','go'].includes(view.dataset.district);
    const ratio=Math.min(devicePixelRatio||1,lean?1:target,Math.sqrt(pixelLimit/(width*height)));
    renderer.setDrawingBufferSize(width,height,ratio);
  }camera.aspect=width/height;camera.fov=camera.aspect<.86?Math.min(55,37*.86/camera.aspect):37;camera.updateProjectionMatrix();aimBoard()}new ResizeObserver(resize).observe(view);resize();
// 대국 중 4초 넘게 24FPS 아래로 떨어지면 그래픽 품질을 한 단계씩(최대 두 번) 낮춰요.
let autoDowngrades=0;
function autoQuality(){
  if(flatMode||!renderer||document.hidden||autoDowngrades>=2||samples.length<4)return;
  // 8FPS 아래는 기기가 느린 게 아니라 브라우저가 화면을 멈춰 둔 경우라서 세지 않아요.
  const recent=samples.slice(-4);
  if(recent.some(f=>f<8)||recent.reduce((a,b)=>a+b,0)/recent.length>=24)return;
  const q=$('quality'), next=q.value==='high'?'medium':q.value==='medium'?'low':null;
  if(!next)return;
  q.value=next;q.onchange();autoDowngrades++;samples.length=0;

}
var redrawUntil=performance.now()+500,lastPaint=0;
let slowMotionFrames=0,previousMotionTime=0;
function watchMotion(now){
  if(!touchDevice||flatMode||(!busy&&!animation)||!['go','chess'].includes(mode)){
    previousMotionTime=0;return;
  }
  if(previousMotionTime){
    const dt=now-previousMotionTime;
    if(dt>49&&dt<900)slowMotionFrames++;
    else if(dt<32)slowMotionFrames=Math.max(0,slowMotionFrames-1);
    if(!leanStage&&slowMotionFrames>=2){
      leanStage=true;
      view.classList.add('lean-stage');
      lighting3d(true,true);
      slowMotionFrames=0;
      resize();
    }else if(slowMotionFrames>=7){
      slowMotionFrames=0;
      showFlatBoard('기물이 부드럽게 움직이도록 2D 판으로 전환했어요. 시점에서 3D를 다시 선택할 수 있어요.');
    }
  }
  previousMotionTime=now;
}
function wakeBoard(){redrawUntil=performance.now()+560}
document.addEventListener('floor:ready',wakeBoard);
for(const action of ['click','pointerdown','pointerup','pointermove','pointerleave','change'])document.addEventListener(action,wakeBoard,true);
new ResizeObserver(wakeBoard).observe(view);
function loop(now){requestAnimationFrame(loop);watchMotion(now);updateChessMotion(now);updateAlternativeLanding(now);document.getElementById("boardLesson").hidden=!practiceMode;practiceGuide.update(now,practiceMode===mode?guideTarget:null,camera,document.documentElement.classList.contains("lumi-speaking"),chessCheckStep!==3);landingAccent.update(now);effects3d.tick(now);if($('gameView').hidden)return;if(flatMode)drawFlatBoard(now);else{try{
  if(scenery?.tick(now,view.classList.contains('won')||mode==='gomoku'&&alternatives.gomoku.root.userData.bloom,leanStage||!motionEnabled())||busy||practiceMode||animation||alternativeLanding||effects3d.active||now<redrawUntil||now-lastPaint>850){
    if(mode==='chess')drawPieces3d(renderer,camera,pieces);
    else renderer.render(scene,camera);
    lastPaint=now;
  }
}catch(error){console.warn('3D frame failed',error);showFlatBoard('3D 화면에 문제가 생겨 2D로 바꿨어요. 대국을 이어갈 수 있어요.')}}frames++;if(now-last>1000){if(now-last<2000){samples.push(frames*1000/(now-last));autoQuality()}if(samples.length>10)samples.shift();$('performance').textContent=flatMode?'2D 모드':`${Math.round(samples.at(-1)??0)} FPS · ${renderer.info.render.triangles.toLocaleString()} 삼각형`;frames=0;last=now}}requestAnimationFrame(loop);
window.chessPreview={game,select,move,renderer,scene,camera,getMetrics:()=>({fps:samples.slice(-10),triangles:renderer?.info.render.triangles??0,drawCalls:renderer?.info.render.calls??0,pieces:pieces.size,webgl:!flatMode&&Boolean(renderer?.capabilities.isWebGL2)})};




const gomokuBoards = Object.fromEntries([9,11,15,19].map(size=>[size,createStoneBoard('gomoku',matte(0xffebc9),matte(0x263451),matte(0xfff6e6),size)]));
const goBoards=Object.fromEntries([19,13,9].map(n=>[n,createStoneBoard('go',matte(0xf5cd8c),ebony,ivory,n,pebble)]));
const alternatives = {
  gomoku: gomokuBoards[9],
  go: goBoards[19],
  janggi: createJanggiBoard(matte(0xf6c18a)),
};
const gameCopy = {
  gomoku: ['다섯송이 꽃밭 · 9×9','다섯 돌을 이어 보세요','번갈아 돌을 놓아요. 다섯 돌을 이으면 이겨요.'],
  go: ['대숲 연못 · 19줄','돌을 둘러싸 보세요','검은 돌부터 놓아요. 상대 돌을 둘러싸면 잡아요.'],
  janggi: ['기와골 한옥 마을','장기 기물을 옮겨 보세요','초가 먼저예요. 말을 고르면 갈 수 있는 점이 보여요.'],
};
let alternativeLanding;
const janggiNote='외통으로도 이겨요. 장군 없이 둘 수가 없거나 같은 배치와 차례가 세 번 나오면 무승부예요. 빅장과 한 수 쉼은 적용하지 않아요.';
// 낮은 단계는 작은 판에서 시작해요. 대국 설정에서 다른 크기를 고를 수 있어요.
const goSizeFor=level=>!level?19:level<=3?9:level<=6?13:19;
let goSizeChosen=false;
function useGoBoard(n){
  stopBoardSearch();
  alternatives.go.root.visible=false;
  alternatives.go=goBoards[n];
  alternatives.go.root.visible=mode==='go';
  gameCopy.go[0]='대숲 연못 · '+n+'줄'+'';
  if(mode==='go')title.textContent=gameCopy.go[0];
}
function district(name){
 if(view.dataset.district==='go'&&name!=='go'){
   for(const button of viewPicker.querySelectorAll('.view-choices button'))button.classList.toggle('active',button.id==='angle');
 }
 view.dataset.district=name;
 $('gameView').dataset.district=name;
 document.documentElement.dataset.district=name;
 view.classList.remove('played','won');
}
district(mode);
for(const board of new Set([...Object.values(alternatives),...Object.values(goBoards),...Object.values(gomokuBoards)])){
  board.root.visible=false;
  scene.add(board.root);
}
const title=document.querySelector('.stage-top h2');
const tabs=document.querySelectorAll('[data-game]');
function refreshAlternative(message){
  wakeBoard();
  storeSession();
  refreshStoneHints();
  const board=alternatives[mode];
  document.getElementById('passGo').hidden=mode!=='go'||board.scoring||Boolean(board.winner);
  document.getElementById('scoreGo').hidden=mode!=='go'||!board.scoring;
  $('resumeGo').hidden=mode!=='go'||!board.scoring||practiceMode==='go';
  if(!board.winner)view.classList.remove('won');
  $('turn').classList.remove('in-check');
  if(board.winner){
    completeTraining(message);
    $('coachTitle').textContent='대국이 끝났어요';
    $('coachText').textContent=resultHeading(board.winner)+'로 대국을 마쳤어요.';
    message=/^흑 .*점 · 백 .*점/.test(message??'')?message:(board.resultReason||'대국이 끝났어요.');
  }else if(!practiceMode){
    $('coachTitle').textContent=gameCopy[mode][1];
    $('coachText').textContent=gameCopy[mode][2];
  }
  const sides=mode==='janggi'?['초','한']:['흑','백'];
  $('turn').textContent=board.winner===3?'무승부':board.winner?sides[board.winner-1]+' 승리':board.scoring?'계가 중':sides[board.turn-1]+'의 차례';
  // 장기 1~6단계: 말 점수를 보여 줘서 얼마나 앞서는지 알 수 있어요.
  if(mode==='janggi')board.mercy=practiceMode?0:janggiLead(boardLevels.janggi);
  const scoring=mode==='janggi'&&board.mercy&&!board.winner;
  $('matchScore').hidden=!scoring;
  if(scoring){
    const [mine,theirs]=board.points;
    $('matchScore').replaceChildren(...[['나 '+mine+' : 컴퓨터 '+theirs,'b'],[board.mercy+'점 앞서면 이겨요','small']].map(([text,tag])=>Object.assign(document.createElement(tag),{textContent:text})));
  }
  $('moveInfo').textContent=message;
}
function resultHeading(winner){
  if(winner===3)return '무승부';
  const sides=mode==='janggi'?['초','한']:mode==='chess'?['백','흑']:['흑','백'];
  return sides[winner-1]+' 승리';
}
function restartFinishedMatch(){
  if(training){
    const kind=training.kind;
    exitTrainingMatch();
    startTrainingMatch(kind);
    return;
  }
  $('reset').click();
}
// 보석은 한 판에 한 번만: 결과를 다시 열거나 무르고 다시 이겨도 또 받지 않아요.
// '처음 배치'(새 대국 포함)를 누르면 그 판은 다시 보상을 받을 수 있어요.
const rewardedBoards=new Set();
const rewardKey=()=>mode==='chess'?'chess':alternatives[mode];
// 모험 지도 별: ★ 이기기 · ★★ 무르기 없이 · ★★★ 무르기도 이동 안내도 없이.
// 판을 처음 배치로 돌릴 때부터 기록하고, 이어서 두는 판은 안내를 쓴 것으로 봐요.
const matchFlags=new Map();
const flagsFor=()=>{
  const key=rewardKey();
  if(!matchFlags.has(key))matchFlags.set(key,{undo:false,assist:true});
  return matchFlags.get(key);
};
const freshFlags=()=>matchFlags.set(rewardKey(),{undo:false,assist:false});
$('reset').addEventListener('click',()=>{rewardedBoards.delete(rewardKey());freshFlags()});
$('undo').addEventListener('click',()=>{flagsFor().undo=true});
$('viewport').addEventListener('pointerdown',()=>{if($('assistLevel').value==='on')flagsFor().assist=true});
function showMatchResult(winner,reason,sound=true){
  if($('gameView').hidden)return;
  if((mode==='chess'||mode==='go')&&winner!==3){
    view.classList.add('won');
    if(mode==='go'&&sound&&!flatMode&&motionEnabled())effects3d.celebrate();
  }
  const fresh=sound&&!rewardedBoards.has(rewardKey());
  if(fresh)rewardedBoards.add(rewardKey());
  const computer=mode==='chess'?chessLevel:boardLevels[mode];
  const kind=winner===3?'draw':computer&&winner===2?'loss':'win';
  const heading=resultHeading(winner);
  const title=computer&&kind==='win'?'승리!':kind==='loss'?'컴퓨터 승리':heading;
  const detail=reason;
  showVictory({
    title,detail,kind,sound:sound&&$('sound').checked,
    restartMatch:restartFinishedMatch,
    changeDifficulty:()=>$('matchStart').click(),
    reward:fresh?{level:computer||0,id:mode,stars:kind==='win'&&computer?1+(!flagsFor().undo)+(!flagsFor().undo&&!flagsFor().assist):0}:undefined,
    nextStep:computer&&!training?{text:'Lv.'+(computer+1)+' 도전',
      available:()=>computer<10&&availableStages(state().stars,mode,10)[computer],
      go:()=>startLevel(computer+1)}:undefined,
  });
}
// 결과 창의 '다음 레벨 도전': 대국 설정 창을 거치지 않고 바로 다음 레벨로 새 대국을 시작해요.
function startLevel(level){
  $('matchStart').click();
  const choice=matchChoice.querySelector('input[value="'+level+'"]');
  if(!choice||choice.disabled)return;
  choice.checked=true;matchChoice.onchange();
  matchSetup.querySelector('form').requestSubmit();
}
function showChessResult(sound=true){
  const result=chessResult();
  if(!result)return;
  const reason={
    체크메이트:'체크메이트 · 왕이 공격을 피할 수 없어요.',
    스테일메이트:'스테일메이트 · 왕은 체크가 아니지만 둘 수 있는 수가 없어요.',
    '기물 부족':'기물 부족 · 체크메이트를 만들 수 있는 기물이 남아 있지 않아요.',
  }[result.reason]??result.reason;
  showMatchResult(result.winner,reason,sound);
}
function announceBoardVictory(detail,sound=true){
  const {winner}=alternatives[mode];
  if(!winner)return;
  const reason=detail??(mode==='janggi'?(alternatives.janggi.resultReason||(winner===3?'무승부':'외통')):mode==='gomoku'?(winner===3?'판을 다 채웠어요.':'다섯 돌 잇기'):'계가 완료');
  showMatchResult(winner,reason,sound);
}
function fadeStone(p,color,n){
  const a=screenOf(p),b=screenOf({x:p.x+8/(n-1),z:p.z});
  if(!a||!b)return;
  const rect=view.getBoundingClientRect(),d=.88*Math.hypot(a.x-b.x,a.y-b.y);
  const token=document.createElement('span');
  token.style.cssText='pointer-events:none;position:absolute;border-radius:50%;box-shadow:0 2px 4px #24203655';
  Object.assign(token.style,{left:a.x-rect.left-d/2+'px',top:a.y-rect.top-d/2+'px',width:d+'px',height:d+'px',background:color===1?'#202c40':'#fff7ef'});
  view.append(token);
  token.animate([{transform:'scale(1)'},{transform:'translateY(15%) scale(.3)',opacity:0}],{duration:190}).finished.then(()=>token.remove());
}
function playAlternative(point){
  const board=alternatives[mode];
  if(practiceMode==='go'&&activeGoExercise.action){playGoPractice(point);return}
  if(practiceMode===mode&&mode!=='janggi'){
    const distance=Math.hypot(point.x-practiceTarget.x,point.z-practiceTarget.z);
    if(distance>.35){practiceMessage(mode==="go"?activeGoExercise.line:activeGomokuExercise.line);return}
    point=practiceTarget;
  }
  const oldGrid=mode==='go'&&motionEnabled()?board.snapshot().grid:null;
  const result=board.play(point);
  if(result.captured&&oldGrid){
    const after=board.snapshot().grid;
    if(!flatMode)board.sinkCaptured(oldGrid,after,effects3d);
    else oldGrid.forEach((color,i)=>{
      if(color&&!after[i])fadeStone(board.pointAt(i%board.size,Math.floor(i/board.size)),color,board.size);
    });
  }
  if(result.error){refreshAlternative(result.error);return}
  if(!result.played)return;
  const wasPractice=practiceMode===mode;
  if(wasPractice&&mode==='janggi'&&(result.from!==activeJanggiExercise.from||result.to!==activeJanggiExercise.to)){
    board.undo();
    refreshAlternative('표시된 기물을 다시 골라 목표점으로 옮겨 보세요.');
    practiceMessage(activeJanggiExercise.line);
    return;
  }
  const janggi=mode==='janggi';
  const at=i=>board.pointAt(i%9,Math.floor(i/9));
  const destination=janggi?at(result.to):point;
  alternativeAccent={point:destination,captured:Boolean(result.captured),check:Boolean(result.check),janggi,
    who:boardLevels[mode]?(board.turn===1?'them':'me'):'family'};
  if(board.turn===2)consumeTrainingHint();
  if($('sound').checked)preparePlacementSound();
  if(motionEnabled()){
    const motion=janggi?pieceMotion(at(result.from),destination,result.to,result.jump,Boolean(result.captured)):null;
    if(motion)board.positionLanding(motion.pose);
    else board.lift(.45);
    busy=true;
    alternativeLanding={board,start:performance.now(),motion,practiceSucceeded:wasPractice};
  }else{
    if($('sound').checked)mode==='go'?districtHit(mode,alternativeAccent?.captured):playPlacementSound(mode);
    if(!wasPractice)showBoardFx(destination,alternativeAccent);
  }
  if(wasPractice){
    if(!busy)advanceBoardPractice();
    return;
  }
  refreshAlternative(result.check?'장군!':result.captured?result.captured+'개를 잡았어요':mode==='janggi'?'기물을 옮겼어요':'돌을 놓았어요');
  if(!wasPractice&&!busy){announceBoardVictory();scheduleBoardOpponent()}
}
function updateAlternativeLanding(now){
  if(!alternativeLanding)return;
  const {board,start,motion,practiceSucceeded}=alternativeLanding;
  if(motion){
    const done=stepPieceMotion(motion,now);
    board.positionLanding(motion.pose);
    if(!done)return;
  }else{
    const progress=motionEnabled()?Math.min((now-start)/220,1):1;
    if(!flatMode&&mode==='go'){
      const t=Math.min(1,progress/.78);
      board.lift(.45*(1-t*t)+.041*Math.sin(Math.PI*Math.max(0,(progress-.78)/.22)));
    }else board.lift(.45*(1-progress*progress));
    if(progress<1)return;
  }
  alternativeLanding=null;
  if(alternativeAccent){
    landPiece(alternativeAccent.point,alternativeAccent.captured);
    if(!practiceSucceeded)showBoardFx(alternativeAccent.point,alternativeAccent);
  }
  busy=false;
  if(practiceSucceeded)advanceBoardPractice();
  else if(!practiceMode){announceBoardVictory();scheduleBoardOpponent()}
  if($('sound').checked)mode==='go'?districtHit(mode,alternativeAccent?.captured):playPlacementSound(mode);
}
for(const tab of tabs)tab.onclick=()=>{
  if(busy)return;
  if(mode===tab.dataset.game)return
  exitTrainingMatch();
  restoreChessExercise();
  restoreBoardPractice();
  practiceMode=null;
  abortChessSearch();
  stopLumi();
  hideVictory();
  landingAccent.clear();
  flatImpact=undefined;
  mode=tab.dataset.game;district(mode);
  showChessStudio(mode==='chess');
  resetTrialPrompt();
  clear();
  clearStoneHints();
  refreshChessMarks();
  effects3d.clear();
  alternativeAccent=null;
  stopBoardSearch();
  const chess=mode==='chess';
  document.getElementById("chessOpponent").hidden=!chess;
  document.getElementById("otherOpponent").hidden=chess;
  if(!chess)document.getElementById("boardOpponent").value=String(boardLevels[mode]);
  for(const object of [...chessBoardObjects,...pieces.values()])object.visible=chess;
  for(const [name,board] of Object.entries(alternatives))board.root.visible=name===mode;
  for(const button of tabs)button.setAttribute('aria-pressed',String(button===tab));
  $('lesson').hidden=!chess;
  document.querySelector('#gameView .legend').hidden=false;
  $('turn').classList.remove('in-check');
  $('reset').textContent='처음 배치';
  $('chessViews').hidden=true;
  $('viewPickerOpen').hidden=false;
  chooseBoardView(boardView(mode));
  if(chess){
    document.getElementById('passGo').hidden=true;
    document.getElementById('scoreGo').hidden=true;
    $('resumeGo').hidden=true;
    title.textContent='새벽 종탑 안뜰';
    $('coachTitle').textContent='기물을 골라 보세요';
    $('coachText').textContent='초록색으로 표시한 칸으로 움직일 수 있어요.';
    $('moveInfo').textContent='기물을 선택해 보세요';
    status();
    scheduleChessOpponent();
  }else{
    document.getElementById("drawChess").hidden=true;
    [title.textContent,$('coachTitle').textContent,$('coachText').textContent]=gameCopy[mode];
    refreshAlternative('교차점을 눌러 보세요');
    scheduleBoardOpponent();
  }
};

$('gomokuSize').onchange=()=>{
  const size=$('gomokuSize').value;
  if(mode!=='gomoku')return;
  if(busy){
    $('gomokuSize').value=Object.keys(gomokuBoards).find(key=>gomokuBoards[key]===alternatives.gomoku);
    return;
  }
  restoreBoardPractice();
  practiceMode=null;
  stopBoardSearch();
  hideVictory();
  alternatives.gomoku.root.visible=false;
  alternatives.gomoku=gomokuBoards[size];
  alternatives.gomoku.root.visible=true;
  title.textContent=gameCopy.gomoku[0]='다섯송이 꽃밭 · '+size+'×'+size;
  refreshAlternative('교차점을 눌러 보세요');
  scheduleBoardOpponent();
};


const stoneHints=new T.Group();
scene.add(stoneHints);
let hoverPoints=[];
const ghost=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshStandardMaterial({transparent:true,opacity:.68,depthWrite:false}));
ghost.userData.preview=true;
function clearGhost(){ghost.removeFromParent()}
function previewIntersection(e){
  if(!hoverPoints.length)return;
  clearGhost();
  const board=alternatives[mode];
  if(busy||practiceWaiting||board.scoring||board.winner||(!practiceMode&&boardLevels[mode]&&board.turn===2))return;
  if(flatMode)drawFlatBoard(performance.now());const p=flatMode?flatBoard.point(e.clientX,e.clientY):projectBoardPoint(e);
  if(!p)return;
  const step=board.pointAt(1,0).x-board.pointAt(0,0).x;
  const target=hoverPoints.find(q=>Math.abs(q.x-p.x)<step/2&&Math.abs(q.z-p.z)<step*(mode==='go'?23.6/22:1)/2);
  if(!target)return;
  ghost.material.color.setHex(target.danger?0xb12f47:board.turn===1?0x212942:0xfffcf2);
  ghost.scale.set(step*.45,step*.18,step*.45);
  ghost.position.set(target.x,.08+step*.18,target.z);
  stoneHints.add(ghost);
}
for(const event of ['pointermove','pointerdown'])view.addEventListener(event,previewIntersection);
for(const event of ['pointerleave','pointercancel','pointerup'])view.addEventListener(event,clearGhost);
const practiceRing=new T.RingGeometry(.12,.17,28);
const practiceRingMaterial=new T.MeshBasicMaterial({color:0x1a8259,side:T.DoubleSide});
const janggiGreen=new T.MeshBasicMaterial({color:0x50ff9e,toneMapped:false});
const judgeShape={ko:new T.RingGeometry(.103,.154,4),dead:new T.RingGeometry(.108,.163,28),1:new T.PlaneGeometry(.14,.14),2:new T.PlaneGeometry(.14,.14)};
const judgeColor=Object.fromEntries(Object.entries({ko:0x583580,dead:0x951938,1:0x192337,2:0xffffff}).map(([id,color])=>[id,new T.MeshBasicMaterial({color,toneMapped:false})]));
function clearStoneHints(){
  stoneHints.clear();
  hoverPoints=[];
  stoneHints.visible=false;
}
function refreshStoneHints(){
  clearStoneHints();
  if(mode==='chess')return;
  stoneHints.visible=true;
  const board=alternatives[mode];
  if(mode==='go')for(const [i,mark] of board.judgements()){
    const p=board.pointAt(i%board.size,Math.floor(i/board.size));
    const badge=new T.Mesh(judgeShape[mark],judgeColor[mark]);
    badge.userData.judge=mark;
    badge.rotation.x=-Math.PI/2;
    badge.position.set(p.x,.075+(mark==='dead'?1.4/(board.size-1):0),p.z);
    stoneHints.add(badge);
  }
  const showDanger=$('assistLevel').value==='on'&&board.turn===1&&noviceHints(boardLevels[mode])&&(mode==='go'||mode==='janggi');
  updateDangerLegend(false,'');
  if($('assistLevel').value!=='on')return;
  if(practiceMode===mode&&mode!=='janggi'&&practiceTarget){
    const target=new T.Mesh(practiceRing,practiceRingMaterial);
    target.rotation.x=-Math.PI/2;
    target.position.set(practiceTarget.x,.067,practiceTarget.z);
    stoneHints.add(target);
    return;
  }
  const points=board.legalPoints?.(showDanger)??[];
  if(mode==='go'||mode==='gomoku'){
    hoverPoints=points;
    updateDangerLegend(showDanger&&points.some(p=>p.danger),'빨간 미리보기 돌 · 놓으면 활로가 하나만 남아요(단수).');
    return;
  }
  updateDangerLegend(showDanger&&points.some(point=>point.danger),mode==='go'
    ?'빨간 점 · 놓으면 이 돌에 닿은 빈 점이 하나만 남아요(단수).'
    :'빨간 점 · 옮기면 상대가 바로 잡을 수 있어요.');
  if(mode==='janggi'){
    const attackers=new Map(points.flatMap(point=>(point.attackers??[]).map(attacker=>[attacker.index,attacker])));
    for(const attacker of attackers.values())stoneHints.add(destinationMarker(attacker,attackerRing,dangerMaterial,.092));
    if(attackers.size)updateDangerLegend(true,'빨간 점 · 잡힐 수 있는 칸 / 빨간 원 · 잡을 수 있는 상대 기물');
  }
  for(const point of points){
    if(mode==='janggi'){
      const geometry=point.capture?janggiCaptureSquare:janggiDestinationDot;
      const material=point.capture?janggiCaptureSignal:janggiMoveSignal;
      const marker=destinationMarker(point,geometry,material,.13);
      marker.renderOrder=4;
      stoneHints.add(marker);
      if(point.danger)stoneHints.add(destinationMarker(point,dangerDot,dangerMaterial,.14));
      if(practiceMode==='janggi'&&activeJanggiExercise){
        const to=activeJanggiExercise.to;
        const target=alternatives.janggi.pointAt(to%9,Math.floor(to/9));
        if(Math.hypot(point.x-target.x,point.z-target.z)<.01){
          const ring=new T.Mesh(practiceRing,janggiGreen);
          ring.rotation.x=-Math.PI/2;
          ring.position.set(point.x,.086,point.z);
          stoneHints.add(ring);
        }
      }
      continue;
    }
  }
}
$('assistLevel').onchange=()=>{
  $('help').checked=$('assistLevel').value==='on';
  if(mode==='chess'&&selected)select(selected);
  refreshStoneHints();
};
$('help').addEventListener('change',()=>{
  $('assistLevel').value=$('help').checked?'on':'off';
  refreshStoneHints();
});
function startLearning(firstTrial=false){
  if(training)return;
  if(savedChessExercise){restoreChessExercise();resetTrialPrompt()}
  if(savedBoardPractice){restoreBoardPractice();resetTrialPrompt()}
  $('studySizeBox').hidden=mode!=='go';
  $('studySize').value='19';
  openSchool(mode,lesson=>{
    if(mode==='go'){
      studyReturn=alternatives.go.size;
      useGoBoard($('studySize').value);
    }
    const course=practiceCourses[mode];
    const first=course.findIndex(index=>index>=lesson);
    practiceIndex=first<0?0:first;
    startPractice(course[practiceIndex]);
  },startTrainingMatch,()=>Boolean(readGraduation()),firstTrial);
}
$('learn').onclick=()=>startLearning();

let practiceMode=null, practiceTarget, activeChessExercise, savedChessExercise;
let chessCheckStep=-1;
const practiceCourses={
  chess:[0,2,3,4,5,6,7,8,9,10,11],
  gomoku:[0,1,2,3],
  go:[0,1,2,3,4,5,6],
  janggi:[0,1,2,3,4,5,7,8],
};
let practiceIndex=-1, practiceWaiting=false, cancelPracticeAdvance=()=>{};
function clearPracticeCourse(){
  cancelPracticeAdvance();
  practiceWaiting=false;
  practiceIndex=-1;
}
function pauseForNextPractice(next){
  if(mode==='chess'){rebuild();clear()}
  practiceWaiting=true;
  clearTimeout(demoFallback);
  $('boardLessonLine').textContent='맞았어요! 다음 연습으로 넘어가요.';
  $('boardDemo').hidden=true;
  $('moveInfo').textContent='연습 성공';
  cancelPracticeAdvance=praiseThenAdvance(()=>{
    practiceWaiting=false;
    next();
  });
}
function nextPractice(){
  const course=practiceCourses[practiceMode];
  if(practiceIndex<0||practiceIndex+1>=course.length)return false;
  pauseForNextPractice(()=>startPractice(course[++practiceIndex]));
  return true;
}
let activeJanggiExercise, savedBoardPractice, guideTarget, activeGoExercise, activeGomokuExercise;
const practiceGuide=createPracticeGuide(scene);
let studyReturn;
function restoreBoardPractice(){
  if(!savedBoardPractice)return;
  clearPracticeCourse();
  $('passGo').classList.remove('practice-action');
  $('scoreGo').classList.remove('practice-action');
  setTrainingHints(savedBoardPractice.help);
  savedBoardPractice.board.restore(savedBoardPractice.position);
  if(studyReturn){useGoBoard(studyReturn);studyReturn=null}
  savedBoardPractice=null;
  practiceMode=null;
  refreshAlternative('원래 대국으로 돌아왔어요.');
  scheduleBoardOpponent();
}
function restoreChessExercise(){
  if(!savedChessExercise)return;
  const {pgn,claimed,help}=savedChessExercise;
  clearPracticeCourse();
  chessCheckStep=-1;
  setTrainingHints(help);
  savedChessExercise=null;
  practiceMode=null;
  game.reset();
  if(pgn)game.loadPgn(pgn);
  chessDrawClaimed=claimed;
  clear();rebuild();status();
  document.getElementById('moveInfo').textContent='실습을 마치고 원래 대국으로 돌아왔어요.';
  scheduleChessOpponent();
}
function practiceMessage(text){
  document.getElementById('coachTitle').textContent='루미와 직접 연습';
  document.getElementById('coachText').textContent=text;
  if(practiceMode){
    document.getElementById('boardLesson').hidden=false;
    document.getElementById('boardLessonLine').textContent=text;
    document.getElementById('boardDemo').hidden=chessCheckStep===3||!guideTarget||(practiceMode==='go'&&Boolean(activeGoExercise.action));
  }
  if(practiceMode){
    clearTimeout(demoFallback);
    if(!playTrialWelcome)queuePracticeDemo();
  }
  if(playTrialWelcome){
    playTrialWelcome=false;
    speakLumi(lumiSamples.welcome+' '+text,undefined,'welcome',recordingByLine.get(text));
  }else speakLumi(text);
}
function startPractice(lesson){
  if(busy)return;
  stopBoardSearch();
  practiceMode=mode;
  document.querySelector('#boardLesson strong').textContent=practiceIndex>=0
    ? '루미와 판 위 연습 · '+(practiceIndex+1)+' / '+practiceCourses[mode].length
    : '루미와 판 위 연습';
  const priorHelp=document.getElementById("assistLevel").value==="on";
  document.getElementById('assistLevel').value='on';
  document.getElementById('assistLevel').dispatchEvent(new Event('change'));
  if(mode==='chess'){
    if(!savedChessExercise)savedChessExercise={pgn:game.pgn(),claimed:chessDrawClaimed,help:priorHelp};
    abortChessSearch();
    chessCheckStep=lesson===7?0:-1;
    showChessPracticePosition(chessCheckStep===0?checkExercises[0]:chessExercise(lesson));
    return;
  }else{
    const board=alternatives[mode];
    if(mode==='janggi'){
      savedBoardPractice??={board,position:board.snapshot(),help:priorHelp};
      activeJanggiExercise=janggiExercise(lesson);
      const to=activeJanggiExercise.to;
      guideTarget=board.pointAt(to%9,Math.floor(to/9));
      board.restore(activeJanggiExercise.position);
      const from=activeJanggiExercise.from;
      board.play(board.pointAt(from%9,Math.floor(from/9)));
      document.getElementById('top').click();
      refreshAlternative('강조한 기물을 움직여 보세요.');
      practiceMessage(activeJanggiExercise.line);
      return;
    }
    savedBoardPractice??={board,position:board.snapshot(),help:priorHelp};
    if(mode==='go'){
      activeGoExercise=goExercise(lesson,board.size);
      board.restore(activeGoExercise.position);
      setGoPracticeAction(activeGoExercise);
      document.getElementById('top').click();
      refreshAlternative(guideTarget?'루미가 가리킨 교차점을 눌러 보세요.':'화면의 패스 버튼을 눌러 보세요.');
      practiceMessage(activeGoExercise.line);
      return;
    }else if(mode==='gomoku'){
      activeGomokuExercise=gomokuExercise(lesson,Number(document.getElementById('gomokuSize').value));
      board.restore(activeGomokuExercise.position);
      practiceTarget=board.pointAt(...activeGomokuExercise.target);
      guideTarget=practiceTarget;
      document.getElementById('top').click();
      refreshAlternative('루미가 가리킨 점에 검은 돌을 놓아 보세요.');
      practiceMessage(activeGomokuExercise.line);
      return;
    }
  }
}
function setGoPracticeAction(exercise){
  activeGoExercise=exercise;
  $('passGo').classList.toggle('practice-action',exercise.action==='pass');
  $('scoreGo').classList.toggle('practice-action',exercise.action==='score');
  practiceTarget=exercise.target?alternatives.go.pointAt(...exercise.target):null;
  guideTarget=practiceTarget;
}
function playGoPractice(point){
  const board=alternatives.go;
  const {action,target,next,retry,line}=activeGoExercise;
  if(!target||!practiceTarget||Math.hypot(point.x-practiceTarget.x,point.z-practiceTarget.z)>.22){
    practiceMessage(retry??line);
    return;
  }
  const result=board.play(practiceTarget);
  const correct=action==='ko'?result.error?.startsWith('패 때문'):
    action==='mark'&&board.snapshot().dead.includes(target[1]*board.size+target[0]);
  if(correct&&next){
    setGoPracticeAction(next);
    refreshAlternative(next.line);
    practiceMessage(next.line);
  }else practiceMessage(retry??line);
}
function advanceBoardPractice(){
  if(nextPractice())return;
  finishPractice();
  restoreBoardPractice();
}
function finishPractice(){
  const completed=practiceMode;
  practiceMode=null;
  let firstTime=false;
  try{
    const key='ck-first-practice-'+profileId+'-'+completed;
    firstTime=localStorage.getItem(key)!=='done';
    localStorage.setItem(key,'done');
  }catch{}
  grant(firstTime?3:1,firstTime?'첫 연습 완료!':'연습 완료');
  practiceMessage('잘했어! 직접 한 수를 두었네. 이제 더 연습해 보자.');
  if(trialMode===completed)showTrialNext();
}

document.getElementById('passGo').onclick=()=>{
  if(busy||practiceWaiting||mode!=='go')return;
  if(practiceMode==='go'){
    if(activeGoExercise.action!=='pass'){practiceMessage(activeGoExercise.line);return}
    const message=alternatives.go.pass();
    if(message){setGoPracticeAction(activeGoExercise.next);refreshAlternative(message);practiceMessage(activeGoExercise.line)}
    return;
  }
  if(boardLevels.go&&alternatives.go.turn===2)return;
  if(training&&training.moves===0){refreshAlternative('패스하기 전에 먼저 돌을 한 번 놓아 보세요.');return}
  const side=alternatives.go.turn===1?'흑':'백';
  const message=alternatives.go.pass();
  if(message){refreshAlternative(side+'이 한 번 쉬었어요.'+(alternatives.go.scoring?' '+message:''));scheduleBoardOpponent()}
};
$('resumeGo').onclick=()=>{
  if(busy||mode!=='go'||practiceMode||!alternatives.go.resumePlay())return;
  refreshAlternative('계가를 멈추고 대국을 이어서 둬요.');
  scheduleBoardOpponent();
};
document.getElementById('scoreGo').onclick=()=>{
  if(busy||practiceWaiting||mode!=='go')return;
  if(practiceMode==='go'){
    if(activeGoExercise.action!=='score'){practiceMessage(activeGoExercise.line);return}
    const result=alternatives.go.score();
    if(result){
      refreshAlternative(result);
      advanceBoardPractice();
      showVictory({title:'계가 완료',detail:result,kind:'draw',changeDifficulty:()=>$('matchStart').click()});
    }
    return;
  }
  const message=alternatives.go.score();
  if(message){refreshAlternative(message);announceBoardVictory(message)}
};




let chessLevel=0, searchToken=0;
const opponent=document.getElementById('opponent');
['새싹','꼬마 기사','초보 기사','견습 기사','왕국 수비대','숙련 기사','왕실 기사','전략가','마스터','챔피언'].forEach((name,i)=>{
  opponent.add(new Option('Lv.'+(i+1)+' · '+name,String(i+1)));
});
opponent.onchange=()=>{
  if(busy||training||savedChessExercise){opponent.value=String(chessLevel);return}
  chessLevel=Number(opponent.value);
  document.getElementById('reset').click();
};
function abortChessSearch(){
  searchToken++;
  cancelChessOpponent();
}
async function scheduleChessOpponent(){
  if(mode!=='chess'||!chessLevel||game.turn()!=='b'||chessOutcome())return;
  const token=++searchToken;
  const start=game.fen();
  document.getElementById('moveInfo').textContent='컴퓨터가 생각하고 있어요.';
  try{
    const best=await computerChessMove(start,game.moves({verbose:true}),chessLevel);
    if(token!==searchToken||start!==game.fen()||mode!=='chess')return;
    move(best.slice(0,2),best.slice(2,4),best[4]);
  }catch(error){
    if(token===searchToken&&error.name!=='AbortError'){
      document.getElementById('moveInfo').textContent='컴퓨터를 시작하지 못했어요. 가족 대결로 바꾸거나 다시 시작해 보세요.';
    }
  }
}

const boardLevels={gomoku:0,go:0,janggi:0};
let boardTimer;
const boardOpponent=document.getElementById('boardOpponent');
['새싹','입문','기초','초급','초급 도전','중급','중급 도전','상급','전략가','챔피언'].forEach((name,i)=>{
  boardOpponent.add(new Option('Lv.'+(i+1)+' · '+name,String(i+1)));
});
boardOpponent.onchange=()=>{
  if(mode==='chess')return;
  if(busy||training||savedBoardPractice){boardOpponent.value=String(boardLevels[mode]);return}
  boardLevels[mode]=Number(boardOpponent.value);
  if(mode==='go'&&!goSizeChosen)useGoBoard(goSizeFor(boardLevels.go));
  document.getElementById('reset').click();
};
function stopBoardSearch(){
  clearTimeout(boardTimer);
  boardTimer=undefined;
}
function scheduleBoardOpponent(){
  if(mode==='chess'||practiceMode||busy||boardTimer)return;
  const board=alternatives[mode], level=boardLevels[mode];
  if(!level||board.turn!==2||board.winner||board.scoring)return;
  boardTimer=setTimeout(()=>{
    boardTimer=undefined;
    const point=board.computerPoint(level);
    if(point)playAlternative(point);
    else if(mode==='go')refreshAlternative(board.pass());
    else refreshAlternative('컴퓨터가 둘 수 있는 수를 찾지 못했어요.');
  },350);
}


const profile=document.getElementById('profile');
let profileId='1';
let restoringSession=false;
const allBoards={...Object.fromEntries(Object.entries(gomokuBoards).map(([size,board])=>['gomoku'+size,board])),go:goBoards[19],go13:goBoards[13],go9:goBoards[9],janggi:alternatives.janggi};
function storeSession(){
  if(restoringSession||practiceMode||savedChessExercise||savedBoardPractice||training)return;
  try{
    const snapshots=Object.fromEntries(Object.entries(allBoards).map(([key,board])=>[key,board.snapshot()]));
    const data={pgn:game.pgn(),claimed:chessDrawClaimed,snapshots,levels:boardLevels,chessLevel,size:document.getElementById('gomokuSize').value,goSize:alternatives.go.size};
    localStorage.setItem('ck-session-'+profileId,JSON.stringify(data));
  }catch{}
}
function restoreSession(){
  restoringSession=true;
  rewardedBoards.clear();
  matchFlags.clear();
  try{
    const saved=JSON.parse(localStorage.getItem('ck-session-'+profileId)||'{}');
    game.reset();
    if(saved.pgn)game.loadPgn(saved.pgn);
    chessDrawClaimed=Boolean(saved.claimed);
    rebuild();
    for(const piece of pieces.values())piece.visible=mode==='chess';
    for(const [key,board] of Object.entries(allBoards))board.restore(saved.snapshots?.[key]);
    for(const key of Object.keys(boardLevels))boardLevels[key]=saved.levels?.[key]??0;
    chessLevel=saved.chessLevel??0;
    opponent.value=String(chessLevel);
    useGoBoard(goBoards[saved.goSize]?saved.goSize:19);
    const size=saved.size??'9';
    document.getElementById('gomokuSize').value=size;
    hideVictory();
  alternatives.gomoku.root.visible=false;
    alternatives.gomoku=gomokuBoards[size]??gomokuBoards[9];
    alternatives.gomoku.root.visible=mode==='gomoku';
    gameCopy.gomoku[0]='다섯송이 꽃밭 · '+size+'×'+size;
    if(mode==='chess'){
      status();
      document.getElementById('moveInfo').textContent=saved.pgn?'저장한 대국을 이어서 둬요.':'첫 번째 수를 기다리고 있어요';
      scheduleChessOpponent();
    }else{
      document.getElementById('boardOpponent').value=String(boardLevels[mode]);
      title.textContent=gameCopy[mode][0];
      refreshAlternative('이어서 두거나 판을 비울 수 있어요.');
      scheduleBoardOpponent();
    }
    document.getElementById('resumeState').textContent='플레이어별로 대국과 수업 진도를 저장해요.';
  }catch(error){
    console.warn('Could not restore local game',error);
  }finally{
    restoringSession=false;
  }
}
profile.onchange=()=>{
  if(busy){profile.value=profileId;return}
  exitTrainingMatch();
  restoreChessExercise();
  restoreBoardPractice();
  storeSession();
  practiceMode=null;
  clear();
  abortChessSearch();
  stopBoardSearch();
  stopLumi();
  useGoBoard(19);
  goBoards[9].reset();goBoards[13].reset();
  profileId=profile.value;
  try{localStorage.setItem('ck-active-profile',profileId)}catch{}
  resetTrialPrompt();
  restoreSession();
};
// kingdom.js가 저장된 플레이어를 이미 골라 두었어요.
profileId=profile.value||'1';
let training=null;
const trainingBar=document.getElementById('trainingBar');
const trainingStatus=document.getElementById('trainingStatus');
const trainingHint=document.getElementById('trainingHint');
const trainingExit=document.getElementById('trainingExit');
const trainingControls=['assistLevel','help','opponent','boardOpponent','gomokuSize','undo','reset','lesson','learn'];
function graduationKey(){return 'ck-graduation-'+profileId+'-'+mode}
function readGraduation(){try{return localStorage.getItem(graduationKey())}catch{return null}}
function setTrainingHints(visible){
  document.getElementById('assistLevel').value=visible?'on':'off';
  document.getElementById('assistLevel').dispatchEvent(new Event('change'));
}
function startTrainingMatch(kind){
  if(busy||training)return;
  restoreChessExercise();
  restoreBoardPractice();
  storeSession();
  const priorHelp=document.getElementById('assistLevel').value==='on';
  if(mode==="go")useGoBoard(9);
  training={kind,moves:0,finished:false,priorHelp};
  rewardedBoards.delete(rewardKey());
  freshFlags();
  resetTrialPrompt();
  hideVictory();
  stopLumi();
  clear();
  abortChessSearch();
  stopBoardSearch();
  if(mode==='chess'){
    game.reset();chessDrawClaimed=false;chessLevel=1;opponent.value='1';rebuild();status();
  }else{
    alternatives[mode].reset();boardLevels[mode]=1;boardOpponent.value='1';
    refreshAlternative('첫 수를 두어 보세요.');
  }
  for(const id of trainingControls)document.getElementById(id).disabled=true;
  trainingBar.hidden=false;
  trainingHint.hidden=kind==='solo';
  trainingStatus.textContent=kind==='coach'?'코치와 첫 대국 · 처음 세 수는 위치를 보여줘요.':'졸업 대국 · 위치 표시 없이 한 판을 끝내 보세요.';
  setTrainingHints(kind==='coach');
}
function consumeTrainingHint(){
  if(!training||training.finished)return;
  training.moves++;
  if(training.kind!=='coach')return;
  if(training.moves>=3){
    setTrainingHints(false);
    trainingStatus.textContent='코치와 첫 대국 · 막힐 때만 도움을 요청해 보세요.';
  }
}
function completeTraining(result){
  if(!training||training.finished)return;
  training.finished=true;
  trainingHint.hidden=true;
  if(training.kind==='solo'){
    if(!readGraduation())grant(5,'졸업 대국 완료!','graduate:'+mode);
    try{localStorage.setItem(graduationKey(),result)}catch{}
    trainingStatus.textContent='졸업 대국 완료! 한 판을 끝까지 두었어요.';
  }else trainingStatus.textContent='첫 대국을 끝냈어요! 수업으로 돌아가 졸업 대국에 도전할 수 있어요.';
}
function exitTrainingMatch(){
  if(!training)return;
  const {priorHelp}=training;
  training=null;
  trainingBar.hidden=true;
  hideVictory();
  abortChessSearch();
  stopBoardSearch();
  clear();
  for(const id of trainingControls)document.getElementById(id).disabled=false;
  restoreSession();
  setTrainingHints(priorHelp);
}
trainingHint.onclick=()=>{
  if(!training||training.kind!=='coach'||training.finished||busy)return;
  setTrainingHints(true);
};
trainingExit.onclick=()=>{if(!busy)exitTrainingMatch()};
restoreSession();


const trialStart=document.getElementById('trialStart');
const trialNext=document.getElementById('trialNext');
let trialMode=null;
function resetTrialPrompt(){
  trialMode=null;
  trialNext.hidden=true;
}
function showTrialNext(){
  $('trialResult').textContent='판 위 연습 완료!';
  trialNext.hidden=false;
  document.getElementById('trialPlay').focus({preventScroll:true});
  trialNext.scrollIntoView({block:'nearest'});
}
let playTrialWelcome=false;
const previewStone=new T.Mesh(new T.SphereGeometry(.26,24,14),ebony);
previewStone.scale.set(1,.43,1);
function demoPracticeMove(){
  if(practiceMode==='go'&&activeGoExercise.action)return;
  if(!practiceMode||practiceWaiting||!guideTarget||!document.getElementById('motion').checked)return;
  const target=new T.Vector3(guideTarget.x,.17,guideTarget.z);
  if(mode==='chess'){
    if(!activeChessExercise.to)return;
    const model=pieces.get(activeChessExercise.from);
    if(model)practiceGuide.showDemo(model,model.position.clone(),pos(activeChessExercise.to));
    return;
  }
  if(mode==='janggi'){
    const board=alternatives.janggi;
    const from=activeJanggiExercise.from;
    const origin=board.pointAt(from%9,Math.floor(from/9));
    const model=board.root.children.flatMap(node=>node.isGroup?node.children:[])
      .find(node=>Math.hypot(node.position.x-origin.x,node.position.z-origin.z)<.01);
    if(model)practiceGuide.showDemo(model,new T.Vector3(origin.x,.17,origin.z),target);
    return;
  }
  practiceGuide.showDemo(previewStone,new T.Vector3(target.x,1.3,target.z),target);
}
document.addEventListener('lumi-line-start',event=>{
  if(practiceMode&&event.detail===document.getElementById('boardLessonLine').textContent){
    clearTimeout(demoFallback);
    demoPracticeMove();
  }
});
let demoFallback;
function queuePracticeDemo(){
  clearTimeout(demoFallback);
  demoFallback=setTimeout(demoPracticeMove,450);
}
document.getElementById('boardDemo').onclick=()=>{
  if(busy||!practiceMode||practiceWaiting)return;
  queuePracticeDemo();
  speakLumi(document.getElementById('boardLessonLine').textContent);
};
$('endBoardLesson').onclick=()=>{
  if(!practiceMode)return;
  animation=null;
  alternativeLanding=null;
  busy=false;
  clearTimeout(demoFallback);
  stopLumi();
  hideVictory();
  restoreChessExercise();
  restoreBoardPractice();
  resetTrialPrompt();
  $('boardLesson').hidden=true;
};
trialStart.onclick=()=>{
  if(busy||training)return;
  cancelPracticeAdvance();
  practiceWaiting=false;
  trialNext.hidden=true;
  trialMode=mode;
  practiceIndex=0;
  playTrialWelcome=true;
  startPractice(0);
  document.getElementById('boardLesson').scrollIntoView({block:'nearest'});
};
document.getElementById('trialAgain').onclick=()=>{
  if(busy)return;
  trialNext.hidden=true;
  practiceIndex=0;
  startPractice(0);
};
document.getElementById('trialPlay').onclick=()=>startTrainingMatch('coach');




function showChessPracticePosition(exercise){
  activeChessExercise={...exercise,line:exercise.line??lumiSamples.practice};
  setTrainingHints(Boolean(exercise.to));
  game.reset();
  if(exercise.fen)game.load(exercise.fen);
  chessDrawClaimed=false;
  clear();rebuild();
  document.getElementById('top').click();
  if(exercise.to){
    select(exercise.from);
    mark(exercise.to,0x23b875,true);
  }
  guideTarget=pos(exercise.to??exercise.from);
  document.querySelector('#boardLesson strong').textContent=practiceIndex>=0
    ? '루미와 체스 배우기 · '+(practiceIndex+1)+' / '+practiceCourses.chess.length
    : '루미와 판 위 연습';
  document.getElementById('turn').textContent=chessCheckStep>=0?'체크 실습 · '+(chessCheckStep+1)+' / '+checkExercises.length:'체스 실습';
  document.getElementById('moveInfo').textContent=exercise.to?'표시된 칸으로 옮겨 보세요.':'표시 없이 안전한 수를 골라 보세요.';
  practiceMessage(activeChessExercise.line);
}
function advanceChessPractice(){
  if(chessCheckStep>=0&&chessCheckStep+1<checkExercises.length){
    pauseForNextPractice(()=>showChessPracticePosition(checkExercises[++chessCheckStep]));
    return;
  }
  if(activeChessExercise.next){
    const next=activeChessExercise.next;
    pauseForNextPractice(()=>showChessPracticePosition(next));
    return;
  }
  if(nextPractice())return;
  if(game.isCheckmate())showVictory({title:'체크메이트 성공!',detail:'킹이 공격을 피할 길이 없어요.',changeDifficulty:()=>$('matchStart').click(),sound:$('sound').checked});
  finishPractice();
  restoreChessExercise();
}





const boardFocusButton=document.getElementById('boardFocus');
function setBoardFocus(focused){
  document.body.classList.toggle('board-focus',focused);
  boardFocusButton.setAttribute('aria-pressed',String(focused));
  boardFocusButton.textContent=focused?'메뉴 보기':'판 크게 보기';
  if(focused)boardFocusButton.scrollIntoView({block:'start'});
}
boardFocusButton.onclick=()=>setBoardFocus(boardFocusButton.getAttribute('aria-pressed')!=='true');
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&boardFocusButton.getAttribute('aria-pressed')==='true'&&
     !document.querySelector('dialog[open]'))setBoardFocus(false);
});

const matchSetup=$('matchSetup'), matchChoice=$('matchOpponent');
function currentOpponentControl(){
  return mode==='chess'?opponent:boardOpponent;
}
$('matchStart').onclick=()=>{
  const control=currentOpponentControl();
  const available=availableStages(state().stars,mode,10);
  const current=Number(control.value)>0&&!available[Number(control.value)-1]?'0':control.value;
  $('matchGame').textContent=Array.from(tabs).find(tab=>tab.dataset.game===mode).querySelector('.game-card-name').textContent;
  matchChoice.replaceChildren(...Array.from(control.options,option=>{
    const card=document.createElement('label');
    const choice=document.createElement('input');
    choice.type='radio';
    choice.name='matchLevel';
    choice.value=option.value;
    choice.disabled=Number(option.value)>0&&!available[Number(option.value)-1];
    choice.checked=option.value===current;
    const title=document.createElement('strong');
    const caption=document.createElement('small');
    const [first,second]=option.textContent.split(' · ');
    title.textContent=option.value==='0'?first:second;
    caption.textContent=choice.disabled?'잠김':option.value==='0'?'두 사람이 한 화면에서':first+' · 컴퓨터';
    card.append(choice,title,caption);
    return card;
  }));

  $('matchRuleNote').hidden=mode!=='gomoku'&&mode!=='janggi';
  $('matchRuleNote').textContent=mode==='gomoku'
    ?'다섯 돌 이상을 이으면 이겨요. 장목도 이기며, 금수는 적용하지 않아요.'
    :'';
  $('matchResetNote').textContent=practiceMode||training
    ? '연습을 마치고 새 대국을 시작해요.'
    : '시작하면 현재 판은 처음 배치로 돌아가요.';
  matchChoice.onchange=()=>{
    const level=Number(matchChoice.querySelector('input:checked')?.value);
    $('matchSizeBox').hidden=mode!=='go';
    $('matchSize').value=String(goSizeFor(level));
    if(mode==='janggi'){
      const lead=janggiLead(level);
      $('matchRuleNote').textContent=(lead?'말 점수가 컴퓨터보다 '+lead+'점 앞서면 바로 이겨요. 차 13, 포 7, 마 5, 상과 사 3, 졸 2점이에요. ':'')+janggiNote;
    }
  };
  matchChoice.onchange();
  matchSetup.showModal();
};
$('matchCancel').onclick=()=>matchSetup.close();
matchSetup.querySelector('form').onsubmit=event=>{
  event.preventDefault();
  if(busy){
    $('matchResetNote').textContent='기물이 움직이고 있어요. 잠시 뒤 시작을 눌러 주세요.';
    return;
  }
  const level=matchChoice.querySelector('input:checked')?.value;
  if(level===undefined)return;
  exitTrainingMatch();
  restoreChessExercise();
  restoreBoardPractice();
  resetTrialPrompt();
  stopLumi();
  if(mode==='gomoku'&&$('gomokuSize').value!==String(alternatives.gomoku.size))$('gomokuSize').dispatchEvent(new Event('change'));
  const control=currentOpponentControl();
  if(mode==='go'){useGoBoard(Number($('matchSize').value));goSizeChosen=true}
  if(control.value===level)$('reset').click();
  else {
    control.value=level;
    control.dispatchEvent(new Event('change'));
  }
  goSizeChosen=false;
  storeSession();
  matchSetup.close();
};

function drawFlatBoard(now){
  const chess=mode==='chess';
  const board=chess?null:alternatives[mode];
  const snapshot=board?.snapshot();
  const grid=chess?game.board().flat():snapshot.grid;
  const columns=chess?8:mode==='janggi'?9:Math.sqrt(grid.length);
  const rows=grid.length/columns;
  flatBoard.draw({mode,grid,columns,rows,
    pointAt:chess?(x,y)=>({x:x-3.5,z:y-3.5}):board.pointAt,
    markers:chess?[...chessHistoryLayer.children,...markers]:stoneHints.children,
    moving:chess?animation:alternativeLanding?.motion,
    impact:flatImpact&&now-flatImpact.start<330?{...flatImpact,progress:(now-flatImpact.start)/330}:null,
    selectedPoint:mode==='janggi'?board.selectedPoint:null,
    guide:practiceMode&&!practiceWaiting?guideTarget:null,
    dead:snapshot?.dead,
    lastStone:mode==='janggi'?board.lastDestination:mode==='go'&&!snapshot.scoring&&!snapshot.winner?snapshot.history.at(-1)?.played:null,
    flip:!chess&&document.getElementById('player').getAttribute('aria-pressed')==='true',
  });
}

const lobbyDescriptions={
  chess:'기물마다 길이 달라요. 한 수씩 배워 상대 왕을 체크메이트해 봐요.',
  gomoku:'돌 다섯 개를 먼저 이어요. 작은 판에서 시작해 더 넓은 판에 도전해 봐요.',
  go:'돌을 잇고 상대 돌을 둘러싸세요. 열아홉 줄 바둑판에서 집을 만들어 봐요.',
  janggi:'초와 한의 대결. 기물이 다니는 선을 살펴 상대 궁을 외통으로 몰아 봐요.',
};
function updateLobby(){
  const card=Array.from(tabs).find(tab=>tab.dataset.game===mode);
  $('lobbyTitle').textContent=card.querySelector('.game-card-name').textContent;
  $('lobbyDescription').textContent=lobbyDescriptions[mode];
  $('lobbyFeature').dataset.feature=mode;
  const hasMoves=mode==='chess'?game.history().length:alternatives[mode].snapshot().history.length;
  $('resumeBoard').textContent=hasMoves?'이어서 두기':'게임판 열기';
  try{localStorage.setItem('ck-lobby-game',mode)}catch{}
}
function showBoard(){
  $('lobby').hidden=true;
  $('gameView').hidden=false;
  resize();
  frames=0;
  last=performance.now();
  window.scrollTo(0,0);
}
function showLobby(){
  if(!$('lobby').hidden||busy)return;
  if(practiceMode){
    restoreChessExercise();
    restoreBoardPractice();
    resetTrialPrompt();
    stopLumi();
  }
  setBoardFocus(false);
  $('gameView').hidden=true;
  $('lobby').hidden=false;
  updateLobby();
  window.scrollTo(0,0);
  $('lobbyMatch').focus({preventScroll:true});
}
for(const card of tabs)card.addEventListener('click',updateLobby);
$('brandHome').onclick=showLobby;
$('backLobby').onclick=showLobby;
$('resumeBoard').onclick=()=>{
  showBoard();
  $('backLobby').focus({preventScroll:true});
  if(practiceMode)return;
  if(mode==='chess')status();
  else refreshAlternative('교차점을 눌러 보세요');
};
$('lobbyMatch').onclick=()=>{showBoard();$('matchStart').click()};
$('lobbyLearn').onclick=()=>{showBoard();startLearning(true)};
try{
  const saved=localStorage.getItem('ck-lobby-game');
  Array.from(tabs).find(tab=>tab.dataset.game===saved)?.click();
}catch{}
updateLobby();

// 모험 지도에서 고른 도전을 바로 시작해요.
document.addEventListener('adventure:start',({detail:{game,kind,level}})=>{
  if(busy)return;
  hideVictory();
  Array.from(tabs).find(tab=>tab.dataset.game===game)?.click();
  if(mode==='go'){useGoBoard(goSizeFor(kind?.startsWith('practice')||kind==='graduation'?0:level));$('studySize').value='19'}
  updateLobby();
  showBoard();
  if(kind==='practice'){trialStart.onclick();return}
  if(kind==='graduation'){startTrainingMatch('solo');return}
  exitTrainingMatch();
  restoreChessExercise();
  restoreBoardPractice();
  resetTrialPrompt();
  stopLumi();
  const control=currentOpponentControl();
  if(control.value===String(level))$('reset').click();
  else{
    control.value=String(level);
    control.dispatchEvent(new Event('change'));
  }
  storeSession();
});
gardenView=renderer?installGarden(contactTexture,motionEnabled):null;

import * as T from 'three';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
// v107: 손으로 빚은 듯한 말. 체스 폰·비숍, 장기 알, 오목 꽃무늬를 만들어요.
const V=(x,y)=>new T.Vector2(x,y);
function finish(parts){
  const geo=mergeGeometries(parts.map(g=>{const n=g.index?g.toNonIndexed():g;n.deleteAttribute('uv');return n}));
  // 바닥과 목 아래는 살짝 어둡게 해서 두께가 보이게 해요.
  const p=geo.attributes.position,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)c.fill(.8+.2*Math.min(1,p.getY(i)/.22),i*3,i*3+3);
  geo.setAttribute('color',new T.BufferAttribute(c,3));
  return geo;
}
const turned=points=>new T.LatheGeometry(new T.SplineCurve(points.map(p=>V(...p))).getPoints(64).map(p=>V(Math.max(0,p.x),p.y)),44);
const ring=(r,y,w=.022,flat=1)=>new T.TorusGeometry(r,w,10,44).rotateX(Math.PI/2).scale(1,flat,1).translate(0,y,0);
const ball=(r,y,tall=1)=>new T.SphereGeometry(r,32,22).scale(1,tall,1).translate(0,y,0);
const FOOT=[[0,0],[.34,0],[.37,.045],[.355,.105],[.285,.15]];
function chess(type){
  if(type==='p')return [
    finish([turned([...FOOT,[.235,.21],[.165,.3],[.135,.4],[.15,.47],[.12,.52],[0,.53]]),ball(.2,.48,.32),ball(.19,.665,1.16)]),
    finish([ring(.352,.108),ring(.196,.475,.017)])];
  return [
    finish([turned([...FOOT,[.25,.21],[.175,.33],[.14,.52],[.145,.68],[.13,.76],[0,.77]]),ball(.215,.73,.34),
      turned([[0,.76],[.12,.78],[.195,.88],[.205,.98],[.165,1.1],[.095,1.22],[.03,1.3],[0,1.31]])]),
    finish([ring(.372,.108),ring(.21,.725,.018),ball(.058,1.345,1.3),
      new T.CylinderGeometry(.199,.199,.032,40).rotateZ(.6).translate(0,1.0,0)])];
}
const cache=new Map();
export function sculpt(type){
  if(!cache.has(type))cache.set(type,chess(type));
  const g=new T.Group();
  cache.get(type).forEach((geo,i)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial());m.material.name=i?'inlay':'clay';g.add(m)});
  return g;
}
// 여덟 모서리를 둥글린 장기 알
export function octagon(radius,height){
  const s=new T.Shape(),r=radius-.05;
  for(let i=0;i<8;i++){
    const a=Math.PI/8+i*Math.PI/4,b=a+Math.PI/4,A=[r*Math.cos(a),r*Math.sin(a)],B=[r*Math.cos(b),r*Math.sin(b)];
    const at=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];
    i?s.lineTo(...at(.2)):s.moveTo(...at(.2));
    s.lineTo(...at(.8));
    const c=b+Math.PI/4,C=[r*Math.cos(c),r*Math.sin(c)];
    s.quadraticCurveTo(...B,B[0]+(C[0]-B[0])*.2,B[1]+(C[1]-B[1])*.2);
  }
  return new T.ExtrudeGeometry(s,{depth:height-.1,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:5,curveSegments:5})
    .translate(0,0,-(height-.1)/2).rotateX(-Math.PI/2);
}
export const disc=radius=>new T.CircleGeometry(radius,48).rotateX(-Math.PI/2);
// 오목 돌 위에 얹는 작은 꽃
export function flower(size){
  const petals=[],heart=new T.SphereGeometry(.2,16,10).scale(1,.42,1);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.3;petals.push(new T.SphereGeometry(.25,16,10).scale(1.12,.26,.82).rotateY(-a).translate(.31*Math.cos(a),0,.31*Math.sin(a)))}
  return [mergeGeometries(petals).scale(size,size,size),heart.scale(size,size,size).translate(0,.045*size,0)];
}
export function softShadow(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const x=c.getContext('2d'),g=x.createRadialGradient(48,48,20,48,48,47);
  g.addColorStop(0,'#3a2216b8');g.addColorStop(.66,'#3a22166e');g.addColorStop(1,'#3a221600');
  x.fillStyle=g;x.fillRect(0,0,96,96);
  return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
}

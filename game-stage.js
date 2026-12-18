import * as T from 'three';

export function lightGameStage(renderer, scene) {
  const studio = new T.Scene();
  studio.background = new T.Color('#302a22');
  const panel = (width,height,color,position) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
    mesh.position.set(...position);
    mesh.lookAt(0,0,0);
    studio.add(mesh);
  };
  panel(10,8,0xffe6bf,[-7,8,4]);
  panel(5,9,0xc7e2ff,[5,4,-6]);
  panel(11,4,0xc7ab78,[0,6,9]);
  const pmrem = new T.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(studio,.09);
  scene.environment = reflections.texture;
  scene.environmentIntensity = .50;
  pmrem.dispose();
  studio.traverse(node=>{
    if(node.isMesh){node.geometry.dispose();node.material.dispose()}
  });
}

export function dressGameStage(scene) {
  const walnut=new T.MeshStandardMaterial({color:0x3a231a,roughness:.48});
  const brass=new T.MeshStandardMaterial({color:0xe0b465,metalness:.73,roughness:.36});
  const felt=new T.MeshStandardMaterial({color:0x073139,roughness:.92});
  const panel=new T.MeshStandardMaterial({color:0x071d25,roughness:.83});
  function prop(geometry,material,x,y,z){
    const mesh=new T.Mesh(geometry,material);
    mesh.receiveShadow=true;
    mesh.position.set(x,y,z);
    scene.add(mesh);
    return mesh;
  }
  prop(new T.CylinderGeometry(7.9,7.65,.30,96),walnut,0,-.79,0);
  prop(new T.CylinderGeometry(7.79,7.79,.035,96),brass,0,-.645,0);
  prop(new T.CylinderGeometry(7.54,7.54,.032,96),felt,0,-.635,0);
  for(const radius of [7.29,7.36,6.96])prop(new T.TorusGeometry(radius,.012,5,120),brass,0,-.617,0).rotation.x=Math.PI/2;
  for(const x of [-3.5,0,3.5]){
    prop(new T.BoxGeometry(3.2,7,.16),panel,x,3,-11.71);
    for(const side of [-1,1])prop(new T.BoxGeometry(.038,7,.065),brass,x+side*1.5,3,-11.61);
  }
  for(const x of [-3.2,3.2]){
    const amber=new T.MeshStandardMaterial({color:0xffbf68,emissive:0xeb8a34,emissiveIntensity:1.7,roughness:.5});
    prop(new T.CylinderGeometry(.18,.23,.68,24),amber,x,3.2,-11.33);
    prop(new T.CylinderGeometry(.23,.23,.06,24),brass,x,2.83,-11.33);
  }
}

export function createLandingAccent(scene) {
  const group=new T.Group();
  const geometry=new T.RingGeometry(.27,.31,36);
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false});
  const rings=[new T.Mesh(geometry,material),new T.Mesh(geometry,material.clone())];
  for(const [index,ring] of rings.entries()){
    ring.rotation.x=-Math.PI/2;
    ring.position.y=.11+index*.005;
    group.add(ring);
  }
  const positions=new Float32Array(8*3);
  const sparks=new T.BufferGeometry();
  const positionsAttribute=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  sparks.setAttribute('position',positionsAttribute);
  const sparkMaterial=new T.PointsMaterial({size:.066,transparent:true,depthWrite:false,toneMapped:false});
  const dust=new T.Points(sparks,sparkMaterial);
  dust.frustumCulled=false;
  group.add(dust);
  group.visible=false;
  scene.add(group);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let started=0;
  let captured=false;
  return {
    play(point,capture=false,waterStep=0){
      if(reducedMotion.matches)return;
      captured=capture;
      group.scale.setScalar(waterStep?waterStep*.92:1);
      const color=waterStep?0x459991:capture?0xff9148:0xffdc83;
      group.position.set(point.x,0,point.z);
      for(const ring of rings)ring.material.color.setHex(color);
      sparkMaterial.color.setHex(capture?0xffb776:0xffebb0);
      dust.visible=capture&&!waterStep;
      group.visible=true;
      started=performance.now();
    },
    clear(){group.visible=false},
    update(now){
      if(!group.visible)return;
      const t=Math.max(0,(now-started)/(captured?570:420));
      if(t>=1){group.visible=false;return}
      for(const [index,ring] of rings.entries()){
        const progress=Math.max(0,(t-index*.13)/(1-index*.13));
        ring.visible=t>=index*.13;
        ring.scale.setScalar((index===0?1.02:.79)+progress*(captured?1.65:1.1));
        ring.material.opacity=(index===0?.95:.60)*(1-progress)**2;
      }
      if(!captured)return;
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4, radius=.31+t*(.4+i%3*.06);
        positions.set([Math.cos(angle)*radius,.13+Math.sin(t*Math.PI)*(.16+i%2*.08),Math.sin(angle)*radius],i*3);
      }
      positionsAttribute.needsUpdate=true;
      sparkMaterial.opacity=(1-t)*.9;
    },
  };
}

// Recessed double rail below the playing surface leaves the grid unobstructed.
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';

export function clayBoard(root,width,depth,surface,mode){
  if(mode==="go"){
    // Four bamboo rails with raised nodes, outside the playing surface.
    const bamboo=new T.MeshStandardMaterial({color:0x42744d,roughness:.93});
    const knots=new T.MeshStandardMaterial({color:0x79a165,roughness:.94});
    const ring=new T.TorusGeometry(.09,.021,6,14);
    for(const side of [-1,1])for(const horizontal of [true,false]){
      const length=(horizontal?width:depth)+.25;
      const rail=new T.Mesh(new T.CylinderGeometry(.094,.094,length,14),bamboo);
      if(horizontal){rail.rotation.z=Math.PI/2;rail.position.z=side*(depth/2+.126)}
      else{rail.rotation.x=Math.PI/2;rail.position.x=side*(width/2+.126)}
      rail.position.y=-.018;
      for(const t of [-.36,-.12,.12,.36]){
        const joint=new T.Mesh(ring,knots);
        joint.position.y=length*t;joint.rotation.x=Math.PI/2;
        rail.add(joint);
      }
      root.add(rail);
    }
  }
  const lip=new T.MeshStandardMaterial({color:mode==='go'?0xa3c577:mode==='gomoku'?0xfff4e0:0xd2a867,roughness:.92});
  const rim=new T.MeshStandardMaterial({color:mode==='go'?0x376f50:mode==='gomoku'?0xbed18f:0x6e8cab,roughness:.91});
  for(const [extra,h,y,r,material] of [[.46,.28,-.31,.13,rim],[.24,.19,-.125,.085,lip],[0,.2,-.045,.073,surface]]){
    const slab=new T.Mesh(new RoundedBoxGeometry(width+extra,h,depth+extra,3,r),material);
    slab.castShadow=slab.receiveShadow=true;
    slab.position.y=y;
    root.add(slab);
  }
}

import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';

export async function loadClay(url){
  try{
    const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    return asset.scene;
  }catch(error){
    console.warn('점토 모델을 불러오지 못해 기본 모형을 사용합니다.',url,error);
    return null;
  }
}
export function matte(color,roughness=.9,ao=false){
  return new T.MeshStandardMaterial({color,roughness,metalness:0,vertexColors:ao,envMapIntensity:.12});
}
// Retain the existing lights and their original settings outside the clay scenes.
export function studioLighting(scene,key,rim,warm,renderer){
  const sky=scene.children.find(o=>o.isHemisphereLight);
  const original={sky:sky.color.clone(),ground:sky.groundColor.clone(),power:sky.intensity,
    key:key.color.clone(),shadows:renderer?.shadowMap.enabled};
  return (active,reduced)=>{
    sky.color.copy(original.sky);sky.groundColor.copy(original.ground);
    sky.intensity=original.power;key.color.copy(original.key);
    rim.visible=warm.visible=!active;
    if(active){
      sky.color.setHex(0xe6efff);sky.groundColor.setHex(0xbeb2ab);sky.intensity=1.34;
      key.position.set(8,11,-6);key.color.setHex(0xffebcc);key.intensity=3.04;
    }
    if(renderer)renderer.shadowMap.enabled=original.shadows&&!(active&&reduced);
  };
}

export function clayTiles(scene,light,dark){
  const tile=new RoundedBoxGeometry(.998,.121,.998,2,.026);
  const matrix=new T.Matrix4();
  for(const [parity,mat] of [light,dark].entries()){
    const tiles=new T.InstancedMesh(tile,mat,32);
    let i=0;
    for(let r=1;r<=8;r++)for(let f=0;f<8;f++)if((r+f)%2===parity)
      tiles.setMatrixAt(i++,matrix.makeTranslation(f-3.5,0,4.5-r));
    tiles.receiveShadow=true;
    scene.add(tiles);
  }
}

// Fit the existing perspective camera without turning the files diagonally.
// Reserve a strip for the scenery when the side gutters would be too narrow.
export function frameTable(camera,view,isChess,top,reverse){
  const w=view.clientWidth,h=view.clientHeight;
  if(!w||!h)return;
  const straight=top,kind=view.dataset.district;
  const elevation=T.MathUtils.degToRad(straight?(kind==='go'?78:89.97):(isChess?40:38));
  const aspect=w/h;
  const above=aspect<(straight?1.27:(isChess?1.51:1.72));
  const margin=above?Math.min(w*.13,h*.15):0;
  const height=h-margin;
  const span=Math.max((isChess?10.62:10.83)*h/w,(straight?(isChess?10.97:10.76):(isChess?9.15:7.48))*h/height);
  camera.zoom=4;
  const d=span*camera.zoom/(2*Math.tan(camera.fov*Math.PI/360));
  camera.position.set(0,d*Math.sin(elevation),d*Math.cos(elevation)*(reverse?-1:1));
  camera.near=d-12;camera.far=d+14;
  camera.lookAt(0,straight?0:.29,0);
  const shift=straight?0:h*(isChess?.022:.061);
  camera.setViewOffset(w,h,0,-margin/2+shift,w,h);
  camera.updateMatrixWorld();
  const spare=(w-h*(straight?10.5:10.45)/span)/2;
  view.dataset.props=above?'above':'side';
  view.style.setProperty('--prop-size',(above?margin*.78:Math.min(spare*.86,h*.29))+'px');
  return [kind,above,span*aspect,reverse,straight];
}

export function createClayEffects(scene){
  const pending=new Set();
  function run(object,duration,frame,dispose){
    const start=performance.now();
    scene.add(object);
    pending.add({object,start,duration,frame,dispose});
  }
  function remove(e){
    scene.remove(e.object);e.dispose?.();pending.delete(e);
  }
  const spark=new T.OctahedronGeometry(.085);
  const gold=new T.MeshBasicMaterial({color:0xffce60,toneMapped:false});
  const glow=new T.MeshBasicMaterial({color:0xfff9ad,toneMapped:false});
  function scatter(at,fireflies=false){
    const group=new T.Group();
    for(let i=0;i<(fireflies?28:8);i++)group.add(new T.Mesh(spark,i%2?gold:glow));
    group.position.copy(at);
    run(group,fireflies?1550:410,(_,t)=>{
      group.children.forEach((s,i)=>{
        const a=i*2.4+t*.46;
        const radius=fireflies?4.86/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))):.23+t*.72;
        s.position.set(Math.cos(a)*radius,.18+Math.sin(t*Math.PI)*(.44+i%4*.15),Math.sin(a)*radius);
        s.scale.setScalar(Math.sin(t*Math.PI)*(.78+.3*Math.cos(18*t+i)));
        s.rotation.y=t*5;
      });
    });
  }
  return {
    get active(){return pending.size>0},
    clear(){for(const e of pending)remove(e)},
    tick(now){
      for(const e of pending){
        const t=Math.max(0,(now-e.start)/e.duration);
        if(t>=1)remove(e);else e.frame(e.object,t);
      }
    },
    flip(piece,old,dest,distance){
      const delay=distance*42,duration=old?276:210;
      const token={};piece.userData.flip=token;
      const finish=()=>{if(piece.userData.flip===token){piece.rotation.x=dest;piece.position.y=.181}};
      run(new T.Group(),delay+duration,(_,progress)=>{
        if(piece.userData.flip!==token)return;
        const t=Math.max(0,((delay+duration)*progress-delay)/duration);
        if(old)piece.rotation.x=dest+Math.PI*(1-t);
        piece.position.y=.181+(old?.37*Math.sin(t*Math.PI):.4*(1-t)**2);
      },finish);
    },
    fly(piece){
      const copy=piece.clone();
      for(const child of [...copy.children])if(child.name==='overhead'||child.name==='contact')copy.remove(child);
      const from=copy.position.clone(),scale=copy.scale.clone();
      const side=from.x<0?-4.78:4.78;
      scatter(from);
      run(copy,560,(o,t)=>{
        o.position.set(T.MathUtils.lerp(from.x,side,1-(1-t)**2),.1+4*t*(1-t),from.z);
        o.scale.copy(scale).multiplyScalar(1-t**1.6);
        o.rotation.z=-t*Math.sign(side)*.56;
      });
    },
    sink(geometry,materials,removed){
      if(!removed.length)return;
      const matrix=new T.Matrix4();
      for(const color of [1,2]){
        const batch=removed.filter(p=>p.color===color);
        if(!batch.length)continue;
        const mesh=new T.InstancedMesh(geometry,materials[color-1],batch.length);
        mesh.frustumCulled=false;
        run(mesh,216,(o,t)=>{
          batch.forEach(({x,z,y},i)=>{
            matrix.makeScale(1-t*t,1-t,1-t*t).setPosition(x,y-.18*t,z);
            o.setMatrixAt(i,matrix);
          });
          o.instanceMatrix.needsUpdate=true;
        },()=>mesh.dispose());
      }
    },
    celebrate(){scatter(new T.Vector3(),true)}
  };
}

// Keep the logical piece groups for picking and teaching. Only batch their
// shared model geometries during the render pass, never the practice clones.
export function pieceBatches(scene){
  const batches=new Map(),hidden=[];
  return function render(renderer,camera,pieces){
    for(const mesh of batches.values())mesh.count=0;
    for(const piece of pieces.values()){
      if(!piece.visible)continue;
      piece.updateMatrixWorld(true);
      piece.traverseVisible(part=>{
        if(!part.isMesh||!part.userData.sharedModel)return;
        const key=part.geometry.id+':'+part.material.id;
        let batch=batches.get(key);
        if(!batch){
          batch=new T.InstancedMesh(part.geometry,part.material,32);
          batch.frustumCulled=false;
          batch.castShadow=part.castShadow;batch.receiveShadow=part.receiveShadow;
          batches.set(key,batch);scene.add(batch);
        }
        batch.setMatrixAt(batch.count++,part.matrixWorld);
        hidden.push(part);part.visible=false;
      });
    }
    for(const mesh of batches.values()){
      mesh.visible=mesh.count>0;
      mesh.instanceMatrix.needsUpdate=true;
    }
    try{renderer.render(scene,camera)}
    finally{
      for(const part of hidden)part.visible=true;
      hidden.length=0;
      for(const mesh of batches.values())mesh.visible=false;
    }
  };
}

import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
// Bake static miniatures into one vertex-coloured mesh per district.
function miniature(draw){
  const parts=[];
  function add(shape,c,x,y,z,rx=0,ry=0,rz=0){
    const g=shape.index?shape.toNonIndexed():shape;
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z);
    const tint=new T.Color(c),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
  }
  const oval=(c,x,y,z,w,h,d,tilt=0,spin=0)=>add(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z,0,spin,tilt);
  const drum=(c,x,y,z,r,h,t=r)=>add(new T.CylinderGeometry(t,r,h,20),c,x,y,z);
  const brick=(c,x,y,z,w,h,d)=>add(new RoundedBoxGeometry(w,h,d,1,.035),c,x,y,z);
  draw(add,oval,drum,brick);
  const mesh=new T.Mesh(mergeGeometries(parts),matte(0xffffff,.91,true));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
function tower(high){
  return miniature((add,oval,drum,brick)=>{
    const cream=0xffe5be,gold=0xe7a242,blue=0x5088b8;
    drum(0xbe8f70,0,.1,0,.73,.2);
    drum(cream,0,.48,0,.64,.76,.58);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      brick(cream,.52*Math.cos(a),.89,.52*Math.sin(a),.23,.25,.23);
    }
    drum(0xe9bc89,0,.75,0,.69,.11);
    if(!high)return;
    for(const x of [-.41,.41])for(const z of [-.28,.28])
      drum(cream,x,1.32,z,.1,1);
    drum(gold,0,1.38,0,.27,.48,.14);
    drum(gold,0,1.12,0,.32,.1);
    oval(0xb86a35,0,1,0,.085,.11,.085);
    drum(cream,0,1.84,0,.72,.14);
    for(let j=0;j<4;j++){
      const r=.67-j*.15;
      drum(blue,0,2+j*.15,0,r,.21,r-.17);
      add(new T.TorusGeometry(r-.036,.044,8,32),0x82b8de,0,1.91+j*.15,0,Math.PI/2);
    }
  });
}
function garden(bamboo){
  return miniature((add,oval,drum)=>{
    for(let j=0;j<3;j++){
      const r=.48-j*.07,x=[0,-.49,.5][j],z=[.42,-.22,-.18][j];
      for(let k=0;k<3;k++)add(new T.TorusGeometry(r+.11+k*.11,.016,5,22,1.75),0xc2f1df,x,.027,z,Math.PI/2,j*2+.25);
      add(new T.CylinderGeometry(r,r,.069,30,1,false,j*2,5.91),j?0x87bd51:0x64a854,x,.069,z);
    }
    if(bamboo){
      for(const [x,z,h] of [[-.34,.06,1.73],[.08,-.18,2.35],[.39,.16,1.23]]){
        drum(0x86ad39,x,h/2,z,.133,h);
        for(let i=1;i<=3;i++)drum(0xbfd954,x,h*i/3,z,.153,.066);
        drum(0x4d792f,x,h+.036,z,.093,.012);
        for(let i=0;i<5;i++){const a=i*1.26+h;oval(i%2?0x347440:0xa4d745,x+.36*Math.cos(a),h*.78+i*.028,z-.36*Math.sin(a),.385,.055,.124,.14,a)}
      }
      for(let i=0;i<5;i++)oval(i%2?0x8ba197:0xbcc4ac,.57*Math.cos(i),.13,.53*Math.sin(i),.22,.16,.18);
    }else{
      for(let i=0;i<14;i++){
        const a=i*2.4,r=i<8?.32:.17;
        oval(i<8?0xffcee0:0xfffaf0,r*Math.cos(a),i<8?.23:.33,.21-r*Math.sin(a),.29,.084,.127,i<8?.45:.87,a);
      }
      oval(0xffbe39,0,.39,.21,.17,.12,.17);
    }
  });
}
export function landscape(scene,contactTexture){
  const root=new T.Group();scene.add(root);
  const cache=new Map();
  let active,started=0,won=false,lastUpdate=-Infinity;
  function build(kind){
    const chess=kind==='chess';
    const group=new T.Group();root.add(group);
    const floor=new T.Mesh(new RoundedBoxGeometry(1,.35,1,4,.065),matte(({chess:0xe9c5a7,go:0x6bbeb8,gomoku:0xbed18f,janggi:0xd2a867,reversi:0xb8b7e6})[kind]));
    // Soft occlusion around the board, including devices without a shadow map.
    const footprint=new T.Vector2(chess?5:4.51,chess?5:4.8);
    floor.material.onBeforeCompile=shader=>{
      shader.uniforms.footprint={value:footprint};
      shader.vertexShader='varying vec2 groundXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n groundXZ=(modelMatrix*vec4(position,1.)).xz;');
      shader.fragmentShader='varying vec2 groundXZ; uniform vec2 footprint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 edge=max(abs(groundXZ+vec2(.06,-.07))-footprint,vec2(0.));
        outgoingLight*=.59+.41*smoothstep(.0,.48,length(edge));
        #include <opaque_fragment>`);
    };
    floor.receiveShadow=true;group.add(floor);
    if(kind==='gomoku'){
      // Decoration stays beyond the largest stone on the nine-line board.
      group.add(miniature((add,oval,drum,brick)=>{
        for(const side of [-1,1]){
          for(let i=-8;i<=8;i++){
            const x=i*.549,z=side*4.83;
            brick(0xfff9ef,x,.014,z,.46,.18,.175);
            brick(0xfff9ef,z,.014,x,.175,.18,.46);
            if(i%2===0){
              for(const [a,b] of [[x,z],[z,x]]){
                for(let j=0;j<5;j++){
                  const r=j*1.257;
                  oval(0xf2a2ba,a+.1*Math.cos(r),.14,b-.1*Math.sin(r),.116,.066,.082,.18,r);
                }
                drum(0xffbb45,a,.196,b,.061,.044);
              }
            }
          }
        }
      }));
    }
    const props=[true,false].map(high=>{
      const node=new T.Group();group.add(node);
      const shade=new T.Mesh(new T.PlaneGeometry(2.12,1.92),new T.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.82,depthWrite:false}));
      shade.rotation.x=-Math.PI/2;shade.position.set(-.09,.022,.11);node.add(shade);
      node.add(chess?tower(high):kind==='go'?garden(high):village(kind,high));
      if(chess){
        const flag=miniature((add,oval,drum)=>{
          drum(0xaf6a31,0,.29,0,.04,.85);
          oval(0xf3b64a,0,.76,0,.09,.09,.09);
          for(let i=0;i<12;i++)oval(0x499acc,.07+i*.053,.49,.09*Math.sin(i*.52),.063,.186-i*.004,.05);
        });
        flag.position.y=high?2.57:.85;flag.name='pennant';node.add(flag);
        const base=miniature((add,oval,drum)=>{
          drum(0xb59981,0,.044,0,.91,.09,.88);
          drum(0xffdfb6,0,.109,0,.875,.075,.82);
        });
        node.children[1].position.y=.14;flag.position.y+=.14;node.add(base);
      }else if(kind==='go'){
        const glint=miniature((add,oval)=>{
          for(let j=0;j<3;j++){
            const a=j*2.1;
            add(new T.TorusGeometry(.92,.018,6,22,1.12),0xddfff7,0,.06,0,Math.PI/2,a);
            oval(0xffffff,.89*Math.cos(a),.08,.89*Math.sin(a),.053,.028,.048);
          }
        });
        glint.name='ripples';node.add(glint);
      }else if(kind==='gomoku'){
        if(high){
          const arch=miniature((add,oval,drum,brick)=>{
            for(const x of [-.69,.69])brick(0xfff6df,x,.39,-.07,.132,.78,.15);
            const profile=new T.TorusGeometry(.69,.077,8,32,Math.PI);
            add(profile,0xfff6df,0,.76,-.07);
            for(let n=0;n<=10;n++){
              const a=n*Math.PI/10,x=.70*Math.cos(a),y=.76+.70*Math.sin(a);
              oval(0x71a66b,x,y,-.01,.16,.10,.17,a);
              if(n%2===0){
                for(let k=0;k<5;k++){
                  const f=k*2*Math.PI/5;
                  oval(0xf2a6bc,x+.082*Math.cos(f),y+.082*Math.sin(f),.13,.08,.074,.045);
                }
                oval(0xffc54c,x,y,.165,.063,.053,.035);
              }
            }
          });
          node.add(arch);
        }
        for(let j=0;j<5;j++){
          const f=blossom();f.position.set((j-2)*.367,.24,j%2?.34:-.082);
          f.name='petal'+j;node.add(f);
        }
      }else if(kind==='janggi'){
        const lamp=miniature((add,oval,drum)=>{
          drum(0x703b24,0,.55,0,.033,.68);
          oval(0xff8b34,0,.34,0,.24,.27,.214);
          for(const y of [.09,.59])drum(0xb33f26,0,y,0,.141,.08);
          drum(0xffc450,0,.03,0,.047,.1);
        });
        lamp.name='lamp';lamp.position.set(high?.55:-.55,.04,1.11);node.add(lamp);
        const wall=miniature((add,oval,drum,brick)=>{
          for(const sign of [-1,1]){
            brick(0xe6ba77,sign*.68,.24,.73,.49,.42,.31);
            brick(0x8c5036,sign*.41,.29,.8,.08,.49,.68);
            for(let j=0;j<3;j++)brick(0xeebd84,0,.08-j*.023,.71+j*.125,.7,.099,.124);
          }
        });
        node.add(wall);
      }else{
        const icon=skyBadge(high);icon.position.set(0,1.45,-.28);icon.name='sky';node.add(icon);
      }
      return node;
    });
    return {group,floor,props,chess,kind};
  }
  return {
    hide(){root.visible=false},
    layout(kind,above,width,reverse,straight){
      const chess=kind==='chess';
      root.visible=true;
      if(active)active.group.visible=false;
      if(!cache.has(kind))cache.set(kind,build(kind));
      active=cache.get(kind);active.group.visible=true;
      const {floor,props}=active;
      const side=Math.min(1.25,(width*(straight?.945:.9)-10.3)/3.05);
      const scale=above?(chess?.46:.55):Math.max(.31,side);
      const y=chess?-.58:-.36;
      floor.position.set(0,y-.175,above?-.62:0);
      floor.scale.set(above?10.18:Math.min(width*(straight?.97:.921),10.22+scale*5.48),1,above?11.72:10.52);
      active.group.rotation.y=reverse?Math.PI:0;
      if(kind==='reversi'){
        active.group.scale.setScalar(.844);
        floor.scale.set(width-.07,1,above?11.5:10.09);
        floor.position.z=above?-.71:0;
      }
      props.forEach((p,i)=>{
        const pondSize=above?.795:Math.min(1.875,(width*(straight?.478:.45)-4.63)/2.12);
        p.scale.setScalar(kind==='go'?pondSize:kind==='janggi'?scale*.85:scale);
        p.position.set((i?1:-1)*(above?3.43:kind==='go'?4.6+p.scale.x*1.012:kind==='janggi'?4.73+.99*scale:5.01+1.046*scale),y,above?-5.72:i?1.13:-.9);
        if(kind==='reversi'){
          p.scale.setScalar(above?.565:.78);
          p.position.set((i?1:-1)*(above?3.45:5.93),y,above?-5.78:i?1.13:-.9);
        }
      });
    },
    tick(now,victory,reduced=false){
      if(!active||!root.visible)return false;
      const {kind,props}=active;
      if(kind==='reversi'){
        props.forEach((p,i)=>{
          const sky=p.getObjectByName('sky');
          const wave=reduced?0:Math.sin(now*Math.PI/6000+i*Math.PI);
          sky.scale.setScalar((victory===i+1?1.14:.85)+.065*wave);
          sky.rotation.y=.14*wave;
          sky.position.z=victory===i+1?-.53:-.32;
        });
        return true;
      }
      if(kind==='go'||kind==='janggi'){
        if(reduced||now-lastUpdate<80)return false;
        lastUpdate=now;
        for(const node of props){
          if(kind==='go'){
            const water=node.getObjectByName('ripples');
            water.rotation.y=now*.00032;
            water.scale.setScalar(.95+.105*Math.sin(now*.0016));
          }else node.getObjectByName('lamp').rotation.z=.12*Math.sin(now*Math.PI/3500);
        }
        return true;
      }
      if(kind==='gomoku'){
        if(victory&&!won)started=now;
        won=victory;
        for(const [i,node] of props.entries())for(let j=0;j<5;j++){
          const t=reduced?1:Math.max(0,Math.min(1,(now-started-j*110)/320));
          node.getObjectByName('petal'+j).scale.setScalar(i?.64:!won?.38:.38+t*.54+.21*Math.sin(t*Math.PI));
        }
        return won&&now-started<850;
      }
      if(!active.chess)return false;
      if(victory&&!won)started=now;
      won=victory;
      const t=(now-started)/1350;
      for(const p of active.props)p.getObjectByName('pennant').rotation.y=won&&t<1?Math.sin(24*t)*.89:0;
      return won&&t<1;
    }
  };
}

function blossom(){
  return miniature((add,oval,drum)=>{
    for(let n=0;n<5;n++){
      const a=n*2*Math.PI/5;
      oval(0xf2a6bc,.21*Math.cos(a),.18,-.21*Math.sin(a),.214,.105,.153,.28,a);
    }
    drum(0xffc54c,0,.26,0,.133,.12);
  });
}
function village(kind,left){
  return miniature((add,oval,drum,brick)=>{
    if(kind==='gomoku'){
      for(let i=-2;i<=2;i++){
        brick(0xfff8ef,i*.37,.31,-.56,.27,.59,.14);
        oval(0xfff8ef,i*.37,.6,-.56,.135,.112,.07);
        oval(0x76aa4f,i*.32,.14,.42,.31,.116,.185,.3,i);
      }
      brick(0xfff6df,0,.33,-.39,1.94,.14,.12);
      return;
    }
    if(kind==='janggi'){
      brick(0xffe2b2,0,.41,0,1.78,.8,.79);
      brick(0x9c5c37,0,.8,0,1.92,.12,.88);
      for(const side of [-1,1]){
        brick(0x805036,side*.69,.49,.35,.12,.97,.18);
        for(let j=-5;j<=5;j++){
          const x=j*.18;
          add(new T.CylinderGeometry(.105,.092,.75,10),j%2?0x6e8cab:0x506a91,x,1.05+x*x*.17,side*.32,side*2.03);
          oval(0x96a9c6,x,.9+x*x*.17,side*.645,.094,.09,.075);
        }
      }
      add(new T.CylinderGeometry(.112,.112,2.06,12),0x3c506f,0,1.32,0,0,0,Math.PI/2);
      for(let j=-2;j<=2;j++)brick(0x96532d,.13*j,.4,.43,.095,.74,.08);
      return;
    }
    if(left){
      drum(0x9a9fdb,0,.22,0,.87,.44,.76);
      drum(0xf2b48c,0,.49,0,.79,.13);
      drum(0xffe4ab,0,.56,0,.67,.04);
      for(let j=0;j<12;j++)oval(0x975d39,.55*Math.cos(j*.524),.59,.55*Math.sin(j*.524),.039,.03,.039);
      add(new T.ConeGeometry(.15,.86,8),0xda8535,0,.92,0,0,0,.35);
    }else{
      for(let i=-2;i<3;i++)oval(0xfff5f5,i*.29,.2,.42,.36,.21,.31);
      for(let j=0;j<3;j++)add(new T.OctahedronGeometry(.14),0xffcf63,.49+j*.18,.35,-.56+j*.27);
    }
  });
}
function skyBadge(sun){
  return miniature((add,oval,drum)=>{
    if(sun){
      oval(0xffbc48,0,0,0,.39,.19,.39);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5;
        oval(0xffd364,.54*Math.cos(a),0,-.54*Math.sin(a),.128,.06,.075,0,a);
      }
    }else{
      const path=new T.Shape();
      path.moveTo(.32,-.52);path.bezierCurveTo(-.81,-.78,-.81,.78,.32,.52);
      path.bezierCurveTo(-.22,.31,-.22,-.31,.32,-.52);
      add(new T.ExtrudeGeometry(path,{depth:.08,bevelThickness:.04,bevelSize:.04,bevelSegments:3}),0xe2ceff,0,0,0,-Math.PI/2);
    }
  });
}

// The board buttons remain the single input and accessibility layer.
export function installGarden(texture,allowMotion){
  const host=document.getElementById('activityView');
  let board,garden,choice='top';
  function update(){
    const target=host.hidden?null:host.querySelector('.reversi-board');
    if(board!==target){
      garden?.detach();board=target;choice='top';
      if(!board)return;
      try{garden??=reversiStage(texture,allowMotion);garden.attach(board)}
      catch(error){garden?.detach();console.warn('해달 정원 3D',error);return}
    }
    if(board)garden?.read();
  }
  new MutationObserver(update).observe(host,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  update();
  return {
    get available(){return Boolean(garden?.ready)},
    get choice(){return garden?.ready?choice:'flat'},
    choose(id){if(garden?.ready){choice=id;garden.setView(id)}}
  };
}
function reversiStage(texture,allowMotion){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  const canvas=renderer.domElement;
  canvas.className='garden3d';canvas.setAttribute('aria-hidden','true');
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,60);
  camera.position.y=24;camera.up.set(0,0,-1);camera.lookAt(0,0,0);
  const key=new T.DirectionalLight();
  scene.add(key,new T.HemisphereLight());
  studioLighting(scene,key,{}, {},renderer)(true,true);
  const effects=createClayEffects(scene),land=landscape(scene,texture);
  const rim=new T.Mesh(new RoundedBoxGeometry(8.53,.35,8.53,3,.16),matte(0x9a9fdb));
  rim.position.y=-.151;scene.add(rim);
  clayTiles(scene,matte(0xc6dca8),matte(0xc4d9aa));
  const disc=new T.Group(),dark=matte(0x222945),light=matte(0xfff3df);
  for(const [side,material] of [[1,dark],[-1,light]]){
    const half=new T.Mesh(new T.CylinderGeometry(.391,.423,.117,32),material);
    half.position.y=side*.058;half.rotation.x=side<0?Math.PI:0;disc.add(half);
    const badge=skyBadge(side===-1);
    badge.material=new T.MeshBasicMaterial({color:side===1?0xa2a8d3:0xe9ae54});
    badge.position.y=.12*side;badge.scale.setScalar(.31);badge.rotation.x=half.rotation.x;disc.add(badge);
  }
  const hint=new T.Mesh(new T.RingGeometry(.12,.184,24),new T.MeshBasicMaterial({color:0x256557}));
  hint.rotation.x=-Math.PI/2;hint.position.y=.076;
  const risk=new T.Mesh(new T.CircleGeometry(.076,16),new T.MeshBasicMaterial({color:0xbb3034}));
  risk.rotation.x=-Math.PI/2;risk.position.y=.08;
  const shadow=new T.Mesh(new T.PlaneGeometry(1.1,1.1),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(-.05,.069,.04);
  const cells=Array.from({length:64},(_,i)=>{
    const group=new T.Group(),piece=disc.clone(),ring=hint.clone(),alert=risk.clone(),shade=shadow.clone();
    group.add(piece,ring,alert,shade);group.position.set(i%8-3.5,0,(i>>3)-3.5);scene.add(group);
    return {piece,ring,alert,shade,value:0};
  });
  let board,raf,dirty,previous=0,turn=1,tilted=false,flat=false;
  const resize=new ResizeObserver(layout);
  function layout(){
    if(!board?.offsetWidth||!board.children[7]||flat)return;
    const pitch=tilted?Math.PI/6:0;
    const foreshorten=Math.cos(pitch);
    board.style.transform='scaleY('+foreshorten+')';
    camera.position.set(0,24*Math.cos(pitch),24*Math.sin(pitch));
    camera.lookAt(0,0,0);
    const rect=board.getBoundingClientRect(),first=board.children[0].getBoundingClientRect();
    const unit=(board.children[7].getBoundingClientRect().left-first.left)/7;
    if(!unit)return;
    const room=Math.min(rect.left,innerWidth-rect.right);
    const narrow=room<unit*1.63;
    const extra=narrow?0:unit*1.58,top=narrow?unit*1.27:0;
    const w=rect.width+extra*2,h=rect.height+top;
    board.style.setProperty('--sky-room',top+'px');
    Object.assign(canvas.style,{left:(board.offsetLeft-extra)+'px',top:(board.offsetTop+(board.offsetHeight-rect.height)/2-top)+'px',width:w+'px',height:h+'px'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.setSize(w,h,false);
    camera.left=-w/2/unit;camera.right=-camera.left;camera.top=(rect.height/2+top)/unit;camera.bottom=-rect.height/2/unit;camera.updateProjectionMatrix();
    land.layout('reversi',narrow,w/unit/.844,false,true);
    dirty=true;
  }
  function detach(){
    cancelAnimationFrame(raf);resize.disconnect();effects.clear();canvas.remove();
    board?.parentElement?.classList.remove('garden-host');
    board?.style.removeProperty('--sky-room');board?.style.removeProperty('transform');board=null;
  }
  canvas.addEventListener('webglcontextlost',detach);
  function render(now){
    if(!board)return;
    const ambient=allowMotion()&&now-previous>100;
    if(!flat&&(dirty||effects.active||ambient)){
      if(ambient)previous=now;
      effects.tick(now);
      land.tick(now,turn,!allowMotion());
      renderer.render(scene,camera);dirty=false;
    }
    raf=requestAnimationFrame(render);
  }
  return {detach,get ready(){return !!board},setView(choice){
    tilted=choice==='angle';flat=choice==='flat';canvas.hidden=flat;
    board.parentElement.classList.toggle('garden-host',!flat);
    if(flat){board.style.removeProperty('--sky-room');board.style.removeProperty('transform')}
    layout();
  },attach(el){
    tilted=flat=canvas.hidden=false;
    board=el;cells.forEach(c=>c.value=0);
    board.parentElement.classList.add('garden-host');board.after(canvas);
    resize.observe(board);resize.observe(board.parentElement);layout();raf=requestAnimationFrame(render);
  },read(){
    if(!board||board.children.length!==64)return;
    const values=[...board.children].map(b=>b.querySelector('.reversi-black')?1:b.querySelector('.reversi-white')?2:0);
    const placed=values.filter((v,i)=>v&&!cells[i].value).length===1?values.findIndex((v,i)=>v&&!cells[i].value):-1;
    turn=board.parentElement.querySelector('.activity-status')?.textContent.startsWith('백')?2:1;
    cells.forEach((c,i)=>{
      const b=board.children[i],value=values[i],old=c.value;
      c.ring.visible=!!b.querySelector('.reversi-hint');c.alert.visible=!!b.querySelector('.reversi-danger');
      c.shade.visible=c.piece.visible=!!value;c.value=value;
      if(value===old)return;
      const dest=value===2?Math.PI:0;
      c.piece.userData.flip=null;c.piece.rotation.x=dest;c.piece.position.y=.181;
      if(placed>=0&&value&&allowMotion()){
        const distance=Math.max(Math.abs((i>>3)-(placed>>3)),Math.abs(i%8-placed%8));
        effects.flip(c.piece,old,dest,distance);
      }
    });
    dirty=true;
  }};
}
export {miniature,tower,garden,village,skyBadge,blossom};

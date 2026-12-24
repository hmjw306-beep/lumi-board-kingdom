import * as T from 'three';
import {artFrame, bodyMotion, clipAsset, clips} from './lumi-art.js';
import {smooth} from './lumi-motion.js';

const petSizes={chick:.34,cat:.4,bunny:.4,fox:.4,unicorn:.46,babydragon:.46};

// Both maps feed the same world-space footprint history into their 3D or 2D renderer.
export function mapCompanion(layer){
 const image=document.createElement('img');
 image.className='map-companion';image.alt='';image.hidden=true;
 image.setAttribute('aria-hidden','true');
 layer.prepend(image);
 const history=[];
 let id='',facing=1,stoppedAt=0,jumpAt=-Infinity,previousName='';
 let prior;
 const lerp=new T.Vector3(),rest=new T.Vector3(),right=new T.Vector3(),near=new T.Vector3();
 const reset=()=>{
   history.length=0;prior=null;facing=1;stoppedAt=0;jumpAt=-Infinity;previousName='';
 };
 return {
   reset,
   get loading(){return Boolean(id&&!image.complete)},
   set(pet){
     const next=Object.hasOwn(petSizes,pet)?pet:'';
     if(id===next)return;
     id=next;image.hidden=true;reset();
     if(id)image.src='pet-'+id+'-wear.png';
     else image.removeAttribute('src');
   },
   sample(p,name,phase,scale,camera,project,now=performance.now()){
     if(!id)return null;
     const enabled=smooth(),walking=enabled&&(name==='Walk'||name==='HomeWalk');
     const sample={p:p.clone(),phase,now,walking};
     if(!enabled||history.length&&now-history.at(-1).now>750)reset();
     if(history.at(-1)?.now===now)history[history.length-1]=sample;
     else history.push(sample);
     while(history.length>2&&history[1].now<now-360)history.shift();
     if(walking)stoppedAt=now;
     const jump=name==='Arrive'||name==='Celebrate';
     if(enabled&&jump&&name!==previousName)jumpAt=now;
     previousName=name;

     right.set(1,0,0).applyQuaternion(camera.quaternion).setY(0).normalize();
     near.set(camera.position.x,0,camera.position.z).normalize();
     rest.copy(p).addScaledVector(right,.78*scale).addScaledVector(near,.26*scale);
     const cutoff=now-350;
     let index=history.findIndex(step=>step.now>=cutoff&&step.p.distanceToSquared(p)<(2.1*scale)**2);
     if(index<0)index=history.length-1;
     const step=history[index],before=history[index-1];
     lerp.copy(step.p);
     if(before&&before.now<cutoff&&step.now>cutoff&&before.p.distanceToSquared(p)<(2.1*scale)**2){
       lerp.copy(before.p).lerp(step.p,(cutoff-before.now)/(step.now-before.now));
     }
     const settling=stoppedAt?T.MathUtils.smoothstep(now-stoppedAt,350,570):1;
     const seated=!enabled||(!walking&&settling===1);
     if(seated){lerp.copy(rest);facing=1}
     else{
       if(!walking)lerp.lerp(rest,settling);
       const x=project(lerp)[0];
       if(prior!=null&&Math.abs(x-prior)>.035)facing=x>prior?-1:1;
       prior=x;
     }
     if(seated)prior=null;
     const hop=enabled&&step.walking&&!seated ? .05*Math.abs(Math.sin(step.phase*Math.PI*2)) : 0;
     const jumpProgress=(now-jumpAt)/420;
     const lift=enabled&&jumpProgress>=0&&jumpProgress<1?Math.sin(jumpProgress*Math.PI)*.28:hop;
     return {image,position:lerp,ratio:petSizes[id],facing,lift};
   },
   paintFlat(pet,project,actorWidth){
     image.hidden=!pet;
     if(!pet)return;
     const [x,y]=project(pet.position),size=actorWidth*pet.ratio;
     image.style.width=size+'px';
     image.style.transform=`translate3d(${x}px,${y-size*(.92+pet.lift)}px,0) translateX(-50%) scaleX(${pet.facing})`;
   },
   hide(){image.hidden=true}
 };
}

// Keep the diorama's color and depth between steps so scenery can occlude the moving sprite.
const imagePromises=new Map();
function loadSheet(name){
 if(!imagePromises.has(name)){
  imagePromises.set(name,new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>resolve(image);
   image.onerror=()=>{imagePromises.delete(name);reject(new Error('Lumi sprite unavailable'))};
   image.src='lumi-'+name.toLowerCase()+'.webp';
  }));
 }
 return imagePromises.get(name);
}

export function stageActor(renderer){
 const scene=new T.Scene(),portrait=new T.OrthographicCamera(-1.48,1.48,1.48,-1.48,.1,25);
 portrait.position.set(0,2.85,9);portrait.lookAt(0,1.29,0);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'#39263b99');g.addColorStop(1,'#39263b00');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.1,.75),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(canvas)}));
 shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:2});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{pic:{value:target.texture},depth:{value:target.depthTexture}},
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D pic,depth;
  void main(){
   gl_FragColor=texture2D(pic,v);
   gl_FragDepth=texture2D(depth,v).x;
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }));
 quad.frustumCulled=false;
 const material = new T.MeshBasicMaterial({
  transparent: true, alphaTest: .06, depthWrite: false, toneMapped: false
 });
 const billboard = new T.Mesh(new T.PlaneGeometry(2.96, 2.96), material);
 billboard.renderOrder = 1;
 scene.add(billboard);
 const petTexture=new T.Texture();
 petTexture.colorSpace=T.SRGBColorSpace;
 petTexture.generateMipmaps=false;
 petTexture.minFilter=T.LinearFilter;
 const companion=new T.Mesh(new T.PlaneGeometry(2.96,2.96),new T.MeshBasicMaterial({
   map:petTexture,transparent:true,alphaTest:.06,depthWrite:false,toneMapped:false,
 }));
 companion.visible=false;scene.add(companion);
 let petSource='';
 const textures = {};
 const screenUp = new T.Vector3();
 let disposed = false;
 for (const name of Object.keys(clips)) {
  loadSheet(name).then(image => {
   if(disposed)return;
   const texture=new T.Texture(image);
   texture.needsUpdate=true;
   texture.colorSpace = T.SRGBColorSpace;
   texture.minFilter = T.LinearFilter;
   texture.generateMipmaps = false;
   textures[name] = texture;
  }).catch(()=>{});
 }
 return {
  get ready(){return Object.keys(textures).length === Object.keys(clips).length},
  cache(world,camera){
   const size=renderer.getDrawingBufferSize(new T.Vector2());
   target.setSize(size.x,size.y);
   renderer.setRenderTarget(target);
   try{renderer.render(world,camera)}finally{renderer.setRenderTarget(null)}
   renderer.render(quad,camera);
  },
  paint(p,yaw,name,phase,weight,camera,picture,scale=.83,onTop=false,pet=null){
   if(material.depthTest===onTop){material.depthTest=!onTop;material.needsUpdate=true}
   const texture = textures[clipAsset(name)];
   const {columns, rows, row, column} = artFrame(name, phase, yaw);
   const {lift, stretch} = bodyMotion(name, phase);
   texture.repeat.set(1 / columns, 1 / rows);
   texture.offset.set(column / columns, 1 - (row + 1) / rows);
   if (material.map !== texture) {
    material.map = texture;
    material.needsUpdate = true;
   }
   const view = picture ? portrait : camera;
   const size = picture ? 1 : scale;
   billboard.quaternion.copy(view.quaternion);
   billboard.scale.set(size, size * stretch, size);
   billboard.position.copy(picture ? new T.Vector3() : p);
   screenUp.set(0, 1, 0).applyQuaternion(view.quaternion);
   billboard.position.addScaledVector(screenUp, (1.20 * stretch + lift * 2.96) * size);
   companion.visible=Boolean(!picture&&pet?.image.complete&&pet.image.naturalWidth);
   if(companion.visible){
    if(petSource!==pet.image.src){
      petSource=pet.image.src;petTexture.image=pet.image;petTexture.needsUpdate=true;
    }
    const petScale=size*pet.ratio;
    companion.quaternion.copy(view.quaternion);
    companion.scale.set(petScale,petScale,petScale);
    petTexture.repeat.x=pet.facing;petTexture.offset.x=pet.facing<0?1:0;
    companion.position.copy(pet.position).addScaledVector(screenUp,(1.26+pet.lift*2.96)*petScale);
   }
   shadow.visible = !picture;
   shadow.scale.setScalar(scale / .83);
   shadow.position.copy(p);
   shadow.position.y += .065;
   if (picture) { renderer.render(scene, portrait); return; }
   renderer.render(quad,camera);
   renderer.autoClear=false;
   try{renderer.render(scene,camera)}finally{renderer.autoClear=true}
  },
  dispose(){
   disposed = true;
   for (const texture of Object.values(textures)) texture.dispose();
   shadow.material.map.dispose();
   petTexture.dispose();
   for (const mesh of [billboard, companion, shadow, quad]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
   }
   target.dispose();
  }
 };
}

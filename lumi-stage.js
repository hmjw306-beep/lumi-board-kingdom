import * as T from 'three';
import {artFrame, bodyMotion, clipAsset, clips} from './lumi-art.js';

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
  paint(p,yaw,name,phase,weight,camera,picture,scale=.83,onTop=false){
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
   for (const mesh of [billboard, shadow, quad]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
   }
   target.dispose();
  }
 };
}

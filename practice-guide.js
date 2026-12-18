import * as T from 'three';

export function createPracticeGuide(scene) {
  const group = new T.Group();
  group.visible = false;
  const spriteMaterial = new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false});
  const sprite = new T.Sprite(spriteMaterial);
  sprite.scale.set(1.9,2.02,1);
  sprite.visible = false;
  new T.TextureLoader().load(new URL('./lumi-guide.webp',import.meta.url).href, texture => {
    texture.colorSpace = T.SRGBColorSpace;
    spriteMaterial.map = texture;
    spriteMaterial.needsUpdate = true;
    sprite.visible = true;
  });
  const beamMaterial = new T.MeshBasicMaterial({
    color:0xffde79,transparent:true,opacity:.48,depthWrite:false,
  });
  const beam = new T.Mesh(new T.PlaneGeometry(1,.075),beamMaterial);
  const ring = new T.Mesh(
    new T.RingGeometry(.20,.245,32),
    new T.MeshBasicMaterial({color:0xffe49a,transparent:true,opacity:.8,depthWrite:false}),
  );
  ring.rotation.x = -Math.PI/2;
  group.add(sprite,beam,ring);
  scene.add(group);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const projected = new T.Vector3();
  let activeTarget = null;
  let enteredAt = 0;
  let demo, demoStart, demoFrom, demoTarget;
  function clearDemo() {
    if(!demo)return;
    group.remove(demo);
    demo.traverse(object=>{
      if(object.isMesh)for(const material of [object.material].flat())material.dispose();
    });
    demo=null;
  }
  function showDemo(model,from,target){
    clearDemo();
    if(!model||reducedMotion.matches)return;
    demo=model.clone();
    demo.traverse(object=>{
      if(!object.isMesh)return;
      const original=object.material;
      const fade=material=>{
        const copy=material.clone();
        copy.transparent=true;copy.opacity=.52;copy.depthWrite=false;
        return copy;
      };
      object.material=Array.isArray(original)?original.map(fade):fade(original);
      object.castShadow=false;
    });
    demoStart=performance.now();
    demoFrom=from;
    demoTarget=target;
    group.add(demo);
  }
  function update(now,target,camera,speaking,showTarget=true) {
    group.visible = Boolean(target);
    if (!target) { activeTarget = null; clearDemo(); return; }
    if (activeTarget !== target) { activeTarget = target; enteredAt = now; }
    const motion = !reducedMotion.matches;
    const progress = motion ? Math.min((now-enteredAt)/850,1) : 1;
    const glide = 1 - (1-progress)**3;
    const hover = motion && speaking ? .16*Math.sin(now/185) : 0;
    let x = -4.8;
    let z = T.MathUtils.clamp(target.z,-3.2,3.4) + (1-glide)*1.3;
    projected.set(x,1.15,z).project(camera);
    if (Math.abs(projected.x)>.77) {
      x = T.MathUtils.clamp(target.x,-2.9,2.9);
      z = 4.1 + (1-glide)*.35;
    }
    sprite.position.set(x,1.18+hover,z);
    spriteMaterial.rotation = motion && speaking ? .045*Math.sin(now/260) : 0;
    const dx = target.x-x, dz = target.z-z;
    beam.visible = showTarget && speaking && sprite.visible;
    beam.position.set(x+dx*.5,.093,z+dz*.5);
    beam.rotation.set(-Math.PI/2,0,-Math.atan2(dz,dx));
    beam.scale.x = Math.hypot(dx,dz);
    ring.position.set(target.x,.102,target.z);
    ring.visible = showTarget;
    ring.material.opacity = motion && speaking ? .7+.2*Math.sin(now/180) : .8;
    if(demo){
      const t=Math.max(0,Math.min((now-demoStart-250)/1050,1));
      const blend=t*t*(3-2*t);
      demo.position.lerpVectors(demoFrom,demoTarget,blend);
      demo.position.y+=Math.sin(t*Math.PI)*.54;
      if(now-demoStart>1720)clearDemo();
    }
  }
  return {update,showDemo};
}

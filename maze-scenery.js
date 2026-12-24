import * as T from 'three';

// Irregular cross sections make each peak a carved mass, with a continuous cap.
export function mountainGeometry(seed, width, height, depth) {
  const count=12;
  const points=[];
  const rings=[[0,.94],[.10,1],[.52,.84],[.715,.749],[.87,.65],[.97,.51],[1,.38]];
  for(const [level,radius] of rings){
    for(let side=0;side<count;side++){
      const angle=side/count*Math.PI*2;
      const profile=1+.15*Math.sin(side*2.63+seed)+.11*Math.cos(side*1.45-seed);
      const seam=level===.73 ? .054*(side%2?1:-1)+.035*Math.sin(side*2.39+seed) : 0;
      points.push(new T.Vector3(
        Math.cos(angle)*radius*profile*width+level*width*.31*Math.sin(seed),
        height*(level+seam),
        Math.sin(angle)*radius*profile*depth+level*depth*.22*Math.cos(seed)
      ));
    }
  }
  const rock=[0xb27265,0xba796b,0xc68776,0xb97a6d];
  const cap=[0xfff6ec,0xe6e6ef,0xfff9f5];
  const positions=[],colors=[],pointIndices=[];
  function triangle(a,b,c,palette,index){
    const color=new T.Color(palette[index%palette.length]);
    for(const i of [a,b,c]){
      pointIndices.push(i);
      positions.push(...points[i].toArray());
      const gain=palette===rock ? .57+.56*points[i].y/height:1;
      colors.push(color.r*gain,color.g*gain,color.b*gain);
    }
  }
  for(let row=0;row<rings.length-1;row++){
    for(let side=0;side<count;side++){
      const a=row*count+side,b=row*count+(side+1)%count;
      const palette=row>=3?cap:rock;
      triangle(a,a+count,b,palette,side+seed);
      triangle(b,a+count,b+count,palette,side+seed);
    }
  }
  const top=(rings.length-1)*count;
  const summit=points.length;
  points.push(new T.Vector3(width*.31*Math.sin(seed),height,depth*.22*Math.cos(seed)));
  for(let side=0;side<count;side++)triangle(summit,top+(side+1)%count,top+side,cap,seed);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  // Blend the normals around each shared corner while keeping the broad rock faces.
  const normals=geometry.getAttribute('normal');
  const averaged=points.map(()=>new T.Vector3());
  const normal=new T.Vector3();
  for(let i=0;i<normals.count;i++){
    averaged[pointIndices[i]].add(normal.fromBufferAttribute(normals,i));
  }
  for(const direction of averaged)direction.normalize();
  for(let i=0;i<normals.count;i++){
    normal.fromBufferAttribute(normals,i).lerp(averaged[pointIndices[i]],.72).normalize();
    normals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return geometry;
}

// Shared geometry and instancing keep the miniature's details affordable on tablets.
export function createMazeScenery(scene,terrainHeight) {
  const group=new T.Group();
  scene.add(group);
  const batches=new Map();
  const sphere=new T.SphereGeometry(1,12,8);
  const cube=new T.BoxGeometry(1,1,1);
  const cylinder=new T.CylinderGeometry(1,1,1,16);
  const cone=new T.ConeGeometry(1,1,12);
  const dummy=new T.Object3D();
  let elevation=0, prop=null;
  group.userData.props=[];
  function ornament(kind=''){
    prop=new T.Group();group.add(prop);group.userData.props.push(prop);
    prop.userData.kind=kind;
  }

  function add(geo,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const key=geo.uuid+color+(prop?.uuid??"");
    if(!batches.has(key))batches.set(key,{geo,color,prop,matrices:[]});
    dummy.position.set(x,y+elevation,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz,"YXZ");
    dummy.updateMatrix();batches.get(key).matrices.push(dummy.matrix.clone());
  }
  function beam(a,b,r,color){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
    dummy.position.copy(start).add(end).multiplyScalar(.5);
    dummy.position.y+=elevation;
    dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
    dummy.scale.set(r,delta.length(),r);dummy.updateMatrix();
    const key=cylinder.uuid+color+(prop?.uuid??"");
    if(!batches.has(key))batches.set(key,{geo:cylinder,color,prop,matrices:[]});
    batches.get(key).matrices.push(dummy.matrix.clone());
  }
  function window(x,y,z,scale=1){
    add(cube,0xcda1b8,x,y,z,.28*scale,.42*scale,.09);
    add(sphere,0xcda1b8,x,y+.2*scale,z,.14*scale,.14*scale,.05);
    add(cube,0xffbd54,x,y+.02*scale,z+.055,.18*scale,.31*scale,.025);
    add(cube,0xf2dfc3,x,y+.02*scale,z+.08,.025,.31*scale,.03);
    add(cube,0xf2dfc3,x,y,z+.08,.18*scale,.025,.03);
    add(cube,0xf4e4d1,x,y-.23*scale,z+.07,.34*scale,.07,.16);
  }
  function doorway(x,y,z,size){
    const oak=0x87493b;
    for(const side of [-1,1])add(cube,0xffe2b8,x+side*.223*size,y+.285*size,z,.085*size,.57*size,.115*size);
    for(let i=0;i<11;i++){
      const a=Math.PI*(i+.5)/11;
      add(cube,0xffe2b8,x+Math.cos(a)*.223*size,y+(.57+Math.sin(a)*.223)*size,z,.081*size,.058*size,.114*size,0,0,a);
    }
    for(let j=-3;j<=3;j++){
      const h=.57+Math.sqrt(.18**2-(j*.051)**2);
      add(cube,j%2?oak:0xac6044,x+j*.051*size,y+h*size/2,z,.05*size,h*size,.068*size);
    }
    add(sphere,0xf9c56a,x+.11*size,y+.35*size,z+.06*size,.032,.032,.032);
  }
  function turret(x,z,size=1,base=0,blue=false){
    const y=v=>base+v*size;
    add(cylinder,0xf3e1cc,x,y(.8),z,.49*size,1.6*size,.49*size);
    for(let row=0;row<6;row++){
      for(let col=0;col<10;col++){
        const a=(col+(row%2)*.5)*Math.PI/5;
        add(cube,(row+col)%3?0xe7d3bd:0xf8e9d6,x+Math.sin(a)*.486*size,y(.16+row*.25),z+Math.cos(a)*.486*size,.27*size,.21*size,.045*size,0,a);
      }
    }
    for(const height of [.12,1.35,1.55])add(cylinder,0xd1b2c0,x,y(height),z,.54*size,.09*size,.54*size);
    add(cone,blue?0x438db4:0x8754ad,x,y(2.15),z,.73*size,1.2*size,.73*size);
    for(let row=0;row<7;row++){
      const radius=(.7-row*.083)*size,count=Math.max(6,18-row*2);
      for(let col=0;col<count;col++){
        const a=(col+(row%2)*.5)/count*Math.PI*2;
        add(sphere,(blue?[0x5eb1d2,0x4795be,0x78c1d9]:[0xb574d4,0x9456c2,0xce93e0])[(col+row)%3],
          x+Math.sin(a)*radius,y(1.62+row*.16),z+Math.cos(a)*radius,
          .13*size,.19*size,.055*size,-.5, a);
      }
    }
    add(sphere,0xf5dfb6,x,y(2.85),z,.075*size,.11*size,.075*size);
    // Brass roof collar, a finial and a two-fold pennant.
    add(cylinder,0xeeb55a,x,y(1.54),z,.56*size,.047*size,.56*size);
    add(cylinder,0xeeb55a,x,y(2.99),z,.026*size,.53*size,.026*size);
    for(let i=0;i<6;i++)add(cube,blue?0xffd176:0xe1abbf,x+(.05+i*.086)*size,y(3.12-.02*i),z+.054*Math.sin(i)*size,.1*size,(.24-i*.027)*size,.045*size);
    if(blue)window(x,y(.85),z+.5*size,size);
    else doorway(x,base,z+.53*size,size);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      add(cube,0xffeedc,x+Math.sin(a)*.515*size,y(1.39),z+Math.cos(a)*.515*size,.24*size,.21*size,.09*size,0,a);
    }
  }
  ornament('tower');
  turret(-6.1,-2.8,1.17,.45);
  ornament('tower');
  turret(-3.22,-4.68,.93,.45);
  ornament('castle');
  // Keep, corner turrets, a front gate and courtyard battlements read as one silhouette.
  // Corner drum towers with recessed roof terraces and individual merlons.
  for(const cx of [5.38,7.46])for(const cz of [-4.05,-2.93]){
    add(cylinder,0xffe9d5,cx,1.45,cz,.4,1.6,.4);
    add(cylinder,0x537fa6,cx,2.26,cz,.49,.14,.49);
    add(cylinder,0xffe6d4,cx,2.34,cz,.36,.036,.36);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      add(cube,0x739fbf,cx+.42*Math.sin(a),2.385,cz+.42*Math.cos(a),.16,.14,.128,0,a);
    }
    window(cx,1.7,cz+.405,.78);
  }
  add(cube,0xefdece,6.42,1.31,-3.52,1.66,1.32,1.04);
  add(cube,0xd3a6ad,6.42,.72,-2.97,1.72,.15,.18);
  for(let i=0;i<7;i++)add(cube,0xe1c7cf,5.68+i*.245,2.05,-2.95,.16,.26,.20);
  turret(6.42,-3.66,.85,1.86,true);
  doorway(6.42,.68,-2.82,1.31);
  add(cube,0xc68e9e,6.42,1.04,-2.95,.48,.65,.10);
  add(sphere,0xc68e9e,6.42,1.35,-2.95,.24,.23,.07);
  add(cube,0x986e7e,6.42,1.02,-2.88,.33,.59,.055);
  add(sphere,0x986e7e,6.42,1.31,-2.88,.165,.17,.039);
  add(cube,0xe0bbac,6.42,.72,-2.77,.54,.10,.39);
  window(5.92,1.53,-2.96,.65);
  window(6.92,1.53,-2.96,.65);
  // Cottage with individual roof tiles, timber framing, dormer and entrance steps.
  function cottage(x,z,blue){
    elevation=terrainHeight(x,z);
    const wood=0x884836;
    add(cube,0xffeace,x,.53,z,1.26,1.06,1.25);
    add(cube,wood,x,.095,z,1.34,.14,1.32);
    for(const side of [-1,1]){
      add(cube,wood,x+.597*side,.54,z+.64,.085,1.05,.09);
      for(let i=0;i<6;i++){
        const roof=blue?[0x75b3ce,0x88c3d6]:[0x4694ab,0x62aabc];
        add(cube,roof[i%2],x+.413*side,1.38,z-.68+i*.27,1.19,.112,.264,0,0,-side*.78);
        add(cylinder,roof[i%2],x+.818*side,.97,z-.68+i*.27,.131,.112,.131,0,0,-side*.78);
      }
      beam([x,1.81,z+.82],[x+side*.85,.96,z+.82],.055,wood);
    }
    const pediment=new T.Shape();
    pediment.moveTo(-.64,1);pediment.lineTo(0,1.73);pediment.lineTo(.64,1);pediment.closePath();
    add(new T.ExtrudeGeometry(pediment,{depth:1.27,bevelEnabled:false}),0xffedd1,x,0,z-.635,1,1,1);
    beam([x,1.84,z-.85],[x,1.84,z+.88],.083,wood);
    add(cube,wood,x,1.03,z+.646,1.34,.072,.08);
    add(cylinder,wood,x,1.31,z+.66,.147,.058,.147,Math.PI/2);
    add(cylinder,0xffce74,x,1.31,z+.697,.097,.04,.097,Math.PI/2);
    doorway(x,0,z+.67,1.1);
    for(let i=0;i<3;i++)add(cube,0xc28c70,x,.048+i*.05,z+1-i*.1,.61,.088,.16);
    add(cube,0xffe5cf,x+.38,1.64,z-.26,.19,.69,.22);
    add(cube,wood,x+.38,1.99,z-.26,.265,.11,.3);
    window(x-.41,.61,z+.643,.57);
    window(x+.41,.61,z+.643,.57);
  }
  ornament('cottage-blue');
  cottage(-6.28,4.94,true);

  ornament('cottage-red');
  cottage(8.66,3.02,false);

  elevation=0;
  ornament('lookout');
  // Open lookout with a copper weather vane, clear of the summit waypoint.
  const ox=3.58,oz=-4.06;
  add(cylinder,0xb09971,ox,1.045,oz,.47,.84,.47);
  add(cylinder,0xfbe5be,ox,1.53,oz,.58,.115,.58);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    add(cylinder,0xa76546,ox+.41*Math.sin(a),1.98,oz+.41*Math.cos(a),.044,.85,.044);
  }
  add(cylinder,0xffda94,ox,2.39,oz,.61,.09,.61);
  add(cone,0x438c92,ox,2.68,oz,.69,.58,.69);
  add(sphere,0xffc369,ox,3,oz,.087,.13,.087);
  // Branching deciduous trees with overlapping, sculpted leaf clusters.
  for(const [tx,tz,s] of [[-5.7,4,.8],[-3.4,-4.2,.75],[4.8,4.5,.7],[6.7,1.4,.8],[-6.7,-.4,.65],[3,-4.7,.7]]){
    ornament('tree');
    prop.userData.canopy=true;
    const base=terrainHeight(tx,tz);
    beam([tx,base,tz],[tx,base+.95*s,tz],.075*s,0x997559);
    for(let j=0;j<5;j++){
      const a=j*2.4,dx=Math.sin(a)*.3*s,dz=Math.cos(a)*.3*s;
      beam([tx,base+.45*s,tz],[tx+dx,base+1.05*s,tz+dz],.035*s,0x997559);
      add(sphere,[0x83b77b,0x9ac986,0xadd591][j%3],tx+dx,base+1.15*s+(j%2)*.15*s,tz+dz,.32*s,.34*s,.32*s);
    }
  }
  ornament('grass');
  // Grass clumps and flowers are clustered away from the walking corridors.
  for(let i=0;i<90;i++){
    const tx=-6.8+(i%15)*.13,tz=4.6+Math.floor(i/15)*.12;
    add(cone,i%2?0x64a34e:0x92bf56,tx,terrainHeight(tx,tz)+.14,tz,.025,.28,.025,0,0,Math.sin(i)*.2);
    if(i%7===0)add(sphere,0xf3dca4,tx,terrainHeight(tx,tz)+.3,tz,.045,.035,.045);
  }
  // Plant low gardens on the open corners, clear of the selectable paths.
  for(const [cx,cz,palette] of [
    [3.6,4.9,[0xffda7d,0xf4b285]],
    [7.9,4.35,[0xcaa2e3,0xf3b7bf]],
    [-5.15,3.1,[0xffdf8f,0xf4b285]],
  ]){
    ornament('flowers');
    for(let i=0;i<13;i++){
      const a=i*2.39996,r=.10+.14*Math.sqrt(i);
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,base=terrainHeight(x,z);
      const height=.14+(i%4)*.025;
      add(cylinder,0x5d934f,x,base+height*.5,z,.014,height,.014);
      for(let petal=0;petal<4;petal++){
        const angle=petal*Math.PI/2;
        add(sphere,palette[i%2],x+.035*Math.cos(angle),base+height,z+.035*Math.sin(angle),.035,.025,.035);
      }
      add(sphere,0xecc484,x,base+height+.021,z,.027,.018,.027);
    }
  }
  // Staggered branch whorls are instanced together across the entire grove.
  const bough=new T.SphereGeometry(1,7,5);
  for(const [tx,tz,size] of [[-7,-1.6,.94],[-6.6,-1.2,.69],[-4,-3.4,.63],[-2.45,-3.5,.86],[2.9,-3.93,.82],[4.72,-3.75,1],[5,-3.18,.74],[8.88,-2.9,.96],[9.5,2.55,.73],[6.1,4.96,.58],[-6.1,3.23,.71]]){
    ornament('fir');
    elevation=terrainHeight(tx,tz);
    add(cylinder,0x805337,tx,.38*size,tz,.07*size,.76*size,.07*size);
    for(let tier=0;tier<4;tier++){
      const radius=(.43-tier*.077)*size;
      const h=(.58+tier*.286)*size;
      const tint=[0x12503c,0x1e7650,0x36965a,0x63ad6a][tier];
      add(cone,tint,tx,h+.14*size,tz,radius,.64*size,radius);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+tier*.45;
        add(bough,tint,tx+radius*.72*Math.sin(a),h,tz+radius*.72*Math.cos(a),radius*.36,size*.21,radius*.4,0,a);
      }
    }
  }
  prop=null;
  elevation=0;
  for(const [gx,gz] of [[-5.6,5.85],[-5.26,5.63],[-6.6,3.9],[7.7,4.63],[5.6,-2.11],[6.35,-2.02],[-4.8,-3.6],[-6.45,-1.9]]){
    ornament('grass');
    for(let j=0;j<49;j++){
      const a=j*2.4,r=.066*Math.sqrt(j),h=.12+.18*Math.abs(Math.sin(j*4));
      add(cone,[0x509144,0x9cbf51,0xd5da6f][j%3],gx+Math.sin(a)*r,terrainHeight(gx)+h*.45,gz+Math.cos(a)*r,.037,h,.031,.32*Math.cos(a),0,.33*Math.sin(a));
    }
  }
  for(const batch of batches.values()){
    const mesh=new T.InstancedMesh(batch.geo,new T.MeshStandardMaterial({color:batch.color,roughness:.76,emissive:batch.color===0xffbd54?0xce640d:0}),batch.matrices.length);
    batch.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.castShadow=true;mesh.receiveShadow=true;(batch.prop??group).add(mesh);
  }
  return group;
}

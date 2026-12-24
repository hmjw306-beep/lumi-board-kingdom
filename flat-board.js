const studioAtlas=new Image();
studioAtlas.src='./chess-side-pieces.webp';
// Device-independent silhouettes in a 32-unit square.
const silhouettes={
 p:'M6 28Q6 25 10 23L13 16A7 7 0 1 1 19 16L22 23Q26 25 26 28Z',
 r:'M5 4H10V9H14V4H18V9H22V4H27V13L23 15V23L26 27H6L9 23V15L5 13Z',
 n:'M5 27Q7 22 15 15L7 18L4 14L12 6L11 2L18 5Q27 7 27 27Z M13 10a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
 b:'M5 28Q6 25 13 22L13 20Q3 15 16 3L19 6L14 13L17 15L22 9Q29 17 19 20V22Q26 25 27 28Z',
 q:'M4 8L11 15L16 4L21 15L28 8L23 23L25 27H7L9 23Z',
 k:'M14 2H18V6H22V10H18V14Q31 6 25 20L22 24L24 28H8L10 24L7 20Q1 6 14 14V10H10V6H14Z'
};
const paths={};
export function drawChessSign(ctx,type,light,x,y,size){
  ctx.save();ctx.translate(x,y);ctx.scale(size/32,size/32);ctx.translate(-16,-16);
  const path=paths[type]??=new Path2D(silhouettes[type]);
  ctx.lineWidth=2.6;ctx.lineJoin='round';
  ctx.strokeStyle=light?'#785f50':'#b5c6df';
  ctx.fillStyle=light?'#fffdf4':'#101d31';
  ctx.stroke(path);ctx.fill(path,'evenodd');ctx.restore();
}


export function createFlatBoard(view){
  const canvas=document.createElement('canvas');
  canvas.className='flat-board';
  canvas.hidden=true;
  canvas.setAttribute('aria-label','위에서 보는 게임판');
  canvas.setAttribute('role','img');
  view.append(canvas);
  const ctx=canvas.getContext('2d');
  let transform;
  let previous;
  function draw({mode,grid,columns,rows,pointAt,markers,guide,flip,dead,lastStone,moving,impact,selectedPoint}){
    const width=view.clientWidth,height=view.clientHeight;
    if(!ctx||!width||!height)return;
    const key=JSON.stringify([mode,studioAtlas.complete&&studioAtlas.naturalWidth,width,height,grid,dead,lastStone,flip,guide?.x,guide?.z,moving?.pose,impact,selectedPoint,
      markers.map(m=>[m.position.x,m.position.z,m.material.color.getHex(),m.geometry.type])]);
    if(key===previous)return;
    previous=key;
    // Reserve a real gutter on either side, or one strip above a narrow board.
    const themed=mode==='chess'||mode==='go';
    const stacked=themed&&width<height*1.32;
    const ornament=themed?(stacked?Math.min(width*.145,height*.19):Math.min(height*.33,(width-height*.96)*.445)):0;
    const strip=stacked?ornament*1.30+6:0;
    if(themed){
      view.style.setProperty('--ornament',ornament+'px');
      view.dataset.gutter=stacked?'top':'sides';
    }
    const scale=Math.min(width/(mode==="go"?10.6:10),(height-strip)/10.5)*(flip?-1:1);
    transform={x:width/2,y:(height+strip)/2,scale};
    const density=Math.min(devicePixelRatio||1,2,Math.sqrt(2000000/(width*height)));
    const pixelWidth=Math.round(width*density),pixelHeight=Math.round(height*density);
    if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){
      canvas.width=pixelWidth;
      canvas.height=pixelHeight;
    }
    ctx.resetTransform();
    ctx.clearRect(0,0,pixelWidth,pixelHeight);
    ctx.setTransform(density,0,0,density,0,0);
    ctx.translate(transform.x,transform.y);
    ctx.scale(scale,scale);
    const dot=(x,z,r,color,ring=false)=>{
      ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);
      if(ring){ctx.lineWidth=.065;ctx.strokeStyle=color;ctx.stroke()}
      else{ctx.fillStyle=color;ctx.fill()}
    };
    const line=(x,z,toX,toZ)=>{
      ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(toX,toZ);ctx.stroke();
    };
    const label=(value,x,z,color,size,font='serif')=>{
      ctx.save();ctx.translate(x,z);
      if(flip)ctx.rotate(Math.PI);
      ctx.font='bold '+size+'px '+font;
      ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(value,0,0);
      ctx.restore();
    };
    const chess=mode==='chess';
    const edge=pointAt(0,0);
    const tone=(x,z,end,colors)=>{
      const gradient=ctx.createLinearGradient(x,z,x,end);
      colors.forEach(([stop,color])=>gradient.addColorStop(stop,color));
      return gradient;
    };
    function slab(x,z,color,r){
      ctx.fillStyle=color;ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(-x,-z,2*x,2*z,r);
      else ctx.rect(-x,-z,2*x,2*z);
      ctx.fill();
    }
    if(mode==='go')slab(4.88,5.12,'#8fc7c2',.41);
    slab(4.65,4.85,chess?'#99BED2':mode==='go'?'#38694c':'#B5A3CD',.22);
    slab(chess?4.45:4.51,chess?4.64:4.71,chess?'#fff4de':mode==='go'?'#9cbe86':'#E6DAF0',.17);
    slab(4.42,4.61,chess?'#f9e4c0':mode==='go'?'#f8dba6':'#FFEDD0',.12);
    if(mode==='go'){
      ctx.strokeStyle='#47744c';ctx.lineWidth=.115;
      ctx.strokeRect(-4.53,-4.72,9.06,9.44);
      ctx.fillStyle='#80a16b';
      for(const side of [-1,1])for(const t of [-3.4,-1.12,1.12,3.4]){
        ctx.fillRect(t-.035,side*4.72-.09,.07,.18);
        ctx.fillRect(side*4.53-.09,t-.035,.18,.07);
      }
    }
    if(chess){
      for(let y=0;y<8;y++)for(let x=0;x<8;x++){
        ctx.fillStyle=(x+y)%2===0
          ? '#FFF2DB'
          : '#879fbe';
        ctx.fillRect(x-4,y-4,1,1);
      }
      for(let i=0;i<8;i++){
        label('abcdefgh'[i],i-3.5,flip?-4.19:4.19,'#42301b',.24);
        label(String(8-i),flip?4.22:-4.22,i-3.5,'#42301b',.24);
      }
    }else{
      ctx.strokeStyle='#515169';ctx.lineWidth=.026;
      for(let x=0;x<columns;x++){const p=pointAt(x,0);line(p.x,edge.z,p.x,-edge.z)}
      for(let y=0;y<rows;y++){const p=pointAt(0,y);line(edge.x,p.z,-edge.x,p.z)}
      if(mode==='janggi'){
        for(const y of [0,7]){
          const a=pointAt(3,y),b=pointAt(5,y+2);
          line(a.x,a.z,b.x,b.z);line(b.x,a.z,a.x,b.z);
        }
      }else{
        const middle=(columns-1)/2;
        const stars=mode==='go'&&columns===19?[3,9,15].flatMap(x=>[3,9,15].map(y=>[x,y]))
          :[[middle,middle],...[columns===9?2:3,columns-(columns===9?3:4)].flatMap(x=>[rows===9?2:3,rows-(rows===9?3:4)].map(y=>[x,y]))];
        for(const [x,y] of stars){const p=pointAt(x,y);dot(p.x,p.z,.065,'#515169')}
      }
    }
    function drawPiece(piece,i,x,z){
      if(chess){
        const light=piece.color==='w';
        if(studioAtlas.naturalWidth){
          const col='prnbqk'.indexOf(piece.type);
          const cell=studioAtlas.naturalWidth/6;ctx.drawImage(studioAtlas,col*cell,light?0:cell,cell,cell,x-.5,z-.5,1,1);
        }else drawChessSign(ctx,piece.type,light,x,z,.59);
      }else if(mode==='janggi'){
        const big={'楚':1.16,'漢':1.16,'士':.86,'卒':.86,'兵':.86}[piece.name]??1;
        dot(x+.025,z+.05,.36*big,'#34170c88');
        dot(x,z,.36*big,tone(x,z-.36,z+.36,[[0,'#fff9db'],[.72,'#f6d6a2'],[1,'#ba8446']]));
        dot(x,z,.31*big,piece.side===1?'#3d8a63':'#c2524a',true);
        label(piece.name,x,z,piece.side===1?'#0b5c3b':'#a81c22',.5*big);
        if(i===lastStone)dot(x,z,.44,'#70400E',true);
      }else{
        const radius=Math.abs(pointAt(1,0).x-pointAt(0,0).x)*(mode==='go'?.45:.44)*(dead?.includes(i)?.55:1);
        const gloss=ctx.createRadialGradient(x-radius*.33,z-radius*.49,.01,x,z,radius);
        const palette=mode==='go'?(piece===1?['#394456','#354052','#2b3444','#202838']:['#fbf6ea','#f9f4ea','#efe9de','#aaa29d']):piece===1?['#54647b','#435470','#273346','#202737']:['#fffef9','#fff9ef','#ece4d9','#b8acac'];
        [0,.22,.76,1].forEach((stop,j)=>gloss.addColorStop(stop,palette[j]));
        dot(x+.09*radius,z+.13*radius,radius*1.03,'#29171077');
        dot(x,z,radius,gloss);
        if(mode==='gomoku'){
          const petal=piece===1?'#f6b4c8':'#ee86a8';
          for(let k=0;k<5;k++)dot(x+radius*.3*Math.cos(k*1.257+.3),z+radius*.3*Math.sin(k*1.257+.3),radius*.2,petal);
          dot(x,z,radius*.16,'#ffc94d');
        }
        if(mode==='go'&&i===lastStone&&!dead?.includes(i)){
          dot(x,z,radius*.52,'#fff3d8');
          dot(x,z,radius*.44,'#70400E');
          dot(x,z,radius*.23,'#fff3d8');
          dot(x,z,radius*.15,gloss);
        }

      }
    }
    let movingPiece;
    grid.forEach((piece,i)=>{
      if(!piece)return;
      if(moving&&(chess?piece.square===moving.target:i===moving.target)){
        movingPiece={piece,i};
        return;
      }
      const {x,z}=pointAt(i%columns,Math.floor(i/columns));
      drawPiece(piece,i,x,z);
    });
    if(selectedPoint)dot(selectedPoint.x,selectedPoint.z,.41,'#583580',true);
    if(chess&&moving?.taken){
      const {square}=moving.taken, shrink=Math.max(0,1-(moving.pose.progress??0)*1.45);
      if(shrink>0){
        ctx.save();ctx.translate(square.charCodeAt(0)-100.5,4.5-Number(square[1]));
        ctx.scale(shrink,shrink);drawPiece(moving.taken,0,0,0);ctx.restore();
      }
    }
    if(movingPiece){
      const {x,z,height}=moving.pose;
      dot(x,z,.31,'#20140d66');
      const lifted=z+(flip?1:-1)*height*.36;
      ctx.save();
      ctx.translate(x,lifted);
      ctx.scale(1+height*.18,1+height*.18);
      drawPiece(movingPiece.piece,movingPiece.i,0,0);
      ctx.restore();
    }
    if(impact){
      ctx.save();
      ctx.globalAlpha=(1-impact.progress)*.88;
      dot(impact.x,impact.z,.36+impact.progress*(impact.capture?.65:.42),impact.capture?'#ff9b52':'#ffe08e',true);
      ctx.restore();
    }
    for(const marker of markers){
      const {x,z}=marker.position;
      const {geometry,material}=marker;
      const color='#'+material.color.getHexString();
      if(marker.userData.judge){
        ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=.05;
        if(marker.userData.judge==='ko')ctx.strokeRect(x-.12,z-.12,.24,.24);
        else if(marker.userData.judge==='dead')dot(x,z,.14,color,true);
        else ctx.fillRect(x-.07,z-.07,.14,.14);
        continue;
      }
      if(marker.userData.preview){
        ctx.save();ctx.globalAlpha=.72;ctx.fillStyle=color;ctx.strokeStyle='#526283';ctx.lineWidth=.024;
        ctx.beginPath();ctx.arc(x,z,marker.scale.x,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.restore();continue;
      }
      if(geometry.type==='PlaneGeometry'){
        ctx.save();ctx.translate(x,z);ctx.rotate(-marker.rotation.y);
        const {width:w,height:h}=geometry.parameters;
        ctx.fillStyle=color;ctx.fillRect(-w/2,-h/2,w,h);
        ctx.restore();
      }else if(geometry.type==='RingGeometry'&&geometry.parameters.thetaSegments===4){
        const half=geometry.parameters.outerRadius*Math.SQRT1_2-.014;
        ctx.strokeStyle=color;ctx.lineWidth=.037;ctx.strokeRect(x-half,z-half,half*2,half*2);
      }else if(geometry.type==='RingGeometry')dot(x,z,geometry.parameters.outerRadius-.03,color,true);
      else if(geometry.type==='CircleGeometry')dot(x,z,geometry.parameters.radius,color);
    }
    if(guide)dot(guide.x,guide.z,.19,'#ffed9a',true);
  }
  return {canvas,draw,
  // 판 위 좌표를 화면 좌표로 바꿔요. 잡기·체크 효과를 그 자리에 띄울 때 써요.
  screen(point){
    if(!transform)return;
    const rect=canvas.getBoundingClientRect();
    const {x,y,scale}=transform;
    return {x:rect.left+x+point.x*scale,y:rect.top+y+point.z*scale};
  },
  point(clientX,clientY){
    if(!transform)return;
    const rect=canvas.getBoundingClientRect();
    const {x,y,scale}=transform;
    const point={x:(clientX-rect.left-x)/scale,z:(clientY-rect.top-y)/scale};
    if(Math.abs(point.x)<=4.65&&Math.abs(point.z)<=4.85)return point;
  }};
}

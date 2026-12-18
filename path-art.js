// Visual layout only. River crossings keep their anchors on both banks.
const sites=['start','fork','key','bend','peak','grove','ruins','hollow','ridge','cove','meadow','creek','garden','gatehouse','terrace','tower','orchard','overlook','vault','goal'];
const plans=[
 // Ruins: rectangular courtyards
 [[-6.6,1.1],[-4.25,1.1],[-4.25,-1.75],[-2.8,3],[4.8,-2.55],[-6.6,-1.75],[-2.05,-3.3],[-6.6,-3.7],[2,-2.55],[4.8,3.15],[-6.6,5.4],[-4.25,5.4],[4.8,5.55],[7.1,3.15],[7.1,-.45],[7.1,-2.55],[9.4,5.55],[9.4,1.85],[9.4,-1.15],[4.8,1.15]],
 // Glacier: staggered diagonals
 [[-5.25,2.1],[-3.6,.15],[-5.1,-2.7],[-2.8,3],[4.65,-1.95],[-6.6,-.8],[-2.35,-3.4],[-6.95,-3.85],[2.45,-3.4],[4.1,4.2],[-6.55,5.35],[-3.9,5.15],[6.1,5.45],[6.6,2.75],[7.6,-.15],[6.55,-3.1],[9.2,4.15],[8.6,1.95],[9.6,-1.5],[4.35,1.55]],
 // Volcano: broad winding slopes
 [[-5.45,1.95],[-3.65,1.4],[-3.7,-1.68],[-2.8,3],[5.25,-2.65],[-6.15,-.22],[-2.2,-3.8],[-5.65,-3.6],[2.6,-2.9],[4.35,3.3],[-6.9,4.65],[-4.65,4.8],[5.15,5.65],[7.3,3.95],[7.05,.1],[7.85,-2.9],[9.65,5.35],[9.2,2.15],[9.4,-.45],[4.55,1.65]],
 // Palace: axial paths and radial approaches
 [[-6.95,1.2],[-4.5,.5],[-4.55,-2.25],[-2.8,3],[4.3,-3.15],[-6.75,-1.15],[-2.15,-3.2],[-6.7,-3.75],[2.05,-2.75],[4.25,3.05],[-6.95,3.9],[-4.6,5.55],[4.55,5.55],[6.35,3.15],[7.35,.25],[6.45,-2.2],[8.9,5.3],[9.25,2.35],[9.3,-.9],[5.05,1.45]]
].map(points=>Object.fromEntries(sites.map((name,i)=>[name,points[i]])));
const forest={
 start:[-5.7,2.85],fork:[-3.85,.65],grove:[-6.45,-.75],
 key:[-4.35,-2.75],hollow:[-6.45,-3.65],goal:[5.25,-1.85]
};
export function layout(chapter,id){return chapter===0?forest[id]:plans[chapter-1]?.[id]}
export function curveStyle(region,start,end,bend,a,b){
 const dx=end.x-start.x,dz=end.z-start.z;
 if(start.x*end.x<0||a==='hollow'||a==='grove'&&b==='meadow'||a==='start'&&b==='bend')return bend;
 // Separate approaches that share a node, so a tight turn never mimics a crossing.
 if(a==='ruins'&&b==='bridge')return region===1?0:-.28;
 if(region>=3){
  if(a==='ridge')return -.18;
  if(a==='bank')return {goal:.55,peak:-.44,terrace:-.24}[b]??bend;
  if(a==='peak'&&b==='tower'||a==='tower'&&b==='terrace')return bend*.42;
 }
 // 유적·빙하 길도 직선 대신 살짝 휘게 해서 손으로 낸 오솔길처럼 보이게 해요.
 if(region===1)return bend*.38;
 if(region===2)return bend*-.8;
 if(region===3)return Math.sign(bend)*Math.min(1.22,Math.hypot(dx,dz)*.32);
 if(region===4)return Math.abs(dx)<.6||Math.abs(dz)<.6?0:bend*1.24;
 return bend;
}

// Intersect sampled paths in the same coordinates used for drawing.
// An endpoint shared by two roads is a node, never a flyover.
export function crossings(lines){
 const hits=[];
 for(let i=0;i<lines.length;i++){
  const a=lines[i];
  for(let j=0;j<i;j++){
   const b=lines[j];
   for(let k=1;k<a.length;k++){
    const [x,y]=a[k-1],dx=a[k][0]-x,dy=a[k][1]-y;
    for(let l=1;l<b.length;l++){
     const [u,v]=b[l-1],ex=b[l][0]-u,ey=b[l][1]-v;
     if(Math.max(x,x+dx)<Math.min(u,u+ex)||Math.min(x,x+dx)>Math.max(u,u+ex))continue;
     const det=dx*ey-dy*ex;
     if(Math.abs(det)<1e-8)continue;
     const t=((u-x)*ey-(v-y)*ex)/det,s=((u-x)*dy-(v-y)*dx)/det;
     if(t<0||s<0||t>=1||s>=1)continue;
     const f=(k-1+t)/(a.length-1),g=(l-1+s)/(b.length-1);
     if(Math.min(f,g,1-f,1-g)<.001)continue;
     hits.push({i,j,f,g,x:x+t*dx,y:y+t*dy,angle:Math.atan2(dy,dx)});
    }
   }
  }
 }
 return hits;
}
export function drawDeck(ctx,x,y,angle,unit){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(unit,unit);
 ctx.fillStyle='#42273177';ctx.fillRect(-23,-11,46,25);
 for(let n=-4;n<=4;n++){
  ctx.fillStyle=n%2?'#efb368':'#ffcf86';
  ctx.fillRect(n*5-2,-10,4.5,20);
 }
 for(const side of [-1,1]){
  ctx.fillStyle='#783f28';ctx.fillRect(-23,side*10-2,46,4);
  ctx.fillStyle='#ffdb93';ctx.fillRect(-23,side*10-2,46,1);
  for(const t of [-21,21]){
   ctx.beginPath();ctx.arc(t,side*10,3,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#753820';ctx.lineWidth=1.5;ctx.stroke();
  }
 }
 ctx.restore();
}

export const smooth=()=>document.getElementById('motion').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=x=>Math.min(1,Math.max(0,x));
export function turn(yaw,target,dt){
 const delta=target-yaw;
 return yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt/65));
}
// Arc length in model units. Walk plants each boot for 0.58 units.
export function journey(sample,project,scale){
 const lengths=[0],n=96;
 let prev=project(sample(0));
 for(let i=1;i<=n;i++){
  const next=project(sample(i/n));
  lengths.push(lengths[i-1]+Math.hypot(next[0]-prev[0],next[1]-prev[1])/scale);
  prev=next;
 }
 const length=lengths[n],r=.12,duration=1000*length/((length>6?2.23:2)*(1-r));
 return elapsed=>{
  const t=clamp(elapsed/Math.max(1,duration));
  const distance=length*(t<r?t*t/(2*r):t>1-r?1-r-(1-t)**2/(2*r):t-r/2)/(1-r);
  let i=1;
  while(i<n&&lengths[i]<distance)i++;
  const u=(i-1+(distance-lengths[i-1])/(lengths[i]-lengths[i-1]||1))/n;
  const a=project(sample(clamp(u-.022))),b=project(sample(clamp(u+.022)));
  return {position:sample(u),yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),phase:distance/1.16%1,end:t===1,weight:clamp(Math.min(t,1-t)/r)};
 };
}
const sheets={Walk:16,Idle:24,Arrive:12,Celebrate:16};
export function sprite(el,name,phase,yaw){
 const count=sheets[name],row=(Math.round(yaw*4/Math.PI)%8+8)%8;
 if(el.dataset.clip!==name){
  el.dataset.clip=name;
  el.style.backgroundImage='url(lumi-'+name.toLowerCase()+'.webp)';
  el.style.backgroundSize=count*100+'% '+800+'%';
 }
 el.style.backgroundPosition=Math.min(count-1,Math.floor(phase*count))*100/(count-1)+'% '+row*100/7+'%';
}

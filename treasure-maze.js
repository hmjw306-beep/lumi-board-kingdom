import {state as profileState} from './kingdom.js';
import {sprite} from './lumi-art.js';
import {smooth,journey,turn} from './lumi-motion.js';
import {playSfx} from './sound.js';
import {burstAt} from './fx.js';
import {availableStages,showStageLocks,slot} from './journey.js';
import {openResultSelect,showVictory} from './victory.js';
import {LAYOUTS,STAGES} from './maze-maps.js';
import {begin,has,left,lavaHot,offers,move,wait,solve,mazeStars} from './maze-rules.js';

// v109: 땅, 길, 다리가 한 장에 그려진 점토 지도 위를 루미가 걸어요. 규칙은 maze-rules.js, 길과 단계는 maze-maps.js에 있어요.
export {mazeStars};
export const PLACES={forest:'초록빛 숲',ruins:'잊힌 유적',glacier:'빙하 산맥',volcano:'화산 협곡',palace:'밤의 왕성',
  oasis:'오아시스 유적','twin-ice':'얼음 강 두 줄','night-garden':'비밀 정원','great-volcano':'큰 화산','deep-forest':'깊은 숲','grand-castle':'루미의 큰 성'};
const BLOCK={forest:'log',ruins:'rocks',glacier:'ice',volcano:'lava',palace:'rocks'};
const counts={};
export const mazeStages=STAGES.map((stage,i)=>{
  const turnNo=counts[stage.map]=(counts[stage.map]??0)+1,layout=LAYOUTS[stage.layout],kinds=Object.values(stage.items);
  const rules=[
    kinds.length&&(kinds.length>1?'모두 모으면 상자가 열려요':kinds[0]==='key'?'열쇠를 찾아 상자를 열어요':'메달을 찾아 상자를 열어요'),
    stage.gate!==undefined&&'잠긴 문은 열쇠가 있어야 열려요',
    stage.fog&&'모래바람은 가까이 가면 걷혀요',
    stage.fragile&&'금 간 다리는 한 번만 건너요',
    stage.ice&&'얼음길은 1걸음에 쭉 미끄러져요',
    stage.lava&&'용암길은 식었을 때만 건너요',
    stage.door&&'보라 문은 보석이 있어야 열려요',
    stage.layout==='garden'&&'다리 건너 비밀 장소도 살펴봐요',
    stage.layout==='castle'&&'성문으로 들어가면 다른 쪽으로 나와요',
  ].filter(Boolean);
  if(!rules.length)rules.push('빛나는 발자국을 눌러 상자까지 가요');
  return {...stage,name:(i+1)+'. '+PLACES[stage.map]+' · '+turnNo,place:PLACES[stage.map],first:turnNo===1,rules,tip:rules.join('. ')+'.',plan:layout};
});

const make=(tag,className='',text='')=>{const e=document.createElement(tag);if(className)e.className=className;if(text)e.textContent=text;return e};
const button=(text,run,className='')=>{const b=make('button',className,text);b.type='button';b.onclick=run;return b};
const picture=(name,className='')=>{const i=make('img',className);i.src='scene-art/maze/'+name+'.webp';i.alt='';i.draggable=false;return i};
const FOOT='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M10 4c4 0 5 7 3 11-1 3-6 3-7 0C3 11 6 4 10 4Zm-3 14h6c1 5-1 8-3 8s-4-3-3-8ZM22 8c4 0 7 7 4 11-1 3-6 3-7 0-2-4-1-11 3-11Zm-3 14h6c1 4-1 7-3 7s-4-3-3-7Z"/></svg>';
const LOCK='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M9 14v-4a7 7 0 0 1 14 0v4h2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2h2Zm4 0h6v-4a3 3 0 0 0-6 0v4Z"/></svg>';
const NAMES={key:'열쇠',gem:'보석',medal:'메달'};
const DENY={broken:'다리가 무너졌어요. 다른 길로 가요',key:'잠긴 문이에요. 먼저 열쇠를 찾아요',gem:'보라 문이에요. 먼저 보석을 찾아요',lava:'용암이 뜨거워요. 다른 길로 가거나 기다려요'};

export function makeTreasureMaze(root,{sound,placeSound}){
  const save=slot('maze');
  const toolbar=make('div','activity-toolbar'),label=make('label','','난이도'),select=make('select');
  mazeStages.forEach(({name},i)=>select.add(new Option(name,i)));label.append(select);
  const undoButton=button('되돌리기',undo,'tm-undo'),hintButton=button('루미 힌트',hint,'tm-hint'),waitButton=button('식을 때까지 기다리기 · 1걸음',cool,'tm-wait');
  const wide=button('지도 전체 보기',()=>{overview=!overview;wide.textContent=overview?'루미 가까이 보기':'지도 전체 보기';fit()},'tm-wide');
  toolbar.append(label,waitButton,hintButton,undoButton,wide,button('처음부터',()=>start()));
  const status=make('div','activity-status maze-status tm-status'),message=make('p','tm-message'),tallies=make('div','tm-tallies');
  message.setAttribute('role','status');status.append(message,tallies);
  const field=make('div','tm-field'),view=make('div','tm-view'),world=make('div','tm-world');
  const art=picture('forest','tm-art'),paint=make('canvas','tm-paint'),props=make('div','tm-props'),fog=make('canvas','tm-fog'),things=make('div','tm-things'),pins=make('div','tm-pins');
  const shade=make('div','tm-shade'),lumi=make('div','lumi-actor tm-lumi'),pet=make('img','tm-pet');
  lumi.setAttribute('role','img');lumi.setAttribute('aria-label','루미');pet.alt='';pet.hidden=true;
  world.append(art,paint,props,fog,things,pins,shade,pet,lumi);view.append(world);field.append(view);
  const tip=make('div','maze-tip tm-tip');
  root.append(toolbar,status,field,tip);

  let stage,layout,state,history=[],done=false,won=false,busy=false,overview=false,fails=0,scale=1,zoomed=false,frame=0,disposed=false;
  let spot={x:0,y:0},yaw=0,last=0,rest=0,cheer=0,trip=null,seen=new Set(),chest,petAt=null,opening=0;
  const itemEls=new Map();
  const X=x=>stage.flip?1000-x:x;
  const place=id=>{const [x,y]=layout.nodes[id];return {x:X(x),y}};
  const middle=i=>{const e=layout.edges[i],[x,y]=e.mid??e.path[e.path.length>>1];return {x:X(x),y}};
  const at=(el,p)=>{el.style.left=p.x/10+'%';el.style.top=p.y/7.5+'%';return el};
  const say=text=>{message.textContent=text};
  const flash=el=>{el.classList.remove('nudge');void el.offsetWidth;el.classList.add('nudge')};

  // ---------- 화면 맞추기 ----------
  function fit(){
    const w=field.clientWidth,h=field.clientHeight;if(!w||!h||!stage)return;
    const contain=Math.min(w/1000,h/750),cover=Math.max(w/1000,h/750);
    const phone=w<620;wide.hidden=!phone;
    zoomed=phone&&!overview;
    scale=zoomed?Math.max(contain,.82):cover/contain<1.1?cover:contain;
    world.style.width=1000*scale+'px';world.style.height=750*scale+'px';
    view.classList.toggle('zoomed',zoomed);
    field.style.setProperty('--tm',scale);
    const ratio=Math.min(2,devicePixelRatio||1);
    paint.width=1000*scale*ratio;paint.height=750*scale*ratio;
    drawPaint();drawFog();follow(false);putLumi();
  }
  function follow(soft=true){
    const w=view.clientWidth,h=view.clientHeight,W=1000*scale,H=750*scale;
    const left=zoomed?spot.x*scale-w/2:(W-w)/2,top=zoomed?spot.y*scale-h/2:(H-h)/2;
    view.scrollTo({left:Math.max(0,left),top:Math.max(0,top),behavior:soft&&smooth()?'smooth':'auto'});
  }

  // ---------- 그리기 ----------
  function trace(ctx,i){
    ctx.beginPath();layout.edges[i].path.forEach(([x,y],k)=>k?ctx.lineTo(X(x),y):ctx.moveTo(X(x),y));
  }
  function drawPaint(){
    const ctx=paint.getContext('2d'),z=paint.width/1000;if(!z)return;
    ctx.setTransform(z,0,0,z,0,0);ctx.clearRect(0,0,1000,750);ctx.lineCap='round';ctx.lineJoin='round';
    const stroke=(i,width,color,blur=0,glow='')=>{trace(ctx,i);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.shadowBlur=blur*z;ctx.shadowColor=glow;ctx.stroke();ctx.shadowBlur=0};
    // 길을 따라 조금씩 어긋나게 무늬를 놓아서 손으로 빚은 것처럼 보이게 해요.
    const along=(i,gap,put)=>{
      const path=layout.edges[i].path;let seed=i*97+13,carry=gap*.6;const rand=()=>((seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff);
      for(let k=1;k<path.length;k++){
        const [x1,y1]=path[k-1],[x2,y2]=path[k],d=Math.hypot(x2-x1,y2-y1)||1;
        for(;carry<=d;carry+=gap){const t=carry/d,n=(rand()-.5)*2;put(X(x1+(x2-x1)*t-(y2-y1)/d*n*10),y1+(y2-y1)*t+(x2-x1)/d*n*10,rand,Math.atan2(y2-y1,X(x2)-X(x1)))}
        carry-=d;
      }
    };
    const blob=(x,y,r,rand,color)=>{ctx.beginPath();for(let a=0;a<7;a++){const q=r*(.72+rand()*.5),t=a/7*Math.PI*2;ctx.lineTo(x+Math.cos(t)*q*1.15,y+Math.sin(t)*q*.8)}ctx.closePath();ctx.fillStyle=color;ctx.fill()};
    for(const i of stage.ice??[]){
      stroke(i,29,'#7fc0e6d9',5,'#4f9fd2');stroke(i,22,'#bfe7fbf5');stroke(i,9,'#e4f6ffb8');
      along(i,19,(x,y,rand)=>{ctx.strokeStyle=rand()<.55?'#ffffff':'#79bde0b8';ctx.lineWidth=1.8+rand()*1.6;const w=4+rand()*6;ctx.beginPath();ctx.moveTo(x-w,y+w*.55);ctx.lineTo(x+w,y-w*.55);ctx.stroke()});
    }
    for(const i of stage.lava??[]){
      const hot=lavaHot(state);
      stroke(i,29,hot?'#e0531be6':'#7a3522c8',hot?9:3,hot?'#ff7a1c':'#3a1d12');stroke(i,22,hot?'#ff9326':'#c8511f');
      if(hot)stroke(i,8,'#ffd968cc');
      along(i,hot?46:10.5,(x,y,rand)=>{const r=hot?4.5+rand()*3:6.2+rand()*2.6;blob(x+.8,y+1.6,r,rand,'#2d1510a0');blob(x,y,r,rand,rand()<.5?'#5b3b35':'#6d4a41')});
    }
    for(const i of stage.fragile??[]){
      if(state.broken.includes(i))continue;
      const m=middle(i);ctx.strokeStyle='#4a2c1ccc';ctx.lineWidth=2.2;
      for(const [a,b] of [[-15,-7],[9,8],[-3,16]]){ctx.beginPath();ctx.moveTo(m.x+a-9,m.y+b-6);ctx.lineTo(m.x+a-2,m.y+b);ctx.lineTo(m.x+a+1,m.y+b-4);ctx.lineTo(m.x+a+10,m.y+b+5);ctx.stroke()}
    }
  }
  function drawFog(){
    fog.hidden=!stage.fog;if(!stage.fog)return;
    if(fog.width!==500){fog.width=500;fog.height=375}
    const ctx=fog.getContext('2d');ctx.setTransform(.5,0,0,.5,0,0);ctx.globalCompositeOperation='source-over';
    ctx.clearRect(0,0,1000,750);ctx.fillStyle='#e6cb95d6';ctx.fillRect(0,0,1000,750);
    for(let i=0;i<34;i++){
      const x=(i*293)%1000,y=(i*167)%750,r=70+i*37%90,g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,i%2?'#f4e1b5b8':'#cfae72a0');g.addColorStop(1,'#e3c68e00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    ctx.strokeStyle='#fff3d070';ctx.lineCap='round';
    for(let i=0;i<22;i++){const x=(i*241)%1000,y=(i*131+40)%750,w=60+i*23%70;ctx.lineWidth=3+i%4;ctx.beginPath();ctx.moveTo(x-w,y);ctx.bezierCurveTo(x-w*.4,y-22,x+w*.3,y+20,x+w,y-6);ctx.arc(x+w,y-16,10,1.5,-2.2,true);ctx.stroke()}
    ctx.globalCompositeOperation='destination-out';
    const hole=(p,r)=>{const g=ctx.createRadialGradient(p.x,p.y,r*.55,p.x,p.y,r);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r)};
    for(const id of seen)hole(place(id),190);
    hole(spot,190);
    for(const [id,el] of itemEls)el.classList.toggle('veiled',![...seen].some(s=>{const a=place(s),b=place(id);return Math.hypot(a.x-b.x,a.y-b.y)<130})&&Math.hypot(spot.x-place(id).x,spot.y-place(id).y)>130);
  }
  function buildProps(){
    const list=[];
    const prop=(i,name,cls='',badge='')=>{
      const el=at(make('div','tm-block '+cls),middle(i));el.append(picture(name));
      if(badge){const lock=make('span','tm-badge '+badge);lock.innerHTML=LOCK;el.append(lock)}list.push(el);
    };
    for(const i of stage.block??[])prop(i,'block-'+BLOCK[stage.region]);
    if(stage.gate!==undefined)prop(stage.gate,'block-gate','lock'+(has(stage,state,'key')?' open':''),'key');
    for(const i of stage.door??[])prop(i,'block-gate','magic'+(has(stage,state,'gem')?' open':''),'gem');
    for(const i of stage.fragile??[])if(state.broken.includes(i))prop(i,'block-rocks','fallen');else list.push(at(make('span','tm-note once','한 번만'),{x:middle(i).x,y:middle(i).y+34}));
    props.replaceChildren(...list);
  }
  function buildItems(){
    itemEls.clear();things.replaceChildren();
    for(const [id,kind] of Object.entries(stage.items)){
      const el=at(make('div','tm-item '+kind),place(id));el.append(picture(kind));el.hidden=state.got.includes(id);things.append(el);itemEls.set(id,el);
    }
    chest=at(make('div','tm-item tm-chest'),place(stage.goal));chest.append(picture('chest'),picture('chest-open','opened'));things.append(chest);
  }
  function drawStatus(){
    const cells=[[FOOT,stage.limit?'남은 걸음':'걸음',stage.limit?Math.max(0,stage.limit-state.spent):state.spent,stage.limit&&stage.limit-state.spent<4?'low':'','steps']];
    for(const kind of ['key','gem','medal']){
      const all=Object.keys(stage.items).filter(id=>stage.items[id]===kind);if(!all.length)continue;
      const got=all.filter(id=>state.got.includes(id)).length;cells.push([kind,NAMES[kind],all.length>1?got+' / '+all.length:got?'찾았어요':'찾아요',got===all.length?'ok':'',kind]);
    }
    tallies.replaceChildren(...cells.map(([icon,name,value,mood,id])=>{
      const cell=make('span','tm-tally '+mood);cell.dataset.kind=id;
      const mark=make('i');if(id==='steps')mark.innerHTML=icon;else mark.append(picture(icon));mark.setAttribute('aria-hidden','true');
      cell.append(mark,make('small','',name),make('b','',String(value)));return cell;
    }));
  }
  function drawPins(){
    const list=[];
    const idle=!done&&!busy;
    if(idle)for(const o of offers(stage,layout,state)){
      const p=place(o.to),goal=o.to===stage.goal,item=stage.items[o.to]&&!state.got.includes(o.to);
      const short=stage.limit&&state.spent+o.cost>stage.limit;
      const pin=at(button('',()=>choose(o),'tm-pin'+(o.why?' shut':'')+(goal||item?' over':'')+(short?' far':'')),p);
      pin.innerHTML=goal||item?'':o.why?LOCK:FOOT;pin.dataset.edge=o.i;pin.dataset.to=o.to;
      pin.setAttribute('aria-label',(goal?'보물 상자':item?NAMES[stage.items[o.to]]:p.y<250?(p.x<500?'왼쪽 위 빈터':'오른쪽 위 빈터'):p.y<500?(p.x<500?'왼쪽 가운데 빈터':'오른쪽 가운데 빈터'):p.x<500?'왼쪽 아래 빈터':'오른쪽 아래 빈터')+' · '+o.cost+'걸음'+(o.why&&o.why!=='chest'?' · '+DENY[o.why]:''));
      const e=layout.edges[o.i],path=e.a===state.at?e.path:[...e.path].reverse(),[cx,cy]=path[Math.max(1,Math.round((path.length-1)*(e.kind==='hall'?.5:.4)))];
      const chip=at(make('span','tm-cost',String(o.cost)),{x:X(cx),y:cy});
      list.push(chip,pin);
    }
    pins.replaceChildren(...list);
    undoButton.disabled=busy||won||!history.length;hintButton.disabled=busy||done;
    waitButton.hidden=done||!stage.lava||!lavaHot(state)||!offers(stage,layout,state).some(o=>o.why==='lava');waitButton.disabled=busy;
    chest.classList.toggle('ready',!left(stage,state).length&&!won);
  }
  function drawAll(){drawPaint();buildProps();buildItems();drawFog();drawStatus();drawPins();if(won)chest.classList.add('open')}

  // ---------- 루미 ----------
  function putLumi(name='Idle',phase=0){
    const x=spot.x*scale,y=spot.y*scale;
    lumi.style.transform=shade.style.transform='translate3d('+x+'px,'+y+'px,0)';
    sprite(lumi,name,phase,yaw);
  }
  function putPet(dt){
    const id=profileState().pet;
    if(!id){pet.hidden=true;return}
    const src='pet-'+id+'-wear.png';if(!pet.src.endsWith(src))pet.src=src;
    const size=lumi.offsetWidth/scale,goal={x:spot.x+size*(spot.x>880?-.36:.36),y:spot.y+size*.05};
    if(!petAt)petAt={...goal};
    const k=smooth()?1-Math.exp(-dt/(trip?330:170)):1,dx=(goal.x-petAt.x)*k;petAt.x+=dx;petAt.y+=(goal.y-petAt.y)*k;
    pet.hidden=lumi.classList.contains('inside');
    const hop=Math.abs(dx)>.35?Math.abs(Math.sin(performance.now()/110))*5:0;
    pet.style.transform='translate3d('+petAt.x*scale+'px,'+(petAt.y*scale-hop)+'px,0) translate(-50%,-92%) scaleX('+(dx>.15?-1:1)+')';
  }
  function tick(now){
    if(disposed)return;
    frame=requestAnimationFrame(tick);
    const dt=last?Math.min(80,now-last):16;last=now;
    if(trip){
      trip.start??=now;
      const step=trip.walk(now-trip.start);
      spot=step.position;yaw=turn(yaw,step.yaw,dt);
      putLumi(trip.slide?'Arrive':'Walk',trip.slide?.3:step.phase);
      if(stage.fog)drawFog();
      if(zoomed&&now-(trip.pan??0)>260){trip.pan=now;follow()}
      if(step.end){const next=trip.done;trip=null;rest=now;next()}
    }else{
      yaw=smooth()?turn(yaw,0,dt):0;const t=now-rest;
      if(smooth()&&cheer&&t<cheer)putLumi('Celebrate',Math.min(.99,t/cheer));
      else{cheer=0;putLumi('Idle',smooth()?t%4800/4800:0)}
    }
    putPet(dt);
  }
  // 길을 따라 걸어요. 상자 앞에서는 한 걸음 앞에 멈춰요.
  function walk(leg,done){
    const edge=layout.edges[leg.i],raw=(edge.a===leg.from?edge.path:[...edge.path].reverse()).map(([x,y])=>({x:X(x),y}));
    raw[0]={...spot};
    const far=[0];for(let i=1;i<raw.length;i++)far.push(far[i-1]+Math.hypot(raw[i].x-raw[i-1].x,raw[i].y-raw[i-1].y));
    const total=far.at(-1),reach=leg.to===stage.goal?Math.max(total*.4,total-74):total;
    const sample=u=>{const d=Math.min(1,Math.max(0,u))*reach;let i=1;while(i<raw.length-1&&far[i]<d)i++;const k=(d-far[i-1])/(far[i]-far[i-1]||1);return {x:raw[i-1].x+(raw[i].x-raw[i-1].x)*k,y:raw[i-1].y+(raw[i].y-raw[i-1].y)*k}};
    const hall=edge.kind==='hall',slide=stage.ice?.includes(leg.i);
    const finish=()=>{lumi.classList.remove('inside');shade.hidden=false;done()};
    if(!smooth()){spot=sample(1);putLumi();finish();return}
    if(hall){lumi.classList.add('inside');shade.hidden=true;playSfx('next')}
    const size=lumi.offsetWidth/2.72/scale,base=journey(sample,p=>[p.x,p.y],size*(slide||hall?2.6:1.12));
    trip={walk:base,slide,done:finish};
  }

  // ---------- 놀이 ----------
  function keep(){save.write(done?null:{v:109,level:select.value,state,history:history.slice(-24),seen:[...seen],fails})}
  function choose(o){
    if(busy||done)return;
    if(o.why){
      playSfx('nope');
      const missing=left(stage,state).map(id=>NAMES[stage.items[id]]);
      say(o.why==='chest'?'상자가 잠겨 있어요. '+[...new Set(missing)].join(', ')+'부터 찾아요':DENY[o.why]);
      if(o.why==='chest')for(const id of left(stage,state))flash(itemEls.get(id));
      if(o.why==='lava')flash(waitButton);
      return;
    }
    if(stage.limit&&state.spent+o.cost>stage.limit){playSfx('nope');say('남은 걸음이 모자라요. 되돌리기를 눌러 봐요');flash(undoButton);return}
    const result=move(stage,layout,state,o.i);if(!result)return;
    history.push(state);busy=true;drawPins();say('');
    let step=0;
    const next=()=>{
      if(disposed)return;
      const leg=result.legs[step++];
      if(!leg){land(result.state);return}
      walk(leg,()=>{arrive(leg);next()});
    };
    next();
  }
  function arrive(leg){
    seen.add(leg.to);
    const kind=stage.items[leg.to];
    if(kind&&!state.got.includes(leg.to))pickUp(leg.to,kind);
    if(stage.fragile?.includes(leg.i)){playSfx('nope');state={...state,broken:[...state.broken,leg.i]};buildProps();drawPaint()}
    if(leg.to!==stage.goal)placeSound();
  }
  function pickUp(id,kind){
    const el=itemEls.get(id);state={...state,got:[...state.got,id]};
    cheer=900;rest=performance.now();playSfx('pickup');
    const cell=tallies.querySelector('[data-kind='+kind+'] i');
    if(smooth()&&cell&&el.animate){
      const a=el.firstChild.getBoundingClientRect(),b=cell.getBoundingClientRect(),fly=picture(kind,'tm-fly');
      fly.style.cssText='left:'+a.left+'px;top:'+a.top+'px;width:'+a.width+'px';document.body.append(fly);
      fly.animate([{transform:'none'},{transform:'translateY(-34px) scale(1.25)',offset:.28},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.3)',opacity:.9}],{duration:820,easing:'cubic-bezier(.4,0,.5,1)'}).finished.catch(()=>{}).then(()=>{fly.remove();if(!disposed){drawStatus();tallies.querySelector('[data-kind='+kind+']')?.classList.add('pop')}});
    }
    el.hidden=true;
  }
  function land(next){
    const found=next.got.length>history.at(-1).got.length,wasKey=has(stage,history.at(-1),'key'),wasGem=has(stage,history.at(-1),'gem');
    const fell=next.broken.length>history.at(-1).broken.length;
    state=next;busy=false;
    if(state.at===stage.goal){openChest();return}
    buildProps();drawPaint();drawFog();drawStatus();
    const kind=found&&stage.items[next.got.at(-1)];
    say(!left(stage,state).length&&found?'다 모았어요! 상자로 가요':kind==='key'&&!wasKey&&stage.gate!==undefined?'열쇠를 찾았어요! 잠긴 문이 열렸어요':kind==='gem'&&!wasGem&&stage.door?'보석을 찾았어요! 보라 문이 열렸어요':kind?NAMES[kind]+(kind==='key'?'를':'을')+' 찾았어요!':fell?'다리가 무너졌어요!':stage.lava?(lavaHot(state)?'용암이 뜨거워졌어요':'용암이 식었어요'):'어디로 갈까요?');
    if(stage.limit){
      const room=stage.limit-state.spent,can=offers(stage,layout,state).some(o=>!o.why&&o.cost<=room)||(stage.lava&&lavaHot(state)&&room>1);
      if(!can){lose();return}
      const z=solve(stage,layout,state);
      if(!z||z.cost>room){say('이대로는 걸음이 모자라요. 되돌리기를 눌러 볼까요?');flash(undoButton)}
    }else if(!solve(stage,layout,state)){say('길이 막혔어요. 되돌리기를 눌러 볼까요?');flash(undoButton)}
    keep();drawPins();if(zoomed)follow();
  }
  function undo(){
    if(busy||won||!history.length)return;
    playSfx('tick');state=history.pop();done=false;spot=place(state.at);petAt=null;drawAll();putLumi();follow();say('한 번 되돌렸어요');keep();
  }
  function cool(){
    if(busy||done)return;
    if(stage.limit&&state.spent+1>stage.limit){playSfx('nope');say('남은 걸음이 없어서 기다릴 수 없어요');return}
    history.push(state);playSfx('next');land(wait(state));
  }
  function hint(){
    if(busy||done)return;
    const z=solve(stage,layout,state);
    if(!z||stage.limit&&state.spent+z.cost>stage.limit){say('되돌리기를 눌러서 다른 길로 가 볼까?');flash(undoButton);return}
    playSfx('next');
    if(z.first===-1){say('용암이 식을 때까지 한 번 기다려 볼까?');flash(waitButton);return}
    const pin=pins.querySelector('.tm-pin[data-edge="'+z.first+'"]');pin?.classList.add('hinted');
    say('반짝이는 곳으로 가 볼까?');
  }
  function openChest(){
    done=won=true;opening=1;drawStatus();drawPins();chest.classList.add('open');cheer=1700;rest=performance.now();playSfx('gem');burstAt(chest,'match');say('보물을 찾았어요!');save.write(null);
    setTimeout(()=>{opening=0;if(!disposed&&won)finish(true)},smooth()?1650:350);
  }
  function lose(){done=true;fails++;keep();drawPins();finish(false)}
  function finish(win){
    const level=select.selectedIndex+1;
    showVictory({
      title:win?'보물을 찾았어요!':'걸음을 다 썼어요',
      detail:win?state.spent+'걸음 만에 도착했어요. '+(state.spent<=stage.star3?'가장 좋은 길이에요!':'별 3개는 '+stage.star3+'걸음이에요.'):'판 살펴보기를 누르고 되돌리기를 하면 이어서 할 수 있어요.',
      kind:win?'win':'loss',sound:sound(),restartMatch:()=>start(),changeDifficulty:()=>openResultSelect(select),difficultyText:'단계 바꾸기',reviewText:'지도 살펴보기',
      reward:{puzzle:true,level,id:'maze',stars:win?mazeStars(stage,state.spent):0},
    });
  }
  function start(saved){
    trip=null;busy=false;done=won=false;opening=0;overview=false;wide.textContent='지도 전체 보기';
    lumi.classList.remove('inside');shade.hidden=false;
    const changed=stage!==mazeStages[Number(select.value)];
    stage=mazeStages[Number(select.value)];layout=stage.plan;itemEls.clear();if(changed)fails=0;
    state=begin(stage);history=[];seen=new Set([stage.start]);petAt=null;yaw=0;cheer=0;rest=performance.now();
    if(saved){({state,history}=saved);seen=new Set(saved.seen);fails=saved.fails??0}
    spot=place(state.at);
    field.dataset.region=stage.region;field.style.setProperty('--map','url(scene-art/maze/'+stage.map+'.webp)');
    art.src='scene-art/maze/'+stage.map+'.webp';art.classList.toggle('flip',Boolean(stage.flip));
    const list=make('span','maze-goals');stage.rules.forEach(r=>list.append(make('span','',r)));
    tip.replaceChildren(list,make('p','tm-stars','별 3개는 '+stage.star3+'걸음, 별 2개는 '+stage.star2+'걸음 안에'));
    fit();drawAll();
    say(saved?'이어서 해 봐요':stage.first?stage.place+'에 왔어요!':'어디로 갈까요?');
    if(fails>=2){say('어려우면 루미 힌트를 눌러 봐요');flash(hintButton)}
    keep();
  }
  select.onchange=()=>start();
  const observer=new ResizeObserver(fit);observer.observe(field);
  // 109부터 길이 새로 바뀌어서, 예전에 하다 만 판은 이어 하지 않아요. 별과 열린 단계는 그대로예요.
  const old=save.read(),backup=old?.v===109?old:null;
  if(backup)select.value=backup.level;else select.selectedIndex=Number(old?.level??slot('maze-level').read()??0);
  showStageLocks(select,availableStages(profileState().stars,'maze',select.options.length),Math.max(0,select.selectedIndex));
  start(backup&&backup.level===select.value?backup:undefined);
  frame=requestAnimationFrame(tick);
  return ()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();document.querySelectorAll('.tm-fly').forEach(e=>e.remove())};
}

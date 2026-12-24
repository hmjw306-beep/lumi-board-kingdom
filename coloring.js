import {slot} from './journey.js';
import {grant} from './kingdom.js';
import {burstAt} from './fx.js';

// 무지개 화실: 색을 고르고 칸을 톡 누르면 칠해져요.
// 그림마다 선 그림(.webp)과 칸 번호 지도(-map.png, 밝기를 나눈 값 = 칸 번호)가 한 쌍이에요.
const ART='scene-art/coloring/',SIZE=1024,THUMB=400;
// 이름, 주제, 어려움(0~3), 칸 수. 마지막 숫자는 지도 밝기를 나누는 값이에요(없으면 3).
export const PICTURES=[
 ['bunny','리본 토끼','animal',0,16],
 ['chick','아기 병아리','animal',0,13],
 ['puppy','뼈다귀 강아지','animal',0,15,2],
 ['penguin','목도리 펭귄','animal',0,18,2],
 ['elephant','아기 코끼리','animal',0,17,2],
 ['cat','털실 고양이','animal',0,20,2],
 ['panda','대나무 판다','animal',1,27,2],
 ['unicorn','유니콘','animal',1,31],
 ['ptero','하늘을 나는 익룡','dino',0,13,2],
 ['plesio','헤엄치는 공룡','dino',0,15,2],
 ['trex','꼬마 티라노','dino',0,22,2],
 ['egg','알에서 나온 공룡','dino',1,27,2],
 ['stego','등판 공룡','dino',1,27,2],
 ['longneck','목 긴 공룡','dino',1,31,2],
 ['tricera','세뿔 공룡','dino',1,35,2],
 ['dragon','아기 용','dino',1,37,2],
 ['dolphin','뛰어오른 돌고래','sea',0,9,2],
 ['seahorse','꼬불꼬불 해마','sea',0,14,2],
 ['puffer','동글 복어','sea',0,16,2],
 ['crab','집게발 꽃게','sea',1,31,2],
 ['mermaid','인어 공주','sea',1,35,2],
 ['whale','물 뿜는 고래','sea',1,40,2],
 ['turtle','바다거북','sea',2,52,2],
 ['octopus','모자 쓴 문어','sea',2,62,2],
 ['icecream','삼단 아이스크림','food',0,11,2],
 ['pancake','딸기 팬케이크','food',0,11,2],
 ['cupcake','별 컵케이크','food',0,12],
 ['donut','방긋 도넛','food',0,14,2],
 ['watermelon','방긋 수박','food',0,14,2],
 ['macaron','마카롱 탑','food',0,15,2],
 ['fishbread','방긋 붕어빵','food',0,16,2],
 ['bingsu','과일 빙수','food',1,25,2],
 ['rocket','별나라 로켓','ride',0,17,2],
 ['plane','프로펠러 비행기','ride',0,18,2],
 ['balloon','열기구','ride',0,20,2],
 ['boat','돛단배','ride',0,22,2],
 ['bus','학교 버스','ride',0,22,2],
 ['submarine','노란 잠수함','ride',1,26,2],
 ['firetruck','소방차','ride',1,31,2],
 ['train','칙칙폭폭 기차','ride',2,53,2],
 ['castle','하트 성','kingdom',1,18],
 ['mushroom','점박이 버섯','kingdom',0,22],
 ['fountain','별 분수','kingdom',1,29],
 ['lumi','루미','kingdom',1,52],
 ['cake','생일 케이크','kingdom',2,49,2],
 ['cookie','과자 집','kingdom',2,54,2],
 ['treasure','왕관과 보물 상자','kingdom',2,84,2],
 ['carousel','회전목마','kingdom',2,86,2],
 ['winter','겨울 눈사람','season',2,40],
 ['duckpool','오리 물놀이','season',2,43,2],
 ['squirrel','도토리 다람쥐','season',2,44,2],
 ['autumn','가을 여우','season',2,47],
 ['summer','여름 바닷가','season',2,49],
 ['picnic','벚꽃 소풍','season',2,63,2],
 ['spring','봄 오두막','season',2,71],
 ['sled','선물 썰매','season',2,71,2],
 ['hspace','우주 마을','hard',3,71,2],
 ['hpeacock','활짝 공작새','hard',3,76,2],
 ['hmandala','꽃 만다라','hard',3,77,2],
 ['hcastle','무지개 성과 용','hard',3,84,2],
 ['hbutterfly','무늬 나비','hard',3,85,2],
 ['hocean','바닷속 왕국','hard',3,85,2],
 ['hhanok','한옥 마을 달밤','hard',3,112,2],
 ['hpark','놀이공원','hard',3,115,2]
].map(([id,name,theme,level,areas,step=3])=>({id,name,theme,level,areas,step}));
// 주제마다 8장씩이에요. 그림을 더할 때도 개수를 맞춰 주세요.
const THEMES=[['animal','동물 친구'],['dino','공룡과 용'],['sea','바다'],['food','간식'],['ride','탈것'],['kingdom','왕국과 잔치'],['season','사계절'],['hard','도전 그림']];
const LEVELS=['쉬움','보통','꼼꼼','도전'],GEMS=[3,4,5,7];
// 이만큼 칠하면 완성할 수 있어요. 하얗게 남겨 두고 싶은 칸도 있으니까요.
const ENOUGH=.6;
const COLORS=[['빨강','#f0605d'],['분홍','#ff9fbd'],['주황','#ff9d4d'],['살구','#ffd2ad'],['노랑','#ffd84d'],['연노랑','#fff1a3'],
 ['연두','#a9d95f'],['초록','#4fae6a'],['민트','#8fdcc4'],['하늘','#8ecdf5'],['파랑','#4f86dd'],['남색','#4a5590'],
 ['보라','#9a72d6'],['연보라','#cdb2f0'],['갈색','#a86f48'],['회색','#a9afbb']];
const hexToRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const node=(tag,cls,parent,text)=>{
 const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;
 if(tag==='button')n.type='button';parent?.append(n);return n;
};
const store=()=>slot('coloring');
const readAll=()=>store().read()??{};
function load(src){
 return new Promise((resolve,reject)=>{
   const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error(src));im.src=src;
 });
}
function pixels(im){
 const c=document.createElement('canvas');c.width=c.height=SIZE;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,SIZE,SIZE);
 return x.getImageData(0,0,SIZE,SIZE).data;
}
const cache=new Map();
async function picture({id,step}){
 if(!cache.has(id)){
   const job=Promise.all([load(ART+id+'.webp'),load(ART+id+'-map.png')]).then(([a,b])=>{
     const line=pixels(a),raw=pixels(b),ink=new Uint8Array(SIZE*SIZE),area=new Uint8Array(SIZE*SIZE);
     for(let i=0;i<ink.length;i++){ink[i]=line[i*4];area[i]=Math.round(raw[i*4]/step)}
     return {ink,area};
   });
   job.catch(()=>cache.delete(id));cache.set(id,job);
   while(cache.size>3)cache.delete(cache.keys().next().value);
 }
 return cache.get(id);
}
function render(canvas,{ink,area},fill){
 const x=canvas.getContext('2d'),out=x.createImageData(SIZE,SIZE),d=out.data;
 const pal=[];for(let i=0;i<128;i++)pal.push(fill[i]==null?[255,255,255]:hexToRgb(COLORS[fill[i]][1]));
 // 선은 새까맣지 않은 짙은 보라색으로 그려서 점토 그림과 어울리게 해요.
 for(let i=0,j=0;i<ink.length;i++,j+=4){
   const k=ink[i]/255,c=pal[area[i]];
   d[j]=62+(c[0]-62)*k;d[j+1]=50+(c[1]-50)*k;d[j+2]=84+(c[2]-84)*k;d[j+3]=255;
 }
 x.putImageData(out,0,0);
}

export function makeColoring(body){
 body.classList.add('coloring');
 const top=node('div','stage-top puzzle-stage-top',body),heading=node('div','stage-heading',top),actions=node('div','stage-actions',top);
 heading.append(document.getElementById('activityBack'),document.getElementById('activityTitle'));
 const room=node('div','coloring-room',body);
 let alive=true,timer;
 let theme=slot('coloring-theme').read();if(!THEMES.some(([id])=>id===theme))theme=THEMES[0][0];
 function gallery(){
   clearTimeout(timer);actions.replaceChildren();room.replaceChildren();room.className='coloring-room gallery';
   const story=node('p','coloring-story',room);
   const all=readAll(),finished=PICTURES.filter(p=>all[p.id]?.done).length;
   story.textContent=finished?'되찾은 그림 '+finished+' / '+PICTURES.length+' · 다음에는 어떤 그림을 칠할까요?':'왕국 그림이 색을 잃어버렸어요. 루미와 함께 색을 찾아 주세요!';
   const tabs=node('div','coloring-tabs',room);tabs.setAttribute('role','group');tabs.setAttribute('aria-label','그림 주제');
   for(const [id,label] of THEMES){
     const mine=PICTURES.filter(p=>p.theme===id),b=node('button',id==='hard'?'hard':'',tabs,label);
     node('small','',b,mine.filter(p=>all[p.id]?.done).length+'/'+mine.length);
     b.setAttribute('aria-pressed',String(id===theme));
     b.onclick=()=>{theme=id;slot('coloring-theme').write(id);gallery();room.querySelector('.coloring-tabs [aria-pressed=true]')?.focus({preventScroll:true})};
   }
   const row=node('div','coloring-row',room);row.dataset.count=PICTURES.filter(p=>p.theme===theme).length;
   for(const p of PICTURES.filter(p=>p.theme===theme)){
     const saved=all[p.id],used=saved?.fill.filter(v=>v!=null).length??0;
     const b=node('button','coloring-card'+(saved?.done?' done':''),row);
     const c=node('canvas','',b);c.width=c.height=THUMB;c.setAttribute('aria-hidden','true');
     node('strong','',b,p.name);
     node('small','',b,saved?.done?'완성했어요!':used?'칠하는 중':LEVELS[p.level]+' · 💎 '+GEMS[p.level]);
     b.setAttribute('aria-label',p.name+(saved?.done?' · 완성한 그림':used?' · 칠하는 중':' · '+LEVELS[p.level]+' · 완성하면 보석 '+GEMS[p.level]+'개'));
     b.onclick=()=>paint(p);
     const small=image=>{const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(image,0,0,THUMB,THUMB)};
     // 칠한 그림은 색까지, 아직인 그림은 선만 보여 줘요.
     if(used)picture(p).then(art=>{
       if(!alive||!c.isConnected)return;
       const big=document.createElement('canvas');big.width=big.height=SIZE;render(big,art,saved.fill);small(big);
     }).catch(()=>{});
     else load(ART+p.id+'.webp').then(small).catch(()=>{});
   }
 }
 async function paint(p){
   clearTimeout(timer);room.replaceChildren();actions.replaceChildren();room.className='coloring-room painting';
   const saved=readAll()[p.id]??{};
   const fill=Array.from({length:p.areas},(_,i)=>saved.fill?.[i]??null);
   let done=!!saved.done,color=0,art,past=[];
   const paper=node('div','coloring-paper',room),canvas=node('canvas','',paper);
   canvas.width=canvas.height=SIZE;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',p.name+' 색칠 그림');
   const wait=node('p','coloring-wait',paper,'그림을 펼치고 있어요…');
   const side=node('div','coloring-side',room);
   const palette=node('div','coloring-palette',side);palette.setAttribute('role','group');palette.setAttribute('aria-label','색 고르기');
   const choose=i=>{color=i;[...palette.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===(i??COLORS.length))))};
   COLORS.forEach(([name,hex],i)=>{
     const b=node('button','swatch',palette);b.style.setProperty('--c',hex);b.setAttribute('aria-label',name);b.title=name;b.onclick=()=>choose(i);
   });
   const eraser=node('button','swatch eraser',palette,'지우개');eraser.onclick=()=>choose(null);
   const tools=node('div','coloring-tools',side);
   const undo=node('button','',tools,'되돌리기'),clear=node('button','',tools,'모두 지우기'),finish=node('button','coloring-finish',tools,'다 칠했어요!');
   const other=node('button','',actions,'다른 그림');other.onclick=gallery;
   choose(0);
   const count=()=>fill.filter(v=>v!=null).length,need=Math.ceil(p.areas*ENOUGH);
   function save(){
     const all=readAll();
     if(count()||done)all[p.id]={fill:[...fill],done};else delete all[p.id];
     store().write(all);
   }
   function update(){
     if(art)render(canvas,art,fill);
     undo.disabled=!past.length;clear.disabled=!count();
     const left=need-count();
     finish.disabled=left>0;
     finish.textContent=left>0?left+'칸만 더 칠하면 완성':done?'액자에 다시 넣기':'다 칠했어요!';
   }
   function apply(changes){
     past.push(changes.map(([i])=>[i,fill[i]]));if(past.length>60)past.shift();
     for(const [i,v] of changes)fill[i]=v;
     save();update();
   }
   undo.onclick=()=>{const step=past.pop();if(!step)return;for(const [i,v] of step)fill[i]=v;save();update()};
   clear.onclick=()=>{
     // 실수로 지워지지 않게 한 번 더 물어보고, 지운 뒤에도 '되돌리기'로 살릴 수 있어요.
     if(clear.dataset.sure){delete clear.dataset.sure;clear.textContent='모두 지우기';clearTimeout(timer);apply(fill.map((v,i)=>[i,null]));return}
     clear.dataset.sure='1';clear.textContent='정말 지울까요?';
     clearTimeout(timer);timer=setTimeout(()=>{delete clear.dataset.sure;clear.textContent='모두 지우기'},3000);
   };
   finish.onclick=()=>{
     const first=!done;done=true;save();update();
     burstAt(paper,'combo','완성!');
     if(first)grant(GEMS[p.level],p.name+' 그림 완성');
     paper.classList.add('framed');
     setTimeout(()=>{if(alive&&paper.isConnected)gallery()},1900);
   };
   canvas.addEventListener('pointerdown',e=>{
     if(!art||e.button>0||!e.isPrimary)return;
     const r=canvas.getBoundingClientRect(),z=SIZE/r.width;
     const x=Math.floor((e.clientX-r.left)*z),y=Math.floor((e.clientY-r.top)*z);
     const i=pick(art,x,y,13*z);
     if(i==null||fill[i]===color)return;
     apply([[i,color]]);
   });
   try{art=await picture(p)}catch{wait.textContent='그림을 가져오지 못했어요. 다시 골라 주세요.';return}
   if(!alive||!canvas.isConnected)return;
   wait.remove();art.sizes??=sizes(art.area);update();
 }
 gallery();
 return ()=>{alive=false;clearTimeout(timer);cache.clear();body.classList.remove('coloring')};
}
function sizes(area){const n=new Uint32Array(128);for(const v of area)n[v]++;return n}
// 아주 작은 칸은 근처를 눌러도 칠해져요. 큰 칸을 정확히 누른 경우가 먼저예요.
function pick({area,ink,sizes:n},x,y,reach){
 if(x<0||y<0||x>=SIZE||y>=SIZE)return null;
 const hit=area[y*SIZE+x];
 // 아주 넓은 칸(하늘·땅)을 눌렀을 때만 옆의 작은 칸을 찾아요. 그보다 작은 칸은 누른 그대로 칠해요.
 if(n[hit]<30000)return hit;
 let best=hit,score=reach;
 for(let a=0;a<16;a++)for(let r=3;r<score;r+=3){
   const u=Math.round(x+Math.cos(a*Math.PI/8)*r),v=Math.round(y+Math.sin(a*Math.PI/8)*r);
   if(u<0||v<0||u>=SIZE||v>=SIZE)break;
   const k=v*SIZE+u;
   if(n[area[k]]<2600&&ink[k]>150){best=area[k];score=r;break}
 }
 return best;
}

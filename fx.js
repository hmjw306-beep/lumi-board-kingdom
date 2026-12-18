// 손맛 효과: 잡기·체크 때 반짝이는 파편, 떠오르는 글자, 짧은 진동, 루미의 말풍선 반응.
// 화면 위에 DOM으로 겹쳐 그려서 3D 판과 2D 판, 퍼즐방 어디서나 같은 효과를 써요.

const byId=id=>document.getElementById(id);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||byId('motion')?.checked===false;
const pick=list=>list[Math.floor(Math.random()*list.length)];

let layer;
function ensureLayer(){
  if(layer?.isConnected)return layer;
  layer=document.createElement('div');
  layer.className='fx-layer';
  layer.setAttribute('aria-hidden','true');
  document.body.append(layer);
  return layer;
}

const STYLES={
  capture:{glyphs:['✦','★','◆','✧'],color:'#ffd66b',count:18,text:'잡았다!'},
  captured:{glyphs:['✦','·','◆'],color:'#9fd3ff',count:10,text:null},
  check:{glyphs:['!','✦'],color:'#ff7a6b',count:12,text:'체크!'},
  janggi:{glyphs:['!','✦'],color:'#ff7a6b',count:12,text:'장군!'},
  match:{glyphs:['✦','💎','★'],color:'#c8f8ff',count:14,text:null},
  combo:{glyphs:['✦','★'],color:'#ffd66b',count:16,text:null},
};

/** 화면 좌표(x, y)에 효과를 터뜨려요. */
export function burst(x,y,kind='capture',label){
  const style=STYLES[kind]??STYLES.capture;
  if(reduced()){if(label??style.text)pop(x,y,label??style.text,style.color,true);return}
  const root=ensureLayer();
  const ring=document.createElement('span');
  ring.className='fx-ring '+kind;
  ring.style.left=x+'px';ring.style.top=y+'px';ring.style.setProperty('--c',style.color);
  root.append(ring);
  setTimeout(()=>ring.remove(),700);
  for(let i=0;i<style.count;i++){
    const p=document.createElement('span');
    p.className='fx-spark';
    p.textContent=pick(style.glyphs);
    const angle=(i/style.count)*Math.PI*2+Math.random()*.4;
    const dist=50+Math.random()*60;
    p.style.left=x+'px';p.style.top=y+'px';
    p.style.setProperty('--dx',Math.cos(angle)*dist+'px');
    p.style.setProperty('--dy',Math.sin(angle)*dist-20+'px');
    p.style.setProperty('--r',(Math.random()*240-120)+'deg');
    p.style.setProperty('--c',style.color);
    p.style.setProperty('--d',(Math.random()*80)+'ms');
    p.style.fontSize=(12+Math.random()*12)+'px';
    root.append(p);
    setTimeout(()=>p.remove(),1000);
  }
  if(label??style.text)pop(x,y,label??style.text,style.color);
}
function pop(x,y,text,color,still=false){
  const root=ensureLayer();
  const t=document.createElement('span');
  t.className='fx-pop'+(still?' still':'');
  t.textContent=text;
  t.style.left=x+'px';t.style.top=y+'px';t.style.setProperty('--c',color);
  root.append(t);
  setTimeout(()=>t.remove(),1200);
}

/** 요소 한가운데에서 효과를 터뜨려요. */
export function burstAt(element,kind,label){
  if(!element)return;
  const r=element.getBoundingClientRect();
  burst(r.left+r.width/2,r.top+r.height/2,kind,label);
}

/** 짧은 진동. 진동을 지원하는 기기(주로 안드로이드)에서만 동작해요. */
export function buzz(pattern=20){
  // 아이가 화면을 한 번이라도 누른 뒤에만 진동해요(그 전에는 브라우저가 막아요).
  if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
  try{navigator.vibrate?.(pattern)}catch{}
}

// ---------- 루미 말풍선 ----------
const LINES={
  myCapture:['와, 잡았다!','멋진 공격이야!','좋아, 하나 잡았어!','바로 그거야!'],
  theirCapture:['앗, 잡혔어. 괜찮아!','다시 생각해 보자!','아직 기회는 많아!'],
  myCheck:['체크! 킹이 도망가야 해!','킹을 몰아붙이고 있어!'],
  theirCheck:['조심해! 킹이 공격받고 있어!','킹을 지켜야 해!'],
  myJanggi:['장군! 궁이 도망가야 해!'],
  theirJanggi:['조심해, 장군이야! 궁을 지켜!'],
  familyCapture:['잡았다!','오, 좋은 수야!'],
  familyCheck:['체크!','긴장되는 순간이야!'],
  match:['짝을 찾았어!','기억력 최고야!','반짝반짝!'],
  combo:['한 번에 많이 뒤집었어!','와, 대단한 한 수야!'],
};
let bubble, bubbleTimer, lastSaid=0;
function ensureBubble(){
  if(bubble?.isConnected)return bubble;
  bubble=document.createElement('div');
  bubble.className='lumi-bubble';
  bubble.setAttribute('role','status');
  bubble.innerHTML='<img src="lumi-guide.webp" alt=""><p></p>';
  document.body.append(bubble);
  return bubble;
}
/** 루미가 짧게 반응해요. 너무 자주 말하지 않도록 1.5초에 한 번만. */
export function react(kind,custom){
  const now=performance.now();
  if(now-lastSaid<1500)return;
  lastSaid=now;
  const b=ensureBubble();
  b.querySelector('p').textContent=custom??pick(LINES[kind]??LINES.myCapture);
  b.classList.remove('show');void b.offsetWidth;b.classList.add('show');
  clearTimeout(bubbleTimer);
  bubbleTimer=setTimeout(()=>b.classList.remove('show'),2300);
}

/** 판 위 사건 하나를 효과·반응·진동으로 묶어 보여 줘요.
 *  who: 'me'(아이) · 'them'(컴퓨터) · 'family'(두 사람이 번갈아) */
export function boardEvent(x,y,{captured=false,check=false,janggi=false,who='me'}={}){
  if(check){
    burst(x,y,janggi?'janggi':'check');
    buzz([25,40,25]);
    react(who==='family'?'familyCheck':janggi?(who==='me'?'myJanggi':'theirJanggi'):(who==='me'?'myCheck':'theirCheck'));
    return;
  }
  if(captured){
    burst(x,y,who==='them'?'captured':'capture',who==='them'?null:undefined);
    buzz(who==='them'?15:[20,30,20]);
    react(who==='family'?'familyCapture':who==='me'?'myCapture':'theirCapture');
  }
}

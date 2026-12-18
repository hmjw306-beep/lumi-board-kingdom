// 글을 아직 못 읽는 아이를 위한 루미 음성 안내.
// 왕국·모험 지도·오늘의 퍼즐·도전 카드가 열리면 루미가 짧게 설명하고, 🔊 버튼으로 다시 들을 수 있어요.
import {speakLumi} from './lumi.js';

const byId=id=>document.getElementById(id);
const heard=new Set(); // 이번 접속에서 이미 자동으로 들려준 화면
const soundOn=()=>byId('sound')?.checked!==false;

const GUIDES={
  kingdom:()=>{
    const ready=document.querySelector('#kingdomView [data-panel=build] .shop-card.ready');
    return '여기는 너의 왕국이야! 게임에서 모은 보석으로 건물을 지을 수 있어.'+
      (ready?' 반짝이는 카드는 지금 바로 지을 수 있어. 눌러 봐!':' 보석을 더 모아서 다시 와 줘!');
  },
  dress:()=>'루미 꾸미기야! 보석으로 머리 장식과 함께 다닐 친구를 살 수 있어.',
  stickers:()=>'스티커북이야. 물음표는 아직 못 모은 스티커야. 여러 게임을 하면 하나씩 생겨!',
  adventure:()=>'모험 지도야! 위쪽 그림을 눌러 게임을 고르고, 반짝이는 동그라미를 누르면 다음 도전이 시작돼.',
  node:()=>{
    const sheet=document.querySelector('dialog.node-sheet');
    const title=sheet.querySelector('#nodeTitle').textContent.replace(/^Lv\.(\d+)/,'레벨 $1,');
    const desc=sheet.querySelector('[data-desc]').textContent;
    const locked=sheet.querySelector('[data-go]').disabled;
    return title+'. '+desc+(locked?' 앞 단계를 먼저 깨면 열려.':' 준비되면 도전하기를 눌러!');
  },
  daily:()=>{
    const d=document.querySelector('dialog.daily-menu');
    return '오늘의 퍼즐이야! '+d.querySelector('#dailyTitle').textContent+' '+d.querySelector('[data-goal]').textContent;
  },
};
function guide(key,auto=true){
  if(auto&&(heard.has(key)||!soundOn()))return;
  heard.add(key);
  const text=GUIDES[key]?.();
  if(text)speakLumi(text);
}

// 🔊 다시 듣기 버튼을 제목 옆에 달아요.
// (제목 글자는 열 때마다 새로 써지므로, 버튼은 제목 안이 아니라 옆에 둬요.)
function addReplay(heading,key){
  if(!heading)return;
  const close=heading.closest('.menu-heading')?.querySelector('.menu-close');
  const b=document.createElement('button');
  b.type='button';b.className='voice-replay';b.textContent='🔊';
  b.setAttribute('aria-label','루미 설명 다시 듣기');
  b.onclick=event=>{event.stopPropagation();guide(typeof key==='function'?key():key,false)};
  if(close)close.before(b);else heading.after(b);
}

// 화면이 보이거나 대화창이 열리는 순간을 지켜봐요.
function watch(el,attr,isOpen,key){
  if(!el)return;
  let was=isOpen(el);
  new MutationObserver(()=>{
    const now=isOpen(el);
    if(now&&!was)setTimeout(()=>guide(typeof key==='function'?key():key),250);
    was=now;
  }).observe(el,{attributes:true,attributeFilter:[attr]});
}

function setup(){
  const kingdom=byId('kingdomView'), adventure=byId('adventureView');
  const sheet=document.querySelector('dialog.node-sheet'), daily=document.querySelector('dialog.daily-menu');
  const kingdomTab=()=>document.querySelector('#kingdomView [data-tab][aria-selected=true]')?.dataset.tab;
  const kingdomKey=()=>({dress:'dress',stickers:'stickers'})[kingdomTab()]??'kingdom';
  watch(kingdom,'hidden',el=>!el.hidden,kingdomKey);
  watch(adventure,'hidden',el=>!el.hidden,'adventure');
  // 도전 카드는 열 때마다 내용이 달라서 매번 읽어 줘요.
  if(sheet)new MutationObserver(()=>{if(sheet.open&&soundOn())setTimeout(()=>guide('node',false),200)}).observe(sheet,{attributes:true,attributeFilter:['open']});
  watch(daily,'open',el=>el.open,'daily');
  // 왕국 탭을 처음 바꿀 때도 설명해요.
  kingdom?.querySelectorAll('[data-tab]').forEach(t=>t.addEventListener('click',()=>guide(kingdomKey())));
  // 오늘의 퍼즐: 틀렸을 때·힌트 같은 짧은 안내도 소리로 들려줘요('정답!'은 따로 칭찬해요).
  const status=daily?.querySelector('[data-status]');
  if(status)new MutationObserver(()=>{
    const text=status.textContent.trim();
    if(daily.open&&soundOn()&&text&&text!=='정답!'&&heard.has('daily'))speakLumi(text);
  }).observe(status,{childList:true,characterData:true,subtree:true});

  addReplay(kingdom?.querySelector('.room-heading h2'),kingdomKey);
  addReplay(adventure?.querySelector('.room-heading h2'),'adventure');
  addReplay(sheet?.querySelector('.menu-heading h2'),'node');
  addReplay(daily?.querySelector('.menu-heading h2'),'daily');
}
// 다른 모듈이 화면을 다 만든 뒤에 연결해요.
if(document.readyState==='complete')setup();else addEventListener('load',setup);

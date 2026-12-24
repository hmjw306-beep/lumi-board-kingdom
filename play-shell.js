// v104: 패드와 컴퓨터에서는 게임판이 화면을 꽉 채우고, 안내와 이동은 '메뉴' 하나에 모아요.
const by=id=>document.getElementById(id);
const wide=matchMedia('(min-width:700px) and (min-height:560px)');
const gameView=by('gameView'),activityView=by('activityView'),content=by('activityContent');
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;if(tag==='button')n.type='button';return n};
const shown=()=>!gameView.hidden?gameView:!activityView.hidden?activityView:null;

const drawer=node('dialog','play-drawer');drawer.setAttribute('aria-label','게임 메뉴');document.body.append(drawer);
const close=()=>{if(drawer.open)drawer.close()};
drawer.onclick=e=>{if(e.target===drawer)close()};
document.addEventListener('screen:leave',close);
function open(){
 const view=shown();if(!view)return;
 const head=node('div','play-nav-head'),shut=node('button','play-close','닫기 ×');
 shut.onclick=close;head.append(node('h2','','메뉴'),shut);
 const nav=node('nav','play-nav');
 const item=(text,small,run,cls='')=>{
  const b=node('button',cls);b.append(node('strong','',text));if(small)b.append(node('small','',small));
  b.onclick=()=>{close();run()};nav.append(b);
 };
 item('계속하기','',()=>{},'main');
 item('왕국 광장으로','하던 판은 저장돼요',()=>by('brandHome').click());
 item('마을로','다른 게임 고르기',()=>(view===activityView?by('activityBack'):by('backLobby')).click());
 // 안내와 수업은 원래 있던 단추를 대신 눌러 줘요.
 if(view===gameView){
  item('규칙 수업','',()=>by('learn').click());
  if(!by('trialStart').hidden)item('루미와 판 위 연습','',()=>by('trialStart').click());
 }else for(const b of content.querySelectorAll('.activity-intro button'))item(b.textContent,'',()=>b.click());
 item('설정','소리 · 안내 · 그림 품질',()=>by('settings').click());
 drawer.replaceChildren(head,nav);
 const rules=content.querySelector('.sp-rules');
 if(view===activityView&&rules){const copy=rules.cloneNode(true);copy.open=false;drawer.append(copy)}
 drawer.showModal();nav.querySelector('.main').focus({preventScroll:true});
}

function addButtons(){
 for(const actions of document.querySelectorAll('#gameView .stage-top .stage-actions,#activityView .stage-top .stage-actions')){
   if(actions.querySelector('.play-menu'))continue;
   const b=node('button','play-menu','메뉴');b.setAttribute('aria-haspopup','dialog');b.onclick=open;actions.append(b);
 }
}
// 짝맞추기: 남은 자리에 카드가 가장 크게 들어가는 줄 수를 골라요.
function fitCards(){
 const board=content.querySelector('.memory-board');
 if(!board||!document.body.classList.contains('play'))return;
 const n=board.children.length,W=board.clientWidth,H=board.clientHeight,gap=10;
 if(!n||!W||!H)return;
 let best=[0,4];
 for(let c=2;c<=12;c++){
   const r=Math.ceil(n/c),size=Math.min((W-gap*(c-1))/c,(H-gap*(r-1))/r,230)*(n%c?.94:1);
   if(size>best[0])best=[size,c];
 }
 const [,c]=best,r=Math.ceil(n/c),size=Math.floor(Math.min((W-gap*(c-1))/c,(H-gap*(r-1))/r,230));
 board.style.setProperty('--memory-columns',c);board.style.setProperty('--card',size+'px');
}
const cards=new ResizeObserver(fitCards);
let lock=null;
async function keepAwake(on){
 // 오래 생각해도 화면이 꺼지지 않게 해요. 지원하지 않는 기기에서는 조용히 넘어가요.
 try{
   if(on&&!lock&&document.visibilityState==='visible'){lock=await navigator.wakeLock?.request('screen')??null;lock?.addEventListener('release',()=>{lock=null})}
   else if(!on&&lock){await lock.release();lock=null}
 }catch{lock=null}
}
function update(){
 const view=shown(),play=!!view&&wide.matches;
 if(!view)close();
 document.body.classList.toggle('play',play);
 document.body.classList.toggle('in-game',!!view);
 if(view)addButtons();
 keepAwake(!!view);
 cards.disconnect();
 const board=content.querySelector('.memory-board');
 if(board){if(play){cards.observe(board);fitCards()}else board.style.removeProperty('--card')}
}
for(const v of [gameView,activityView])new MutationObserver(update).observe(v,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(list=>{
 if(list.some(m=>m.target===content))update();
 else if(list.some(m=>m.target.classList?.contains('stage-actions')))addButtons();
 else if(list.some(m=>m.target.classList?.contains('memory-board')))fitCards();
}).observe(content,{childList:true,subtree:true});
wide.addEventListener('change',()=>{close();update()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')keepAwake(!!shown())});
update();

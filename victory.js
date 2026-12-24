import {slot} from './journey.js';
import {playVictorySound, preparePlacementSound, playSfx} from './sound.js';
import {burstAt} from './fx.js';
import {sprite} from './lumi-art.js';
import {smooth} from './lumi-motion.js';
import {rewardResult} from './kingdom.js';

const panel=document.createElement('dialog');
panel.className='victory';
panel.setAttribute('aria-labelledby','resultTitle');
panel.setAttribute('aria-describedby','resultDetail');
panel.innerHTML=`<div class="victory-stars" aria-hidden="true"></div>
  <div class="victory-card">
    <div class="victory-stage" aria-hidden="true"><i class="victory-rays"></i><div class="victory-lumi"></div><div class="victory-crown"></div></div>
    <h2 id="resultTitle"></h2>
    <p id="resultDetail"></p>
    <p class="rematch-question">한 판 더 할까요?</p>
    <div class="result-actions foundation-result">
      <button type="button" data-review autofocus>판 살펴보기</button>
      <button type="button" data-home>홈으로</button>
      <button type="button" data-difficulty hidden>난이도 바꾸기</button>
      <button type="button" data-next hidden>다음 단계 ›</button>
      <button type="button" data-rematch>다시 시작 ›</button>
    </div>
  </div>`;
document.body.append(panel);
const trophy=panel.querySelector('.victory-crown');
const review=panel.querySelector('[data-review]');
const restart=panel.querySelector('[data-rematch]');
const difficulty=panel.querySelector('[data-difficulty]');
let rematch,changeLevel;

review.onclick=hideVictory;
panel.querySelector('[data-home]').onclick=()=>{
  hideVictory();
  document.getElementById('brandHome').click();
};

export function openResultSelect(select){
  if(select.closest('[hidden]')){select.dispatchEvent(new Event('activity:choose-stage'));return;}
  select.focus();
  try{select.showPicker?.()}catch{
    // Safari and browsers without showPicker can use the focused select.
  }
}

difficulty.onclick=()=>{
  const action=changeLevel;
  hideVictory();
  action?.();
};
restart.onclick=()=>{
  const action=rematch;
  hideVictory();
  action?.();
};

// 받은 보석 숫자가 0부터 톡톡 올라가고, 다 오르면 종소리와 반짝임이 나요.
function countUp(box){
  const b=box.querySelector('.reward-amount b');
  const total=Number(b?.textContent)||0;
  if(!total)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(still){setTimeout(()=>playSfx('gem'),500);return}
  const steps=Math.min(total,12),start=performance.now()+450,length=650;
  b.textContent='0';
  let shown=0;
  const step=now=>{
    if(!panel.open)return;
    const k=Math.max(0,Math.min(1,(now-start)/length));
    const n=Math.round(total*k);
    if(n!==shown&&Math.floor(n/total*steps)!==Math.floor(shown/total*steps))playSfx('tick');
    shown=n;b.textContent=String(n);
    if(k<1)requestAnimationFrame(step);
    else{playSfx('gem');burstAt(box.querySelector('.reward-amount'),'match');box.querySelector('.reward-amount').classList.add('pop')}
  };
  requestAnimationFrame(step);
}
// 이기면 루미가 폴짝폴짝 뛰고, 지거나 비기면 옆에서 조용히 응원해요.
const lumi=panel.querySelector('.victory-lumi');
let lumiFrame;
function playLumi(kind){
  cancelAnimationFrame(lumiFrame);
  const begin=performance.now();
  const step=now=>{
    if(!panel.open)return;
    const t=Math.max(0,now-begin);
    if(kind==='win'&&smooth()){
      const beat=t%1500;
      if(t<6000&&beat<1000)sprite(lumi,'Celebrate',beat/1000,0);
      else sprite(lumi,'Arrive',.99,0);
    }else sprite(lumi,kind==='win'?'Celebrate':'Idle',kind==='win'?.3:t%4800/4800,0);
    if(smooth())lumiFrame=requestAnimationFrame(step);
  };
  step(begin);
}
export function hideVictory(){
  if(panel.open)panel.close();
}

export function showVictory({title,detail,kind='win',sound=false,restartMatch,changeDifficulty,difficultyText='난이도 바꾸기',icon,againText='다시 시작',question='한 판 더 할까요?',reviewText='판 살펴보기',reward,nextStep}){
  const next=panel.querySelector('[data-next]');
  next.hidden=true;next.onclick=null;panel.classList.remove('has-next');
  if(kind==='win'&&reward?.puzzle&&['maze','memory'].includes(reward.id)){
    const select=document.querySelector('#activityContent .activity-toolbar select');
    if(select){
      const key=slot(reward.id+'-level');
      key.write(Math.min(select.selectedIndex+1,select.options.length-1));
      if(select.selectedIndex+1<select.options.length){
        const unlocked=select.options[select.selectedIndex+1];
        unlocked.disabled=false;
        unlocked.textContent=unlocked.textContent.replace(/ · 잠김$/,'');
      }
      // 마지막 단계가 아니면 '다음 단계' 버튼을 보여 줘요.
      if(select.selectedIndex+1<select.options.length){next.hidden=false;panel.classList.add('has-next')}
      next.onclick=()=>{
        playSfx('next');hideVictory();
        select.selectedIndex++;
        select.dispatchEvent(new Event('change'));
        select.scrollIntoView({block:'start'});
      };
    }
  }
  rematch=restartMatch;
  panel.querySelector('.reward-gain')?.remove();
  // reward가 있는 결과(끝까지 둔 대국·퍼즐)만 보석을 줘요.
  if(reward){
    const box=rewardResult({kind,...reward});
    panel.querySelector('.rematch-question').before(box);
    countUp(box);
  }
  // 대국에서 이기면 '다음 레벨 도전' 버튼(보상으로 다음 단계가 열린 뒤에 확인해요).
  if(kind==='win'&&nextStep&&nextStep.available()){
    next.textContent=nextStep.text+' ›';
    next.hidden=false;panel.classList.add('has-next');
    next.onclick=()=>{playSfx('next');hideVictory();nextStep.go()};
  }else if(next.hidden)next.textContent='다음 단계 ›';
  changeLevel=changeDifficulty;
  difficulty.hidden=!changeLevel;
  difficulty.textContent=difficultyText;
  panel.dataset.result=kind;
  const game=reward?.id??(document.getElementById('gameView').hidden
    ?document.getElementById('activityView').dataset.game:document.getElementById('gameView').dataset.district);
  // 어느 놀이터에서 이겼는지 그 건물을 작은 배지로 보여 줘요.
  trophy.innerHTML=game?'<img src="scene-art/town/house-'+game+'.webp" alt="">':'';
  trophy.dataset.game=game??'';
  panel.dataset.game=game??'';
  trophy.hidden=!game;
  panel.querySelector('h2').textContent=title;
  panel.querySelector('#resultDetail').textContent=detail;
  const prompt=panel.querySelector('.rematch-question');
  prompt.textContent=question;
  prompt.hidden=true;
  restart.textContent='다시 하기';
  restart.hidden=!rematch;
  review.textContent=rematch?reviewText:'결과 닫기';
  const stars=panel.querySelector('.victory-stars');
  stars.replaceChildren();
  if(kind==='win'){
    for(let i=0;i<32;i++){
      const star=document.createElement('i');
      const angle=i*Math.PI/16;
      const distance=180+i%5*30;
      star.textContent=i%3===0?'◆':'✦';star.dataset.tone=i%4;
      star.style.setProperty('--dx',Math.round(Math.cos(angle)*distance)+'px');
      star.style.setProperty('--dy',Math.round(Math.sin(angle)*(distance*.78))+'px');
      star.style.setProperty('--delay',i%8*28+'ms');
      stars.append(star);
    }
  }
  if(!panel.open)panel.showModal();
  playLumi(kind);
  if(kind==='win'&&sound){
    preparePlacementSound();
    const board=document.getElementById('gameView');
    playVictorySound(board.hidden?null:({chess:'crown',go:'go'})[board.dataset.district]);
  }
}

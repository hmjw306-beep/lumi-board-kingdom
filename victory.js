import {art} from './art.js';
import {slot} from './journey.js';
import {playVictorySound, preparePlacementSound} from './sound.js';
import {rewardResult} from './kingdom.js';

const panel=document.createElement('dialog');
panel.className='victory';
panel.setAttribute('aria-labelledby','resultTitle');
panel.setAttribute('aria-describedby','resultDetail');
panel.innerHTML=`<div class="victory-stars" aria-hidden="true"></div>
  <div class="victory-card">
    <div class="victory-crown" aria-hidden="true"></div>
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
        hideVictory();
        select.selectedIndex++;
        select.dispatchEvent(new Event('change'));
        select.scrollIntoView({block:'start'});
      };
    }
  }
  rematch=restartMatch;
  panel.querySelector('.reward-gain')?.remove();
  // reward가 있는 결과(끝까지 둔 대국·퍼즐)만 보석을 줘요.
  if(reward)panel.querySelector('.rematch-question').before(rewardResult({kind,...reward}));
  // 대국에서 이기면 '다음 레벨 도전' 버튼(보상으로 다음 단계가 열린 뒤에 확인해요).
  if(kind==='win'&&nextStep&&nextStep.available()){
    next.textContent=nextStep.text+' ›';
    next.hidden=false;panel.classList.add('has-next');
    next.onclick=()=>{hideVictory();nextStep.go()};
  }else if(next.hidden)next.textContent='다음 단계 ›';
  changeLevel=changeDifficulty;
  difficulty.hidden=!changeLevel;
  difficulty.textContent=difficultyText;
  panel.dataset.result=kind;
  const game=reward?.id??(document.getElementById('gameView').hidden
    ?document.getElementById('activityView').dataset.game:document.getElementById('gameView').dataset.district);
  trophy.innerHTML=art(({chess:'crown',gomoku:'flower',go:'fountain',janggi:'janggi',reversi:'reversi',maze:'castle',memory:'memory',workshop:'workshop'})[game])||'';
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
      star.textContent=i%3===0?'◆':'✦';
      star.style.setProperty('--dx',Math.round(Math.cos(angle)*distance)+'px');
      star.style.setProperty('--dy',Math.round(Math.sin(angle)*(distance*.78))+'px');
      star.style.setProperty('--delay',i%8*28+'ms');
      stars.append(star);
    }
  }
  if(!panel.open)panel.showModal();
  if(kind==='win'&&sound){
    preparePlacementSound();
    const board=document.getElementById('gameView');
    playVictorySound(board.hidden?null:({chess:'crown',go:'go'})[board.dataset.district]);
  }
}

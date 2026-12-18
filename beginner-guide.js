import {speakLumi,stopLumi} from './lumi.js';

export const beginnerLines={
  maze:[
    '목표는 보물 상자에 도착하는 거야. 빛나는 곳을 누르면 루미가 그곳까지 걸어가. 먼저 숲 입구를 눌러 봐!',
    '잠긴 다리는 열쇠가 있어야 건널 수 있어. 열쇠가 있는 곳까지 가서 주워 보자.',
    '길 옆 숫자는 그 길에 드는 걸음이야. 되돌아갈 때도 걸음이 들어. 지금 세 걸음이 남았어. 두 걸음 드는 다리를 건너 보자.',
    '상자까지 한 걸음 남았어. 보석이 꼭 필요한 단계에서는 보석을 먼저 찾아야 해. 이 연습에서는 상자를 눌러 보물을 열어 봐!',
  ],
  memory:[
    '같은 그림이 그려진 카드 두 장을 찾으면 한 쌍이야. 먼저 카드 한 장을 뒤집어 봐.',
    '이제 다른 카드를 한 장 더 뒤집어 봐. 두 장을 뒤집으면 시도 한 번을 써. 그림이 다르면 어디에 있었는지 기억해 둬.',
    '같은 그림이 나오면 그 카드는 열린 채로 남아. 남은 카드도 같은 그림끼리 찾아 봐. 시도를 다 쓰기 전에 모든 짝을 찾으면 성공이야.',
  ],
  reversi:[
    '검은 돌이 먼저야. 검은 돌 사이에 흰 돌이 끼이게 놓으면 흰 돌이 검은 돌로 바뀌어. 빛나는 오른쪽 칸을 눌러 봐.',
    '비스듬히 이어진 돌도 양쪽에서 끼우면 뒤집혀. 빛나는 오른쪽 아래 칸에 검은 돌을 놓아 봐.',
    '돌을 놓을 수 없는 사람은 차례를 쉬어. 둘 다 놓을 수 없으면 끝이야. 마지막에는 돌이 더 많은 쪽이 이겨. 검은 돌 세 개, 흰 돌 다섯 개가 남았어. 누가 이겼을까?',
  ],
};
export const beginnerDone='잘했어! 이제 게임에서 직접 해 볼 수 있어.';

export function openBeginnerGuide(id){
  const lines=beginnerLines[id];
  const dialog=document.createElement('dialog');
  dialog.className='view-picker beginner-guide';
  dialog.setAttribute('aria-label','루미와 처음 연습');
  const heading=document.createElement('h2');
  const instructions=document.createElement('p');
  const feedback=document.createElement('p');
  feedback.setAttribute('role','status');
  const play=document.createElement('div');
  play.className='beginner-actions';
  const controls=document.createElement('div');
  controls.className='beginner-actions';
  dialog.append(heading,instructions,play,feedback,controls);
  document.body.append(dialog);

  let step=0, timer, waiting=false, first=null, tries=0;
  const found=new Set(), deck=['💎','👑','💎','👑'];
  const control=(text,action)=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=text;button.onclick=action;
    return button;
  };
  const replay=control('다시 듣기',()=>speakLumi(lines[step]??beginnerDone));
  const exit=control('연습 종료',()=>dialog.close());
  controls.append(replay,exit);
  dialog.addEventListener('close',()=>{
    clearTimeout(timer);stopLumi();dialog.remove();
  },{once:true});

  function advance(message){
    waiting=true;
    feedback.textContent=message;
    timer=setTimeout(()=>{
      step++;waiting=false;render();speakLumi(lines[step]??beginnerDone);
    },900);
  }
  function memory(){
    function flip(i){
      if(waiting||found.has(i)||i===first)return;
      if(first===null){
        first=i;render();
        if(step===0)advance('카드 한 장을 열었어요!');
        return;
      }
      tries++;
      const matched=deck[first]===deck[i];
      if(matched){found.add(first);found.add(i)}
      waiting=true;
      render(i);
      feedback.textContent=(matched?'한 쌍을 찾았어요!':'그림이 달라요. 위치를 기억해요.')+' · 남은 시도 '+(6-tries);
      timer=setTimeout(()=>{
        first=null;waiting=false;
        if(step===1){advance('카드 두 장을 뒤집어서 시도 1번을 썼어요.');return}
        if(found.size===deck.length){advance('모든 짝을 찾았어요!');return}
        if(tries===6){
          tries=0;found.clear();render();feedback.textContent='시도를 다 썼어요. 같은 단계에서 다시 해 봐요.';return;
        }
        render();
      },750);
    }
    return {flip};
  }
  const {flip}=memory();
  function render(second=null){
    heading.textContent=step===lines.length?'연습 성공!':'따라 하기 '+(step+1)+' / '+lines.length;
    instructions.textContent=lines[step]??beginnerDone;
    feedback.textContent='';
    play.replaceChildren();
    if(step===lines.length){
      play.append(control('게임으로 돌아가기',()=>dialog.close()));return;
    }
    if(id==='memory'){
      deck.forEach((icon,i)=>{
        const visible=first===i||second===i||found.has(i);
        const card=control(visible?icon:'✦',()=>flip(i));
        card.setAttribute('aria-label',(i+1)+'번 카드'+(visible?(icon==='💎'?' 보석':' 왕관'):' 뒷면'));
        card.disabled=waiting||found.has(i)||first===i;
        play.append(card);
      });
      feedback.textContent='남은 시도 '+(6-tries);
      return;
    }
    if(id==='reversi'&&step<2){
      const size=step===0?1:3;
      const cells=step===0?[0,1,2]:[0,4,8];
      const board=document.createElement('div');
      board.className='beginner-reversi';
      board.setAttribute('role','group');
      board.setAttribute('aria-label',step===0?'가로로 돌 끼우기':'대각선으로 돌 끼우기');
      const stones=cells.map((_,i)=>i<2?document.createElement('span'):control('＋',()=>{
        if(waiting)return;
        stones[1].textContent='⚫';
        stones[2].textContent='⚫';
        advance('흰 돌을 검은 돌로 뒤집었어요!');
      }));
      stones[0].textContent='⚫';stones[1].textContent='⚪';
      stones[2].setAttribute('aria-label','빛나는 칸에 검은 돌 놓기');
      for(let i=0;i<size*3;i++){
        const index=cells.indexOf(i);
        board.append(index<0?document.createElement('span'):stones[index]);
      }
      play.append(board);
      return;
    }
    if(id==='reversi'){
      const example=document.createElement('p');
      example.textContent='⚫ ⚫ ⚫　⚪ ⚪ ⚪ ⚪ ⚪';
      example.setAttribute('aria-label','검은 돌 3개, 흰 돌 5개');
      play.append(example);
    }
    const choices=id==='maze'?[
      ['숲 입구'],['잠긴 다리','열쇠'],['다리 · 2걸음','우회로 · 4걸음'],['보물 상자 · 1걸음'],
    ][step]:['검은 돌','흰 돌'];
    const correct=id==='reversi'||step===1?1:0;
    choices.forEach((label,index)=>{
      play.append(control(label,()=>{
        if(waiting)return;
        if(index!==correct){
          feedback.textContent=id==='reversi'?'돌을 색깔별로 세어 봐요. 어느 쪽이 더 많나요?':
            step===1?'열쇠를 먼저 주워야 다리를 건널 수 있어요.':'남은 세 걸음으로 갈 수 있는 길을 찾아봐요.';
          return;
        }
        advance(id==='maze'&&step===2?'두 걸음을 써서 한 걸음 남았어요.':'맞았어요!');
      }));
    });
  }
  render();
  dialog.showModal();
  speakLumi(lines[0]);
}

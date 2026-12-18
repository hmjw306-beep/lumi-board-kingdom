import {mountRuleDemo} from './rule-demo.js';
import {lumiSamples, speakLumi, stopLumi, praiseThenAdvance} from './lumi.js';
// Each lesson asks one rule question before the learner moves on.
export const courses = {
  chess: [
    ['판과 차례','밝은 칸을 오른쪽 아래에 두고, 퀸은 자기 색 칸에 놓아요. 백부터 한 수씩 번갈아 둬요.','누가 먼저 둘까요?','백','흑'],
    ['이기는 방법','킹을 공격하면 체크예요. 공격을 피할 방법이 하나도 없으면 체크메이트로 끝나요.','킹을 직접 잡아야 이기나요?','아니요','네'],
    ['룩','룩은 앞뒤나 양옆으로 곧게 가요. 다른 기물은 뛰어넘지 못해요.','룩이 대각선으로 갈 수 있나요?','아니요','네'],
    ['비숍','비숍은 대각선으로 가요. 처음 칸과 같은 색의 칸에서만 움직여요.','비숍이 옆 칸으로 곧게 갈 수 있나요?','아니요','네'],
    ['퀸','퀸은 직선과 대각선으로 가요. 길을 막은 내 기물은 지나갈 수 없어요.','퀸은 직선과 대각선 중 어디로 갈 수 있나요?','둘 다','대각선만'],
    ['나이트','나이트는 한 방향으로 두 칸, 옆으로 한 칸 가요. 다른 기물을 뛰어넘을 수 있어요.','나이트가 기물을 뛰어넘을 수 있나요?','네','아니요'],
    ['폰','폰은 보통 앞으로 한 칸, 처음에는 앞이 비어 있으면 두 칸 갈 수 있어요. 상대 기물은 앞 대각선 한 칸에서 잡아요.','폰이 바로 앞의 기물을 잡나요?','아니요','네'],
    ['킹과 체크','킹은 안전한 칸으로만 한 칸 가요. 체크를 받으면 피하거나, 길을 막거나, 공격하는 기물을 잡아야 해요.','체크 상태를 그대로 두고 다른 수를 둘 수 있나요?','아니요','네'],
    ['캐슬링','킹과 해당 룩이 움직인 적이 없고 사이가 비어야 해요. 킹의 출발·통과·도착 칸이 공격받으면 할 수 없어요.','체크를 받는 중 캐슬링할 수 있나요?','아니요','네'],
    ['앙파상과 승격','옆으로 온 상대 폰이 방금 두 칸 전진했다면 바로 다음 수에 지나온 칸으로 잡을 수 있어요. 내 폰이 끝줄에 닿으면 퀸·룩·비숍·나이트 중 하나를 골라요.','폰은 퀸으로만 승격할 수 있나요?','아니요','네'],
    ['무승부','체크가 아니면서 둘 수 있는 수가 없으면 스테일메이트예요. 기물 부족, 반복, 오랜 진행 등으로도 무승부가 될 수 있어요.','스테일메이트는 어떤 결과인가요?','무승부','체크메이트'],
    ['첫 판 준비','백부터 두고, 매 수마다 내 킹이 안전한지 확인하세요. 체크메이트와 스테일메이트를 구별해 보세요.','체크인데 피할 수 있는 수가 없다면?','체크메이트','스테일메이트'],
  ],
  gomoku: [
    ['돌 놓기','검은 돌부터 번갈아 빈 교차점에 하나씩 놓아요. 놓은 돌은 옮기지 않아요.','돌을 어디에 놓나요?','빈 교차점','판의 칸 가운데'],
    ['다섯 돌 잇기','이 연습 규칙에서는 가로·세로·대각선으로 연달아 다섯 돌 이상 이어지면 이겨요.','대각선도 인정되나요?','네','아니요'],
    ['막고 공격하기','상대가 한 수로 다섯을 만들 수 있는 빈 점을 먼저 찾아보세요.','상대가 다음 수로 이길 점이 하나라면?','그 점을 막아요','이미 놓은 내 돌을 옮겨요'],
    ['넓은 판 도전','9×9에서 익숙해지면 11×11과 15×15에 도전해요. 같은 규칙으로 더 넓게 살펴야 해요.','판이 커져도 이으려는 돌 수는?','다섯 이상','무조건 아홉'],
  ],
  go: [
    ['교차점과 차례','19×19 교차점에서 흑부터 번갈아 빈 점에 돌을 하나씩 놓아요.','칸 가운데에 놓나요?','교차점에 놓아요','칸 가운데에 놓아요'],
    ['활로','돌에 가로·세로로 닿은 빈 점을 활로라고 해요. 대각선은 활로가 아니에요.','판 한가운데 홀로 놓인 돌의 활로는?','네 곳','여덟 곳'],
    ['연결과 단수','가로·세로로 붙은 같은 색 돌은 한 무리예요. 활로가 하나 남으면 단수예요.','대각선으로만 닿은 돌도 한 무리인가요?','아니요','네'],
    ['돌 잡기','상대 돌 무리의 마지막 활로를 막으면 그 무리를 판에서 들어내요.','무리의 마지막 활로가 막히면?','무리 전체가 잡혀요','돌 하나만 잡혀요'],
    ['착수 금지와 패','잡아낼 상대 돌이 없고 내 돌의 활로도 없는 점에는 둘 수 없어요. 패로 잡힌 돌을 바로 되잡아 직전 모양으로 되돌릴 수도 없어요.','패를 바로 되따낼 수 있나요?','아니요','네'],
    ['집과 두 눈','둘러싼 빈 곳이 집이 될 수 있어요. 상대가 메울 수 없는 두 눈을 확보하면 돌 무리가 살아남아요.','두 눈은 무엇에 도움이 되나요?','돌 무리가 살아남기','돌을 한 번에 두 개 놓기'],
    ['끝내기와 계가','둘 곳이 없으면 패스할 수 있어요. 양쪽이 연속으로 패스한 뒤 죽은 돌을 확인하고 정한 규칙으로 점수를 세요. 덤도 반영해요.','한쪽만 패스하면 곧바로 계가하나요?','아니요','네'],
  ],
  janggi: [
    ['궁성과 차례','초가 먼저 두고 한과 번갈아 움직여요. 기물은 선이 만나는 점 위에 있어요.','누가 먼저 둘까요?','초','한'],
    ['궁과 사','궁과 사는 자기 궁성 안에서 그려진 선을 따라 한 칸 움직여요.','사가 궁성 밖으로 갈 수 있나요?','아니요','네'],
    ['차','차는 가로·세로로 곧게 가요. 궁성에서는 그려진 대각선도 따라갈 수 있어요. 사이가 막히면 지나가지 못해요.','차가 기물을 뛰어넘나요?','아니요','네'],
    ['마','마는 직선으로 한 칸을 지난 다음 바깥 대각선으로 한 칸 가요. 처음 지나는 점이 막히면 갈 수 없어요.','마의 첫 길목이 막히면?','그쪽으로 못 가요','뛰어넘어요'],
    ['상','상은 직선으로 한 칸, 이어 같은 방향의 대각선으로 두 칸을 가요. 중간 두 점이 모두 비어야 해요.','상은 중간 기물을 넘나요?','아니요','네'],
    ['포','포는 기물 하나를 다리로 삼아 넘어야 움직여요. 포를 다리로 삼거나 상대 포를 잡을 수 없어요.','포가 다른 포를 다리로 쓸 수 있나요?','아니요','네'],
    ['졸과 병','졸과 병은 앞으로 또는 옆으로 한 칸 움직여요. 상대 궁성에서는 선을 따라 앞으로 대각선 한 칸도 갈 수 있어요.','졸과 병이 뒤로 갈 수 있나요?','아니요','네'],
    ['장군과 멍군','상대 궁을 공격하는 수가 장군이에요. 궁을 피하거나 공격을 막거나 공격 기물을 잡아 벗어나요.','장군을 받고 그대로 둘 수 있나요?','아니요','네'],
    ['첫 판 준비','장군을 피할 방법이 없으면 외통이에요.','장군을 피할 수 없으면?','외통','승격'],
  ],
};

const firstSpokenLessons = {
  chess: '체스판을 같이 볼까? 네 앞 오른쪽 끝은 밝은 칸이야. 퀸은 자기랑 같은 색 칸에 놓으면 돼. 하얀 기물이 먼저 움직여. 그다음엔 검은 기물 차례야.',
  gomoku: '판에서 선이 만나는 곳을 찾아봐. 바로 그 점에 돌을 놓는 거야. 검은 돌부터 하나씩 번갈아 놓고, 한 번 놓은 돌은 그대로 두면 돼.',
  go: '바둑판에 선이 많지? 선이 만나는 곳을 점이라고 불러. 검은 돌부터 시작해서, 비어 있는 점에 번갈아 하나씩 놓아 보는 거야.',
  janggi: '장기판에 대각선이 그어진 작은 구역이 보여? 궁성이야. 기물은 선이 만나는 점 위에 있고, 초가 먼저 한 수를 둬. 그다음은 한 차례야.',
};

export const beginnerGoals={
  chess:'목표는 상대 왕이 공격을 피할 수 없게 만드는 거야. 내 말을 먼저 누르고, 그 말이 갈 수 있는 칸을 눌러 봐. 상대 말이 있는 칸으로 갈 수 있다면 그 말을 잡을 수 있어. 내 왕도 안전하게 지켜야 해.',
  gomoku:'내 돌 다섯 개를 가로, 세로, 또는 비스듬한 한 줄로 이으면 이겨. 두 선이 만나는 빈 점을 눌러 돌을 하나 놓아 봐. 내 돌을 잇는 것도 중요하지만, 상대가 다음에 다섯 개를 이을 수 있다면 그 자리를 먼저 막아 봐.',
  go:'바둑은 마지막에 점수가 더 높은 쪽이 이겨. 이 게임에서는 판에 살아 있는 내 돌과 내 돌만 둘러싼 빈 점이 점수야. 돌을 잡으려면 상대 돌에 가로세로로 닿은 마지막 빈 점을 막아 봐. 두 사람이 연달아 패스하면 죽은 돌을 확인하고 점수를 세.',
  janggi:'목표는 상대의 왕인 궁이 공격을 피할 수 없게 만드는 거야. 초, 한 글자가 적힌 말이 양쪽의 궁이야. 큰 수레처럼 곧게 움직이는 차부터 찾아보자. 내 말을 누르고 갈 수 있는 점을 누르면 돼.',
};
const lessonExamples={
  chess:{
    1:'상대 왕을 공격해도 피할 칸이 남아 있으면 아직 끝이 아니에요. 도망가기, 공격 길 막기, 공격하는 말 잡기가 모두 불가능하면 이겨요.',
    8:'캐슬링은 왕을 룩 쪽으로 두 칸 옮기고 룩을 왕 옆으로 넘기는 한 수예요. 시범에서 두 말이 어디에 멈추는지 보세요.',
    9:'앙파상에서는 폰을 빈 대각선 칸으로 옮기지만, 잡히는 폰은 바로 옆에 있어요. 한 수를 넘기면 이 기회는 사라져요.',
  },
  gomoku:{1:'다섯 돌 사이에 빈 점이나 상대 돌이 끼면 한 줄로 세지 않아요. 9×9든 19×19든 이기는 방법은 같아요.'},
  go:{
    1:'판 한가운데 혼자 있는 돌은 위, 아래, 왼쪽, 오른쪽에 빈 점이 있어요. 판 가장자리나 모서리에서는 처음부터 빈 점이 더 적어요.',
    3:'흰 돌의 빈 이웃이 하나만 남았다면 그 점에 검은 돌을 놓아 보세요. 연결된 흰 돌은 모두 함께 잡혀요.',
    5:'예를 들어 검은 돌이 빈 점 두 곳을 완전히 둘러싸고 그 안에 흰 돌이 없다면, 빈 점 두 곳이 흑의 집이 될 수 있어요.',
    6:'이 게임은 살아 있는 내 돌 하나에 1점, 내 돌만 둘러싼 빈 점 하나에 1점을 더해요. 먼저 둔 흑과 균형을 맞추기 위해 백에는 7.5점을 더해요.',
  },
  janggi:{
    0:'판 양쪽의 대각선이 있는 작은 구역이 궁성이에요. 초와 한 글자가 적힌 말은 각각 그쪽의 왕인 궁이에요.',
    5:'포 앞에 말이 하나 있고 그 너머가 비어 있다면 그 빈 곳으로 넘어갈 수 있어요. 앞에 있는 말이 포라면 넘어갈 수 없어요.',
    8:'외통은 궁을 옮겨도, 공격하는 말을 잡아도, 사이를 막아도 장군에서 벗어날 수 없는 상태예요. 이 게임에서는 장군 없이 둘 수가 없거나 같은 배치와 차례가 세 번 나오면 무승부예요.',
  },
};

export function openSchool(mode, practice, startMatch, hasGraduated, firstTrial=false) {
  const dialog=document.getElementById('school');
  const lessons=courses[mode];
  const profile=document.getElementById('profile').value;
  const key='ck-school-'+(profile==='1'?'':profile+'-')+mode;
  let index=0; const completed=new Set();
  const voiceStatus = dialog.querySelector('.voice-status');
  let narration = '';
  let narrationSample, lessonSample;
  let stopRuleDemo=()=>{}, cancelAdvance=()=>{};
  const say = (text, sample, nextSample) => {
    voiceStatus.textContent = '';
    speakLumi(text, message => {voiceStatus.textContent = message}, sample, nextSample);
  };
  dialog.querySelector('[data-replay]').onclick = () => say(narration, narrationSample, lessonSample);
  dialog.querySelector('[data-stop]').onclick = stopLumi;
  let practiceOnClose = false, matchOnClose;
  function beginPractice(){
    practiceOnClose = true;
    dialog.close();
  }
  dialog.onclose = () => {
    cancelAdvance();
    stopRuleDemo();
    stopLumi();
    if(practiceOnClose)practice(firstTrial?0:index);
    else if(matchOnClose)startMatch(matchOnClose);
  };
  dialog.querySelector('[data-practice]').hidden=firstTrial;
  dialog.querySelector('[data-practice]').onclick = beginPractice;
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'0');
    if(Array.isArray(saved)){
      for(const i of saved)if(Number.isInteger(i)&&i>=0&&i<lessons.length)completed.add(i);
    }else{
      for(let i=0;i<Math.min(lessons.length,Number(saved)||0);i++)completed.add(i);
    }
  }catch{}
  function nextIncomplete(){
    const next=lessons.findIndex((_,i)=>!completed.has(i));
    return next<0?lessons.length:next;
  }
  index=nextIncomplete();
  function render(){
    cancelAdvance();
    stopRuleDemo();
    const body=dialog.querySelector('.school-body');
    body.replaceChildren();
    let content=body;
    function add(tag,text){
      const element=document.createElement(tag);
      element.textContent=text;
      content.append(element);
      return element;
    }
    if(firstTrial){
      narration=lumiSamples.welcome;
      narrationSample='welcome';
      lessonSample=undefined;
      content=add('article','');
      content.className='lesson-card school-first';
      add('h3','루미와 첫 수를 두어 봐요');
      add('p','연습을 시작하면 루미가 판에서 어디를 누를지 알려 줘요.');
      const actions=add('div','');
      actions.className='lesson-answers';
      content=actions;
      const start=add('button','첫 수 연습 시작');
      start.className='kingdom-primary';
      start.onclick=beginPractice;
      add('button','규칙부터 배우기').onclick=()=>{
        firstTrial=false;
        dialog.querySelector('[data-practice]').hidden=false;
        render();
        body.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      };
      start.focus({preventScroll:true});
      say(narration,narrationSample);
      return;
    }
    const picker=add('section','');
    picker.className='rule-picker';
    picker.setAttribute('aria-label','규칙 선택');
    const progress=document.createElement('p');
    progress.textContent='규칙 선택 · '+completed.size+' / '+lessons.length+' 완료';
    picker.append(progress);
    function pick(label,value){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.setAttribute('aria-pressed',String(index===value));
      button.onclick=()=>{
        if(index===value)return;
        index=value;
        render();
        dialog.querySelector('.rule-picker [aria-pressed="true"]')?.focus({preventScroll:true});
      };
      picker.append(button);
    }
    lessons.forEach(([title],i)=>pick((completed.has(i)?'✓ ':'')+title,i));
    if(completed.size===lessons.length)pick('대국 시작',lessons.length);
    content=add('article','');
    content.className='lesson-card';
    if(index===lessons.length){
      narrationSample=undefined;lessonSample=undefined;
      narration='규칙 문제를 모두 풀었어! 이제 판에서 직접 한 수를 두어 보자.'; say(narration);
      add('h3','규칙 문제를 모두 풀었어요');
      add('p','이제 직접 기물이나 돌을 놓으며 연습해요.');
      add('button','판에서 연습하기').onclick=beginPractice;
      if(hasGraduated())add('p','졸업 대국을 완료했어요.');
      add('button','코치와 첫 대국').onclick=()=>{matchOnClose='coach';dialog.close()};
      add('button','혼자 두는 졸업 대국').onclick=()=>{matchOnClose='solo';dialog.close()};
      add('button','처음부터 복습').onclick=()=>{index=0;render()};
      return;
    }
    const [title,rule,question,right,wrong]=lessons[index];
    add('h3',`${index+1} / ${lessons.length} · ${title}`);
    if(index===0){
      const details=add('details','');
      const goal=document.createElement('summary');
      goal.textContent='이기는 방법';
      details.append(goal);
      const lesson=content;
      content=details;
      add('p',beginnerGoals[mode]);
      add('button','이기는 방법 듣기').onclick=()=>say(beginnerGoals[mode]);
      content=lesson;
    }
    stopRuleDemo=mountRuleDemo(content,mode,index);
    add('p',rule);
    const example=lessonExamples[mode]?.[index];
    if(example)add('p',example);
    add('p',question).className='lesson-question';
    const answers=add('div','');
    answers.className='lesson-answers';
    const choices=index%2?[wrong,right]:[right,wrong];
    const recording=mode+'-'+String(index+1).padStart(2,'0');
    narrationSample=index===0?'welcome':recording;
    lessonSample=index===0?recording:undefined;
    const welcome=index===0?lumiSamples.welcome:'';
    const explanation=index===0?firstSpokenLessons[mode]:rule;
    const lessonNarration=[explanation,question,'첫 번째는 '+choices[0]+'.','두 번째는 '+choices[1]+'.'].join(' ');
    narration=[welcome.trim(),lessonNarration].filter(Boolean).join(' ');
    say(narration,narrationSample,lessonSample);
    const feedback=document.createElement('p');
    feedback.setAttribute('role','status');
    const buttons=choices.map(answer=>{
      const button=document.createElement('button');
      button.textContent=answer;
      answers.append(button);
      button.onclick=()=>{
        if(answer!==right){feedback.textContent='다시 생각해 봐요. '+rule;say(lumiSamples.retry+' '+lessonNarration,'retry',recording);return}
        completed.add(index);save();
        for(const option of buttons)option.disabled=true;
        feedback.textContent='맞았어요! 다음 수업으로 넘어가요.';
        cancelAdvance=praiseThenAdvance(()=>{
          if(!dialog.open)return;
          index=nextIncomplete();
          render();
        });
      };
      return button;
    });
    feedback.className='lesson-feedback';
    content.append(feedback);
  }
  function save(){try{localStorage.setItem(key,JSON.stringify([...completed]))}catch{}}
  dialog.showModal();
  render();
}














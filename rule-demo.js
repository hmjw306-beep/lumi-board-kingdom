const examples = {
  chess: {
    0: [[['♕',1,4],['♟',3,1],['♙',2,3]],[[2,2,2,'백 폰이 먼저 움직여요.'],[1,3,2,'이제 흑 폰의 차례예요.']]],
    1: [[['♚',4,0],['♕',3,2],['♔',2,2]],[[1,3,1,'퀸이 킹을 공격하고, 백 킹이 퀸을 지켜요.'],[null,4,0,'구석의 킹이 공격을 피할 곳이 없어요. 체크메이트예요.']]],
    2: [[['♖',1,4]],[[0,1,0,'룩은 위로 곧게 갈 수 있어요.'],[0,4,0,'옆으로도 곧게 움직여요.']]],
    3: [[['♗',1,4]],[[0,4,1,'비숍은 한 칸씩 비스듬히 이어진 길을 따라가요.']]],
    4: [[['♕',1,4]],[[0,1,1,'퀸은 직선으로 갈 수 있어요.'],[0,3,3,'대각선으로도 갈 수 있어요.']]],
    5: [[['♘',1,4],['♙',1,3],['♙',2,3]],[[0,2,2,'나이트는 다른 기물을 뛰어넘어 두 칸과 한 칸을 이동해요.','jump']]],
    6: [[['♙',2,4],['♟',3,1]],[[0,2,2,'폰은 첫 수에 두 칸 앞으로 갈 수 있어요.'],[0,3,1,'상대 기물은 앞 대각선 한 칸에서 잡아요.','take',1]]],
    7: [[['♔',2,4],['♜',2,0]],[[null,2,4,'검은 룩이 같은 줄에 있는 킹을 공격해요.'],[0,3,4,'킹이 옆의 안전한 칸으로 피하면 체크가 풀려요.']]],
    8: [[['♔',0,4],['♖',3,4]],[[0,2,4,'캐슬링할 때 킹이 룩 쪽으로 두 칸 가요.'],[1,1,4,'룩은 킹이 지나간 칸에 놓여요.']]],
    9: [[['♙',2,1]],[[0,2,0,'폰이 마지막 줄에 닿아요.','promote','♕'],[null,2,0,'퀸·룩·비숍·나이트 중 하나를 골라요. 이 시범에서는 퀸을 골랐어요.']]],
    10: [[['♚',4,0],['♕',3,2],['♔',2,2]],[[null,4,0,'흑 킹은 지금 공격받지 않아요.'],[null,4,1,'갈 수 있는 주변 칸은 모두 공격받고 있어요. 흑 차례라면 스테일메이트예요.']]],
    11: [[['♙',2,3],['♟',3,1]],[[0,2,2,'백이 먼저 한 수를 둬요.'],[1,3,2,'흑이 응수해요. 내 차례마다 킹이 안전한지 먼저 봐요.']]],
  },
  gomoku: {
    0: [[['●',2,-1]],[[0,2,2,'선이 만나는 빈 점에 검은 돌을 놓아요.','drop']]],
    1: [[['●',0,2],['●',1,2],['●',2,2],['●',3,2],['●',4,-1]],[[4,4,2,'다섯 돌이 가로로 이어지면 이겨요.','drop']]],
    2: [[['○',0,2],['○',1,2],['○',2,2],['○',3,2],['●',4,-1]],[[4,4,2,'하얀 돌이 다섯을 만들 빈 점을 검은 돌로 막아요.','drop']]],
    3: [[['●',0,0],['●',1,1],['●',2,2],['●',3,3],['●',4,-1]],[[4,4,4,'판이 커져도 대각선으로 다섯 돌을 이으면 이겨요.','drop']]],
  },
  go: {
    0: [[['●',2,-1]],[[0,2,2,'돌은 칸 가운데가 아니라 교차점에 놓아요.','drop']]],
    1: [[['○',2,2]],[[null,2,1,'위쪽에 닿은 빈 점도 활로예요.'],[null,1,2,'왼쪽에 닿은 빈 점도 활로예요.']]],
    2: [[['●',1,2],['●',3,2],['●',2,-1]],[[2,2,2,'사이의 빈 점을 채우면 세 돌이 한 무리가 돼요.','drop']]],
    3: [[['○',2,2],['●',1,2],['●',3,2],['●',2,3],['●',2,-1]],[[4,2,1,'마지막 활로를 막으면 하얀 돌을 잡아요.','take',0]]],
    4: [[['○',2,1],['○',1,2],['○',3,2],['○',2,3]],[[null,2,2,'가운데에 흑을 놓으면 새 흑돌에는 활로가 없어요.'],[null,4,4,'상대 돌을 잡을 수도 없으므로 다른 빈 점을 골라야 해요.']]],
    5: [[['●',0,2],['●',1,1],['●',1,3],['●',2,2],['●',3,1],['●',3,3],['●',4,2],['●',2,1],['●',2,3]],[[null,1,2,'검은 돌이 둘러싼 첫 번째 빈 점이에요.'],[null,3,2,'두 번째 눈이에요. 이 두 눈을 상대가 하나씩 메울 수 없어요.']]],
    6: [[['●',1,1],['○',3,3]],[[null,1,1,'흑이 패스하면 돌을 놓지 않고 차례를 넘겨요.'],[null,3,3,'백도 이어서 패스하면 죽은 돌과 점수를 확인해요.']]],
  },
  janggi: {
    0: [[['楚',2,4],['漢',2,0],['卒',0,3],['兵',4,1]],[[0,2,3,'초가 먼저 궁성 안에서 한 수 움직여요.'],[1,2,1,'이어서 한이 한 수 둬요. 장기 기물은 선이 만나는 점에 놓여요.']]],
    1: [[['楚',2,3],['士',1,2]],[[0,2,2,'궁은 궁성 안에서 선을 따라 한 점 가요.'],[1,1,3,'사도 자기 궁성 안에서 한 점 움직여요.']]],
    2: [[['車',2,4]],[[0,2,0,'차는 빈 길을 따라 앞으로 곧게 갈 수 있어요.']]],
    3: [[['馬',1,4]],[[null,1,3,'먼저 앞으로 한 점을 지나가요.'],[0,2,2,'이어서 오른쪽 대각선으로 한 점 가요.']]],
    4: [[['象',1,4]],[[null,1,3,'먼저 앞으로 한 점을 지나가요.'],[null,2,2,'여기가 두 번째 길목이에요.'],[0,3,1,'두 길목이 비어 있으면 표시한 곳에 도착해요.']]],
    5: [[['包',2,4],['卒',2,2]],[[null,2,2,'앞에 있는 졸이 포의 다리예요.'],[0,2,0,'포가 졸 하나를 넘어 빈 점에 도착해요.','jump']]],
    6: [[['卒',2,3]],[[0,1,3,'졸은 왼쪽이나 오른쪽으로 한 점 움직일 수 있어요.'],[0,1,2,'앞으로도 한 점 움직일 수 있어요.']]],
    7: [[['楚',2,4],['車',2,0]],[[null,2,4,'상대 차가 초의 궁을 공격해요. 장군이에요.'],[0,1,4,'궁을 옆의 안전한 점으로 피하면 장군에서 벗어나요.']]],
    8: [[['楚',2,4],['車',2,0],['車',1,0],['車',3,0]],[[null,2,4,'가운데 차가 궁을 공격해요.'],[null,1,4,'옆자리도 상대 차가 공격하고 있어요.'],[null,3,4,'다른 방법으로도 장군을 피할 수 없으면 외통이에요.']]],
  },
};

// 대국판과 같은 점토 말 그림을 써요.
const CLAY={'♟':[0,1],'♜':[1,1],'♞':[2,1],'♝':[3,1],'♛':[4,1],'♚':[5,1],'♙':[0,0],'♖':[1,0],'♘':[2,0],'♗':[3,0],'♕':[4,0],'♔':[5,0]};
export function clayPiece(node,label){
  const at=CLAY[label];
  node.classList.toggle('clay-piece',Boolean(at));
  node.textContent=at?'':label;
  node.style.backgroundPosition=at?at[0]*20+'% '+at[1]*100+'%':'';
}
export function mountRuleDemo(container,game,index){
  const example=examples[game]?.[index];
  if(!example)return ()=>{};
  const [pieces,steps]=example;
  const section=document.createElement('section');
  section.className='rule-demo';
  function add(tag,className,parent=section){
    const node=document.createElement(tag);
    node.className=className;
    parent.append(node);
    return node;
  }
  const board=add('div','rule-board rule-board-'+game);
  board.setAttribute('aria-hidden','true');
  function position(node,x,y){
    node.style.setProperty('--x',(10+x*20)+'%');
    node.style.setProperty('--y',(10+y*20)+'%');
  }
  const target=add('span','rule-target',board);
  const tokens=pieces.map(([label,x,y])=>{
    const token=add('span','rule-token',board);
    clayPiece(token,label);
    if('楚卒'.includes(label))token.classList.add('side-cho');
    else if('漢兵'.includes(label))token.classList.add('side-han');
    if(label==='●')token.classList.add('rule-black');
    if(label==='○')token.classList.add('rule-white');
    position(token,x,y);
    return token;
  });
  const controls=add('div','rule-controls');
  const description=add('p','rule-caption',controls);
  description.setAttribute('role','status');
  const replay=add('button','',controls);replay.type='button';replay.textContent='시범 다시 보기';
  const next=add('button','',controls);next.type='button';next.textContent='한 단계씩 보기';
  let timer, capturedTimer, cursor=0;
  const stop=()=>{clearTimeout(timer);clearTimeout(capturedTimer);timer=capturedTimer=undefined};
  function reset(){
    stop();cursor=0;target.hidden=true;
    tokens.forEach((token,i)=>{
      clayPiece(token,pieces[i][0]);
      token.classList.remove('rule-jump');
      position(token,pieces[i][1],pieces[i][2]);
      token.hidden=pieces[i][2]<0;
    });
    description.textContent='움직이는 시범을 보세요.';
  }
  function advance(){
    if(cursor===steps.length)reset();
    const [piece,x,y,line,effect,captured]=steps[cursor++];
    target.hidden=false;position(target,x,y);
    if(piece!==null){
      const token=tokens[piece];
      token.hidden=false;
      token.classList.toggle('rule-jump',effect==='jump');
      position(token,x,y);
      if(effect==='promote')clayPiece(token,captured);
    }
    if(effect==='take')capturedTimer=setTimeout(()=>{tokens[captured].hidden=true},420);
    description.textContent=line;
  }
  function play(){
    reset();
    const run=()=>{
      advance();
      if(cursor<steps.length)timer=setTimeout(run,1700);
    };
    timer=setTimeout(run,480);
  }
  replay.onclick=play;
  next.onclick=()=>{clearTimeout(timer);advance()};
  container.append(section);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)reset();
  else play();
  return stop;
}

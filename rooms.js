import {state as profileState} from './kingdom.js';
import {availableStages,showStageLocks,slot,pairCounts,relic,relicName} from './journey.js';
import {makeGemWorkshop,names as jewels} from './gem-workshop.js';
import {memoryStarLimit} from './reward-rules.js';
import {openBeginnerGuide} from './beginner-guide.js';
import {makeTreasureMaze} from './treasure-maze.js';
import {makeColoring} from './coloring.js';
import {speakLumi,stopLumi} from './lumi.js';
import {introductions} from './voices/recordings.js';
import {preparePlacementSound,playPlacementSound} from './sound.js';
import {openResultSelect,showVictory} from './victory.js';
import {burstAt,react,buzz} from './fx.js';

const byId=id=>document.getElementById(id);
const lobby=byId('lobby'), view=byId('activityView'), area=byId('activityContent');
const panels={entrance:byId('roomEntrance'),strategy:byId('strategyRoom'),puzzle:byId('puzzleRoom')};
const names={maze:'보물 미로',memory:'보물 짝맞추기',reversi:'리버시',workshop:'루미의 보석 공방',coloring:'색칠하기'};
let activity=null, room='entrance', cleanup=()=>{};
const knight=()=>byId('journeyMode').value==='knight';
function preferences(){
  const prefs=slot('prefs').read();
  byId('journeyMode').value=prefs?.mode??'explore';
  byId('recordedOnly').checked=!!prefs?.recorded;
  if(byId("help")){
    byId('help').checked=prefs?.help??true;
    byId('help').dispatchEvent(new Event('change'));
  }
}
function remember(){
  slot('prefs').write({mode:byId('journeyMode').value,recorded:byId('recordedOnly').checked,help:byId('help').checked});
}
byId('journeyMode').onchange=()=>{
  byId('help').checked=!knight();
  byId('help').dispatchEvent(new Event('change'));
  remember();
  if(activity)openActivity(activity);
};
byId('recordedOnly').onchange=remember;
byId('help').addEventListener('change',remember);
window.addEventListener('load',preferences);
function showRoom(next){
  room=next;
  for(const [name,panel] of Object.entries(panels))panel.hidden=name!==next;
  panels[next].querySelector('button')?.focus({preventScroll:true});
  window.scrollTo(0,0);
}
for(const button of document.querySelectorAll('[data-room]'))button.onclick=()=>showRoom(button.dataset.room);
for(const button of document.querySelectorAll('[data-entrance]'))button.onclick=()=>showRoom('entrance');
function leave(next=room){
  cleanup();
  stopLumi();
  activity=null;
  view.hidden=true;
  lobby.hidden=false;
  view.querySelector('.room-heading').append(byId('activityBack'),byId('activityTitle'));
  area.replaceChildren();
  showRoom(next);
}
byId('activityBack').onclick=()=>leave('entrance');
byId('brandHome').addEventListener('click',()=>{
  if(activity)leave('entrance');
  else showRoom('entrance');
});
const el=(tag,text='',className='')=>{
  const node=document.createElement(tag);
  node.textContent=text;
  if(className)node.className=className;
  return node;
};
function button(text,action){
  const control=el('button',text);
  control.type='button';
  control.onclick=action;
  return control;
}
function optionSelect(label,options){
  const wrapper=el('label',label);
  const select=el('select');
  for(const [value,text] of options)select.add(new Option(text,value));
  wrapper.append(select);
  return {wrapper,select};
}
const workshopIntro='보석을 모아 공방 카드를 사 볼까? 카드를 사면 같은 색 보석을 계속 할인받아.';
function say(id){speakLumi(id==='reversi'?'해가 먼저 시작해요. 해로 달을, 달로 해를 사이에 가두면 뒤집을 수 있어요.':id==='workshop'?workshopIntro:introductions[id])}
async function tapSound(game){
  if(!byId('sound').checked)return;
  await preparePlacementSound();
  if(byId('sound').checked)playPlacementSound(game);
}
function addActivityActions(body,id){
  const toolbar=body.querySelector('.activity-toolbar');
  const select=toolbar?.querySelector('select');
  const levelGrid=id==='maze'||id==='memory';
  const choose=()=>{
    if(!select)return;
    const dialog=el('dialog','','game-menu activity-setup stage-picker');
    const head=el('div','','menu-heading');
    const title=el('h2',levelGrid?'단계 고르기':'연습 난이도');
    title.id='stagePickerTitle';
    dialog.setAttribute('aria-labelledby',title.id);
    const close=button('×',()=>dialog.close());
    close.className='menu-close';
    close.setAttribute('aria-label','닫기');
    head.append(title,close);dialog.append(head);
    const apply=value=>{
      const changed=select.value!==value;
      if(changed){
        select.value=value;
        select.dispatchEvent(new Event('change'));
      }
      if(!levelGrid||!changed)toolbar.querySelector('button:last-of-type')?.click();
      dialog.close();
    };
    if(levelGrid){
      const grid=el('div','','stage-pictures');
      const stars=profileState().stars;
      for(const [index,option] of [...select.options].entries()){
        const level=Number(option.value)+1;
        const tile=button('',()=>apply(option.value));
        tile.className='stage-picture';
        tile.disabled=option.disabled;
        tile.setAttribute('aria-label',option.textContent);
        tile.setAttribute('aria-current',String(select.selectedIndex===index));
        tile.append(el('strong',String(level)));
        const count=el('small',(stars[id+':'+level]??0)+'개','stage-stars');
        if(option.disabled){
          count.textContent='';
          count.innerHTML='<i class="lumi-icon i1f512" aria-hidden="true"></i>';
        }else count.prepend(el('i','','lumi-icon i2b50'));
        tile.append(count);grid.append(tile);
      }
      dialog.append(grid);
    }else{
      const choice=select.cloneNode(true);
      choice.value=select.value;
      choice.setAttribute('aria-label','난이도');
      dialog.append(choice,button('시작',()=>apply(choice.value)));
    }
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    body.append(dialog);
    dialog.showModal();
  };
  const start=button(levelGrid?'단계 고르기':'대국 시작',choose);
  if(levelGrid&&select){
    select.closest('label').hidden=true;
    select.addEventListener('activity:choose-stage',choose);
  }
  const focus=button('판 크게 보기',()=>{
    const expanded=body.classList.toggle('activity-board-focus');
    focus.textContent=expanded?'메뉴 보기':'판 크게 보기';
    focus.setAttribute('aria-pressed',String(expanded));
    if(expanded)body.querySelector('.tm-field,.memory-board,.workshop-table')?.scrollIntoView({block:'center'});
    else body.scrollIntoView({block:'start'});
  });
  const stageTop=el('div','','stage-top puzzle-stage-top');
  const title=el('div','','stage-heading'),actions=el('div','','stage-actions');
  title.append(byId('activityBack'),byId('activityTitle'));actions.append(start,focus);
  stageTop.append(title,actions);body.prepend(stageTop);
}
function openActivity(id){
  cleanup();
  byId('activityView').querySelectorAll('.room-heading button:not(#activityBack)').forEach(button=>button.remove());
  activity=id;
  view.dataset.game=id;
  byId('activityBack').textContent='‹ 마을';
  lobby.hidden=true;
  view.hidden=false;
  byId('activityTitle').textContent=({reversi:'해달 정원',maze:'별등 탐험길',memory:'별먼지 다락방',workshop:'호박등 광산 공방',coloring:'무지개 화실'})[id]??names[id];
  view.querySelector('.room-heading').append(byId('activityBack'),byId('activityTitle'));
  area.replaceChildren();
  if(id==='coloring'){
    // 색칠하기는 규칙이 없어서 안내판 없이 화실을 넓게 써요.
    const studio=el('section','','activity-body stage');
    area.append(studio);
    cleanup=makeColoring(studio);
    byId('activityBack').focus({preventScroll:true});
    window.scrollTo(0,0);
    return;
  }
  const intro=el('aside','','activity-intro coach');
  const copy={
    maze:['길을 골라 보세요','빛나는 발자국을 눌러 루미를 옮겨요.'],
    memory:['같은 그림을 찾아요','카드 두 장을 뒤집어 보세요.'],
    workshop:['보석을 모아 카드를 사요','카드 보너스와 귀족으로 15점을 먼저 모아요.'],
    reversi:['상대 돌을 뒤집어요','갇힌 상대 돌을 뒤집어요. 돌이 많으면 이겨요.']
  }[id];
  if(id==='maze'||id==='memory'||id==='workshop')intro.classList.add('puzzle-coach');
  if(id!=='reversi')intro.append(el('h2',copy[0]));
  intro.append(el('p',copy[1]));
  if(id!=='reversi')intro.append(button('루미 안내 다시 듣기',()=>say(id)));
  if(id!=='workshop')intro.append(button('규칙 수업',()=>openBeginnerGuide(id)));
  const body=el('section','','activity-body stage');
  area.append(intro,body);
  cleanup=id==='maze'?makeTreasureMaze(body,{sound:()=>byId('sound').checked,placeSound:()=>tapSound('maze')}):
    {memory:makeMemory,reversi:makeReversi,workshop:makeGemWorkshop}[id](body);
  if(id!=='reversi'){
    intro.prepend(document.querySelector('#gameView .coach-identity').cloneNode(true));
    addActivityActions(body,id);
  }
  byId('activityBack').focus({preventScroll:true});
  window.scrollTo(0,0);
  if(!knight())say(id);
}
for(const entry of document.querySelectorAll('[data-activity]'))entry.onclick=()=>openActivity(entry.dataset.activity);

const treasureName=id=>jewels.flat()[id]??relicName(id);
const treasureFace=id=>id>=24?relic(id):`<i class="treasure-face" style="background-position:${id%6*20}% ${Math.floor(id/6)*100/3}%"></i>`;
const memoryLimits=[10,12,14,15,17,18,20,22,24,26,28,30,32,34,36,38,40,42,44,48];
byId('profile').addEventListener('change',()=>{if(activity)leave('entrance');preferences()});
function makeMemory(root){
  const save=slot('memory');
  let resume=save.read(),seconds=0,started=false;
  const clock=el('span','','challenge-clock');
  const timed=()=>knight()&&Number(select.value)>=9;
  function clockText(){
    clock.textContent=timed()?'기사 · '+seconds+'초'+(started?'':' · 첫 카드부터 시작'):'';
  }
  const tick=setInterval(()=>{
    if(!timed()||!started||finished||document.hidden||document.querySelector('dialog[open]'))return;
    seconds--;clockText();
    if(seconds<=0){clearTimeout(timer);finish(false)}
    else if(seconds%5===0)draw();
  },1000);
  const {wrapper,select}=optionSelect('난이도',memoryLimits.map((limit,index)=>
    [index,'Lv. '+(index+1)+' · '+(pairCounts[index]*2)+'장 · '+limit+'번']));
  const toolbar=el('div','','activity-toolbar'), board=el('div','','memory-board'), status=el('p','','activity-status');
  status.setAttribute('role','status');
  let cards=[],found=new Set(),opened=[],tries=0,limit=0,finished=false,timer;
  function reset(){
    clearTimeout(timer);
    const level=Number(select.value);
    const pairs=pairCounts[level];
    limit=memoryLimits[level];
    started=false;seconds=pairs*4;
    if(resume?.seconds>0)seconds=resume.seconds;
    clockText();
    board.style.setProperty('--memory-columns',pairs<=8?4:pairs<=10?5:pairs<=15?6:pairs<=20?8:pairs<=24?8:10);
    cards=Array.from({length:pairs*2},(_,i)=>i%pairs);
    for(let i=cards.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [cards[i],cards[j]]=[cards[j],cards[i]];
    }
    found=new Set();opened=[];tries=0;finished=false;
    if(resume){
      cards=resume.cards;found=new Set(resume.found);tries=resume.tries;resume=null;
    }
    board.replaceChildren(...cards.map((id,i)=>{
      const card=button('',()=>turn(i));
      const faces=el('span','','memory-faces');
      faces.setAttribute('aria-hidden','true');
      const front=el('span','','memory-front');
      front.innerHTML=treasureFace(id);
      faces.append(el('span','✧','memory-back'),front);
      card.append(faces);
      return card;
    }));
    draw();
  }
  function finish(won){
    finished=true;
    draw();
    const pairs=cards.length/2;
    showVictory({
      title:won?'모든 보물 발견':seconds<=0?'시간 종료':'남은 시도가 없어요',
      detail:'찾은 짝 '+found.size/2+' / '+pairs+' · 시도 '+tries+' / '+limit,
      kind:won?'win':'loss',icon:won?'💎':'⌛',sound:byId('sound').checked,
      restartMatch:reset,changeDifficulty:()=>openResultSelect(select),againText:'다시 도전',
      question:'같은 난이도로 다시 도전할까요?',reviewText:'카드 살펴보기',
      reward:{puzzle:true,level:select.selectedIndex+1,id:'memory',
        stars:won?1+(tries<=limit-3)+(tries<=memoryStarLimit(pairs)):0},
    });
  }
  function turn(i){
    if(finished||found.has(i)||opened.includes(i)||opened.length===2)return;
    started=true;opened.push(i);
    tapSound('memory');
    if(opened.length===2){
      tries++;
      if(cards[opened[0]]===cards[i]){
        for(const index of opened)found.add(index);
        // 짝을 찾으면 두 카드 위에서 반짝!
        const pair=[...opened];
        setTimeout(()=>{for(const index of pair)burstAt(board.children[index],'match');buzz(15)});
        if(found.size<cards.length)react('match');
        opened=[];
        if(found.size===cards.length||tries===limit){
          const won=found.size===cards.length;
          finished=true;
          timer=setTimeout(()=>finish(won),280);
        }
      }else{
        timer=setTimeout(()=>{
          if(knight()&&Number(select.value)>=12&&tries%3===0){
            const [a,b]=opened;
            [cards[a],cards[b]]=[cards[b],cards[a]];
            for(const k of opened)board.children[k].querySelector('.memory-front').innerHTML=treasureFace(cards[k]);
          }
          opened=[];
          if(tries===limit){finished=true;timer=setTimeout(()=>finish(false),280);}
          draw();
        },1500);
      }
    }
    draw();
  }
  function draw(){
    save.write(finished||tries>=limit?null:{seconds,cards,found:[...found],tries,level:select.value});
    cards.forEach((id,i)=>{
      const card=board.children[i];
      const visible=found.has(i)||opened.includes(i);
      card.disabled=finished;
      card.classList.toggle('card-found',found.has(i));
      card.classList.toggle('card-open',visible);
      card.setAttribute('aria-label',(i+1)+'번 카드'+(visible?' '+treasureName(id):' 뒷면')+(found.has(i)?' 짝 찾음':''));
      card.setAttribute('aria-pressed',String(visible));
    });
    status.textContent=(finished?(found.size===cards.length?'성공 · ':'실패 · '):'')+
      '찾은 짝 '+found.size/2+' / '+cards.length/2+' · 남은 시도 '+(limit-tries)+' / '+limit;
  }
  toolbar.append(wrapper,button('다시 섞기',reset),clock);
  if(resume)select.value=resume.level;
  else select.selectedIndex=slot('memory-level').read()??(knight()?9:0);
  showStageLocks(select,availableStages(profileState().stars,'memory',select.options.length),select.selectedIndex);
  root.append(toolbar,el('p',knight()?'10단계부터 시간 제한 · 13단계부터 매 3번째 시도에서 틀리면 그 두 카드가 바뀝니다.':'카드 두 장을 뒤집으면 시도 1번이에요.'),status,board);
  select.onchange=reset;
  reset();
  return ()=>{clearInterval(tick);clearTimeout(timer);if(!finished)draw()};
}

const rays=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
export function reversiFlips(grid,index,turn){
  if(grid[index])return [];
  const row=index>>3,col=index%8,result=[];
  for(const [dy,dx] of rays){
    const line=[];
    let y=row+dy,x=col+dx;
    while(y>=0&&y<8&&x>=0&&x<8&&grid[y*8+x]===3-turn){line.push(y*8+x);y+=dy;x+=dx}
    if(line.length&&y>=0&&y<8&&x>=0&&x<8&&grid[y*8+x]===turn)result.push(...line);
  }
  return result;
}
function legalReversi(grid,player){
  return grid.flatMap((_,i)=>{
    const flips=reversiFlips(grid,i,player);
    return flips.length?[[i,flips]]:[];
  });
}
const reversiPlan=[[.9,1],[.7,1],[.55,2],[.42,3],[.34,4],[.28,5],[.18,6],[.24,8],[.12,9],[0,10]];
function makeReversi(root){
  const choices=[[0,'가족 · 두 사람'],...Array.from({length:10},(_,i)=>[i+1,'컴퓨터 · Lv.'+(i+1)])];
  const {wrapper,select}=optionSelect('대결 상대',choices);
  const toolbar=el('div','','activity-toolbar'), board=el('div','','reversi-board'), status=el('p','','activity-status');
  status.setAttribute('role','status');
  const turnLabel=el('span','','turn');
  const counts=el('span','','reversi-counts');
  const who=el('span','','reversi-who');
  status.append(turnLabel,counts,who);
  const help=el('input');help.type='checkbox';help.checked=!knight();
  const helpLabel=el('label','둘 곳 알려 주기');helpLabel.append(help);
  const warning=el('p','빨간 점 · 놓으면 상대가 바로 뒤집을 수 있어요.','danger-legend');
  const save=slot("reversi");
  let grid,turn,finished,lastFlips,timer,notice,helped;
  const history=[];
  function reset(){
    clearTimeout(timer);history.length=0;
    grid=Array(64).fill(0);grid[27]=grid[36]=2;grid[28]=grid[35]=1;
    turn=1;finished=false;lastFlips=[];notice='';helped=help.checked;draw();
  }
  function place(i,flips){
    history.push({grid:grid.slice(),turn,lastFlips,notice,helped});
    grid[i]=turn;
    for(const target of flips)grid[target]=turn;
    lastFlips=flips;
    tapSound('reversi');
    // 사람이 한 번에 4개 이상 뒤집으면 축하해요.
    const human=!(Number(select.value)&&turn===2);
    if(human&&flips.length>=4){
      const n=flips.length;
      setTimeout(()=>{burstAt(board.children[i],'combo','+'+n);buzz([15,30,15])});
      react('combo');
    }
    const other=3-turn;
    if(legalReversi(grid,other).length){turn=other;notice='';}
    else if(legalReversi(grid,turn).length)notice=(other===1?'해가':'달이')+' 둘 곳이 없어 차례를 건너뛰었어요. ';
    else finished=true;
    draw();
    if(finished){
      const black=grid.filter(value=>value===1).length;
      const white=grid.filter(value=>value===2).length;
      const vsComputer=Number(select.value)>0;
      const kind=black===white?'draw':vsComputer&&white>black?'loss':'win';
      const title=kind==='draw'?'무승부':vsComputer?(kind==='win'?'승리!':'컴퓨터 승리'):black>white?'해 승리':'달 승리';
      const reason=grid.includes(0)?'양쪽 모두 뒤집을 수 있는 칸이 없어요.':'판에 돌이 모두 찼어요.';
      showVictory({title,detail:reason+' 해 '+black+'개 · 달 '+white+'개',kind,sound:byId('sound').checked,
        restartMatch:reset,changeDifficulty:openSetup,reward:{level:Number(select.value),id:'reversi',
          stars:kind==='win'&&vsComputer?1+(!helped)+(!helped&&black-white>=10):0},
        nextStep:vsComputer?{text:'Lv.'+(Number(select.value)+1)+' 도전',
          available:()=>Boolean(select.options[Number(select.value)+1]),
          go:()=>{select.value=String(Number(select.value)+1);select.dispatchEvent(new Event('change'))}}:undefined});
      if(kind==='win'&&vsComputer){
        const next=select.options[Number(select.value)+1];
        if(next){next.disabled=false;next.textContent=next.textContent.replace(/ · 잠김$/,'');}
      }
    }else if(turn===2&&Number(select.value))timer=setTimeout(computer,420);
  }
  function computer(){
    // 낮은 단계의 달이는 자주 양보해요. [양보할 확률, 평소 실력]
    const [kindness,level]=reversiPlan[Number(select.value)-1], strength=(level-1)/9;
    const candidates=legalReversi(grid,turn);
    if(Math.random()<kindness){
      const corners=[0,7,56,63];
      const quality=([i,flips])=>{
        const next=grid.slice();next[i]=turn;
        for(const f of flips)next[f]=turn;
        const replies=legalReversi(next,3-turn);
        return (corners.includes(i)?20:0)-replies.length-(replies.some(([target])=>corners.includes(target))?8:0)+Math.random();
      };
      const gentle=candidates.map(move=>({move,value:quality(move)})).sort((a,b)=>a.value-b.value)[0];
      if(gentle)place(...gentle.move);
      return;
    }
    const score=([i,flips])=>{
      const next=grid.slice();next[i]=turn;
      for(const f of flips)next[f]=turn;
      const corner=[0,7,56,63].includes(i);
      const replies=legalReversi(next,3-turn);
      let counter=0;
      if(level>=7){
        for(const [target,turned] of replies){
          const cornerReply=[0,7,56,63].includes(target);
          counter=Math.max(counter,(cornerReply?12:0)+turned.length*.6);
        }
      }
      return Math.random()*(1+25*(1-strength)**2)+flips.length*(1-strength*.6)+
        (corner?2+strength*22:0)-replies.length*strength*1.2-counter*Math.max(0,level-6)*.42;
    };
    const best=candidates.map(move=>({move,value:score(move)})).sort((a,b)=>b.value-a.value)[0];
    if(best)place(...best.move);
  }
  function draw(){
    save.write(finished?null:{grid,turn,lastFlips,notice,helped,help:help.checked,level:select.value});
    const legal=new Map(legalReversi(grid,turn));
    const black=grid.filter(i=>i===1).length,white=grid.filter(i=>i===2).length;
    turnLabel.textContent=finished?(black===white?'무승부':black>white?'해 승리':'달 승리'):(turn===1?'해':'달')+' 차례';
    counts.textContent=notice+'해 '+black+' / 달 '+white;
    who.textContent=Number(select.value)?'나는 해, 컴퓨터 '+select.value+'단계는 달':'두 사람이 번갈아 둬요';
    const blocked=finished||turn===2&&Number(select.value)>0;
    const level=Number(select.value);
    warning.hidden=true;
    board.replaceChildren(...grid.map((value,index)=>{
      const flips=legal.get(index);
      const cell=button('',()=>{if(flips&&!blocked)place(index,flips)});
      const hint=!value&&flips&&help.checked&&!blocked;
      let danger=false;
      if(hint&&level>=1&&level<=3){
        const trial=grid.slice();
        trial[index]=turn;
        for(const upside of flips)trial[upside]=turn;
        danger=legalReversi(trial,3-turn).some(([,reply])=>reply.includes(index));
        if(danger)warning.hidden=false;
      }
      if(value||hint){
        const disc=el('span','','reversi-disc');
        disc.classList.add(value===1?'reversi-black':value===2?'reversi-white':'reversi-hint');
        if(lastFlips.includes(index))disc.classList.add('reversi-flip');
        if(danger)disc.classList.add('reversi-danger');
        cell.append(disc);
      }
      cell.setAttribute('aria-label',(index%8+1)+'열 '+((index>>3)+1)+'행 '+(value===1?'해 돌':value===2?'달 돌':hint?'놓을 수 있어요. '+flips.length+'개 뒤집기'+(danger?' · 상대가 바로 뒤집을 수 있어요.':''):'빈 칸'));
      cell.disabled=!flips||blocked;
      return cell;
    }));
  }
  showStageLocks(select,[true,...availableStages(profileState().stars,'reversi',10)],0);
  const setup=el('dialog','','game-menu activity-setup reversi-setup');
  const heading=el('div','','menu-heading'),title=el('h2','새 대국'),grid2=el('div','','opponent-grid');
  title.id='reversiSetupTitle';setup.setAttribute('aria-labelledby',title.id);
  const close=button('×',()=>setup.close());
  close.className='menu-close';close.setAttribute('aria-label','닫기');
  heading.append(title,close);
  const go=button('대국 시작 ›',()=>{
    select.value=grid2.querySelector('input:checked')?.value??select.value;
    setup.close();reset();
  });
  go.className='menu-primary';
  const footer=el('div','','menu-footer');
  footer.append(helpLabel,go);
  wrapper.hidden=true;
  setup.append(heading,el('p','누구와 둘까요?','reversi-ask'),grid2,wrapper,footer);
  const names=['가족','새싹','꼬마 기사','초보 기사','견습 기사','왕국 수비대','숙련 기사','왕실 기사','전략가','마스터','챔피언'];
  function openSetup(){
    grid2.replaceChildren(...[...select.options].map((option,level)=>{
      const card=el('label'),choice=el('input');
      choice.type='radio';choice.name='reversiLevel';choice.value=option.value;
      choice.disabled=option.disabled;choice.checked=option.value===select.value;
      card.append(choice,el('strong',names[level]),el('small',option.disabled?'잠김':level?'컴퓨터 '+level+'단계':'두 사람이 한 화면에서'));
      return card;
    }));
    setup.showModal();
  }
  const start=button('대국 시작',openSetup);
  const focus=button('판 크게 보기',()=>{
    const expanded=root.classList.toggle('activity-board-focus');
    focus.setAttribute('aria-pressed',String(expanded));
    focus.textContent=expanded?'메뉴 보기':'판 크게 보기';
    if(expanded)board.scrollIntoView({block:'center'});
  });
  const stageTop=el('div','','stage-top reversi-stage-top');
  const head=el('div','','stage-heading');
  head.append(byId('activityBack'),byId('activityTitle'));
  const actions=el('div','','stage-actions');
  actions.append(start,focus);
  stageTop.append(head,actions);
  const openView=button('시점 선택',()=>byId('viewPickerOpen').click());
  openView.className='garden-view';
  const undo=button('한 수 무르기',()=>{
    if(!history.length)return;
    clearTimeout(timer);
    let prior=history.pop();
    if(Number(select.value)&&prior.turn===2&&history.length)prior=history.pop();
    ({grid,turn,lastFlips,notice,helped}=prior);
    finished=false;draw();
    if(turn===2&&Number(select.value))timer=setTimeout(computer,420);
  });
  const controls=el('div','','camera activity-controls');
  controls.append(openView,undo,button('처음 배치',reset));
  const intro=root.previousElementSibling;
  intro.prepend(document.querySelector('#gameView .coach-identity').cloneNode(true));
  const legend=document.querySelector('#gameView .legend').cloneNode(true);
  legend.hidden=false;
  const guide=el('div','','reversi-guide');
  intro.before(guide);
  guide.append(intro,legend);
  intro.append(button('루미와 판 위 연습',()=>openBeginnerGuide('reversi')));
  status.className='board-status reversi-status';
  root.append(stageTop,status,board,controls,warning,setup);
  select.onchange=reset;
  help.onchange=()=>{if(help.checked)helped=true;draw()};
  const resume=save.read();
  if(resume){
    ({grid,turn,lastFlips,notice,helped}=resume);
    help.checked=resume.help;select.value=resume.level;if(select.selectedOptions[0]?.disabled)select.value='0';finished=false;draw();
    if(turn===2&&Number(select.value))timer=setTimeout(computer,420);
  }else reset();
  return ()=>clearTimeout(timer);
}

// 모험 지도에서 고른 퍼즐·리버시 단계를 바로 열어요.
document.addEventListener('adventure:activity',({detail:{id,level}})=>{
  openActivity(id);
  const select=id==='reversi'?area.querySelector('.activity-setup select'):area.querySelector('select');
  if(!select)return;
  // 미로·짝맞추기·보석 공방은 0부터, 리버시는 레벨 숫자 그대로예요.
  if(Number(select.value)===(id==='reversi'?level:level-1))return;
  select.value=String(id==='reversi'?level:level-1);
  select.dispatchEvent(new Event('change'));
});

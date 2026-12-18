import {preparePlacementSound,playPlacementSound} from './sound.js';
import {slot} from './journey.js';
import {showVictory,openResultSelect} from './victory.js';
const gems=[
  {name:'루비',symbol:'◆',color:'#fa858b'},
  {name:'비취',symbol:'●',color:'#7fe0a7'},
  {name:'사파이어',symbol:'⬟',color:'#8abfff'},
  {name:'호박',symbol:'▲',color:'#ffd783'},
];
export const names=[
  ['꽃잎 반지','숲의 브로치','물방울 귀걸이','햇살 단추','딸기 펜던트','새싹 빗','별빛 단추','꿀빛 팔찌'],
  ['산호 목걸이','정원의 팔찌','호수의 왕관','해바라기 장식','벽난로 등불','잎사귀 왕홀','달빛 상자','황금 나침반'],
  ['여명의 왕관','숲의 보물함','하늘빛 왕홀','한낮의 등불','장미의 왕홀','봄의 관','바다의 등불','왕실의 해시계'],
];
const recipes=[
  [[0,1,1,0],[0,2,0,1]],
  [[0,2,2,1],[1,0,3,2]],
  [[2,3,2,1],[0,3,3,3]],
];
const goal=12, roundLimit=24, walletLimit=7;
const empty=()=>[0,0,0,0];
const total=pool=>pool.reduce((sum,count)=>sum+count,0);
const label=index=>gems[index].name;
const levelNames=['입문','기본','도전'];

export function createWorkshop(random=Math.random){
  const decks=names.map((tier,t)=>tier.map((name,i)=>{
    const color=i%4, recipe=recipes[t][Math.floor(i/4)];
    return {id:t*8+i,name,color,cost:recipe.map((_,g)=>recipe[(g-color+4)%4]),points:[i<4?0:1,i<4?2:3,i<4?4:5][t]};
  }));
  for(const deck of decks){
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
  }
  const market=decks.map(deck=>[deck.pop(),deck.pop()]);
  const players=Array.from({length:2},()=>({tokens:empty(),discounts:empty(),points:0,reserved:null}));
  return {players,market,decks,bank:[6,6,6,6],turn:0,round:1,done:false,last:null};
}
export function payment(player,card){
  return card.cost.map((cost,i)=>Math.max(0,cost-player.discounts[i]));
}
function deficit(tokens,cost){
  return total(cost.map((need,i)=>Math.max(0,need-tokens[i])));
}
export function workshopMoves(state){
  if(state.done)return [];
  const player=state.players[state.turn], moves=[];
  const cards=state.market.flat().filter(Boolean);
  for(const card of [...cards,player.reserved].filter(Boolean)){
    if(deficit(player.tokens,payment(player,card))===0)moves.push({kind:'buy',id:card.id});
  }
  if(!player.reserved)for(const card of cards)moves.push({kind:'reserve',id:card.id});
  const available=state.bank.map((count,i)=>count?i:-1).filter(i=>i!==-1);
  const room=walletLimit-total(player.tokens);
  if(room>=2&&available.length>=2){
    for(const a of available)for(const b of available)if(b>a)moves.push({kind:'collect',gems:[a,b]});
  }else if(room>0){
    for(const a of available)moves.push({kind:'collect',gems:[a]});
  }else{
    for(const a of available)for(let give=0;give<gems.length;give++){
      if(a!==give&&player.tokens[give]>0)moves.push({kind:'trade',gems:[a],give});
    }
  }
  return moves.length?moves:[{kind:'pass'}];
}
const moveKey=({kind,id,gems,give})=>[kind,id,gems?.join(','),give].join(':');
function findCard(state,move){
  const reserved=state.players[state.turn].reserved;
  return reserved?.id===move.id?reserved:state.market.flat().find(card=>card?.id===move.id);
}
export function applyWorkshopMove(state,requested){
  const move=workshopMoves(state).find(option=>moveKey(option)===moveKey(requested));
  if(!move)return false;
  const player=state.players[state.turn];
  const card=findCard(state,move);
  if(card){
    if(player.reserved===card)player.reserved=null;
    else for(const [tier,row] of state.market.entries()){
      const slot=row.indexOf(card);
      if(slot>=0)row[slot]=state.decks[tier].pop()??null;
    }
    if(move.kind==='buy'){
      payment(player,card).forEach((cost,i)=>{player.tokens[i]-=cost;state.bank[i]+=cost});
      (player.collection??=[]).push(card);
      player.discounts[card.color]++;
      player.points+=card.points;
    }else player.reserved=card;
  }
  if(move.kind==='trade'){player.tokens[move.give]--;state.bank[move.give]++}
  for(const i of move.gems??[]){state.bank[i]--;player.tokens[i]++}
  state.last={move,card};
  if(state.turn===1){
    state.done=state.players.some(p=>p.points>=goal)||state.round>=roundLimit;
    if(!state.done)state.round++;
  }
  state.turn=1-state.turn;
  return true;
}
export function chooseWorkshopMove(state,level,random=Math.random){
  const player=state.players[state.turn], rival=state.players[1-state.turn];
  const cards=[...state.market.flat(),player.reserved].filter(Boolean);
  const plans=cards.map(card=>({card,cost:payment(player,card)}));
  function planValue(tokens){
    return Math.max(0,...plans.map(({card,cost})=>(2.5+card.points*.55)/(1+deficit(tokens,cost))));
  }
  const before=planValue(player.tokens);
  const moves=workshopMoves(state);
  function evaluate(move){
    const card=findCard(state,move);
    if(move.kind==='buy'){
      const future=plans.filter(plan=>plan.card.cost[card.color]>player.discounts[card.color]).length;
      const completes=player.points+card.points>=goal;
      return {score:4+card.points*(level===2?2.2:1.4)+future*.43+(completes?20:0),
        why:card.points?'명성을 얻고 다음 구매에도 쓸 할인을 확보했어요.':'앞으로 여러 카드에 쓸 할인을 먼저 확보했어요.'};
    }
    if(move.kind==='reserve'){
      const closes=deficit(player.tokens,payment(player,card));
      const rivalCanBuy=deficit(rival.tokens,payment(rival,card))<=1;
      return {score:level===2&&rivalCanBuy&&closes<=2?3.6+card.points*.65:0,
        why:'다음에 살 수 있도록 시장에서 카드를 미리 확보했어요.'};
    }
    const next=player.tokens.slice();
    if(move.kind==='trade')next[move.give]--;
    for(const i of move.gems??[])next[i]++;
    return {score:(move.gems?.length??0)*.65+(planValue(next)-before)*(level===2?4:2),
      why:move.kind==='pass'?'시장과 보석 더미에 지금 할 수 있는 행동이 없어요.':'구매에 부족한 색을 채우고 다음 수를 준비했어요.'};
  }
  return moves.map(move=>({...evaluate(move),move,noise:random()*(level===0?5:level===1?1.7:.2)}))
    .sort((a,b)=>b.score+b.noise-a.score-a.noise)[0];
}
const make=(tag,text='',className='')=>{
  const node=document.createElement(tag);
  node.textContent=text;
  if(className)node.className=className;
  return node;
};
function button(text,action,disabled=false){
  const node=make('button',text);
  node.type='button';node.onclick=action;node.disabled=disabled;
  return node;
}
function coin(i,n){
  const coin=make('span','','mint coin'+i);
  coin.style.setProperty('--ink',gems[i].color);
  coin.append(make('i',gems[i].symbol),make('b',String(n)));
  coin.setAttribute('aria-label',label(i)+' '+n+'개');
  return coin;
}
function gemList(counts,onlyPresent=false){
  const list=make('div','','workshop-gems');
  counts.forEach((count,i)=>{
    if(onlyPresent&&!count)return;
    list.append(coin(i,count));
  });
  if(!list.childNodes.length)list.append(make('span','보석 없이 구매 가능'));
  return list;
}
function describe({move,card}){
  if(move.kind==='buy')return card.name+' 구매';
  if(move.kind==='reserve')return card.name+' 예약';
  if(move.kind==='pass')return '패스';
  const collect=move.gems.map(label).join('·');
  return move.kind==='trade'?label(move.give)+'을 돌려주고 '+collect+' 받기':collect+' 받기';
}
export function makeGemWorkshop(root){
  const save=slot('workshop');
  let state, timer, level=0, selected=[], lastComputer='';
  const tools=make('div','','activity-toolbar');
  const levelLabel=make('label','컴퓨터 난이도');
  const select=make('select');
  levelNames.forEach((name,i)=>select.add(new Option(name,i)));
  levelLabel.append(select);
  tools.append(levelLabel,button('새 연습',()=>{
    clearTimeout(timer);
    level=Number(select.value);state=createWorkshop();selected=[];lastComputer='';render();
  }));
  const rules=make('details','','workshop-rules');
  rules.append(make('summary','연습 규칙 보기'),make('p','매 차례 보석 받기, 카드 구매, 카드 예약 중 한 가지를 하세요. 보석은 서로 다른 색으로 2개까지 받으며, 7개를 모으면 다른 색과 1개를 바꿀 수 있어요. 구매한 카드의 색은 그 색 보석 비용을 계속 1개씩 줄여 줘요. 예약 카드는 1장까지 보관할 수 있어요. 명성 12점에 닿거나 24라운드가 끝나면, 같은 횟수만큼 행동한 뒤 점수가 높은 쪽이 이겨요.'));
  const status=make('p','','activity-status');
  status.setAttribute('role','status');
  const computer=make('p','','workshop-computer');
  computer.setAttribute('aria-live','polite');
  const table=make('div','','workshop-table');
  root.append(tools,rules,status,computer,table);
  const resume=save.read();
  state=resume?.state??createWorkshop();
  level=resume?.level??0;select.value=String(level);
  lastComputer=resume?.lastComputer??'';
  select.onchange=()=>{level=Number(select.value);render()};
  function act(move){
    const player=state.turn;
    const card=findCard(state,move);
    const hand='.workshop-hand:nth-child('+(player+1)+')';
    const bank='.workshop-bank';
    const flights=[];
    function lift(from,to){
      const source=table.querySelector(from);
      if(source)flights.push([source.cloneNode(true),source.getBoundingClientRect(),to]);
    }
    for(const i of move.gems??[])lift(bank+' .coin'+i,hand+' .coin'+i);
    if(move.kind==='trade')lift(hand+' .coin'+move.give,bank+' .coin'+move.give);
    if(card){
      lift('[data-piece="'+card.id+'"]',move.kind==='reserve'&&!player?'.workshop-reserved':hand);
      if(move.kind==='buy')payment(state.players[player],card).forEach((n,i)=>{
        if(n)lift(hand+' .coin'+i,bank+' .coin'+i);
      });
    }
    if(!applyWorkshopMove(state,move))return false;
    if(document.getElementById('sound').checked)Promise.resolve(preparePlacementSound()).then(()=>playPlacementSound(card?'memory':'reversi')).catch(()=>{});
    if(document.getElementById('motion').checked&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
      requestAnimationFrame(()=>flights.forEach(([node,rect,to],i)=>{
        const target=table.querySelector(to)?.getBoundingClientRect();
        if(!target||!root.isConnected)return;
        node.setAttribute('aria-hidden','true');
        node.inert=true;
        Object.assign(node.style,{position:'fixed',width:rect.width+'px',height:rect.height+'px',top:rect.top+'px',left:rect.left+'px',zIndex:9000,pointerEvents:'none'});
        document.body.append(node);
        const x=target.left-rect.left+(target.width-rect.width)/2,y=target.top-rect.top+(target.height-rect.height)/2;
        node.animate([{transform:'scale(1)'},{transform:'translate('+x/2+'px,'+(y/2-36)+'px) scale(1.12)'},{transform:'translate('+x+'px,'+y+'px) scale(.42)',opacity:.3}],
          {duration:390,delay:i*45,easing:'ease-in-out',fill:'both'}).onfinish=()=>node.remove();
      }));
    return true;
  }
  function play(move){
    if(state.turn!==0||!act(move))return;
    selected=[];
    render();
    schedule();
  }
  function schedule(){
    timer=setTimeout(()=>{
      const choice=chooseWorkshopMove(state,level);
      if(!act(choice.move))return;
      lastComputer='컴퓨터 · '+describe(state.last)+'. '+choice.why;
      render();
      if(state.done){
        const [a,b]=state.players.map(p=>p.points);
        showVictory({title:status.textContent,detail:'내 명성 '+a+' · 컴퓨터 '+b,kind:a===b?'draw':a>b?'win':'loss',
          sound:document.getElementById('sound').checked,restartMatch:()=>tools.querySelector('button').click(),
          changeDifficulty:()=>{tools.querySelector('button').click();openResultSelect(select)}});
      }
    },760);
  }
  function renderCard(card,moves,reserved=false){
    const box=make('article','','workshop-card');
    box.dataset.piece=card.id;
    const buy=moves.find(m=>m.kind==='buy'&&m.id===card.id);
    const reserve=moves.find(m=>m.kind==='reserve'&&m.id===card.id);
    const cost=payment(state.players[0],card);
    const art=button('',()=>{
      const dialog=make('dialog','','assay');
      const close=button('닫기',()=>dialog.close());
      const pay=button('구매',()=>{dialog.close();play(buy)},!buy);
      const picture=art.cloneNode(true);
      picture.disabled=true;
      const need=cost.map((v,i)=>Math.max(0,v-state.players[0].tokens[i]));
      dialog.append(picture,make('h3',card.name+(level>=2?' · 명성 '+card.points+'점':'')));
      if(level>0)dialog.append(make('p','구매 후 '+label(card.color)+' 보석이 하나 덜 필요해요.'));
      dialog.append(make('p','지금 필요한 보석'),gemList(cost,true));
      if(total(need))dialog.append(make('p','부족한 토큰'),gemList(need,true));
      dialog.append(pay);
      if(!reserved)dialog.append(button('예약',()=>{dialog.close();play(reserve)},!reserve));
      dialog.append(close);
      dialog.onclose=()=>dialog.remove();
      root.append(dialog);dialog.showModal();
    });
    art.className='jewel-art';
    art.disabled=state.turn!==0||state.done;
    art.setAttribute('aria-label',card.name+' 상세 보기');
    art.style.backgroundPosition=(card.id%6*20)+'% '+(Math.floor(card.id/6)*100/3)+'%';
    if(level>=2)art.append(make('strong','★ '+card.points));
    if(level>=1)art.append(coin(card.color,'−1'));
    box.classList.toggle('affordable',!!buy);
    const actions=make('div','','workshop-actions');
    actions.append(button('구매',()=>play(buy),!buy));
    if(!reserved)actions.append(button('예약',()=>play(reserve),!reserve));
    box.append(art,make('h4',card.name),gemList(cost,true),actions);
    return box;
  }
  function render(){
    save.write(state.done?null:{state,level,lastComputer});
    const [me,ai]=state.players;
    const moves=state.turn===0?workshopMoves(state):[];
    status.textContent=state.done?(me.points===ai.points?'무승부':me.points>ai.points?'내 승리!':'컴퓨터 승리')
      :levelNames[level]+' · 라운드 '+state.round+' / '+roundLimit+' · '+(state.turn===0?'내 차례':'컴퓨터가 생각하고 있어요');
    if(!state.done&&level===0&&state.turn===0)status.textContent+=' · '+(moves.some(m=>m.kind==='buy')?'구매가 켜진 카드를 골라 보세요':moves.some(m=>m.kind==='trade')?'필요한 보석으로 바꿔 보세요':selected.length?'서로 다른 토큰을 골라 받으세요':'카드 그림을 누르면 비용을 비교할 수 있어요');
    computer.textContent=lastComputer;
    computer.hidden=!lastComputer;
    table.replaceChildren();
    const hands=make('div','','workshop-hands');
    for(const [i,player] of state.players.entries()){
      const panel=make('section','','workshop-hand');
      panel.append(make('h3',(i===0?'내 공방':'컴퓨터 공방')+(level>=2?' · '+player.points+' / '+goal+'점':'')),
        make('p','보유 보석 '+total(player.tokens)+' / '+walletLimit),gemList(player.tokens));
      if(level>=1)panel.append(make('p','같은 색 카드를 살 때 아끼는 보석'),gemList(player.discounts));
      if(i===1&&player.reserved)panel.append(make('p','예약 · '+player.reserved.name));
      if(player.collection?.length){
        const fan=make('div','','collection');
        for(const card of player.collection){
          const thumb=button('',()=>{
            const d=make('dialog','','assay');
            const art=thumb.cloneNode();
            art.className='treasure-face';art.disabled=true;
            d.append(art,make('h3',card.name+' · 명성 '+card.points+'점'),make('p',label(card.color)+' 영구 할인 +1'),button('닫기',()=>d.close()));
            d.onclose=()=>d.remove();root.append(d);d.showModal();
          });
          thumb.className='treasure-face';
          thumb.setAttribute('aria-label','구매한 '+card.name);
          thumb.style.backgroundPosition=(card.id%6*20)+'% '+(Math.floor(card.id/6)*100/3)+'%';
          fan.append(thumb);
        }
        panel.append(fan);
      }
      hands.append(panel);
    }
    if(level===0){
      const opponent=hands.children[1];
      const more=make('details','','workshop-more');
      more.append(make('summary','컴퓨터 공방과 점수'),
        make('p','내 명성 '+me.points+'점 · 컴퓨터 '+ai.points+'점 (목표 '+goal+'점)'),opponent);
      hands.append(more);
      table.append(make('p','금고에서 보석을 모아요. 필요한 보석이 다 모이면 카드의 구매를 눌러요.','workshop-intro-steps'));
    }else if(level===1){
      const more=make('details','','workshop-more');
      more.append(make('summary','명성 점수'),make('p','내 명성 '+me.points+'점 · 컴퓨터 '+ai.points+'점 (목표 '+goal+'점)'));
      table.append(more);
    }
    table.append(hands);
    if(me.reserved){
      const section=make('section','','workshop-reserved');
      section.append(make('h3','내 예약 카드'),renderCard(me.reserved,moves,true));
      table.append(section);
    }
    const bank=make('section','','workshop-bank');
    bank.append(make('h3','토큰 금고'));
    if(!state.done&&state.turn===0){
      const collects=moves.filter(move=>move.kind==='collect');
      const trades=moves.filter(move=>move.kind==='trade');
      const actions=make('div','','workshop-actions');
      if(collects.length){
        const count=collects[0].gems.length;
        const colors=[0,1,2,3];
        for(const i of colors){
          const checked=selected.includes(i);
          const pick=button(label(i),()=>{
            selected=checked?selected.filter(g=>g!==i):[...selected,i];
            render();
            table.querySelector('[data-gem="'+i+'"]')?.focus({preventScroll:true});
          },!state.bank[i]||(!checked&&selected.length>=count));
          pick.prepend(coin(i,state.bank[i]));
          pick.dataset.gem=i;
          pick.style.setProperty('--gem-color',gems[i].color);
          pick.setAttribute('aria-pressed',String(checked));
          actions.append(pick);
        }
        const confirmed=collects.find(move=>move.gems.length===selected.length&&move.gems.every(i=>selected.includes(i)));
        actions.append(button('선택한 보석 받기',()=>play(confirmed),!confirmed));
      }else if(trades.length){
        bank.append(gemList(state.bank));
        const exchange=make('select');
        exchange.setAttribute('aria-label','바꿀 보석');
        trades.forEach((move,i)=>exchange.add(new Option(label(move.give)+' → '+label(move.gems[0]),i)));
        actions.append(exchange,button('보석 바꾸기',()=>play(trades[Number(exchange.value)])));
      }else if(moves.some(move=>move.kind==='pass')){
        actions.append(button('패스',()=>play({kind:'pass'})));
      }
      bank.append(actions);
    }
    if(state.done||state.turn===1)bank.append(gemList(state.bank));
    table.append(bank);
    state.market.forEach((row,tier)=>{
      if(row.every(card=>!card))return;
      const section=make('section','','workshop-market');
      section.append(make('h3',['Ⅰ  소품','Ⅱ  장신구','Ⅲ  왕실 주문'][tier]+(level>=2?'  ·  덱 '+state.decks[tier].length:'')));
      const shelf=make('div','','workshop-shelf');
      row.filter(Boolean).forEach(card=>shelf.append(renderCard(card,moves)));
      section.append(shelf);
      table.append(section);
    });
  }
  render();
  if(state.turn===1)schedule();
  return ()=>clearTimeout(timer);
}

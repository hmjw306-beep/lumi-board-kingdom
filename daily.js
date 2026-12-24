// 오늘의 퍼즐: 하루에 한 문제. 짝수 날은 체스 한 수 체크메이트, 홀수 날은 오목 한 수로 다섯 잇기.
// 같은 날에는 모든 아이가 같은 문제를 받아요. 보상은 아이마다 하루 한 번이에요.
import {Chess} from './vendor/chess.js';
import {state,saveState,today,toast,collectStickers,leaveOtherScreens,weeklyEvent,announceWeekly} from './kingdom.js';
import {clayPiece} from './rule-demo.js';
import {speakLumi,stopLumi} from './lumi.js';
import {playVictorySound,preparePlacementSound,playPlacementSound} from './sound.js';

const byId=id=>document.getElementById(id);
// 모두 체스 규칙 엔진으로 '한 수에 체크메이트가 있다'는 것을 확인한 국면이에요.
const CHESS_PUZZLES=[
  {fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',tip:'흑 킹이 자기 폰들 때문에 도망갈 곳이 없어요. 맨 윗줄을 노려 봐요.'},
  {fen:'4k3/8/4K3/8/8/8/8/R7 w - - 0 1',tip:'백 킹이 흑 킹 앞을 막고 있어요. 룩으로 맨 윗줄을 공격해 봐요.'},
  {fen:'k7/8/1K6/8/8/8/8/7Q w - - 0 1',tip:'흑 킹은 구석에 있어요. 퀸으로 킹이 숨을 칸을 모두 막아 봐요.'},
  {fen:'7k/R7/8/8/8/8/8/1R4K1 w - - 0 1',tip:'룩 하나는 일곱째 줄을 지키고 있어요. 다른 룩은 어디로 갈까요?'},
  {fen:'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1',tip:'비숍과 퀸이 함께 노리는 약한 칸이 있어요.'},
  {fen:'7k/8/6K1/8/8/8/8/Q7 w - - 0 1',tip:'백 킹이 흑 킹 가까이 와 있어요. 퀸이 킹을 도와줄 수 있어요.'},
  {fen:'6k1/5ppp/8/8/8/8/5PPP/1Q4K1 w - - 0 1',tip:'흑 킹 앞의 폰들이 오히려 길을 막고 있어요.'},
  {fen:'k7/6R1/8/8/8/8/8/5R1K w - - 0 1',tip:'룩 두 개가 사다리처럼 함께 움직여요.'},
  {fen:'kr6/pp6/8/1N6/8/8/8/6K1 w - - 0 1',tip:'흑 킹이 자기 말에 둘러싸여 있어요. 나이트는 말을 뛰어넘어요!'},
  {fen:'6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',tip:'나이트 한 마리로 끝낼 수 있어요. 숨 막힌 킹을 찾아봐요.'},
  {fen:'7k/7p/5N2/8/8/8/8/6RK w - - 0 1',tip:'나이트가 지키는 칸으로 룩이 들어가면 어떻게 될까요?'},
  {fen:'3k4/3P4/3K4/8/8/8/8/7R w - - 0 1',tip:'폰과 킹이 흑 킹을 붙잡고 있어요. 룩의 차례예요.'},
  {fen:'rnbqkbnr/ppppp2p/5p2/6p1/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',tip:'흑이 킹 옆의 폰을 너무 많이 움직였어요. 퀸이 비스듬히 갈 수 있어요.'},
  {fen:'7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',tip:'체크메이트가 되는 칸이 여러 개예요. 하나만 찾으면 돼요!'},
  // 아래 56문제는 체스 규칙 엔진으로 '흑은 체크가 아니고, 백의 체크메이트 수가 1~2개'인 것만 골라 만든 국면이에요.
  {fen:'5R2/8/8/8/1R6/8/8/k1K5 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'k7/p2R4/8/8/8/8/6K1/2Q5 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'5K2/7k/8/8/8/8/6Q1/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'1k6/ppp5/2Q5/8/5K2/8/5B2/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/4N3/8/8/8/4Q3/k1K5/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'1k6/5R2/8/3R4/8/4K3/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'8/8/2N5/2R5/k7/1NK5/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'1k6/pppR2K1/R7/8/8/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'3k4/2ppp3/8/8/8/6QK/3N4/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'7k/6pp/8/8/8/8/3Q4/K7 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/3K4/8/8/8/2Q5/6R1/3k4 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/3R4/8/5K2/8/8/5Q2/7k w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'8/8/2Q5/B4K1k/8/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/K7/3B4/5B2/1N6/8/8/k7 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 비숍의 긴 대각선을 살펴봐요.'},
  {fen:'k7/8/1R6/8/8/8/3R4/1K6 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'6k1/5ppp/8/8/1K6/4Q3/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'3k4/2ppp3/8/8/8/6R1/8/6K1 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'6k1/5ppp/8/4N3/8/2N5/3R2K1/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'k7/pp6/8/4B3/8/8/5R2/6K1 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'k7/pp6/5N2/8/4K3/8/7Q/8 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'k7/ppR5/8/6K1/8/8/8/8 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'k7/pp6/8/8/8/4K3/Q1R5/8 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'4k3/2Rppp2/8/8/1R6/8/8/4K3 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'7Q/8/8/8/8/2K5/8/2k5 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'4k3/2Q1pp2/8/8/8/N3K3/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'1K1k4/3pp3/8/6R1/8/1Q6/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'3k4/6R1/5K2/4Q3/8/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/8/1R6/8/8/2K5/R7/4k3 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'k7/8/8/1R6/3K4/8/8/4Q3 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'K6k/1N3Qpp/8/8/8/8/8/8 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'7k/1R6/8/5R2/8/8/7K/8 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'8/5K1k/8/8/8/8/5RR1/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'1k6/ppp5/8/8/8/3R4/4K3/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'6k1/1RN2ppp/8/6N1/8/8/3K4/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'3R4/8/8/4N3/2N2K1k/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'8/8/8/8/8/K7/3Q4/1k6 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/8/3N4/8/8/5K2/1R4N1/5k2 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'1k6/ppp5/8/1QK5/8/8/3N4/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'6Q1/8/8/2B5/8/3K4/8/7k w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/8/7k/8/6Q1/2K5/R7/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'8/Q7/8/7k/N4K2/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'1Q6/8/8/8/k7/8/2RK4/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'1k6/p1p3N1/K1Q5/8/8/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/8/N7/8/1R6/7K/8/7k w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'1k6/pppR4/8/8/8/5K2/8/6R1 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'6K1/1R6/8/8/k7/8/3R4/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'k7/pp6/8/8/5Q2/8/8/4K3 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'B7/k5K1/8/8/8/8/6Q1/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'7k/6pp/8/8/1Q6/8/5B2/3K4 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'8/4N3/k1K1Q3/8/8/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'3k4/8/2KB4/8/1Q6/8/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.'},
  {fen:'6R1/8/7k/8/8/3R4/3K4/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'8/5R2/3B4/8/8/5K1k/8/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'8/8/5K1k/8/4B3/8/3R4/8 w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'3k4/8/3K4/8/8/8/8/7R w - - 0 1',tip:'흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
  {fen:'K6k/6pp/4R3/8/8/8/7Q/8 w - - 0 1',tip:'흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.'},
];
const GLYPH={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const NAME={k:'킹',q:'퀸',r:'룩',b:'비숍',n:'나이트',p:'폰'};

// ---------- 오늘의 문제 고르기 ----------
function dayNumber(){const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)}
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function todaysPuzzle(){return puzzleFor(dayNumber())}
// 연습 문제: 오늘 퍼즐을 푼 뒤 보석 없이 더 풀 수 있어요. 앞으로 나올 오늘의 퍼즐과 겹치지 않게 다른 번호를 써요.
function practicePuzzle(k){
  if(k%2===0)return {type:'chess',...CHESS_PUZZLES[(Math.floor(dayNumber()/2)+23+k*7)%CHESS_PUZZLES.length]};
  return {type:'gomoku',...makeGomoku(900001+k*2)};
}
function puzzleFor(n){
  if(n%2===0)return {type:'chess',...CHESS_PUZZLES[(n/2)%CHESS_PUZZLES.length]};
  return {type:'gomoku',...makeGomoku(n)};
}

const SIZE=9, DIRS=[[0,1],[1,0],[1,1],[1,-1]];
const inside=(r,c)=>r>=0&&c>=0&&r<SIZE&&c<SIZE;
function runAt(grid,r,c,color){
  return Math.max(...DIRS.map(([dr,dc])=>{
    let n=1;
    for(const s of [1,-1]){let y=r+dr*s,x=c+dc*s;while(inside(y,x)&&grid[y*SIZE+x]===color){n++;y+=dr*s;x+=dc*s}}
    return n;
  }));
}
export function winningPoints(grid){
  return grid.flatMap((v,i)=>{
    if(v)return [];
    grid[i]=1;const win=runAt(grid,Math.floor(i/SIZE),i%SIZE,1)>=5;grid[i]=0;
    return win?[i]:[];
  });
}
/** 흑돌 넷이 한 줄(빈칸 하나 포함)에 있고, 한 수로 다섯을 만드는 9×9 국면을 만들어요. */
function makeGomoku(n){
  for(let attempt=0;;attempt++){
    const rand=rng(n*31+attempt), pick=k=>Math.floor(rand()*k);
    const grid=Array(SIZE*SIZE).fill(0);
    const [dr,dc]=DIRS[pick(4)];
    const r0=dr?pick(SIZE-4):pick(SIZE), c0=dc===1?pick(SIZE-4):dc===-1?4+pick(SIZE-4):pick(SIZE);
    const line=Array.from({length:5},(_,k)=>(r0+dr*k)*SIZE+(c0+dc*k));
    const gap=pick(5);
    line.forEach((cell,k)=>{if(k!==gap)grid[cell]=1});
    // 같은 줄 연장선에는 돌을 두지 않아 이미 다섯이 되는 일을 막아요.
    const near=new Set();
    for(let k=-2;k<7;k++){const y=r0+dr*k,x=c0+dc*k;if(inside(y,x))near.add(y*SIZE+x)}
    const free=()=>{for(;;){const i=pick(SIZE*SIZE);if(!grid[i]&&!near.has(i))return i}};
    for(let k=0;k<5;k++)grid[free()]=2;
    for(let k=0;k<2;k++)grid[free()]=1;
    const wins=winningPoints(grid);
    const blackFive=grid.some((v,i)=>v===1&&runAt(grid,Math.floor(i/SIZE),i%SIZE,1)>=5);
    if(wins.length&&!blackFive)return {grid,line:line.filter((_,k)=>k!==gap),tip:'흑돌 네 개가 한 줄로 서 있는 곳이 있어요. 한 수로 다섯을 이어 봐요!'};
  }
}

// ---------- 창 ----------
const dialog=document.createElement('dialog');
dialog.className='game-menu daily-menu';
dialog.setAttribute('aria-labelledby','dailyTitle');
dialog.innerHTML=`
  <div class="menu-heading"><div><p class="menu-caption" data-date></p><h2 id="dailyTitle"></h2></div><button type="button" class="menu-close" aria-label="닫기" data-close>×</button></div>
  <p class="daily-goal" data-goal></p>
  <div class="daily-board" data-board></div>
  <p class="daily-status" role="status" data-status></p>
  <div class="daily-done" data-done hidden></div>
  <div class="menu-footer"><button type="button" data-hint>💡 힌트</button><button type="button" data-restart>처음부터</button><button type="button" data-practice hidden>🧩 연습 문제</button></div>`;
document.body.append(dialog);
const boardEl=dialog.querySelector('[data-board]');
const statusEl=dialog.querySelector('[data-status]');
dialog.querySelector('[data-close]').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>stopLumi());
let puzzle, game, grid, selected=null, hintLevel=0, wrong=0, solved=false, locked=false, practice=null, practiceCount=0;

const sound=()=>byId('sound')?.checked;
function say(text,readAloud=true){
  statusEl.textContent=text;
  if(readAloud&&dialog.open&&sound()&&text!=='정답!')speakLumi(text);
}

function start(mode){
  practice=mode==='practice'?practiceCount:mode==='again'?practice:null;
  puzzle=practice==null?todaysPuzzle():practicePuzzle(practice);
  dialog.classList.toggle('practice',practice!=null);
  selected=null;hintLevel=0;wrong=0;solved=false;locked=false;
  dialog.querySelector('[data-done]').hidden=true;
  dialog.querySelector('[data-hint]').disabled=false;
  const practiceButton=dialog.querySelector('[data-practice]');
  practiceButton.hidden=!(practice!=null||st().daily.last===today());
  practiceButton.textContent=practice!=null?'🧩 다른 문제':'🧩 연습 문제';
  const d=new Date();
  dialog.querySelector('[data-date]').textContent=practice!=null?'🧩 연습 문제 '+(practice+1)+' · 보석 없이 실력 쌓기':'🧩 오늘의 퍼즐 · '+(d.getMonth()+1)+'월 '+d.getDate()+'일';
  if(puzzle.type==='chess'){
    game=new Chess(puzzle.fen);
    dialog.querySelector('#dailyTitle').textContent='한 수로 체크메이트!';
    dialog.querySelector('[data-goal]').textContent='백 차례예요. 백 기물을 눌러 고르고, 흑 킹이 도망갈 수 없게 만드는 칸을 눌러요.';
  }else{
    grid=[...puzzle.grid];
    dialog.querySelector('#dailyTitle').textContent='한 수로 다섯 잇기!';
    dialog.querySelector('[data-goal]').textContent='흑 차례예요. 흑돌 하나를 놓아 다섯 개를 한 줄로 이어요.';
  }
  boardEl.dataset.type=puzzle.type;
  const notice=practice!=null?'연습 문제예요. 천천히 풀어 봐요.':
    st().daily.last===today()?'오늘 퍼즐은 이미 풀었어요! 다시 풀어 봐도 좋아요.':null;
  say(notice??'천천히 생각해 봐요. 막히면 힌트를 눌러요.',false);
  dialog.dataset.voiceIntro=puzzle.type==='chess'
    ?'오늘의 퍼즐이야. 한 수로 체크메이트! 백 차례야. 백 기물을 눌러 고르고, 흑 킹이 도망갈 수 없게 만드는 칸을 눌러 봐.'
    :'오늘의 퍼즐이야. 한 수로 다섯 잇기! 흑 차례야. 흑돌 하나를 놓아 다섯 개를 한 줄로 이어 봐.';
  draw();
  if(sound())speakLumi(notice??dialog.dataset.voiceIntro);
}
const st=()=>state();

function draw(){
  if(puzzle.type==='chess')drawChess();else drawGomoku();
}
function drawChess(){
  const files='abcdefgh';
  const targets=selected?new Set(game.moves({square:selected,verbose:true}).map(m=>m.to)):new Set();
  const hint=hintLevel?mateMove():null;
  const cells=[];
  for(let rank=8;rank>=1;rank--)for(let f=0;f<8;f++){
    const sq=files[f]+rank, piece=game.get(sq);
    const b=document.createElement('button');
    b.type='button';
    b.className='sq '+((f+rank)%2?'light':'dark');
    if(piece){
      const p=document.createElement('span');
      p.className='piece '+piece.color;
      clayPiece(p,(piece.color==='w'?{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'}:GLYPH)[piece.type]);
      b.append(p);
    }
    // 칸 이름(a~h, 1~8)을 판 가장자리에 작게 보여 줘요.
    if(f===0)b.append(Object.assign(document.createElement('i'),{className:'coord rank',textContent:String(rank),ariaHidden:'true'}));
    if(rank===1)b.append(Object.assign(document.createElement('i'),{className:'coord file',textContent:files[f],ariaHidden:'true'}));
    if(sq===selected)b.classList.add('selected');
    if(targets.has(sq))b.classList.add(piece?'capture':'target');
    if(hint&&sq===hint.from)b.classList.add('hint');
    if(hint&&hintLevel>1&&sq===hint.to)b.classList.add('hint-to');
    b.setAttribute('aria-label',sq+' '+(piece?(piece.color==='w'?'백 ':'흑 ')+NAME[piece.type]:'빈 칸')+(targets.has(sq)?' · 갈 수 있어요':''));
    b.onclick=()=>tapChess(sq);
    cells.push(b);
  }
  boardEl.replaceChildren(...cells);
}
function mateMove(){
  return game.moves({verbose:true}).find(m=>{game.move(m);const ok=game.isCheckmate();game.undo();return ok});
}
function tapChess(sq){
  if(locked||solved)return;
  const piece=game.get(sq);
  if(selected&&selected!==sq){
    const move=game.moves({square:selected,verbose:true}).find(m=>m.to===sq);
    if(move){play(move);return}
  }
  selected=piece&&piece.color==='w'&&sq!==selected?sq:null;
  if(selected&&!game.moves({square:selected}).length){
    const topic=piece.type==='n'?'나이트는':NAME[piece.type]+'은';
    say(topic+' 지금 움직일 수 없어요. 다른 기물을 골라 봐요.');
    selected=null;
  }
  draw();
}
function play(move){
  game.move({from:move.from,to:move.to,promotion:'q'});
  selected=null;
  if(sound()){preparePlacementSound();playPlacementSound('chess')}
  if(game.isCheckmate()){draw();success();return}
  wrong++;
  locked=true;
  draw();
  say(game.inCheck()?'체크는 맞아요! 그런데 흑 킹이 아직 피할 수 있어요.':'아쉬워요. 그 수는 체크메이트가 아니에요.');
  setTimeout(()=>{game.undo();locked=false;if(wrong>=2&&!hintLevel)hintLevel=1;draw();if(wrong>=2)say('반짝이는 기물을 움직여 봐요!')},1100);
}

function drawGomoku(){
  const lineSet=new Set(hintLevel?puzzle.line:[]);
  const winSet=new Set(hintLevel>1?winningPoints([...grid]):[]);
  boardEl.replaceChildren(...grid.map((v,i)=>{
    const b=document.createElement('button');
    b.type='button';b.className='pt';
    if(v){const s=document.createElement('span');s.className='stone '+(v===1?'black':'white');b.append(s)}
    if(lineSet.has(i))b.classList.add('hint');
    if(winSet.has(i))b.classList.add('hint-to');
    const r=Math.floor(i/SIZE)+1,c=i%SIZE+1;
    b.setAttribute('aria-label',r+'행 '+c+'열 '+(v===1?'흑돌':v===2?'백돌':'빈 자리'));
    b.disabled=Boolean(v);
    b.onclick=()=>tapGomoku(i);
    return b;
  }));
}
function tapGomoku(i){
  if(locked||solved||grid[i])return;
  grid[i]=1;
  if(sound()){preparePlacementSound();playPlacementSound('gomoku')}
  if(runAt(grid,Math.floor(i/SIZE),i%SIZE,1)>=5){draw();success();return}
  wrong++;locked=true;draw();
  say('아쉬워요. 거기는 다섯이 되지 않아요.');
  setTimeout(()=>{grid[i]=0;locked=false;if(wrong>=2&&!hintLevel)hintLevel=1;draw();if(wrong>=2)say('반짝이는 돌들을 잘 봐요!')},1000);
}

dialog.querySelector('[data-hint]').onclick=()=>{
  if(solved)return;
  hintLevel=Math.min(2,hintLevel+1);
  say(hintLevel===1?puzzle.tip:'반짝이는 칸이 정답이에요. 한번 눌러 볼까요?');
  draw();
};
dialog.querySelector('[data-restart]').onclick=()=>start('again');
// 오늘 퍼즐을 이미 푼 날에는 창을 다시 열어도 바로 연습 문제로 넘어갈 수 있어요(보석 없음). 연습 중에는 다음 문제로 넘어가요.
dialog.querySelector('[data-practice]').onclick=()=>{if(practice!=null)practiceCount++;start('practice')};

function success(){
  solved=true;
  dialog.querySelector('[data-hint]').disabled=true;
  if(sound()){preparePlacementSound();playVictorySound()}
  const s=st(), day=today();
  const done=dialog.querySelector('[data-done]');
  done.hidden=false;
  const more=()=>{
    const b=document.createElement('button');b.type='button';b.className='daily-more';
    b.textContent=practice!=null?'다음 연습 문제':'연습 문제 더 풀기';
    b.onclick=()=>{if(practice!=null)practiceCount++;start('practice')};
    done.append(b);
  };
  if(practice!=null){
    done.innerHTML='<strong>정답이에요! 🎉</strong><p>연습 문제는 보석 없이 실력만 쑥쑥 자라요.</p>';
    more();say('정답!');return;
  }
  if(s.daily.last===day){
    done.innerHTML='<strong>정답이에요! 🎉</strong><p>오늘 보상은 이미 받았어요. 내일 새 퍼즐이 와요!</p>';
    more();say('정답!');
    return;
  }
  s.daily.streak=s.daily.last===today(-1)?s.daily.streak+1:1;
  s.daily.best=Math.max(s.daily.best,s.daily.streak);
  s.daily.count++;
  s.daily.last=day;
  // 힌트 없이 풀면 보석 하나 더. 연속으로 풀면 조금 더 (너무 크지 않게).
  const gems=5+(hintLevel?0:1)+(s.daily.streak>=3?2:0);
  s.gems+=gems;s.earned+=gems;
  announceWeekly(weeklyEvent(s,{type:'daily'}),s);
  const stickers=collectStickers(s);
  saveState(s);
  done.innerHTML='<strong>정답이에요! 🎉</strong><p class="daily-gems"></p><p class="daily-streak"></p><p class="daily-stickers"></p><p>내일은 새 퍼즐이 기다려요.</p>';
  done.querySelector('.daily-gems').textContent='💎 +'+gems+(hintLevel?'':' (힌트 없이 풀어서 +1)');
  done.querySelector('.daily-streak').textContent=s.daily.streak>1?'🔥 '+s.daily.streak+'일 연속으로 풀었어요!':'🔥 연속 기록 시작!';
  done.querySelector('.daily-stickers').textContent=stickers.map(x=>'📒 새 스티커 '+x.icon+' '+x.name).join(' · ');
  more();
  say('정답!');
  if(sound())speakLumi(s.daily.streak>1?'정답이야! 연속으로 풀고 있구나. 정말 대단해!':'정답이야! 내일도 같이 풀자!');
}

export function openDaily(){
  leaveOtherScreens();
  document.querySelector('[data-entrance]')?.click();
  byId('lobby').hidden=false;
  start();
  if(!dialog.open)dialog.showModal();
}

// ---------- 로비 입구 문 ----------
const door=document.createElement('button');
door.type='button';door.className='side-door daily-door';
document.querySelector('.kingdom-door').before(door);
door.onclick=openDaily;
function refreshDoor(){
  const s=state(), done=s.daily.last===today(), p=todaysPuzzle();
  const alive=s.daily.last===today()||s.daily.last===today(-1);
  door.innerHTML='<span class="side-icon" aria-hidden="true">🧩</span><span class="side-copy"><strong>오늘의 퍼즐</strong><small></small></span><span class="side-badge"></span>';
  door.querySelector('small').textContent=done?'오늘 완료! 연습 문제도 있어요':(p.type==='chess'?'체스 · 한 수로 체크메이트':'오목 · 한 수로 다섯 잇기');
  door.querySelector('.side-badge').textContent=done?'✓':alive&&s.daily.streak?'🔥 '+s.daily.streak:'NEW';
  door.classList.toggle('ready',!done);
}
document.addEventListener('kingdom:change',refreshDoor);
refreshDoor();

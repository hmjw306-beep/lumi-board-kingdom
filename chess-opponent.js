const limits=[250,450,750,1200,2200,4000,7000,12000,22000,42000];
const skill=[0,0,1,2,3,5,7,9,13,18];
const randomMoveChance=[.85,.74,.64,.55,.46,.37,.27,.16,.06,0];
const pieceValue={p:1,n:3,b:3,r:5,q:9,k:0};
const uci=move=>move.from+move.to+(move.promotion??'');
let worker;
let pending;
let ready=false;

function takeRequest(){
  const request=pending;
  pending=undefined;
  clearTimeout(request?.timer);
  return request;
}
function stopWorker(){
  worker?.terminate();
  worker=undefined;
  ready=false;
}
export function cancelChessOpponent(){
  stopWorker();
  takeRequest()?.reject(new DOMException('Search cancelled','AbortError'));
}
function useBackupMove(){
  const request=takeRequest();
  stopWorker();
  if(!request)return;
  const score=move=>(pieceValue[move.captured]??0)+(pieceValue[move.promotion]??0);
  const best=Math.max(...request.moves.map(score));
  const choices=request.moves.filter(move=>score(move)===best);
  request.resolve(uci(choices[Math.floor(Math.random()*choices.length)]));
}
function search(){
  const request=pending;
  worker.postMessage('setoption name Skill Level value '+skill[request.level-1]);
  worker.postMessage('position fen '+request.fen);
  worker.postMessage('go nodes '+limits[request.level-1]);
}

export function computerChessMove(fen,moves,level){
  if(!moves.length)return Promise.reject(new Error('No legal moves'));
  if(pending)cancelChessOpponent();
  if(Math.random()<randomMoveChance[level-1]){
    return Promise.resolve(uci(moves[Math.floor(Math.random()*moves.length)]));
  }
  return new Promise((resolve,reject)=>{
    pending={fen,moves,level,resolve,reject,timer:setTimeout(useBackupMove,8000)};
    try{
      if(worker&&ready){search();return}
      worker=new Worker('./vendor/stockfish-19-lite-single.js');
      const active=worker;
      worker.onerror=event=>{
        event.preventDefault();
        if(worker===active)useBackupMove();
      };
      worker.onmessageerror=()=>{if(worker===active)useBackupMove()};
      worker.onmessage=event=>{
        if(worker!==active)return;
        try{
          const line=String(event.data).trim();
          if(line==='uciok')active.postMessage('isready');
          if(line==='readyok'){ready=true;if(pending)search()}
          if(!line.startsWith('bestmove ')||!pending)return;
          const best=line.split(/\s+/)[1];
          if(pending.moves.some(move=>uci(move)===best))takeRequest().resolve(best);
          else useBackupMove();
        }catch{useBackupMove()}
      };
      worker.postMessage('uci');
    }catch{useBackupMove()}
  });
}

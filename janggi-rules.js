const xOf = i => i % 9;
const yOf = i => Math.floor(i / 9);
const index = (x,y) => y*9+x;
const general = piece => piece?.name==='楚'||piece?.name==='漢';
const inPalace = (x,y,side) => x>=3&&x<=5&&(side===1?y>=7&&y<=9:y>=0&&y<=2);
function palaceDiagonal(x,y,a,b){
  return Math.abs(a-x)===Math.abs(b-y)&&a!==x&&[1,2].some(side=>{
    const cy=side===1?8:1;
    return inPalace(x,y,side)&&inPalace(a,b,side)&&
      (x-4)*(y-cy)===(a-4)*(b-cy) || inPalace(x,y,side)&&inPalace(a,b,side)&&
      ((x===4&&y===cy)||(a===4&&b===cy));
  });
}
function canTravel(board,from,to){
  if(from===to)return false;
  const p=board[from],target=board[to];
  if(!p||target?.side===p.side)return false;
  const x=xOf(from),y=yOf(from),a=xOf(to),b=yOf(to);
  const dx=a-x,dy=b-y,w=Math.abs(dx),h=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy);
  const diag=palaceDiagonal(x,y,a,b);
  if(general(p)||p.name==='士')return inPalace(a,b,p.side)&&(w+h===1||diag&&w===1);
  if(p.name==='卒'||p.name==='兵'){
    const forward=p.side===1?-1:1;
    return h===0&&w===1||dy===forward&&(w===0||w===1&&diag&&inPalace(a,b,3-p.side));
  }
  if(p.name==='馬'||p.name==='象'){
    const long=p.name==='馬'?2:3,short=long-1;
    if(!((w===long&&h===short)||(h===long&&w===short)))return false;
    const fx=w>h?sx:0,fy=h>w?sy:0;
    return !board[index(x+fx,y+fy)]&&(long===2||!board[index(x+fx+sx,y+fy+sy)]);
  }
  if(dx&&dy&&!diag)return false;
  let screens=0;
  for(let i=1;i<Math.max(w,h);i++){
    const blocker=board[index(x+i*sx,y+i*sy)];
    if(!blocker)continue;
    if(p.name!=='包'||blocker.name==='包')return false;
    screens++;
  }
  return p.name==='車'||p.name==='包'&&screens===1&&target?.name!=='包';
}
export function inJanggiCheck(board,side){
  const king=board.findIndex(p=>p?.side===side&&general(p));
  return king<0||board.some((p,i)=>p?.side===3-side&&canTravel(board,i,king));
}
export function janggiMoves(board,from){
  const p=board[from];
  if(!p)return [];
  const legal=[];
  for(let to=0;to<board.length;to++){
    if(general(board[to])||!canTravel(board,from,to))continue;
    const trial=board.slice();trial[to]=p;trial[from]=null;
    if(!inJanggiCheck(trial,p.side))legal.push(to);
  }
  return legal;
}

// v107: 게임마다 처음 보는 시점이 달라요. 아이가 바꾸면 그 게임은 바꾼 시점으로 다시 열려요.
const KEY='ck-board-views',FIRST={chess:'angle',janggi:'angle',reversi:'angle',go:'top',gomoku:'top'};
const all=()=>{try{return JSON.parse(localStorage.getItem(KEY))??{}}catch{return {}}};
export const boardView=game=>{const v=all()[game];return ['angle','top','flat'].includes(v)?v:FIRST[game]??'top'};
export function rememberView(game,view){try{localStorage.setItem(KEY,JSON.stringify({...all(),[game]:view}))}catch{}}

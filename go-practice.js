const exercises = {
  0: {stones:[], target:[9,9], line:'바둑판 가운데를 봐. 선이 만나는 곳에 검은 돌을 톡 놓아 볼까?'},
  1: {stones:[[9,9,2]], target:[9,8], line:'하얀 돌 바로 위에 빈 점이 있지? 이 점이 활로야. 여기에 검은 돌을 놓아서 활로 하나를 막아 보자.'},
  2: {stones:[[8,9,1],[10,9,1]], target:[9,9], line:'검은 돌 두 개 사이에 빈 점이 하나 있어. 그 자리에 돌을 놓아 한 무리로 이어 볼까?'},
  3: {stones:[[5,5,2],[4,5,1],[6,5,1],[5,6,1]], target:[5,4], line:'하얀 돌이 검은 돌에 둘러싸여 있네. 바로 위가 마지막 활로야. 그곳을 막아서 하얀 돌을 잡아 보자.'},
  4:{
    stones:[[5,6,2],[4,5,2],[6,5,2],[5,4,2],[4,6,1],[6,6,1],[5,7,1]],
    ko:true,target:[5,5],action:'ko',
    line:'흰 돌이 방금 패로 흑 돌 하나를 잡았어. 표시된 자리를 눌러서 바로 되잡을 수 있는지 확인해 볼까?',
    next:{target:[7,7],line:'바로 되잡으면 같은 모양이 되풀이돼서 둘 수 없어. 이번에는 표시한 다른 자리에 둬 봐.'},
  },
  5:{
    stones:[[4,8,1],[5,8,1],[6,8,1],[7,8,1],[8,8,1],[4,9,1],[8,9,1],[4,10,1],[5,10,1],[6,10,1],[7,10,1],[8,10,1]],
    target:[6,9],line:'검은 돌 안에 빈 곳이 길게 이어져 있지? 가운데 점을 메워 빈 곳을 둘로 나눠 봐. 이렇게 두 눈을 만들 수 있어.',
  },
  6:{
    stones:[[3,3,1],[4,3,1],[4,4,1],[3,4,2],[10,10,2],[11,10,2],[10,11,2]],
    passes:1,action:'pass',line:'백이 먼저 한 수 쉬었어. 흑도 패스를 눌러 돌 놓기를 마쳐 볼까?',
    next:{target:[3,4],action:'mark',line:'이 연습판에서는 표시된 흰 돌을 죽은 돌로 정했어. 그 돌을 눌러 계가에서 빼자.',
      next:{action:'score',line:'이제 계가 확정을 눌러 흑과 백의 점수를 확인해 봐.'}},
  },
};

export function goExercise(lesson,size=19) {
  const exercise=JSON.parse(JSON.stringify(exercises[lesson]??exercises[3]));
  const shift=lesson<=2?(19-size)/2:lesson===5?Math.max(0,11-size):lesson===6&&size===9?2:0;
  const fit=x=>lesson===6&&size===9&&x>8?x-4:x-shift;
  for(const p of exercise.stones){p[0]=fit(p[0]);p[1]=fit(p[1])}
  for(let e=exercise;e;e=e.next)if(e.target)e.target=e.target.map(fit);
  const grid = Array(size*size).fill(0);
  for(const [x,y,color] of exercise.stones)grid[y*size+x]=color;
  const history=[];
  if(exercise.ko){
    const before=grid.slice();
    before[5*size+5]=1;
    before[6*size+5]=0;
    history.push({grid:before,turn:2,played:6*size+5,passes:0});
  }
  return {...exercise,position:{grid,turn:1,history,winner:0,passes:exercise.passes??0,scoring:false,dead:[]}};
}

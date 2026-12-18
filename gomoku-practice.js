export function gomokuExercise(lesson, size) {
  const middle = (size-1)/2;
  const grid = Array(size*size).fill(0);
  const put = (x,y,color) => { grid[y*size+x]=color; };
  let target=[middle,middle];
  let line='판 가운데에서 선이 만나는 곳을 찾아봐. 그 점에 검은 돌을 하나 놓아 볼까?';
  if(lesson===1||lesson===3){
    const diagonal=lesson===3;
    for(let i=0;i<4;i++)put(middle-2+i,middle+(diagonal?i-2:0),1);
    put(middle-3,middle-(diagonal?3:0),2);
    target=[middle+2,middle+(diagonal?2:0)];
    line=diagonal?'비스듬하게 이어진 검은 돌 네 개를 찾아봐. 끝에 돌 하나를 더 놓아 다섯 개를 이어 보자.':
      '검은 돌 네 개가 가로로 이어져 있네. 비어 있는 쪽 끝에 하나를 더 놓아 다섯 개를 만들어 봐.';
  }else if(lesson===2){
    for(let x=middle-2;x<=middle+1;x++)put(x,middle,2);
    put(middle-3,middle,1);
    target=[middle+2,middle];
    line='하얀 돌이 네 개나 이어졌어. 하얀 돌이 다음에 놓으면 이길 수 있는 빈 점을 검은 돌로 막아 봐.';
  }
  return {target,line,position:{grid,turn:1,history:[],winner:0,passes:0,scoring:false,dead:[]}};
}

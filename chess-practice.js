const exercises={
  2:{piece:'R',to:'d7',line:'룩을 위로 쭉 보내 볼까? 초록색 고리까지 옮겨 봐.'},
  3:{piece:'B',to:'g7',line:'비숍이 갈 대각선 길을 찾아봐. 초록색 고리까지 옮겨 볼까?'},
  4:{piece:'Q',to:'g4',line:'퀸을 오른쪽으로 쭉 옮겨 봐. 이번에는 곧게 가는 길이야.'},
  5:{piece:'N',to:'f5',line:'나이트로 옆으로 두 칸, 위로 한 칸 뛰어 볼까?'},
  7:{piece:'K',to:'e5',line:'킹을 오른쪽 위로 한 칸만 옮겨 볼까?'},
};

export const checkExercises = [
  {
    from:'e1', to:'f1', fen:'k3r3/8/8/8/8/8/8/4K3 w - - 0 1',
    line:'피하기. 검은 룩이 킹을 위에서 공격하고 있어. 킹을 오른쪽 안전한 칸으로 한 칸 피하게 해 봐.',
    retry:'검은 룩과 같은 줄에 킹이 있으면 아직 위험해. 오른쪽 안전한 칸으로 피해 보자.',
  },
  {
    from:'b5', to:'e2', fen:'k3r3/8/8/1B6/8/8/8/4K3 w - - 0 1',
    line:'막기. 이번엔 킹을 그대로 두고, 비숍을 아래 대각선으로 옮겨 룩의 길을 막아 봐.',
    retry:'이 판에서는 킹을 움직이지 않고 구해 볼 거야. 비숍을 룩과 킹 사이의 표시된 칸에 놓아 봐.',
  },
  {
    from:'a8', to:'e8', fen:'R3r3/7k/8/8/8/8/8/4K3 w - - 0 1',
    line:'잡기. 이번엔 하얀 룩이 검은 룩을 잡을 수 있어. 하얀 룩을 오른쪽으로 옮겨 킹을 구해 봐.',
    retry:'킹을 공격하는 기물은 검은 룩이야. 하얀 룩으로 그 기물을 잡아 봐.',
  },
  {
    from:'f1', fen:'k4r2/8/8/8/8/8/8/5K2 w - - 0 1',
    line:'이번에는 네 차례야. 표시 없이 킹이 안전해지는 칸을 하나 찾아봐.',
    retry:'그 칸에서는 킹이 안전하지 않아. 검은 룩이 위아래와 양옆으로 공격한다는 걸 떠올려 봐.',
  },
];

const specialExercises={
  6:{
    from:'d4',to:'e5',fen:'7k/8/8/4p3/3P4/8/8/K7 w - - 0 1',
    line:'폰은 앞에 있는 말을 잡을 수 없어. 오른쪽 위 대각선에 있는 검은 폰을 잡아 볼까?',
  },
  8:{
    from:'e1',to:'g1',fen:'k7/8/8/8/8/8/8/4K2R w K - 0 1',
    line:'킹과 룩이 움직인 적 없고 사이가 비어 있어. 킹을 오른쪽으로 두 칸 보내면 룩도 따라와. 캐슬링이야!',
  },
  9:{
    from:'e5',to:'d6',fen:'7k/8/8/3pP3/8/8/8/K7 w - d6 0 2',
    line:'검은 폰이 방금 두 칸 와서 네 폰 옆에 섰어. 이번 한 수에만 왼쪽 위 빈 칸으로 가서 그 폰을 잡을 수 있어. 앙파상이야.',
    next:{
      from:'a7',to:'a8',fen:'7k/P7/8/8/8/8/8/7K w - - 0 1',
      line:'폰이 맨 끝에 닿으면 퀸, 룩, 비숍, 나이트 중 하나로 바뀌어. 폰을 끝 칸으로 보내고 원하는 말을 골라 봐.',
    },
  },
  10:{
    from:'e7',to:'f7',fen:'7k/4Q3/6K1/8/8/8/8/8 w - - 0 1',
    line:'퀸을 오른쪽으로 한 칸 옮겨 봐. 검은 킹은 공격받지는 않지만 갈 곳도 없어. 이게 무승부가 되는 스테일메이트야.',
  },
  11:{
    from:'f7',to:'g7',fen:'7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
    line:'이번엔 퀸을 오른쪽으로 한 칸 보내 봐. 검은 킹이 공격받고 피할 곳도 없으면 체크메이트야!',
  },
};

export function chessExercise(lesson) {
  if(specialExercises[lesson])return specialExercises[lesson];
  const exercise=exercises[lesson];
  if(!exercise)return {from:'e2',to:'e4'};
  const whiteKing=exercise.piece==='K'?'8':'K7';
  return {...exercise,from:'d4',fen:`7k/8/8/8/3${exercise.piece}4/8/8/${whiteKing} w - - 0 1`};
}

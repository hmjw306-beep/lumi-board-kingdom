const exercises = {
  1: [76, 75, '초나라 궁을 골라 왼쪽으로 한 점 옮겨 봐. 궁성 안에서만 움직일 수 있어.'],
  2: [49, 22, '차를 앞쪽으로 쭉 보내 보자. 가는 길이 비어 있는지 먼저 봐.'],
  3: [49, 32, '마는 먼저 앞으로 한 점, 그다음 오른쪽 대각선으로 한 점 가. 루미가 표시한 곳으로 보내 볼까?'],
  4: [49, 24, '상은 먼저 앞으로 한 점, 그다음 오른쪽 대각선으로 두 점 가. 중간에 기물이 없어야 해.'],
  5: [49, 22, '포 앞에 있는 졸을 발판으로 삼아 봐. 그 졸 하나를 넘어 표시된 점으로 가면 돼.'],
  6: [49, 48, '졸은 옆으로도 한 점 갈 수 있어. 왼쪽으로 한 점 보내 볼까?'],
  7: [76, 75, '한나라 차가 세로로 장군을 불렀어. 초나라 궁을 왼쪽 안전한 자리로 피하게 해 봐.'],
  8: [42, 40, '초나라 차를 가운데 줄로 옮겨 봐. 한나라 궁이 장군을 받고 피할 자리도 없으면 외통이야.'],
};
const pieces = {1:'楚',2:'車',3:'馬',4:'象',5:'包',6:'卒',7:'楚',8:'車'};

export function janggiExercise(lesson) {
  const key = exercises[lesson] ? lesson : 6;
  const [from,to,line] = exercises[key];
  const grid = Array(90).fill(null);
  grid[13] = {name:'漢',side:2};
  grid[76] = {name:'楚',side:1};
  grid[from] = {name:pieces[key],side:1};
  if (key===5) grid[40] = {name:'卒',side:1};
  if (key===7) grid[40] = {name:'車',side:2};
  if (key===8) for(const point of [30,32])grid[point]={name:'車',side:1};
  return { from,to,line,position:{grid,turn:1,history:[],winner:0} };
}

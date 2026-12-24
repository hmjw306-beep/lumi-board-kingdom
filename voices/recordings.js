import {goExercise} from '../go-practice.js';
import {janggiExercise} from '../janggi-practice.js';
import {chessExercise, checkExercises} from '../chess-practice.js';
export const recordingByLine = new Map([
  [
    "안녕, 나는 루미야. 우리 같이 첫 수를 배워 볼까?",
    "welcome"
  ],
  [
    "금색으로 표시된 하얀 폰이 보이니? 그 폰을 앞으로 두 칸 옮겨 봐.",
    "practice"
  ],
  [
    "괜찮아. 우리 다시 한 번 같이 생각해 보자.",
    "retry"
  ],
  [
    "맞았어! 준비되면 다음으로 가자.",
    "correct"
  ],
  [
    "규칙 문제를 모두 풀었어! 이제 판에서 직접 한 수를 두어 보자.",
    "course-complete"
  ],
  [
    "잘했어! 직접 한 수를 두었네. 이제 더 연습해 보자.",
    "practice-complete"
  ],
  [
    "체스판을 같이 볼까? 네 앞 오른쪽 끝은 밝은 칸이야. 퀸은 자기랑 같은 색 칸에 놓으면 돼. 하얀 기물이 먼저 움직여. 그다음엔 검은 기물 차례야. 누가 먼저 둘까요? 첫 번째는 백. 두 번째는 흑.",
    "chess-01"
  ],
  [
    "킹을 공격하면 체크예요. 공격을 피할 방법이 하나도 없으면 체크메이트로 끝나요. 킹을 직접 잡아야 이기나요? 첫 번째는 네. 두 번째는 아니요.",
    "chess-02"
  ],
  [
    "룩은 앞뒤나 양옆으로 곧게 가요. 다른 기물은 뛰어넘지 못해요. 룩이 대각선으로 갈 수 있나요? 첫 번째는 아니요. 두 번째는 네.",
    "chess-03"
  ],
  [
    "비숍은 대각선으로 가요. 처음 칸과 같은 색의 칸에서만 움직여요. 비숍이 옆 칸으로 곧게 갈 수 있나요? 첫 번째는 네. 두 번째는 아니요.",
    "chess-04"
  ],
  [
    "퀸은 직선과 대각선으로 가요. 길을 막은 내 기물은 지나갈 수 없어요. 퀸은 직선과 대각선 중 어디로 갈 수 있나요? 첫 번째는 둘 다. 두 번째는 대각선만.",
    "chess-05"
  ],
  [
    "나이트는 한 방향으로 두 칸, 옆으로 한 칸 가요. 다른 기물을 뛰어넘을 수 있어요. 나이트가 기물을 뛰어넘을 수 있나요? 첫 번째는 아니요. 두 번째는 네.",
    "chess-06"
  ],
  [
    "폰은 보통 앞으로 한 칸, 처음에는 앞이 비어 있으면 두 칸 갈 수 있어요. 상대 기물은 앞 대각선 한 칸에서 잡아요. 폰이 바로 앞의 기물을 잡나요? 첫 번째는 아니요. 두 번째는 네.",
    "chess-07"
  ],
  [
    "킹은 안전한 칸으로만 한 칸 가요. 체크를 받으면 피하거나, 길을 막거나, 공격하는 기물을 잡아야 해요. 체크 상태를 그대로 두고 다른 수를 둘 수 있나요? 첫 번째는 네. 두 번째는 아니요.",
    "chess-08"
  ],
  [
    "킹과 해당 룩이 움직인 적이 없고 사이가 비어야 해요. 킹의 출발·통과·도착 칸이 공격받으면 할 수 없어요. 체크를 받는 중 캐슬링할 수 있나요? 첫 번째는 아니요. 두 번째는 네.",
    "chess-09"
  ],
  [
    "옆으로 온 상대 폰이 방금 두 칸 전진했다면 바로 다음 수에 지나온 칸으로 잡을 수 있어요. 내 폰이 끝줄에 닿으면 퀸·룩·비숍·나이트 중 하나를 골라요. 폰은 퀸으로만 승격할 수 있나요? 첫 번째는 네. 두 번째는 아니요.",
    "chess-10"
  ],
  [
    "체크가 아니면서 둘 수 있는 수가 없으면 스테일메이트예요. 기물 부족, 반복, 오랜 진행 등으로도 무승부가 될 수 있어요. 스테일메이트는 어떤 결과인가요? 첫 번째는 무승부. 두 번째는 체크메이트.",
    "chess-11"
  ],
  [
    "백부터 두고, 매 수마다 내 킹이 안전한지 확인하세요. 체크메이트와 스테일메이트를 구별해 보세요. 체크인데 피할 수 있는 수가 없다면? 첫 번째는 스테일메이트. 두 번째는 체크메이트.",
    "chess-12"
  ],
  [
    "룩을 위로 쭉 보내 볼까? 초록색 고리까지 옮겨 봐.",
    "chess-practice-03"
  ],
  [
    "비숍이 갈 대각선 길을 찾아봐. 초록색 고리까지 옮겨 볼까?",
    "chess-practice-04"
  ],
  [
    "퀸을 오른쪽으로 쭉 옮겨 봐. 이번에는 곧게 가는 길이야.",
    "chess-practice-05"
  ],
  [
    "나이트로 옆으로 두 칸, 위로 한 칸 뛰어 볼까?",
    "chess-practice-06"
  ],
  [
    "킹을 오른쪽 위로 한 칸만 옮겨 볼까?",
    "chess-practice-08"
  ],
  [
    "판에서 선이 만나는 곳을 찾아봐. 바로 그 점에 돌을 놓는 거야. 검은 돌부터 하나씩 번갈아 놓고, 한 번 놓은 돌은 그대로 두면 돼. 돌을 어디에 놓나요? 첫 번째는 빈 교차점. 두 번째는 판의 칸 가운데.",
    "gomoku-01"
  ],
  [
    "이 연습 규칙에서는 가로·세로·대각선으로 연달아 다섯 돌 이상 이어지면 이겨요. 대각선도 인정되나요? 첫 번째는 아니요. 두 번째는 네.",
    "gomoku-02"
  ],
  [
    "상대가 한 수로 다섯을 만들 수 있는 빈 점을 먼저 찾아보세요. 상대가 다음 수로 이길 점이 하나라면? 첫 번째는 그 점을 막아요. 두 번째는 이미 놓은 내 돌을 옮겨요.",
    "gomoku-03"
  ],
  [
    "9×9에서 익숙해지면 11×11과 15×15에 도전해요. 같은 규칙으로 더 넓게 살펴야 해요. 판이 커져도 이으려는 돌 수는? 첫 번째는 무조건 아홉. 두 번째는 다섯 이상.",
    "gomoku-04"
  ],
  [
    "판 가운데에서 선이 만나는 곳을 찾아봐. 그 점에 검은 돌을 하나 놓아 볼까?",
    "gomoku-practice-01"
  ],
  [
    "검은 돌 네 개가 가로로 이어져 있네. 비어 있는 쪽 끝에 하나를 더 놓아 다섯 개를 만들어 봐.",
    "gomoku-practice-02"
  ],
  [
    "하얀 돌이 네 개나 이어졌어. 하얀 돌이 다음에 놓으면 이길 수 있는 빈 점을 검은 돌로 막아 봐.",
    "gomoku-practice-03"
  ],
  [
    "비스듬하게 이어진 검은 돌 네 개를 찾아봐. 끝에 돌 하나를 더 놓아 다섯 개를 이어 보자.",
    "gomoku-practice-04"
  ],
  [
    "바둑판에 선이 많지? 선이 만나는 곳을 점이라고 불러. 검은 돌부터 시작해서, 비어 있는 점에 번갈아 하나씩 놓아 보는 거야. 칸 가운데에 놓나요? 첫 번째는 교차점에 놓아요. 두 번째는 칸 가운데에 놓아요.",
    "go-01"
  ],
  [
    "돌에 가로·세로로 닿은 빈 점을 활로라고 해요. 대각선은 활로가 아니에요. 판 한가운데 홀로 놓인 돌의 활로는? 첫 번째는 여덟 곳. 두 번째는 네 곳.",
    "go-02"
  ],
  [
    "가로·세로로 붙은 같은 색 돌은 한 무리예요. 활로가 하나 남으면 단수예요. 대각선으로만 닿은 돌도 한 무리인가요? 첫 번째는 아니요. 두 번째는 네.",
    "go-03"
  ],
  [
    "상대 돌 무리의 마지막 활로를 막으면 그 무리를 판에서 들어내요. 무리의 마지막 활로가 막히면? 첫 번째는 돌 하나만 잡혀요. 두 번째는 무리 전체가 잡혀요.",
    "go-04"
  ],
  [
    "잡아낼 상대 돌이 없고 내 돌의 활로도 없는 점에는 둘 수 없어요. 패로 잡힌 돌을 바로 되잡아 직전 모양으로 되돌릴 수도 없어요. 패를 바로 되따낼 수 있나요? 첫 번째는 아니요. 두 번째는 네.",
    "go-05"
  ],
  [
    "둘러싼 빈 곳이 집이 될 수 있어요. 상대가 메울 수 없는 두 눈을 확보하면 돌 무리가 살아남아요. 두 눈은 무엇에 도움이 되나요? 첫 번째는 돌을 한 번에 두 개 놓기. 두 번째는 돌 무리가 살아남기.",
    "go-06"
  ],
  [
    "둘 곳이 없으면 패스할 수 있어요. 양쪽이 연속으로 패스한 뒤 죽은 돌을 확인하고 정한 규칙으로 점수를 세요. 덤도 반영해요. 한쪽만 패스하면 곧바로 계가하나요? 첫 번째는 아니요. 두 번째는 네.",
    "go-07"
  ],
  [
    "바둑판 가운데를 봐. 선이 만나는 곳에 검은 돌을 톡 놓아 볼까?",
    "go-practice-01"
  ],
  [
    "하얀 돌 바로 위에 빈 점이 있지? 이 점이 활로야. 여기에 검은 돌을 놓아서 활로 하나를 막아 보자.",
    "go-practice-02"
  ],
  [
    "검은 돌 두 개 사이에 빈 점이 하나 있어. 그 자리에 돌을 놓아 한 무리로 이어 볼까?",
    "go-practice-03"
  ],
  [
    "하얀 돌이 검은 돌에 둘러싸여 있네. 바로 위가 마지막 활로야. 그곳을 막아서 하얀 돌을 잡아 보자.",
    "go-practice-04"
  ],
  [
    "장기판에 대각선이 그어진 작은 구역이 보여? 궁성이야. 기물은 선이 만나는 점 위에 있고, 초가 먼저 한 수를 둬. 그다음은 한 차례야. 누가 먼저 둘까요? 첫 번째는 초. 두 번째는 한.",
    "janggi-01"
  ],
  [
    "궁과 사는 자기 궁성 안에서 그려진 선을 따라 한 칸 움직여요. 사가 궁성 밖으로 갈 수 있나요? 첫 번째는 네. 두 번째는 아니요.",
    "janggi-02"
  ],
  [
    "차는 가로·세로로 곧게 가요. 궁성에서는 그려진 대각선도 따라갈 수 있어요. 사이가 막히면 지나가지 못해요. 차가 기물을 뛰어넘나요? 첫 번째는 아니요. 두 번째는 네.",
    "janggi-03"
  ],
  [
    "마는 직선으로 한 칸을 지난 다음 바깥 대각선으로 한 칸 가요. 처음 지나는 점이 막히면 갈 수 없어요. 마의 첫 길목이 막히면? 첫 번째는 뛰어넘어요. 두 번째는 그쪽으로 못 가요.",
    "janggi-04"
  ],
  [
    "상은 직선으로 한 칸, 이어 같은 방향의 대각선으로 두 칸을 가요. 중간 두 점이 모두 비어야 해요. 상은 중간 기물을 넘나요? 첫 번째는 아니요. 두 번째는 네.",
    "janggi-05"
  ],
  [
    "포는 기물 하나를 다리로 삼아 넘어야 움직여요. 포를 다리로 삼거나 상대 포를 잡을 수 없어요. 포가 다른 포를 다리로 쓸 수 있나요? 첫 번째는 네. 두 번째는 아니요.",
    "janggi-06"
  ],
  [
    "졸과 병은 앞으로 또는 옆으로 한 칸 움직여요. 상대 궁성에서는 선을 따라 앞으로 대각선 한 칸도 갈 수 있어요. 졸과 병이 뒤로 갈 수 있나요? 첫 번째는 아니요. 두 번째는 네.",
    "janggi-07"
  ],
  [
    "상대 궁을 공격하는 수가 장군이에요. 궁을 피하거나 공격을 막거나 공격 기물을 잡아 벗어나요. 장군을 받고 그대로 둘 수 있나요? 첫 번째는 네. 두 번째는 아니요.",
    "janggi-08"
  ],
  [
    "장군을 피할 방법이 없으면 외통이에요. 대국을 시작하기 전에 빅장, 한 수 쉼, 반복 판정에 쓸 규칙을 확인해요. 장군을 피할 수 없으면? 첫 번째는 외통. 두 번째는 승격.",
    "janggi-09"
  ],
  [
    "졸은 옆으로도 한 점 갈 수 있어. 왼쪽으로 한 점 보내 볼까?",
    "janggi-practice-01"
  ],
  [
    "초나라 궁을 골라 왼쪽으로 한 점 옮겨 봐. 궁성 안에서만 움직일 수 있어.",
    "janggi-practice-02"
  ],
  [
    "차를 앞쪽으로 쭉 보내 보자. 가는 길이 비어 있는지 먼저 봐.",
    "janggi-practice-03"
  ],
  [
    "마는 먼저 앞으로 한 점, 그다음 오른쪽 대각선으로 한 점 가. 루미가 표시한 곳으로 보내 볼까?",
    "janggi-practice-04"
  ],
  [
    "상은 먼저 앞으로 한 점, 그다음 오른쪽 대각선으로 두 점 가. 중간에 기물이 없어야 해.",
    "janggi-practice-05"
  ],
  [
    "포 앞에 있는 졸을 발판으로 삼아 봐. 그 졸 하나를 넘어 표시된 점으로 가면 돼.",
    "janggi-practice-06"
  ]
]);


for(const [index,exercise] of checkExercises.entries()){
  const number=String(index+1).padStart(2,'0');
  recordingByLine.set(exercise.line,'chess-check-'+number);
  recordingByLine.set(exercise.retry,'chess-check-retry-'+number);
}

for(const [exercise,number] of [
  [chessExercise(6),'07'],[chessExercise(8),'09'],[chessExercise(9),'10'],
  [chessExercise(9).next,'13'],[chessExercise(10),'11'],[chessExercise(11),'12'],
]){
  recordingByLine.set(exercise.line,'chess-practice-'+number);
}

export const introductions={
  maze:'빛나는 지점을 눌러 볼까? 루미가 굽은 길을 따라 걸어갈 거야. 강을 돌아갈지, 열쇠를 찾아 다리를 건널지 골라 봐!',
  memory:'카드 두 장을 뒤집어 같은 보물을 찾아봐. 다르면 다시 뒤집혀. 어디에 있었는지 기억해 뒀다가 다음에 골라 봐!',
  reversi:'검은 돌부터 시작해. 네 돌로 상대 돌을 양쪽에서 끼울 수 있는 칸에 두면, 사이에 있는 돌이 네 색으로 바뀌어!',
};

const goPracticeRecordings=[
  goExercise(4),goExercise(4).next,goExercise(5),goExercise(6),goExercise(6).next,goExercise(6).next.next,
];
for(const [i,exercise] of goPracticeRecordings.entries()){
  recordingByLine.set(exercise.line,'go-practice-'+String(i+5).padStart(2,'0'));
}
for(const lesson of [7,8])recordingByLine.set(janggiExercise(lesson).line,'janggi-practice-0'+lesson);
for(const game of ['maze','memory','reversi'])recordingByLine.set(introductions[game],'room-'+game);

// Fixed tutorial and screen guidance recordings.
recordingByLine.set("검은 돌이 먼저야. 검은 돌 사이에 흰 돌이 끼이게 놓으면 흰 돌이 검은 돌로 바뀌어. 빛나는 오른쪽 칸을 눌러 봐.","reversi-1");
recordingByLine.set("돌을 놓을 수 없는 사람은 차례를 쉬어. 둘 다 놓을 수 없으면 끝이야. 마지막에는 돌이 더 많은 쪽이 이겨. 검은 돌 세 개, 흰 돌 다섯 개가 남았어. 누가 이겼을까?","reversi-3");
recordingByLine.set("목표는 상대 왕이 공격을 피할 수 없게 만드는 거야. 내 말을 먼저 누르고, 그 말이 갈 수 있는 칸을 눌러 봐. 상대 말이 있는 칸으로 갈 수 있다면 그 말을 잡을 수 있어. 내 왕도 안전하게 지켜야 해.","chess-goal");
recordingByLine.set("비스듬히 이어진 돌도 양쪽에서 끼우면 뒤집혀. 빛나는 오른쪽 아래 칸에 검은 돌을 놓아 봐.","reversi-2");
recordingByLine.set("바둑은 마지막에 점수가 더 높은 쪽이 이겨. 이 게임에서는 판에 살아 있는 내 돌과 내 돌만 둘러싼 빈 점이 점수야. 돌을 잡으려면 상대 돌에 가로세로로 닿은 마지막 빈 점을 막아 봐. 두 사람이 연달아 패스하면 죽은 돌을 확인하고 점수를 세.","go-goal");
recordingByLine.set("목표는 상대의 왕인 궁이 공격을 피할 수 없게 만드는 거야. 초, 한 글자가 적힌 말이 양쪽의 궁이야. 큰 수레처럼 곧게 움직이는 차부터 찾아보자. 내 말을 누르고 갈 수 있는 점을 누르면 돼.","janggi-goal");
recordingByLine.set("목표는 보물 상자에 도착하는 거야. 빛나는 곳을 누르면 루미가 그곳까지 걸어가. 먼저 숲 입구를 눌러 봐!","maze-1");
recordingByLine.set("내 돌 다섯 개를 가로, 세로, 또는 비스듬한 한 줄로 이으면 이겨. 두 선이 만나는 빈 점을 눌러 돌을 하나 놓아 봐. 내 돌을 잇는 것도 중요하지만, 상대가 다음에 다섯 개를 이을 수 있다면 그 자리를 먼저 막아 봐.","gomoku-goal");
recordingByLine.set("길 옆 숫자는 그 길에 드는 걸음이야. 되돌아갈 때도 걸음이 들어. 지금 세 걸음이 남았어. 두 걸음 드는 다리를 건너 보자.","maze-3");
recordingByLine.set("상자까지 한 걸음 남았어. 보석이 꼭 필요한 단계에서는 보석을 먼저 찾아야 해. 이 연습에서는 상자를 눌러 보물을 열어 봐!","maze-4");
recordingByLine.set("같은 그림이 그려진 카드 두 장을 찾으면 한 쌍이야. 먼저 카드 한 장을 뒤집어 봐.","memory-1");
recordingByLine.set("이제 다른 카드를 한 장 더 뒤집어 봐. 두 장을 뒤집으면 시도 한 번을 써. 그림이 다르면 어디에 있었는지 기억해 둬.","memory-2");
recordingByLine.set("같은 그림이 나오면 그 카드는 열린 채로 남아. 남은 카드도 같은 그림끼리 찾아 봐. 시도를 다 쓰기 전에 모든 짝을 찾으면 성공이야.","memory-3");
recordingByLine.set("잠긴 다리는 열쇠가 있어야 건널 수 있어. 열쇠가 있는 곳까지 가서 주워 보자.","maze-2");
recordingByLine.set("여기는 너의 왕국이야! 게임에서 모은 보석으로 건물을 지을 수 있어. 반짝이는 카드는 지금 바로 지을 수 있어. 눌러 봐!","kingdom-ready");
recordingByLine.set("여기는 너의 왕국이야! 게임에서 모은 보석으로 건물을 지을 수 있어. 보석을 더 모아서 다시 와 줘!","kingdom-wait");
recordingByLine.set("루미 꾸미기야! 보석으로 머리 장식과 함께 다닐 친구를 살 수 있어.","dress-guide");
recordingByLine.set("스티커북이야. 물음표는 아직 못 모은 스티커야. 여러 게임을 하면 하나씩 생겨!","stickers-guide");
recordingByLine.set("잘했어! 이제 게임에서 직접 해 볼 수 있어.","beginner-done");
recordingByLine.set("모험 지도야! 위쪽 그림을 눌러 게임을 고르고, 반짝이는 동그라미를 누르면 다음 도전이 시작돼.","adventure-guide");

// Supplemental recordings for prompts without an existing audio clip.
recordingByLine.set('해가 먼저 시작해요. 해로 달을, 달로 해를 사이에 가두면 뒤집을 수 있어요.','fola-reversi-intro');
recordingByLine.set('보석을 모아 공방 카드를 사 볼까? 카드를 사면 같은 색 보석을 계속 할인받아.','fola-workshop-intro');
recordingByLine.set('오늘의 퍼즐이야. 한 수로 체크메이트! 백 차례야. 백 기물을 눌러 고르고, 흑 킹이 도망갈 수 없게 만드는 칸을 눌러 봐.','fola-daily-chess');
recordingByLine.set('오늘의 퍼즐이야. 한 수로 다섯 잇기! 흑 차례야. 흑돌 하나를 놓아 다섯 개를 한 줄로 이어 봐.','fola-daily-gomoku');
recordingByLine.set('오늘 퍼즐은 이미 풀었어요! 다시 풀어 봐도 좋아요.','fola-daily-done');
recordingByLine.set('연습 문제예요. 천천히 풀어 봐요.','fola-daily-practice');
for(const [topic,piece] of [
  ['킹은','king'],['퀸은','queen'],['룩은','rook'],
  ['비숍은','bishop'],['나이트는','knight'],['폰은','pawn'],
]){
  recordingByLine.set(topic+' 지금 움직일 수 없어요. 다른 기물을 골라 봐요.','fola-daily-blocked-'+piece);
}

// December 21 follow-up recordings.
export const nodeVoiceLines={
  "reversi":"리버시 레벨 도전이야. 컴퓨터를 이기면 별을 받아. 준비되면 도전하기를 눌러!",
  "maze":"보물 미로 도전이야. 적은 걸음으로 보물 상자에 가면 별을 더 받아. 준비되면 도전하기를 눌러!",
  "memory":"짝맞추기 도전이야. 시도를 다 쓰기 전에 모든 짝을 찾아 봐. 준비되면 도전하기를 눌러!",
  "practice":"루미와 함께하는 연습이야. 알려 주는 대로 따라 해 봐!",
  "graduation":"졸업 대국이야. 도움 없이 컴퓨터와 한 판을 끝까지 둬 봐.",
  "locked":"이 단계는 아직 잠겨 있어. 앞 단계를 먼저 깨면 열려.",
  "chess":"체스 레벨 도전이야. 컴퓨터를 이기면 별을 받아. 준비되면 도전하기를 눌러!",
  "gomoku":"오목 레벨 도전이야. 컴퓨터를 이기면 별을 받아. 준비되면 도전하기를 눌러!",
  "go":"바둑 레벨 도전이야. 컴퓨터를 이기면 별을 받아. 준비되면 도전하기를 눌러!",
  "janggi":"장기 레벨 도전이야. 컴퓨터를 이기면 별을 받아. 준비되면 도전하기를 눌러!",
  "workshop":"보석 공방 도전이야. 컴퓨터보다 먼저 15점을 모아 봐. 준비되면 도전하기를 눌러!",
};
for(const [key,line] of Object.entries(nodeVoiceLines))recordingByLine.set(line,'fola-node-'+key);

recordingByLine.set("체크는 맞아요! 그런데 흑 킹이 아직 피할 수 있어요.","fola-daily-check-not-mate");
recordingByLine.set("아쉬워요. 그 수는 체크메이트가 아니에요.","fola-daily-not-mate");
recordingByLine.set("반짝이는 기물을 움직여 봐요!","fola-daily-chess-highlight");
recordingByLine.set("아쉬워요. 거기는 다섯이 되지 않아요.","fola-daily-not-five");
recordingByLine.set("반짝이는 돌들을 잘 봐요!","fola-daily-gomoku-highlight");
recordingByLine.set("반짝이는 칸이 정답이에요. 한번 눌러 볼까요?","fola-daily-answer-highlight");
recordingByLine.set("흑 킹이 자기 폰들 때문에 도망갈 곳이 없어요. 맨 윗줄을 노려 봐요.","fola-daily-tip-pawns");
recordingByLine.set("백 킹이 흑 킹 앞을 막고 있어요. 룩으로 맨 윗줄을 공격해 봐요.","fola-daily-tip-king-block");
recordingByLine.set("흑 킹은 구석에 있어요. 퀸으로 킹이 숨을 칸을 모두 막아 봐요.","fola-daily-tip-queen-hides");
recordingByLine.set("룩 하나는 일곱째 줄을 지키고 있어요. 다른 룩은 어디로 갈까요?","fola-daily-tip-seventh-rank");
recordingByLine.set("백 킹이 흑 킹 가까이 와 있어요. 퀸이 킹을 도와줄 수 있어요.","fola-daily-tip-king-support");
recordingByLine.set("흑 킹 앞의 폰들이 오히려 길을 막고 있어요.","fola-daily-tip-king-pawns");
recordingByLine.set("룩 두 개가 사다리처럼 함께 움직여요.","fola-daily-tip-rook-ladder");
recordingByLine.set("흑 킹이 자기 말에 둘러싸여 있어요. 나이트는 말을 뛰어넘어요!","fola-daily-tip-knight-jump");
recordingByLine.set("나이트 한 마리로 끝낼 수 있어요. 숨 막힌 킹을 찾아봐요.","fola-daily-tip-smothered");
recordingByLine.set("나이트가 지키는 칸으로 룩이 들어가면 어떻게 될까요?","fola-daily-tip-knight-rook");
recordingByLine.set("폰과 킹이 흑 킹을 붙잡고 있어요. 룩의 차례예요.","fola-daily-tip-pawn-king");
recordingByLine.set("흑이 킹 옆의 폰을 너무 많이 움직였어요. 퀸이 비스듬히 갈 수 있어요.","fola-daily-tip-exposed");
recordingByLine.set("체크메이트가 되는 칸이 여러 개예요. 하나만 찾으면 돼요!","fola-daily-tip-many-mates");
recordingByLine.set("흑 킹이 구석에 갇혀 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.","fola-daily-tip-corner-rook");
recordingByLine.set("흑 킹이 구석에 갇혀 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.","fola-daily-tip-corner-queen");
recordingByLine.set("흑 킹이 가장자리에 있어요. 퀸으로 킹이 도망갈 칸을 모두 막아 봐요.","fola-daily-tip-edge-queen");
recordingByLine.set("흑 킹이 가장자리에 있어요. 룩으로 킹이 있는 줄을 공격해 봐요. 다른 말이 도망갈 칸을 지키고 있어요.","fola-daily-tip-edge-rook");
recordingByLine.set("흑 킹이 구석에 갇혀 있어요. 비숍의 긴 대각선을 살펴봐요.","fola-daily-tip-corner-bishop");
recordingByLine.set("흑돌 네 개가 한 줄로 서 있는 곳이 있어요. 한 수로 다섯을 이어 봐요!","fola-daily-tip-five");
recordingByLine.set("정답이야! 내일도 같이 풀자!","fola-daily-correct");
recordingByLine.set("정답이야! 연속으로 풀고 있구나. 정말 대단해!","fola-daily-streak");
recordingByLine.set("아늑한 오두막이 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-cottage");
recordingByLine.set("커다란 나무가 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-tree");
recordingByLine.set("튤립 꽃밭이 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-flowers");
recordingByLine.set("반짝 분수가 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-fountain");
recordingByLine.set("양 목장이 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-sheep");
recordingByLine.set("작은 마을이 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-village");
recordingByLine.set("지혜의 도서관이 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-tower");
recordingByLine.set("회전목마가 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-carousel");
recordingByLine.set("서커스 천막이 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-tent");
recordingByLine.set("용의 둥지가 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-dragon");
recordingByLine.set("무지개 다리가 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-rainbow");
recordingByLine.set("루미의 왕국 성이 생겼어! 왕국이 점점 멋져지고 있어.","fola-build-castle");
recordingByLine.set("우와! 왕국이 완성됐어! 정말 멋진 왕이야!","fola-build-complete");
recordingByLine.set("아늑한 오두막이 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-cottage-2");
recordingByLine.set("커다란 나무가 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-tree-2");
recordingByLine.set("루미의 왕국 성이 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-castle-2");
recordingByLine.set("아늑한 오두막이 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-cottage-3");
recordingByLine.set("커다란 나무가 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-tree-3");
recordingByLine.set("튤립 꽃밭이 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-flowers-3");
recordingByLine.set("반짝 분수가 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-fountain-3");
recordingByLine.set("양 목장이 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-sheep-3");
recordingByLine.set("튤립 꽃밭이 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-flowers-2");
recordingByLine.set("반짝 분수가 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-fountain-2");
recordingByLine.set("작은 마을이 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-village-2");
recordingByLine.set("지혜의 도서관이 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-tower-2");
recordingByLine.set("회전목마가 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-carousel-2");
recordingByLine.set("서커스 천막이 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-tent-2");
recordingByLine.set("용의 둥지가 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-dragon-2");
recordingByLine.set("무지개 다리가 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-rainbow-2");
recordingByLine.set("양 목장이 2단계로 커졌어! 더 멋져졌다!","fola-upgrade-sheep-2");
recordingByLine.set("작은 마을이 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-village-3");
recordingByLine.set("지혜의 도서관이 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-tower-3");
recordingByLine.set("회전목마가 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-carousel-3");
recordingByLine.set("서커스 천막이 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-tent-3");
recordingByLine.set("용의 둥지가 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-dragon-3");
recordingByLine.set("무지개 다리가 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-rainbow-3");
recordingByLine.set("루미의 왕국 성이 3단계로 커졌어! 더 멋져졌다!","fola-upgrade-castle-3");
recordingByLine.set("리본 정말 마음에 들어! 고마워.","fola-dress-ribbon");
recordingByLine.set("별 장식 정말 마음에 들어! 고마워.","fola-dress-star");
recordingByLine.set("마술 모자 정말 마음에 들어! 고마워.","fola-dress-tophat");
recordingByLine.set("황금 왕관 정말 마음에 들어! 고마워.","fola-dress-crown");
recordingByLine.set("병아리와 함께 다니게 됐어!","fola-pet-chick");
recordingByLine.set("고양이와 함께 다니게 됐어!","fola-pet-cat");
recordingByLine.set("토끼와 함께 다니게 됐어!","fola-pet-bunny");
recordingByLine.set("여우와 함께 다니게 됐어!","fola-pet-fox");
recordingByLine.set("유니콘과 함께 다니게 됐어!","fola-pet-unicorn");
recordingByLine.set("아기 용과 함께 다니게 됐어!","fola-pet-dragon");
recordingByLine.set("와! 왕국이 봄 벚꽃으로 바뀌었어!","fola-theme-spring");
recordingByLine.set("와! 왕국이 여름 바닷가로 바뀌었어!","fola-theme-summer");
recordingByLine.set("꽃 머리핀 정말 마음에 들어! 고마워.","fola-dress-flower");
recordingByLine.set("와! 왕국이 가을 단풍으로 바뀌었어!","fola-theme-autumn");
recordingByLine.set("와! 왕국이 겨울 눈꽃으로 바뀌었어!","fola-theme-winter");
recordingByLine.set("왕국 축제가 시작됐어! 모두 함께 신나게 놀자!","fola-festival");
recordingByLine.set("오늘은 여기까지! 정말 재미있었어. 내일 또 만나요.","fola-parent-goodbye");

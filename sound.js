const profiles = {
  chess: [440, 930, .45, .24, .13, 77],
  gomoku: [570, 1420, .30, .16, .18, 110],
  hoof:[198,520,.22,.19,.08,78],
  workshop:[930,1660,.12,.2,.1,100],
  pick:[930,1660,.12,.2,.1,100],
  bowl:[530,986,.38,.24,.2,80],
  go: [495, 1390, .25, .14, .16, 145],
  janggi: [280, 675, .38, .29, .13, 62],
  reversi: [360, 1150, .36, .20, .17, 95],
  maze: [120, 290, .48, .16, .06, 53],
  memory: [410, 920, .18, .07, .04, 85],
};
let context;
const placements = new Map();

export function preparePlacementSound() {
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    context ??= new AudioContext();
    return context.state === 'running' ? Promise.resolve() : context.resume().catch(() => {});
  } catch {
    // The game remains playable without Web Audio.
  }
}

function placementBuffer(game) {
  if (placements.has(game)) return placements.get(game);
  const [low, high, noise, body, tick, decay] = profiles[game];
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * .14), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let texture = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / context.sampleRate;
    texture = texture * .68 + (Math.random() * 2 - 1) * .32;
    if (game === 'memory') {
      const flick = Math.min(t * 250, 1) * Math.exp(-t * 58);
      const settleTime = Math.max(0, t - .038);
      const settle = Math.min(settleTime * 850, 1) * Math.exp(-settleTime * 115);
      samples[i] = (2 * noise * (texture - .45 * (samples[i - 1] ?? 0))) * flick +
        (body * Math.sin(2 * Math.PI * low * settleTime) + 2 * tick * texture) * settle;
      continue;
    }
    samples[i] = Math.min(t * 1700, 1) * (
      noise * texture * Math.exp(-t * 175) +
      body * Math.sin(2 * Math.PI * low * t) * Math.exp(-t * decay) +
      tick * Math.sin(2 * Math.PI * high * t) * Math.exp(-t * (decay + 41))
    );
  }
  placements.set(game, buffer);
  return buffer;
}

export function playPlacementSound(game, when) {
  if (context?.state !== 'running') return;
  const source = context.createBufferSource();
  source.buffer = placementBuffer(game);
  source.connect(context.destination);
  source.onended = () => source.disconnect();
  source.start(when ?? context.currentTime);
  return source;
}

let preview = [];
export function stopPlacementPreview() {
  for (const source of preview) source.stop();
  preview = [];
}

export async function previewPlacementSounds() {
  await preparePlacementSound();
  stopPlacementPreview();
  if (context?.state !== 'running' || !document.getElementById('sound').checked) return;
  for (const [index, game] of ['chess','gomoku','go','janggi','reversi','workshop','maze','memory'].entries()) {
    const source = playPlacementSound(game, context.currentTime + index * .48);
    preview.push(source);
    source.onended = () => {
      source.disconnect();
      preview = preview.filter(item => item !== source);
    };
  }
}

export function districtHit(game,capture){
  if(context?.state!=='running')return;
  const at=context.currentTime;
  playPlacementSound(game,at);
  if(capture)playPlacementSound(game==='chess'?'pick':'bowl',at+.095);
}
export function playVictorySound(game) {
  if(context?.state!=='running')return;
  const tones=game==="go"?[660,880]:game==="chess"?[523,659,784]:[523.25,659.25,783.99,1046.5];
  tones.forEach((frequency,index)=>{
    const start=context.currentTime+index*(game?.24:.11);
    const note=context.createOscillator();
    const volume=context.createGain();
    note.type='sine';
    note.frequency.value=frequency;
    volume.gain.setValueAtTime(.001,start);
    volume.gain.exponentialRampToValueAtTime(.13,start+.025);
    volume.gain.exponentialRampToValueAtTime(.001,start+(game?.81:.29));
    note.connect(volume).connect(context.destination);
    note.onended=()=>{note.disconnect();volume.disconnect()};
    note.start(start);
    note.stop(start+(game?.82:.3));
  });
}

// ---------- 짧은 효과음 ----------
// 모두 그 자리에서 합성해요(파일 없음). 설정의 '소리'가 꺼져 있으면 울리지 않아요.
const soundOn=()=>document.getElementById('sound')?.checked!==false;
function tone(freq,start,length,{type='sine',gain=.09,slide=0}={}){
  const note=context.createOscillator(),volume=context.createGain();
  note.type=type;note.frequency.setValueAtTime(freq,start);
  if(slide)note.frequency.exponentialRampToValueAtTime(freq*slide,start+length);
  volume.gain.setValueAtTime(.0001,start);
  volume.gain.exponentialRampToValueAtTime(gain,start+.012);
  volume.gain.exponentialRampToValueAtTime(.0001,start+length);
  note.connect(volume).connect(context.destination);
  note.onended=()=>{note.disconnect();volume.disconnect()};
  note.start(start);note.stop(start+length+.02);
}
const SFX={
  // 보석을 받았을 때: 맑은 종소리 두 번
  gem:t=>{tone(1318.5,t,.32,{gain:.07});tone(1975.5,t+.07,.4,{gain:.06});tone(2637,t+.14,.3,{gain:.03})},
  // 숫자가 올라갈 때: 아주 짧은 톡
  tick:t=>tone(1760+Math.random()*220,t,.05,{type:'triangle',gain:.025}),
  // 건물 짓기·키우기: 쿵 하고 올라가는 화음
  build:t=>{tone(130,t,.22,{type:'triangle',gain:.12,slide:.6});[523.3,659.3,784,1046.5].forEach((f,i)=>tone(f,t+.12+i*.07,.35,{gain:.06}))},
  // 목표 달성: 짧은 팡파르
  goal:t=>{[784,988,1175,1568].forEach((f,i)=>tone(f,t+i*.09,i===3?.5:.16,{type:'triangle',gain:.07}))},
  // 열쇠·보석·봉인 줍기
  pickup:t=>{tone(880,t,.12,{gain:.06,slide:1.5});tone(1760,t+.08,.25,{gain:.05})},
  // 잠긴 길·못 하는 행동: 부드러운 '뿌'
  nope:t=>{tone(220,t,.14,{type:'triangle',gain:.07,slide:.8});tone(196,t+.12,.16,{type:'triangle',gain:.05,slide:.8})},
  // 다음 단계로: 위로 쓸어 올리는 소리
  next:t=>{tone(392,t,.28,{type:'sine',gain:.06,slide:2.2});tone(784,t+.18,.3,{gain:.05})},
};
export function playSfx(name){
  if(!soundOn()||!SFX[name])return;
  try{
    preparePlacementSound();
    if(context?.state!=='running'){context?.resume?.().then(()=>SFX[name](context.currentTime)).catch(()=>{});return}
    SFX[name](context.currentTime);
  }catch{}
}

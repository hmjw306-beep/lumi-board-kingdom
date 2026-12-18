// 배경음악: 음원 파일 없이 Web Audio로 직접 연주해요(다운로드 0KB, 저작권 걱정 없음).
// 화면마다 분위기가 다른 곡이 흐르고, 루미가 말하거나 결과 화면이 뜨면 소리를 줄여요.

const byId=id=>document.getElementById(id);
// 화음은 조의 으뜸음에서 몇 반음 떨어졌는지로 적어요.
const I=[0,4,7], IV=[5,9,12], V=[7,11,14], vi=[9,12,16], ii=[2,5,9];
const THEMES={
  chess:{root:60,bpm:84,prog:[I,IV,vi,V]},
  go:{root:62,bpm:60,prog:[I,vi,IV,V]},
  // 로비: 따뜻하고 반가운 느낌
  lobby:{root:60,bpm:84,prog:[I,vi,IV,V],arp:[0,1,2,1,0,1,2,1],melody:.75,arpGain:.03,padGain:.04},
  // 대국: 생각을 방해하지 않게 느리고 조용하게
  strategy:{root:62,bpm:66,prog:[I,IV,vi,V],arp:[0,null,2,null,1,null,2,null],melody:0,arpGain:.022,padGain:.035},
  // 퍼즐방: 통통 튀는 느낌
  puzzle:{root:67,bpm:104,prog:[I,vi,ii,V],arp:[0,2,1,2,0,2,1,2],melody:.6,arpGain:.026,padGain:.03},
  // 왕국·모험 지도: 신나는 축제 느낌
  kingdom:{root:65,bpm:96,prog:[I,V,vi,IV],arp:[0,1,2,0,1,2,1,2],melody:.85,arpGain:.03,padGain:.04},
};
const PENTA=[0,2,4,7,9];
const freq=m=>440*2**((m-69)/12);

let ctx, master, echo, enabled=true, theme='lobby', nextTime=0, step=0, timer;
try{enabled=localStorage.getItem('ck-bgm')!=='off'}catch{}

function detectTheme(){
  if(!byId('gameView').hidden){
    const game=byId('gameView').dataset.district;
    return ['chess','go'].includes(game)?game:'strategy';
  }
  if(!byId('activityView').hidden)return 'puzzle';
  if(byId('kingdomView')&&!byId('kingdomView').hidden)return 'kingdom';
  if(byId('adventureView')&&!byId('adventureView').hidden)return 'kingdom';
  return 'lobby';
}
function ducked(){
  return document.documentElement.classList.contains('lumi-speaking')||Boolean(document.querySelector('dialog.victory[open]'));
}

function setup(){
  if(ctx)return;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  ctx=new AC();
  master=ctx.createGain();
  master.gain.value=0;
  const comp=ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  // 종소리에 은은한 메아리
  echo=ctx.createDelay(1);
  echo.delayTime.value=.32;
  const feedback=ctx.createGain();feedback.gain.value=.28;
  const wet=ctx.createGain();wet.gain.value=.35;
  echo.connect(feedback).connect(echo);
  echo.connect(wet).connect(master);
}

function note(m,start,length,{type='triangle',gain=.03,attack=.01,release=.25,toEcho=false,detune=0}={}){
  const osc=ctx.createOscillator(), g=ctx.createGain();
  osc.type=type;osc.frequency.value=freq(m);osc.detune.value=detune;
  g.gain.setValueAtTime(0,start);
  g.gain.linearRampToValueAtTime(gain,start+attack);
  g.gain.setTargetAtTime(0,start+Math.max(attack,length-release),release/3);
  osc.connect(g).connect(master);
  if(toEcho)g.connect(echo);
  osc.start(start);osc.stop(start+length+release+.1);
}

// 같은 마디 번호면 같은 가락: 8마디가 한 곡처럼 되풀이돼요.
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function melodyFor(bar,t){
  const r=rng(bar%8*977+t.root*31), chord=t.prog[bar%4];
  const notes=[];
  for(let i=0;i<8;i++){
    if(r()>t.melody||(i%2&&r()<.5))continue;
    const strong=i%4===0;
    const tone=strong?chord[Math.floor(r()*3)]%12:PENTA[Math.floor(r()*5)];
    notes.push([i,t.root+12+tone,strong?2:1]);
  }
  return notes;
}

function schedule(){
  const want=detectTheme();
  const t=THEMES[theme];
  const eighth=60/t.bpm/2;
  // 볼륨: 켜짐/꺼짐, 말할 때 줄이기, 대국 중엔 조금 더 작게
  const level=!enabled||document.hidden?0:(ducked()?.12:want==='strategy'?.38:.5);
  master.gain.setTargetAtTime(level,ctx.currentTime,.4);
  while(nextTime<ctx.currentTime+.35){
    const bar=Math.floor(step/8), i=step%8, chord=t.prog[bar%4];
    if(!i&&want!==theme){theme=want;step=0;nextTime+=eighth;return}
    if(theme==='go'||theme==='chess'){
      if(theme==='chess'){
        if(i%2===0)note(t.root+chord[i/2%3],nextTime,.09,{attack:.004,release:.21,gain:.06});
        if(i===3||i===7)for(const h of [0,12])note(t.root-12+chord[i===3?1:2]+h,nextTime,.25,{type:'triangle',attack:.09,release:.26,gain:h?.012:.041});
      }else if(bar%2===0){
        if(i===0||i===3)note(t.root+12+chord[i?2:0],nextTime,.065,{gain:.037,attack:.005,release:.48});
        if(i===2)note(t.root+chord[1],nextTime,1.8,{type:'sine',gain:.048,attack:.33,release:.55});
      }else if(!i){
        for(const [dt,key] of [[0,17],[.035,24]])note(t.root+key,nextTime+dt,.04,{type:'sine',gain:.022,release:.16});
      }
      nextTime+=eighth;step++;continue;
    }
    if(i===0){
      // 마디가 시작될 때만 곡을 바꿔 자연스럽게 넘어가요.

      for(const tone of chord){
        note(t.root-12+tone,nextTime,eighth*8,{type:'sine',gain:t.padGain,attack:.5,release:1.2});
        note(t.root-12+tone,nextTime,eighth*8,{type:'triangle',gain:t.padGain*.4,attack:.6,release:1.2,detune:7});
      }
      note(t.root-24+chord[0],nextTime,eighth*3,{type:'sine',gain:.07,attack:.02,release:.4});
      for(const [at,m,len] of melodyFor(bar,t))note(m,nextTime+at*eighth,eighth*len,{type:'sine',gain:.035,attack:.005,release:.5,toEcho:true});
    }
    if(i===4)note(t.root-24+chord[0],nextTime,eighth*3,{type:'sine',gain:.06,attack:.02,release:.4});
    const a=t.arp[i];
    if(a!==null)note(t.root+chord[a],nextTime,eighth*.9,{gain:t.arpGain,attack:.005,release:.18});
    nextTime+=eighth;step++;
  }
}

function start(){
  if(!enabled)return;
  setup();
  if(!ctx)return;
  ctx.resume?.();
  if(timer)return;
  theme=detectTheme();
  nextTime=ctx.currentTime+.1;step=0;
  timer=setInterval(schedule,100);
}
function stop(){
  if(!ctx)return;
  master.gain.setTargetAtTime(0,ctx.currentTime,.2);
  clearInterval(timer);timer=null;
  setTimeout(()=>{if(!enabled)ctx.suspend?.()},600);
}

// 브라우저는 사용자가 화면을 처음 누른 뒤에야 소리를 낼 수 있어요.
const unlock=()=>{if(enabled)start()};
addEventListener('pointerdown',unlock,{passive:true});
addEventListener('keydown',unlock);
document.addEventListener('visibilitychange',()=>{
  if(!ctx)return;
  if(document.hidden)ctx.suspend?.();
  else if(enabled){ctx.resume?.();nextTime=Math.max(nextTime,ctx.currentTime+.1)}
});

// ---------- 환경설정 스위치 ----------
const soundLabel=byId('sound')?.closest('label');
if(soundLabel){
  const label=document.createElement('label');
  label.textContent='배경음악';
  const input=document.createElement('input');
  input.id='bgm';input.type='checkbox';input.setAttribute('role','switch');input.checked=enabled;
  label.append(input);
  soundLabel.after(label);
  input.onchange=()=>{
    enabled=input.checked;
    try{localStorage.setItem('ck-bgm',enabled?'on':'off')}catch{}
    if(enabled)start();else stop();
  };
}

export const music={start,stop,get theme(){return theme}};

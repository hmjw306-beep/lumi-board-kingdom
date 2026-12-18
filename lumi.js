import {recordingByLine} from './voices/recordings.js';
const recordedSamples = new Set(recordingByLine.values());
const synth = window.speechSynthesis;
let current;
let activeClip;
let recordedPlayer;

export const lumiSamples = {
  welcome: '안녕, 나는 루미야. 우리 같이 첫 수를 배워 볼까?',
  practice: '금색으로 표시된 하얀 폰이 보이니? 그 폰을 앞으로 두 칸 옮겨 봐.',
  retry: '괜찮아. 우리 다시 한 번 같이 생각해 보자.',
};

function findKoreanVoice(voices) {
  const korean = voices.filter(voice => /^ko([-_]|$)/i.test(voice.lang));
  const naturalVoice = /natural|neural|premium|enhanced|자연|고품질/i;
  return korean.find(voice => voice.localService && naturalVoice.test(voice.name))
    ?? korean.find(voice => naturalVoice.test(voice.name))
    ?? korean.find(voice => voice.localService)
    ?? korean[0];
}

export function stopLumi() {
  current = undefined;
  if (activeClip) {
    const clip = activeClip;
    activeClip = undefined;
    clip.onplaying=clip.onended=clip.onerror=null;
    clip.pause();
  }
  synth?.cancel();
  document.documentElement.classList.remove('lumi-speaking');
}

export function speakLumi(text, report = () => {}, sample, nextSample, onComplete) {
  stopLumi();
  sample ??= recordingByLine.get(text);
  const recordedLine = recordedSamples.has(sample) || /^(?:(?:chess|gomoku|go|janggi)-(?:practice-)?\d{2}|room-(?:maze|memory|reversi)|chess-check-(?:retry-)?\d{2}|correct|course-complete|practice-complete)$/.test(sample ?? '');
  if ((!lumiSamples[sample] && !recordedLine) || typeof Audio !== 'function') {
    speakFallback(text, report, onComplete);
    return;
  }
  const extension = 'wav';
  const clip=recordedPlayer??=new Audio();
  clip.src=new URL(`./voices/${sample}.${extension}`,import.meta.url).href;
  activeClip=clip;
  const playback=Symbol();
  clip.playback=playback;
  const finish = (next, followingSample) => {
    if (activeClip !== clip || clip.playback!==playback) return;
    stopLumi();
    if (next) {
      if (followingSample) speakLumi(next, report, followingSample,undefined,onComplete);
      else speakFallback(next, report,onComplete);
    }else onComplete?.();
  };
  clip.onplaying = () => {
    if (activeClip !== clip || clip.playback!==playback) return;
    document.documentElement.classList.add('lumi-speaking');
    document.dispatchEvent(new CustomEvent('lumi-line-start',{detail:lumiSamples[sample]??text}));
  };
  const prefix = lumiSamples[sample];
  clip.onended = () => finish(prefix && text.startsWith(prefix)
    ? text.slice(prefix.length).trim() : '', nextSample);
  clip.onerror = () => finish(text);
  clip.play().catch(() => finish(text));
}

function speakFallback(text, report, onComplete) {
  if(document.getElementById('recordedOnly')?.checked){
    report('녹음이 없는 안내는 글로 표시해요.');
    onComplete?.();return;
  }
  if (!synth || !window.SpeechSynthesisUtterance) {
    report('이 브라우저에서 음성 안내를 사용할 수 없어요.');
    return;
  }
  const spokenText = text.replace(/(\d+)\s*[×x]\s*(\d+)/g, '가로 $1줄, 세로 $2줄');
  const line = new SpeechSynthesisUtterance(spokenText);
  const voices = synth.getVoices();
  const korean = findKoreanVoice(voices);
  if (voices.length && !korean) {
    report('기기에 한국어 음성을 추가하면 루미의 안내를 들을 수 있어요.');
    return;
  }
  line.lang = 'ko-KR';
  if (korean) line.voice = korean;
  line.rate = 1.02;
  line.pitch = 1.23;
  current = line;
  line.onstart = () => {
    if (current !== line) return;
    document.documentElement.classList.add('lumi-speaking');
    document.dispatchEvent(new CustomEvent('lumi-line-start',{detail:text}));
  };
  line.onend = () => {
    if (current === line){stopLumi();onComplete?.()}
  };
  line.onerror = () => {
    if (current !== line) return;
    stopLumi();
    report('음성 안내를 시작하지 못했어요. 기기의 한국어 음성 설정을 확인해 주세요.');
  };
  try { synth.speak(line); }
  catch { line.onerror(); }
}




export function praiseThenAdvance(advance){
  let pause, done=false;
  function go(){
    if(done)return;
    done=true;
    clearTimeout(deadline);
    clearTimeout(pause);
    pause=setTimeout(advance,350);
  }
  const deadline=setTimeout(go,3800);
  speakLumi('맞았어! 준비되면 다음으로 가자.',undefined,'correct',undefined,go);
  return ()=>{done=true;clearTimeout(deadline);clearTimeout(pause)};
}

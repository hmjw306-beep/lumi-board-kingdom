// 부모님 공간: 어른 확인, 사용 시간 기록, 하루 놀이 시간 제한, 리포트, 기록 백업.
// 모든 기록은 이 기기에만 저장되고 어디에도 보내지 않아요.
import {state,activeProfile,listProfiles,deleteProfile,resetProfileProgress,totalStars,STICKERS,today,toast,leaveOtherScreens,openProfiles} from './kingdom.js';
import {courses} from './school.js';
import {speakLumi,stopLumi} from './lumi.js';

const byId=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const josa=(word,withFinal,without)=>{
  const code=word.charCodeAt(word.length-1)-0xAC00;
  return word+((code>=0&&code<11172&&code%28)||/[013678]$/.test(word)?withFinal:without);
};
const el=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text!=null)e.textContent=text;return e};

const CATEGORY={coloring:'🎨 색칠하기',workshop:'💎 보석 공방',chess:'♞ 체스',gomoku:'⚫ 오목',go:'⚪ 바둑',janggi:'🏯 장기',reversi:'🔄 리버시',maze:'🗝️ 보물 미로',
  memory:'🃏 짝맞추기',daily:'🧩 오늘의 퍼즐',kingdom:'🏰 왕국·모험 지도',lobby:'🏠 둘러보기'};
const BOARD_GAMES=[['chess','체스'],['gomoku','오목'],['go','바둑'],['janggi','장기']];
const LIMITS=[0,15,20,30,45,60,90];
const KEEP_DAYS=31;

// ---------- 설정 ----------
const settings=()=>{const s=read('ck-parent',{});return {limits:{},...s}};
const limitOf=id=>Number(settings().limits[id])||0;
function setLimit(id,minutes){
  const s=settings();
  // 부모님이 정한 그때의 플레이어는 모두 기록해 둬요('제한 없음'도 0으로).
  for(const p of listProfiles())s.limits[p.id]??=0;
  s.limits[id]=minutes;
  write('ck-parent',s);
}
// 제한을 피하려고 새 플레이어를 만들면, 가장 짧은 제한이 자동으로 걸려요.
function guardNewProfiles(){
  const s=settings(), set=Object.values(s.limits).map(Number).filter(m=>m>0);
  if(!set.length)return;
  let changed=false;
  for(const p of listProfiles())if(s.limits[p.id]===undefined){s.limits[p.id]=Math.min(...set);changed=true}
  if(changed)write('ck-parent',s);
}

// ---------- 사용 시간 ----------
const usageKey=id=>'ck-usage-'+id;
function usage(id=activeProfile().id){const u=read(usageKey(id),{});return {days:{},bonus:{},...u}}
const dayRecord=(u,day=today())=>u.days[day]??{total:0,by:{}};
const minutes=sec=>Math.round(sec/60);
function usedToday(id){return dayRecord(usage(id)).total}
function allowance(id){
  const limit=limitOf(id);
  return limit?limit+(Number(usage(id).bonus[today()])||0):0;
}

function category(){
  if(document.querySelector('dialog.daily-menu[open]'))return 'daily';
  if(!byId('gameView').hidden)return document.querySelector('button[data-game][aria-pressed="true"]')?.dataset.game??'chess';
  if(!byId('activityView').hidden){
    // 방 이름이 바뀌어도 놀이 시간이 맞는 게임에 쌓이도록 게임 번호를 직접 읽어요.
    return byId('activityView').dataset.game in CATEGORY?byId('activityView').dataset.game:'lobby';
  }
  if(byId('kingdomView')?.hidden===false||byId('adventureView')?.hidden===false)return 'kingdom';
  return 'lobby';
}

let lastInput=0;
for(const type of ['pointerdown','keydown','wheel'])addEventListener(type,()=>{lastInput=Date.now()},{passive:true,capture:true});
const TICK=15;
function record(){
  // 화면이 보이고, 최근 2분 안에 누른 적이 있을 때만 '놀고 있는 시간'으로 세요.
  if(document.hidden||Date.now()-lastInput>120000||restDialog.open)return;
  const id=activeProfile().id, u=usage(id), day=today(), rec=dayRecord(u,day), cat=category();
  rec.total+=TICK;rec.by[cat]=(rec.by[cat]??0)+TICK;
  u.days[day]=rec;
  const keep=new Set(Array.from({length:KEEP_DAYS},(_,i)=>today(-i)));
  for(const d of Object.keys(u.days))if(!keep.has(d))delete u.days[d];
  for(const d of Object.keys(u.bonus))if(!keep.has(d))delete u.bonus[d];
  write(usageKey(id),u);
}
setInterval(record,TICK*1000);

// ---------- 하루 제한 ----------
const notice={}; // 'id|날짜' → {warned5, warned1, graceUntil}
const inPlay=()=>!document.querySelector('dialog.victory[open]')&&
  (!byId('gameView').hidden||!byId('activityView').hidden||Boolean(document.querySelector('dialog.daily-menu[open]')));
function checkLimit(){
  guardNewProfiles();
  const id=activeProfile().id, allowed=allowance(id);
  if(!allowed){if(restDialog.open)closeRest();return}
  const left=allowed*60-usedToday(id);
  const n=notice[id+'|'+today()]??={};
  if(left>0){
    if(restDialog.open)closeRest();
    if(left<=60&&!n.warned1){n.warned1=n.warned5=true;toast('⏰ 놀이 시간이 1분 남았어요');}
    else if(left<=300&&!n.warned5){n.warned5=true;toast('⏰ 놀이 시간이 5분 남았어요. 마무리할 준비를 해요!');}
    return;
  }
  if(restDialog.open||panel.open||gate.open||document.querySelector('.profile-menu[open][data-welcome]'))return;
  if(inPlay()){
    if(!n.graceUntil){
      n.graceUntil=Date.now()+5*60000;
      toast('⏰ 오늘 놀이 시간이 다 됐어요. 이번 판만 마무리해요!');
      return;
    }
    if(Date.now()<n.graceUntil)return;
  }
  showRest();
}
setInterval(checkLimit,3000);
document.addEventListener('kingdom:change',()=>setTimeout(checkLimit,0));

// ---------- 어른 확인 ----------
const gate=document.createElement('dialog');
gate.className='game-menu parent-gate';
gate.setAttribute('aria-labelledby','gateTitle');
gate.innerHTML=`
  <form method="dialog">
    <div class="menu-heading"><div><p class="menu-caption">어른만 열 수 있어요</p><h2 id="gateTitle">부모님 확인</h2></div></div>
    <div class="gate-body">
      <p data-purpose></p>
      <label class="gate-question"><span data-question></span><input name="answer" inputmode="numeric" autocomplete="off" maxlength="4" required></label>
      <p class="gate-error" role="alert"></p>
    </div>
    <div class="menu-footer"><button type="button" data-cancel>취소</button><button type="submit" class="menu-primary">확인</button></div>
  </form>`;
document.body.append(gate);
const gateForm=gate.querySelector('form'), gateInput=gateForm.answer;
let answer=0, gateResolve=null, gateUntil=0;
function newQuestion(){
  const a=11+Math.floor(Math.random()*9), b=3+Math.floor(Math.random()*7);
  answer=a*b;
  gate.querySelector('[data-question]').textContent=a+' × '+b+' = ';
  gateInput.value='';
}
function finishGate(ok){
  if(ok)gateUntil=Date.now()+5*60000;
  const resolve=gateResolve;gateResolve=null;
  gate.close();
  resolve?.(ok);
}
gateForm.onsubmit=event=>{
  event.preventDefault();
  if(Number(gateInput.value.trim())===answer){finishGate(true);return}
  gate.querySelector('.gate-error').textContent='답이 달라요. 새 문제를 풀어 주세요.';
  newQuestion();
  gateInput.focus();
};
gate.querySelector('[data-cancel]').onclick=()=>finishGate(false);
gate.addEventListener('cancel',event=>{event.preventDefault();finishGate(false)});
/** 어른인지 확인해요. 한 번 맞히면 5분 동안은 다시 묻지 않아요. */
export function askParent(purpose='부모님 화면을 열려면 문제를 풀어 주세요.'){
  if(Date.now()<gateUntil)return Promise.resolve(true);
  return new Promise(resolve=>{
    gateResolve?.(false);
    gateResolve=resolve;
    gate.querySelector('[data-purpose]').textContent=purpose;
    gate.querySelector('.gate-error').textContent='';
    newQuestion();
    if(!gate.open)gate.showModal();
    gateInput.focus();
  });
}

document.addEventListener('profile:add',event=>{
  const limited=Object.values(settings().limits).some(m=>Number(m)>0);
  if(!limited||Date.now()<gateUntil)return;
  event.preventDefault();
  askParent('놀이 시간이 정해져 있어서, 새 플레이어는 부모님이 만들어 주세요.').then(ok=>{if(ok)event.detail.retry()});
});

// ---------- 쉬는 시간 화면 ----------
const restDialog=document.createElement('dialog');
restDialog.className='game-menu rest-menu';
restDialog.setAttribute('aria-labelledby','restTitle');
restDialog.innerHTML=`
  <div class="rest-body">
    <img src="lumi-guide.webp" alt="루미">
    <p class="menu-caption" data-who></p>
    <h2 id="restTitle">오늘은 여기까지!</h2>
    <p class="rest-line">눈도 쉬고, 몸도 쭉 펴 보자. 내일 또 만나요! 🌙</p>
    <p class="rest-today" data-today></p>
  </div>
  <div class="menu-footer"><button type="button" data-switch>다른 플레이어로 바꾸기</button><button type="button" class="menu-primary" data-more>부모님: 10분 더</button></div>`;
document.body.append(restDialog);
restDialog.addEventListener('cancel',event=>event.preventDefault());
restDialog.querySelector('[data-more]').onclick=async()=>{
  if(!await askParent('10분 더 놀 수 있게 하려면 문제를 풀어 주세요.'))return;
  const id=activeProfile().id, u=usage(id), day=today();
  u.bonus[day]=(Number(u.bonus[day])||0)+10;
  write(usageKey(id),u);
  notice[id+'|'+day]={};
  closeRest();
  toast('⏰ 10분 더 놀 수 있어요!');
};
restDialog.querySelector('[data-switch]').onclick=()=>openProfiles();
function showRest(){
  const p=activeProfile(), rec=dayRecord(usage(p.id));
  leaveOtherScreens();
  document.querySelectorAll('dialog[open]').forEach(d=>{if(d!==restDialog&&d!==gate)d.close()});
  stopLumi();
  restDialog.querySelector('[data-who]').textContent=p.avatar+' '+p.name;
  const top=Object.entries(rec.by).filter(([c])=>c!=='lobby').sort((a,b)=>b[1]-a[1])[0];
  restDialog.querySelector('[data-today]').textContent='오늘 '+minutes(rec.total)+'분 놀았어요'+(top?' · 가장 많이 한 놀이: '+CATEGORY[top[0]]:'');
  restDialog.querySelector('[data-switch]').hidden=listProfiles().length<2;
  restDialog.showModal();
  speakLumi('오늘은 여기까지! 정말 재미있었어. 내일 또 만나요.');
}
function closeRest(){if(restDialog.open)restDialog.close()}

// ---------- 부모님 화면 ----------
const panel=document.createElement('dialog');
panel.className='game-menu parent-menu';
panel.setAttribute('aria-labelledby','parentTitle');
panel.innerHTML=`
  <div class="menu-heading"><div><p class="menu-caption">부모님 공간</p><h2 id="parentTitle">아이 리포트</h2></div><button type="button" class="menu-close" aria-label="닫기" data-close>×</button></div>
  <div class="parent-tabs" role="tablist" aria-label="아이 고르기"></div>
  <div class="parent-body"></div>
  <div class="menu-footer"><p>🔒 모든 기록은 이 기기에만 저장되고, 어디에도 보내지 않아요.</p></div>`;
document.body.append(panel);
panel.querySelector('[data-close]').onclick=()=>panel.close();
let viewing=null;

const DAY_NAMES=['일','월','화','수','목','금','토'];
function weekDays(){
  return Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(d.getDate()-(6-i));
    return {key:today(-(6-i)),label:i===6?'오늘':DAY_NAMES[d.getDay()]};
  });
}
function learning(id){
  return [...BOARD_GAMES,['reversi','리버시'],['workshop','보석 공방']].map(([mode,name])=>{
    const schoolKey='ck-school-'+(id==='1'?'':id+'-')+mode;
    const saved=read(schoolKey,0);
    const total=courses[mode]?.length??0;
    const lessons=Math.min(total,Array.isArray(saved)?saved.length:Number(saved)||0);
    const practice=(()=>{try{return localStorage.getItem('ck-first-practice-'+id+'-'+mode)==='done'}catch{return false}})();
    const graduated=(()=>{try{return localStorage.getItem('ck-graduation-'+id+'-'+mode)!==null}catch{return false}})();
    return {mode,name,lessons,total,practice,graduated};
  });
}
function section(title){const s=el('section','parent-section');s.append(el('h3','',title));return s}

function render(){
  const profiles=listProfiles();
  if(!profiles.some(p=>p.id===viewing))viewing=activeProfile().id;
  const tabs=panel.querySelector('.parent-tabs');
  tabs.replaceChildren(...profiles.map(p=>{
    const b=el('button','',p.avatar+' '+p.name);
    b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(p.id===viewing));
    b.onclick=()=>{viewing=p.id;render()};
    return b;
  }));
  const p=profiles.find(o=>o.id===viewing), st=state(p.id), u=usage(p.id);
  const body=panel.querySelector('.parent-body');
  body.replaceChildren();

  // 한 줄 요약
  const days=weekDays();
  const weekSec=days.reduce((sum,d)=>sum+(u.days[d.key]?.total??0),0);
  const byCat={};
  for(const d of days)for(const [c,s] of Object.entries(u.days[d.key]?.by??{}))byCat[c]=(byCat[c]??0)+s;
  const ranked=Object.entries(byCat).filter(([c])=>c!=='lobby').sort((a,b)=>b[1]-a[1]);
  const learn=learning(p.id);
  let summary=josa(p.name,'은','는')+' 이번 주 '+minutes(weekSec)+'분 놀았어요.';
  if(ranked.length)summary+=' 가장 많이 한 놀이는 '+josa(CATEGORY[ranked[0][0]].replace(/^\S+\s/,''),'이에요','예요')+'.';
  summary+=' 지금까지 '+st.games+'판 중 '+st.wins+'번 이겼고, 별 '+totalStars(st)+'개와 스티커 '+st.stickers.length+'개를 모았어요.';
  if(st.daily.streak>=2&&st.daily.last===today())summary+=' 오늘의 퍼즐을 '+st.daily.streak+'일 연속 풀고 있어요! 👏';
  const graduatedNames=learn.filter(l=>l.graduated).map(l=>l.name);
  if(graduatedNames.length)summary+=' '+graduatedNames.join('·')+' 졸업 대국을 마쳤어요.';
  body.append(el('p','parent-summary',summary));

  const progress=section('캐릭터 관리');
  progress.append(el('p','parent-hint',p.name+'의 이름과 얼굴을 유지한 채 새로 시작할 수 있어요.'));
  const profileActions=el('div','parent-actions');
  function profileAction(label,description,confirmLabel,run){
    const button=el('button','parent-danger',label);
    button.type='button';
    button.onclick=()=>{
      progress.querySelector('.restore-confirm')?.remove();
      const box=el('div','restore-confirm');
      box.append(el('p','',description));
      const cancel=el('button','','취소');
      cancel.type='button';
      cancel.onclick=()=>{box.remove();button.focus()};
      const confirm=el('button','parent-danger',confirmLabel);
      confirm.type='button';confirm.onclick=run;
      box.append(cancel,confirm);
      progress.append(box);
      cancel.focus();
    };
    profileActions.append(button);
  }
  profileAction('처음부터 시작',p.name+'의 별, 보석, 왕국, 스티커, 저장된 대국과 게임 진도가 지워져요. 놀이 시간과 제한은 유지돼요. 진도를 되돌릴 수 없어요.','진도 지우기',()=>{
    if(!resetProfileProgress(p.id)){toast('진도를 지우지 못했어요. 잠시 후 다시 해 주세요.');return}
    if(p.id===activeProfile().id){location.reload();return}
    render();
    toast(p.name+'의 게임 진도를 지웠어요.');
  });
  const lastCharacter=profiles.length===1;
  const deleteDescription=lastCharacter
    ?p.name+'의 캐릭터와 게임 진도를 지우고 새 이름과 얼굴을 고르는 화면을 열어요. 놀이 시간과 제한은 이어져요. 삭제는 되돌릴 수 없어요.'
    :p.name+'의 캐릭터와 저장된 게임 진도, 사용 기록을 모두 지워요. 되돌릴 수 없어요.';
  profileAction('캐릭터 삭제',deleteDescription,'캐릭터 삭제 확인',()=>{
    const result=deleteProfile(p.id);
    if(!result){toast('캐릭터를 지우지 못했어요. 잠시 후 다시 해 주세요.');return}
    if(result==='welcome'){location.reload();return}
    toast(p.name+'의 캐릭터를 지웠어요.');
    viewing=null;render();
  });
  progress.append(profileActions);
  body.append(progress);

  // 7일 막대그래프
  const week=section('최근 7일 놀이 시간');
  const maxSec=Math.max(60*10,...days.map(d=>u.days[d.key]?.total??0));
  const limit=limitOf(p.id);
  const chart=el('div','week-chart');
  chart.setAttribute('role','img');
  chart.setAttribute('aria-label','최근 7일: '+days.map(d=>d.label+' '+minutes(u.days[d.key]?.total??0)+'분').join(', '));
  if(limit){
    const line=el('span','limit-line');
    line.style.bottom='calc('+Math.min(100,limit*60/maxSec*100)+'% + 22px)';
    line.dataset.label='제한 '+limit+'분';
    chart.append(line);
  }
  for(const d of days){
    const sec=u.days[d.key]?.total??0;
    const col=el('div','week-col'+(d.label==='오늘'?' today':''));
    const value=el('span','week-value',minutes(sec)+'분');
    const bar=el('span','week-bar');bar.style.height=(sec/maxSec*100)+'%';
    col.append(value,bar,el('span','week-day',d.label));
    chart.append(col);
  }
  week.append(chart);
  body.append(week);

  // 놀이별 시간
  const games=section('이번 주 놀이별 시간');
  if(!ranked.length)games.append(el('p','parent-empty','아직 기록이 없어요. 아이가 놀기 시작하면 여기에 쌓여요.'));
  else{
    const list=el('ul','cat-list');
    const top=ranked[0][1];
    for(const [c,s] of ranked){
      const li=el('li');
      const bar=el('span','cat-bar');bar.style.width=Math.max(4,s/top*100)+'%';
      li.append(el('span','cat-name',CATEGORY[c]??c),el('span','cat-track'),el('span','cat-min',Math.max(1,minutes(s))+'분'));
      li.querySelector('.cat-track').append(bar);
      list.append(li);
    }
    games.append(list);
  }
  body.append(games);

  // 배움 진도
  const prog=section('배움 진도');
  const table=el('table','learn-table');
  table.innerHTML='<thead><tr><th>게임</th><th>루미 수업</th><th>판 위 연습</th><th>졸업 대국</th><th>이긴 최고 단계</th></tr></thead>';
  const tb=el('tbody');
  for(const l of learn){
    const tr=el('tr');
    const best=st.bestLevel[l.mode];
    for(const text of [l.name,l.lessons+' / '+l.total,l.practice?'✅':'—',l.graduated?'🎓':'—',best?'Lv.'+best:'—'])tr.append(el('td','',text));
    tb.append(tr);
  }
  table.append(tb);
  prog.append(table);
  const stats=el('div','parent-stats');
  for(const [label,value] of [['승리',st.wins+' / '+st.games+'판'],['모험 별','⭐ '+totalStars(st)],['오늘의 퍼즐',st.daily.count+'번 · 최고 '+st.daily.best+'일 연속'],
    ['스티커',st.stickers.length+' / '+STICKERS.length],['가족 대국',st.family+'판'],['보석','💎 '+st.gems+' (모은 보석 '+st.earned+')']]){
    const box=el('div','stat');box.append(el('small','',label),el('strong','',value));stats.append(box);
  }
  prog.append(stats);
  body.append(prog);

  // 설정
  const set=section('놀이 시간 설정');
  const row=el('label','parent-row');
  row.append(el('span','','하루 놀이 시간'));
  const sel=el('select');
  for(const m of LIMITS)sel.append(new Option(m?m+'분':'제한 없음',String(m)));
  sel.value=String(limit);
  if(!LIMITS.includes(limit))sel.append(new Option(limit+'분',String(limit),true,true));
  sel.onchange=()=>{setLimit(p.id,Number(sel.value));notice[p.id+'|'+today()]={};render();checkLimit()};
  row.append(sel);
  set.append(row);
  const todayMin=minutes(usedToday(p.id)), bonus=Number(u.bonus[today()])||0;
  set.append(el('p','parent-hint',limit
    ?'오늘 '+todayMin+'분 사용 · '+(limit+bonus)+'분까지'+(bonus?' (추가 '+bonus+'분 포함)':'')+'. 시간이 다 되면 진행 중인 판은 5분 안에 마무리하게 하고, 루미가 쉬는 시간을 알려 줘요.'
    :'오늘 '+todayMin+'분 사용. 제한을 정하면 5분·1분 전에 알려 주고, 시간이 다 되면 쉬는 시간 화면이 떠요.'));
  body.append(set);

  // 기록 백업
  const backup=section('기록 백업');
  backup.append(el('p','parent-hint','브라우저 기록을 지우거나 기기를 바꾸면 진도가 사라질 수 있어요. 백업 파일로 저장해 두면 다시 되살릴 수 있어요.'));
  const ago=backupAge();
  backup.append(el('p','parent-backup-age'+(ago===null||ago>=BACKUP_DAYS?' due':''),
    ago===null?'아직 백업한 적이 없어요. 지금 한 번 저장해 두세요.':ago===0?'마지막 백업: 오늘':'마지막 백업: '+ago+'일 전'+(ago>=BACKUP_DAYS?' · 새로 저장해 두면 좋아요':'')));
  if(needsHomeScreen())backup.append(el('p','parent-hint home-tip','아이패드·아이폰 사파리에서는 오랫동안 열지 않은 웹사이트의 기록이 지워질 수 있어요. 공유 버튼(네모에 위쪽 화살표) → "홈 화면에 추가"로 앱처럼 설치해 쓰면 더 안전해요.'));
  const actions=el('div','parent-actions');
  const exportBtn=el('button','','💾 백업 파일 저장');exportBtn.type='button';exportBtn.onclick=exportBackup;
  const importBtn=el('button','','📂 백업에서 되살리기');importBtn.type='button';
  const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
  importBtn.onclick=()=>file.click();
  file.onchange=()=>file.files[0]&&importBackup(file.files[0],backup);
  actions.append(exportBtn,importBtn,file);
  backup.append(actions);
  body.append(backup);

}

// ---------- 백업 ----------
function exportBackup(){
  const data={};
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('ck-'))data[k]=localStorage.getItem(k)}}catch{}
  const blob=new Blob([JSON.stringify({app:'board-kingdom',version:1,saved:new Date().toISOString(),data},null,1)],{type:'application/json'});
  const a=el('a');
  a.href=URL.createObjectURL(blob);
  const d=new Date();
  a.download='보드왕국-백업-'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'.json';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  write('ck-last-backup',Date.now());
  toast('💾 백업 파일을 저장했어요.');
  if(panel.open)render();
}
// ---------- 백업 알림 ----------
const BACKUP_DAYS=14;
function backupAge(){
  const at=read('ck-last-backup',null);
  return at?Math.floor((Date.now()-at)/86400000):null;
}
// 아이패드·아이폰 사파리에서 홈 화면 앱이 아닌 웹사이트로 열었을 때
function needsHomeScreen(){
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  return ios&&!standalone;
}
// 앱을 열 때, 기록이 쌓였는데 오래 백업하지 않았으면 부모님께 알려요(최대 일주일에 한 번).
setTimeout(()=>{
  const earned=listProfiles().reduce((sum,p)=>sum+(state(p.id).earned||0),0);
  if(earned<30)return;
  const ago=backupAge(), last=read('ck-backup-nudge',0);
  if(Date.now()-last<7*86400000)return;
  if(ago!==null&&ago<BACKUP_DAYS&&!needsHomeScreen())return;
  write('ck-backup-nudge',Date.now());
  toast(ago===null||ago>=BACKUP_DAYS?'부모님께: 기록을 한 번 백업해 두세요 · 설정 → 부모님 화면':'부모님께: 홈 화면에 추가하면 기록이 더 안전해요 · 설정 → 부모님 화면');
},6000);
async function importBackup(fileObj,where){
  where.querySelector('.restore-confirm')?.remove();
  let parsed;
  try{parsed=JSON.parse(await fileObj.text())}catch{parsed=null}
  if(parsed?.app!=='board-kingdom'||typeof parsed.data!=='object'){toast('보드 왕국 백업 파일이 아니에요.');return}
  const entries=Object.entries(parsed.data).filter(([k,v])=>k.startsWith('ck-')&&typeof v==='string');
  const names=(()=>{try{return JSON.parse(parsed.data['ck-profiles']).map(p=>p.avatar+' '+p.name).join(', ')}catch{return '플레이어 1'}})();
  const box=el('div','restore-confirm');
  box.append(el('p','',(parsed.saved?new Date(parsed.saved).toLocaleString('ko-KR')+'에 저장한 ':'')+'백업이에요 ('+names+'). 지금 기록은 모두 이 백업으로 바뀌어요.'));
  const ok=el('button','parent-danger','되살리기');ok.type='button';
  const no=el('button','','취소');no.type='button';no.onclick=()=>box.remove();
  ok.onclick=()=>{
    try{
      const old=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('ck-'))old.push(k)}
      old.forEach(k=>localStorage.removeItem(k));
      for(const [k,v] of entries)localStorage.setItem(k,v);
    }catch{toast('되살리지 못했어요. 저장 공간을 확인해 주세요.');return}
    location.reload();
  };
  box.append(ok,no);
  where.append(box);
}

export async function openParent(){
  if(!await askParent())return;
  viewing=activeProfile().id;
  render();
  if(!panel.open)panel.showModal();
}

// 환경설정 창 맨 아래에 '부모님 화면' 버튼을 달아요.
{
  const list=document.querySelector('#options .settings-list');
  if(list){
    const btn=el('button','parent-open','부모님 화면 (놀이 시간 · 리포트 · 백업)');
    btn.type='button';btn.id='parentOpen';
    btn.onclick=()=>{byId('options').close();openParent()};
    const about=el('button','parent-open about-open','게임 정보 · 오픈소스 라이선스');
    about.type='button';about.id='aboutOpen';
    about.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#5571ad"/><circle cx="16" cy="9" r="2.3" fill="white"/><path stroke="white" stroke-width="4" stroke-linecap="round" d="M16 15v8"/></svg>');
    about.onclick=()=>{byId('options').close();openAbout()};
    list.append(btn,about);
  }
}

// ---------- 게임 정보 · 오픈소스 고지 ----------
const aboutDialog=document.createElement('dialog');
aboutDialog.className='game-menu about-menu';
aboutDialog.setAttribute('aria-labelledby','aboutTitle');
aboutDialog.innerHTML=`
  <div class="menu-heading"><div><p class="menu-caption">게임 정보</p><h2 id="aboutTitle">오픈소스 라이선스</h2></div><button type="button" class="menu-close" aria-label="닫기" data-close>×</button></div>
  <div class="about-body">
    <p>루미의 보드 왕국은 아래 오픈소스 소프트웨어를 사용해요. 고마운 개발자분들께 감사드려요.</p>
    <ul class="about-list">
      <li><strong>Stockfish.js 19</strong> · GNU GPL v3 · 체스 컴퓨터 상대<br><small>수정 없이 별도 작업자(Web Worker)에서 실행해요. 소스 코드: <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">github.com/nmrugg/stockfish.js</a> · 원본 엔진: <a href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noopener">official-stockfish/Stockfish</a></small></li>
      <li><strong>chess.js</strong> · BSD 2-Clause · 체스 규칙 계산<br><small>Copyright (c) 2025, Jeff Hlywa</small></li>
      <li><strong>three.js r170</strong> · MIT · 3D 게임판<br><small>Copyright © 2010-2024 three.js authors</small></li>
    </ul>
    <p class="parent-hint">이 소프트웨어들은 어떠한 보증도 없이 제공돼요. 라이선스 전문은 아래에서 볼 수 있어요.</p>
    <div class="parent-actions"><button type="button" data-file="licenses/THIRD-PARTY-NOTICES.txt">전체 고지문 보기</button><button type="button" data-file="licenses/GPL-3.0.txt">GPL v3 전문 보기</button></div>
    <pre class="about-text" hidden tabindex="0"></pre>
  </div>`;
document.body.append(aboutDialog);
aboutDialog.querySelector('[data-close]').onclick=()=>aboutDialog.close();
aboutDialog.querySelectorAll('[data-file]').forEach(b=>b.onclick=async()=>{
  const pre=aboutDialog.querySelector('.about-text');
  try{pre.textContent=await (await fetch(b.dataset.file)).text()}catch{pre.textContent='파일을 불러오지 못했어요: '+b.dataset.file}
  pre.hidden=false;pre.scrollTop=0;pre.focus();
});
export function openAbout(){
  aboutDialog.querySelector('.about-text').hidden=true;
  if(!aboutDialog.open)aboutDialog.showModal();
}
checkLimit();

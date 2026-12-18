// 왕국 그림: 건물·머리 장식·친구를 같은 동화책 화풍(굵은 갈색 테두리, 따뜻한 색)으로 그린 SVG.
// 이미지 파일 없이 코드로 그려서 가볍고, 어떤 화면 크기에서도 선명해요.

const L='#3b2a1e'; // 테두리 색
const s=(w=2.6)=>`stroke="${L}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const shadow=(rx=34,cy=95)=>`<ellipse cx="50" cy="${cy}" rx="${rx}" ry="4" fill="#2a1a0c" opacity=".18"/>`;
const shine=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w,h)/2}" fill="#fff" opacity=".45"/>`;
const eye=(x,y,r=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${L}"/><circle cx="${x+.9}" cy="${y-.9}" r="${r*.35}" fill="#fff"/>`;
const blush=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="3.2" ry="2" fill="#ff8f8f" opacity=".6"/>`;
const flag=(x,y,c)=>`<path d="M${x} ${y}v-14" ${s(2)} fill="none"/><path d="M${x} ${y-14}l10 3.5-10 3.5z" fill="${c}" ${s(2)}/>`;

const ART={
  // ---------- 건물 ----------
  cottage:`${shadow(36)}
    <rect x="66" y="22" width="9" height="20" fill="#c98a5a" ${s()}/>
    <rect x="22" y="50" width="56" height="44" rx="3" fill="#fff1d6" ${s()}/>
    <path d="M13 54 50 20 87 54z" fill="#e2674f" ${s()}/>
    <path d="M24 46 50 23 76 46" fill="none" stroke="#f59a7f" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M43 94V76a7 7 0 0 1 14 0v18z" fill="#b06e3e" ${s()}/><circle cx="54" cy="85" r="1.4" fill="${L}"/>
    <rect x="28" y="60" width="12" height="12" rx="2" fill="#9fdcf2" ${s(2.2)}/><path d="M34 60v12M28 66h12" ${s(1.6)}/>
    <rect x="61" y="60" width="12" height="12" rx="2" fill="#9fdcf2" ${s(2.2)}/><path d="M67 60v12M61 66h12" ${s(1.6)}/>
    <path d="M27 94q4-6 8 0M63 94q4-6 8 0" fill="#7cc35f" ${s(1.8)}/>`,
  tree:`${shadow(26)}
    <path d="M45 94 47 62h6l2 32z" fill="#a0673a" ${s()}/>
    <path d="M47 72l-8-6M53 70l7-5" ${s(2.2)} fill="none"/>
    <circle cx="34" cy="50" r="17" fill="#5aa84a" ${s()}/><circle cx="66" cy="50" r="17" fill="#5aa84a" ${s()}/>
    <circle cx="50" cy="34" r="22" fill="#6fbf5a" ${s()}/>
    <circle cx="50" cy="56" r="16" fill="#6fbf5a"/>
    ${shine(38,20,14,5)}
    <circle cx="38" cy="44" r="3.6" fill="#ef5b4f" ${s(1.6)}/><circle cx="62" cy="36" r="3.6" fill="#ef5b4f" ${s(1.6)}/><circle cx="58" cy="58" r="3.6" fill="#ef5b4f" ${s(1.6)}/>`,
  flowers:`${shadow(40)}
    <path d="M10 94q40-22 80 0z" fill="#a9733f" ${s()}/>
    ${[[20,'#ff7aa8'],[35,'#ffd34f'],[50,'#ef5b4f'],[65,'#c58cf0'],[80,'#ff9b4f']].map(([x,c],i)=>{
      const top=52+(i%2)*8;
      return `<path d="M${x} 88V${top+10}" stroke="#4f9a3e" stroke-width="3" stroke-linecap="round"/>
      <path d="M${x} ${top+24}q-8-4-9-12q7 2 9 8" fill="#6fbf5a" ${s(1.6)}/>
      <path d="M${x-8} ${top}q0 12 8 12t8-12l-4 3-4-6-4 6z" fill="${c}" ${s(2)}/>`}).join('')}`,
  fountain:`${shadow(38)}
    <path d="M12 78q38 22 76 0v8q-38 18-76 0z" fill="#c9b8a0" ${s()}/>
    <ellipse cx="50" cy="78" rx="38" ry="9" fill="#7fd0f0" ${s()}/>
    <path d="M24 77q6-3 12 0M60 79q6-3 12 0" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/>
    <path d="M45 78V50h10v28" fill="#d9cbb5" ${s()}/>
    <path d="M30 50q20 12 40 0z" fill="#d9cbb5" ${s()}/>
    <path d="M50 46q-2-14 0-22q2 8 0 22" fill="#bfe9fa" ${s(1.8)}/>
    <path d="M50 30q-16 0-20 18M50 30q16 0 20 18" stroke="#7fd0f0" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="22" r="3" fill="#bfe9fa" ${s(1.6)}/><circle cx="29" cy="56" r="2" fill="#bfe9fa"/><circle cx="71" cy="56" r="2" fill="#bfe9fa"/>`,
  sheep:`${shadow(40)}
    <path d="M8 66h84M8 80h84" ${s(2.4)} fill="none"/>
    ${[12,30,70,88].map(x=>`<rect x="${x-3}" y="58" width="6" height="36" rx="1.5" fill="#d9a066" ${s(2)}/>`).join('')}
    <path d="M38 88v6M58 88v6" ${s(3.4)}/>
    <path d="M30 74a9 9 0 0 1 6-13a10 10 0 0 1 16-4a10 10 0 0 1 15 6a8 8 0 0 1-1 15a9 9 0 0 1-14 4a10 10 0 0 1-16-1a8 8 0 0 1-6-7z" fill="#fffdf6" ${s()}/>
    <ellipse cx="68" cy="66" rx="8" ry="9" fill="#4a3a32" ${s(2)}/>
    <path d="M61 60q-5-1-6 3M75 60q5-1 6 3" ${s(2)} fill="#4a3a32"/>
    <circle cx="65.5" cy="65" r="1.6" fill="#fff"/><circle cx="71" cy="65" r="1.6" fill="#fff"/>`,
  village:`${shadow(40)}
    <rect x="12" y="56" width="36" height="38" rx="2" fill="#ffe2b8" ${s()}/>
    <path d="M6 59 30 36 54 59z" fill="#5d8fd6" ${s()}/>
    <rect x="24" y="74" width="10" height="20" rx="2" fill="#9a6234" ${s(2)}/>
    <rect x="17" y="63" width="9" height="8" rx="1.5" fill="#fff3a8" ${s(1.8)}/>
    <rect x="50" y="48" width="38" height="46" rx="2" fill="#fff6ea" ${s()}/>
    <path d="M44 52 69 26 94 52z" fill="#f0a04b" ${s()}/>
    <rect x="63" y="76" width="12" height="18" rx="2" fill="#b06e3e" ${s(2)}/>
    <rect x="55" y="57" width="10" height="9" rx="1.5" fill="#fff3a8" ${s(1.8)}/><rect x="74" y="57" width="10" height="9" rx="1.5" fill="#fff3a8" ${s(1.8)}/>
    <circle cx="69" cy="40" r="3.6" fill="#fff3a8" ${s(1.6)}/>`,
  tower:`${shadow(40)}
    <rect x="12" y="86" width="76" height="8" rx="1.5" fill="#d8ccb8" ${s()}/>
    <rect x="17" y="80" width="66" height="7" rx="1.5" fill="#eee4d2" ${s()}/>
    ${[24,39,61,76].map(x=>`<rect x="${x-4.5}" y="46" width="9" height="34" fill="#fbf6ec" ${s(2.2)}/><path d="M${x-1.5} 50v26" stroke="#d8ccb8" stroke-width="1.6"/>`).join('')}
    <rect x="14" y="40" width="72" height="7" rx="1.5" fill="#eee4d2" ${s()}/>
    <path d="M12 41 50 16 88 41z" fill="#8a6fd1" ${s()}/>
    <path d="M42 35v-8q4-2 8 1q4-3 8-1v8q-4-2-8 1q-4-3-8-1z" fill="#fff3d0" ${s(1.6)}/><path d="M50 28v8" ${s(1.4)}/>
    <path d="M45 80V62a5 5 0 0 1 10 0v18" fill="#6c4a8e" ${s(2)}/>`,
  carousel:`${shadow(40)}
    <ellipse cx="50" cy="86" rx="38" ry="8" fill="#f4c56a" ${s()}/>
    ${[22,50,78].map((x,i)=>`<path d="M${x} 40v42" stroke="#d6a84a" stroke-width="3"/>
      <path d="M${x-9} ${62+i%2*6}q2-8 9-7l4-4 2 4q3 3 1 7l-2 1v7h-3v-6h-6v6h-3v-7z" fill="#fff" ${s(1.8)}/>`).join('')}
    <path d="M10 42 50 14 90 42z" fill="#ff7a8a" ${s()}/>
    <path d="M50 14 30 42M50 14 70 42" stroke="#fff" stroke-width="5"/>
    <path d="M10 42 50 14 90 42z" fill="none" ${s()}/>
    <path d="M10 42q6 6 13 0q7 6 13 0q7 6 14 0q7 6 14 0q7 6 13 0q7 6 13 0" fill="#ffd34f" ${s(2)}/>
    <circle cx="50" cy="12" r="3.4" fill="#ffd34f" ${s(1.8)}/>`,
  tent:`${shadow(40)}
    <path d="M10 92q6-34 40-62q34 28 40 62z" fill="#fff6ea" ${s()}/>
    <path d="M50 30q-12 26-14 62h-10q4-34 24-62zM50 30q12 26 14 62h10q-4-34-24-62z" fill="#ef5b4f"/>
    <path d="M10 92q6-34 40-62q34 28 40 62z" fill="none" ${s()}/>
    <path d="M42 92q0-16 8-22q8 6 8 22z" fill="#4a2f6e" ${s(2)}/>
    <path d="M12 74q19 8 38 0q19 8 38 0" fill="none" stroke="#ffd34f" stroke-width="3.4" stroke-linecap="round"/>
    ${flag(50,30,'#ffd34f')}`,
  dragon:`${shadow(38)}
    <path d="M14 82q36 22 72 0q-4-14-36-14t-36 14z" fill="#b98652" ${s()}/>
    <path d="M18 80l14-6M30 86l16-10M56 76l16 8M64 72l18 6" stroke="#8a5a2e" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="72" cy="70" rx="8" ry="10" fill="#fff6ea" ${s(2.2)}/><path d="M66 68l3 3 3-3 3 3 3-3" fill="none" stroke="#c58cf0" stroke-width="1.8"/>
    <path d="M30 70q-2-20 12-30q-6-10 2-16q10-4 16 4q10 2 10 12q0 8-8 10q-6 10-6 20" fill="#6cc27a" ${s()}/>
    <path d="M44 24l-4-8 7 4M54 22l2-8 4 7" fill="#ffd34f" ${s(1.8)}/>
    <path d="M36 52q-10-6-12-16q10 0 16 8" fill="#9fe0aa" ${s(2)}/>
    ${eye(50,32)}${eye(60,33)}${blush(46,39)}
    <path d="M58 41q2 2 4 0" ${s(1.6)} fill="none"/>`,
  rainbow:`${shadow(44)}
    ${['#ef5b4f','#ff9b4f','#ffd34f','#6fbf5a','#5d8fd6','#8a6fd1'].map((c,i)=>`<path d="M${10+i*5} 84a${40-i*5} ${40-i*5} 0 0 1 ${80-i*10} 0" fill="none" stroke="${c}" stroke-width="5.4"/>`).join('')}
    <path d="M10 84a40 40 0 0 1 80 0M37 84a13 13 0 0 1 26 0" fill="none" ${s(2)}/>
    <path d="M2 90q-2-10 8-10q2-8 10-6q8-2 10 6q8 0 6 10z" fill="#fff" ${s()}/>
    <path d="M64 90q-2-10 8-10q2-8 10-6q8-2 10 6q8 0 6 10z" fill="#fff" ${s()}/>`,
  castle:`${shadow(44)}
    <rect x="20" y="46" width="60" height="48" fill="#f3e7d3" ${s()}/>
    <path d="M20 46v-6h8v6h8v-6h8v6h12v-6h8v6h8v-6h8v6" fill="#f3e7d3" ${s()}/>
    <rect x="6" y="40" width="18" height="54" fill="#eadcc4" ${s()}/><rect x="76" y="40" width="18" height="54" fill="#eadcc4" ${s()}/>
    <path d="M3 42 15 16 27 42z" fill="#5d8fd6" ${s()}/><path d="M73 42 85 16 97 42z" fill="#5d8fd6" ${s()}/>
    <rect x="38" y="22" width="24" height="26" fill="#eadcc4" ${s()}/>
    <path d="M34 24 50 2 66 24z" fill="#e2674f" ${s()}/>
    ${flag(15,16,'#ffd34f')}${flag(85,16,'#ff7aa8')}
    <path d="M40 94V74a10 10 0 0 1 20 0v20z" fill="#9a6234" ${s()}/><path d="M50 64v30M40 80h20" stroke="#6b4223" stroke-width="1.6"/>
    <rect x="11" y="54" width="8" height="11" rx="4" fill="#fff3a8" ${s(2)}/><rect x="81" y="54" width="8" height="11" rx="4" fill="#fff3a8" ${s(2)}/>
    <rect x="46" y="30" width="8" height="11" rx="4" fill="#fff3a8" ${s(2)}/>
    <path d="M44 56l6-6 6 6-6 6z" fill="#ffd34f" ${s(1.8)}/>`,

  // ---------- 머리 장식 ----------
  flower:`${[0,72,144,216,288].map(a=>`<ellipse cx="50" cy="30" rx="13" ry="18" fill="#ff9cc0" ${s()} transform="rotate(${a} 50 50)"/>`).join('')}
    <circle cx="50" cy="50" r="11" fill="#ffd34f" ${s()}/>${shine(44,42,8,4)}`,
  ribbon:`<path d="M50 50 14 28q-8 22 0 44z" fill="#ff6f91" ${s()}/><path d="M50 50 86 28q8 22 0 44z" fill="#ff6f91" ${s()}/>
    <path d="M44 56 34 88l9-4 5 8 4-34z" fill="#e5506f" ${s(2.2)}/><path d="M56 56l10 32-9-4-5 8-4-34z" fill="#e5506f" ${s(2.2)}/>
    <rect x="40" y="38" width="20" height="24" rx="7" fill="#ff8fab" ${s()}/>${shine(20,40,10,4)}`,
  star:`<path d="M50 8l11.8 24 26.4 3.8-19.1 18.6 4.5 26.3L50 68.3 26.4 80.7l4.5-26.3L11.8 35.8 38.2 32z" fill="#ffd34f" ${s(3)}/>
    ${eye(42,44,3)}${eye(58,44,3)}${blush(36,52)}${blush(64,52)}<path d="M46 54q4 4 8 0" ${s(2)} fill="none"/>`,
  tophat:`<ellipse cx="50" cy="80" rx="40" ry="10" fill="#3a3044" ${s()}/>
    <path d="M26 78V24q24-8 48 0v54q-24 8-48 0z" fill="#4a3e58" ${s()}/>
    <path d="M26 62q24 8 48 0v10q-24 8-48 0z" fill="#ef5b4f" ${s(2.2)}/>
    ${shine(32,28,6,24)}<circle cx="64" cy="66" r="5" fill="#ffd34f" ${s(1.8)}/>`,
  crown:`<path d="M12 78 8 30l22 20L50 16l20 34 22-20-4 48z" fill="#ffd34f" ${s(3)}/>
    <rect x="10" y="74" width="80" height="14" rx="4" fill="#f0b43a" ${s(2.6)}/>
    <circle cx="8" cy="28" r="5" fill="#ff6f91" ${s(2)}/><circle cx="50" cy="14" r="6" fill="#5d8fd6" ${s(2)}/><circle cx="92" cy="28" r="5" fill="#ff6f91" ${s(2)}/>
    <circle cx="30" cy="81" r="3.6" fill="#ef5b4f"/><circle cx="50" cy="81" r="3.6" fill="#6fbf5a"/><circle cx="70" cy="81" r="3.6" fill="#ef5b4f"/>${shine(26,46,6,16)}`,

  // ---------- 왕국 계절 테마 · 축제 ----------
  spring:`<path d="M10 70q30-6 52-34q8-10 24-14" fill="none" stroke="#8a5a3a" stroke-width="6" stroke-linecap="round"/>
    <path d="M10 70q30-6 52-34q8-10 24-14" fill="none" ${s(2)}/>
    ${[[30,58,1],[52,40,1.2],[74,26,1],[44,70,.8],[84,46,.9]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-8" rx="6" ry="8" fill="#ffc2d6" ${s(1.8)} transform="rotate(${a})"/>`).join('')}<circle r="3.4" fill="#ff7aa8"/></g>`).join('')}`,
  summer:`<circle cx="74" cy="24" r="14" fill="#ffd34f" ${s()}/>
    <path d="M6 76q22-8 44 0t44 0v20H6z" fill="#7fd0f0" ${s()}/><path d="M14 84q8-4 16 0M58 86q8-4 16 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M36 78 44 40" ${s(3)}/>
    <path d="M18 44q22-26 52-6q-8-2-13 4q-6-6-13-4q-7-4-13 2q-6-4-13 4z" fill="#ef5b4f" ${s()}/>
    <path d="M38 33q-2 6-1 11M51 34q2 5 1 10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  autumn:`<path d="M50 8l7 16 12-8-2 16 16-2-8 13 15 6-16 7 6 12-16-4-4 14-10-13-10 13-4-14-16 4 6-12-16-7 15-6-8-13 16 2-2-16 12 8z" fill="#ef7a3a" ${s()}/>
    <path d="M50 30v62M50 52l-12-8M50 52l12-8M50 66l-14-4M50 66l14-4" ${s(2.2)} fill="none"/>`,
  winter:`${shadow(26)}<circle cx="50" cy="72" r="22" fill="#fbfdff" ${s()}/><circle cx="50" cy="38" r="16" fill="#fbfdff" ${s()}/>
    <path d="M34 26h32l-4-14H38z" fill="#4a3e58" ${s(2.2)}/><path d="M30 28h40" ${s(3)}/>
    ${eye(44,36,2.2)}${eye(56,36,2.2)}<path d="M50 41l10 3-10 2z" fill="#ff9b4f" ${s(1.6)}/>
    <path d="M36 52q14 8 28 0l2 6q-16 8-32 0z" fill="#ef5b4f" ${s(2)}/>
    <circle cx="50" cy="66" r="2.4" fill="${L}"/><circle cx="50" cy="76" r="2.4" fill="${L}"/>
    <path d="M28 66 12 56M72 66l16-10" ${s(2.6)}/>`,
  festival:`${[[50,40,'#ffd34f',22],[26,30,'#ff7aa8',14],[76,28,'#8fd1ff',15]].map(([x,y,c,r])=>`<g>${Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return `<path d="M${x+Math.cos(a)*r*.3} ${y+Math.sin(a)*r*.3}L${(x+Math.cos(a)*r).toFixed(1)} ${(y+Math.sin(a)*r).toFixed(1)}" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`}).join('')}<circle cx="${x}" cy="${y}" r="3" fill="#fff"/></g>`).join('')}
    <path d="M50 94V64" stroke="#ffd34f" stroke-width="2.4" stroke-dasharray="3 4" stroke-linecap="round"/>`,

  // ---------- 함께 다니는 친구 ----------
  chick:`${shadow(26)}<ellipse cx="50" cy="62" rx="30" ry="30" fill="#ffd94f" ${s()}/>
    <path d="M46 32q-2-10 6-12q-2 6 2 10" fill="#ffd94f" ${s(2)}/>
    <path d="M24 64q-10-2-12-12q10 0 16 6" fill="#ffc83a" ${s(2)}/><path d="M76 64q10-2 12-12q-10 0-16 6" fill="#ffc83a" ${s(2)}/>
    ${eye(40,54)}${eye(60,54)}${blush(34,62)}${blush(66,62)}
    <path d="M44 62l6 6 6-6z" fill="#ff9b4f" ${s(2)}/><path d="M40 92v-4M60 92v-4" stroke="#ff9b4f" stroke-width="3.4" stroke-linecap="round"/>`,
  cat:`${shadow(28)}<path d="M26 92q-4-30 24-30t24 30z" fill="#f5b56a" ${s()}/>
    <path d="M74 86q16 0 14-18" fill="none" stroke="${L}" stroke-width="7" stroke-linecap="round"/><path d="M74 86q16 0 14-18" fill="none" stroke="#f5b56a" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M22 30 28 8l16 14M78 30 72 8 56 22" fill="#f5b56a" ${s()}/>
    <ellipse cx="50" cy="42" rx="30" ry="24" fill="#f5b56a" ${s()}/>
    <path d="M26 16l5 8M74 16l-5 8" stroke="#ff9cc0" stroke-width="3" stroke-linecap="round"/>
    <path d="M42 22l2 6M50 20v7M58 22l-2 6" stroke="#d9873a" stroke-width="2.4" stroke-linecap="round"/>
    ${eye(39,42)}${eye(61,42)}${blush(32,50)}${blush(68,50)}
    <path d="M47 49h6l-3 3z" fill="#ff8f8f" ${s(1.4)}/><path d="M50 52q-3 4-6 1M50 52q3 4 6 1" ${s(1.6)} fill="none"/>
    <path d="M18 46h12M18 52l12-2M82 46H70M82 52l-12-2" ${s(1.4)}/>`,
  bunny:`${shadow(26)}<ellipse cx="50" cy="76" rx="24" ry="18" fill="#fffaf2" ${s()}/>
    <path d="M38 40q-12-30 0-36q10 6 6 36z" fill="#fffaf2" ${s()}/><path d="M62 40q12-30 0-36q-10 6-6 36z" fill="#fffaf2" ${s()}/>
    <path d="M38 34q-4-18 1-24q4 6 2 24z" fill="#ffc2d6"/><path d="M62 34q4-18-1-24q-4 6-2 24z" fill="#ffc2d6"/>
    <ellipse cx="50" cy="52" rx="24" ry="20" fill="#fffaf2" ${s()}/>
    ${eye(41,50)}${eye(59,50)}${blush(34,58)}${blush(66,58)}
    <path d="M47 57h6l-3 3z" fill="#ff8fab" ${s(1.4)}/><path d="M50 60q-3 4-6 1M50 60q3 4 6 1" ${s(1.6)} fill="none"/>`,
  fox:`${shadow(30)}<path d="M66 88q30-4 22-34q-10 14-26 18z" fill="#ff8a3d" ${s()}/><path d="M80 66q6 4 8-12q-8 6-10 8z" fill="#fff"/>
    <path d="M30 92q-4-28 20-28t20 28z" fill="#ff8a3d" ${s()}/><path d="M42 92q0-16 8-18q8 2 8 18z" fill="#fff6ea"/>
    <path d="M20 40 22 8l20 16M80 40 78 8 58 24" fill="#ff8a3d" ${s()}/><path d="M25 16l3 10M75 16l-3 10" stroke="#3b2a1e" stroke-width="3" stroke-linecap="round"/>
    <path d="M18 34q4 30 32 34q28-4 32-34q-14-14-32-14t-32 14z" fill="#ff8a3d" ${s()}/>
    <path d="M26 48q10 18 24 20q14-2 24-20q-12 6-24 6t-24-6z" fill="#fff6ea"/>
    ${eye(38,42)}${eye(62,42)}<circle cx="50" cy="58" r="3.6" fill="${L}"/>`,
  unicorn:`${shadow(30)}<path d="M28 92q-4-28 22-28t22 28z" fill="#fffaf6" ${s()}/>
    <path d="M60 22q18 2 20 22q-6-6-10-4q4 10-2 18q-2-10-8-12z" fill="#c58cf0" ${s(2.2)}/>
    <path d="M62 28q8 6 6 18" stroke="#ff9cc0" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="48" cy="48" rx="26" ry="22" fill="#fffaf6" ${s()}/>
    <path d="M44 28 50 2l6 26z" fill="#ffd34f" ${s(2.2)}/><path d="M46 20l8-3M45 26l10-3" stroke="#f0b43a" stroke-width="1.8"/>
    <path d="M26 34l2-14 10 10" fill="#fffaf6" ${s(2.2)}/>
    ${eye(38,46)}${eye(58,46)}${blush(32,55)}${blush(64,55)}
    <path d="M44 57q4 4 8 0" ${s(1.8)} fill="none"/>`,
  babydragon:`${shadow(30)}<path d="M70 86q20 4 18-14q-4 6-14 4z" fill="#6cc27a" ${s()}/>
    <path d="M24 56q-16-12-14-26q10 6 18 18M76 56q16-12 14-26q-10 6-18 18" fill="#9fe0aa" ${s(2.2)}/>
    <ellipse cx="50" cy="74" rx="24" ry="20" fill="#6cc27a" ${s()}/><ellipse cx="50" cy="78" rx="14" ry="12" fill="#d8f5c8"/>
    <path d="M40 22l-4-12 10 8M60 22l4-12-10 8" fill="#ffd34f" ${s(2)}/>
    <ellipse cx="50" cy="40" rx="24" ry="20" fill="#6cc27a" ${s()}/>
    ${eye(41,38)}${eye(59,38)}${blush(34,46)}${blush(66,46)}
    <path d="M45 48q5 4 10 0" ${s(1.8)} fill="none"/><path d="M47 20l3-6 3 6" fill="#ffd34f" ${s(1.6)}/>`,
};

// 건물과 계절은 점토 그림을 사용하고, 장식은 기존 SVG를 사용합니다.
const townArt= ['cottage','tree','flowers','fountain','sheep','village','tower','carousel','tent','dragon','rainbow','castle'];
const seasons=['spring','summer','autumn','winter'];
export function art(id,label=''){
  const tile=townArt.indexOf(id), season=seasons.indexOf(id);
  if(tile>=0||season>=0){
    const i=tile>=0?tile:season, cols=tile>=0?4:2;
    return `<span aria-hidden="true" class="art ${tile>=0?'town-piece':'season-piece'}" style="background-position:${i%cols*100/(cols-1)}% ${Math.floor(i/cols)*(tile>=0?50:100)}%"></span>`;
  }
  const body=ART[id];
  if(!body)return '';
  return `<svg class="art art-${id}" viewBox="0 -4 100 104" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'} focusable="false">${body}</svg>`;
}
export const hasArt=id=>id in ART;

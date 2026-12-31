'use strict';
/* All balance numbers, names and texts live here. */
const $=i=>document.getElementById(i),TAU=Math.PI*2,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

/* ---------- weapons: 4 ranks inside a level, 5 permanent lab levels ---------- */
const WP={
 arms:{n:'دراعات',c:'#3fe0c5',price:0,base:90,d:'تمسك الأكل وتضرب أي حد يقرب',up:['4 دراعات','6 دراعات أطول','8 دراعات بتخبط جامد','10 دراعات، والخبطة بتعمل موجة'],i:'<circle cx="12" cy="12" r="4"/><path d="M8 10C4 9 5 5 2 4M16 10c4-1 3-5 6-6M9 15c-2 3-5 1-6 5M15 15c2 3 5 1 6 5"/>'},
 laser:{n:'ليزر',c:'#5fd4ff',price:0,base:110,d:'شعاع بيحرق أقرب عدو',up:['شعاع واحد','شعاعين','3 أشعة','بيخرم كل اللي في السكة'],i:'<path d="M3 21 15 9M15 9l1-6M15 9l6-1M15 9l5-5"/><circle cx="4" cy="20" r="2"/>'},
 volt:{n:'كهربا',c:'#ffe66b',price:120,base:120,d:'صاعقة بتنط من عدو للتاني',up:['بتنط بين 4','بتنط بين 6','بتنط بين 8 وأسرع','كل نطة بتنفجر'],i:'<path d="M13 2 5 13h6l-1 9 9-12h-6z"/>'},
 spikes:{n:'أشواك',c:'#d8ff6a',price:170,base:120,d:'ترمي أشواك حواليك وتقلل ضرر الخبط',up:['9 أشواك','12 شوكة','15 شوكة أقوى','موجتين ورا بعض'],i:'<circle cx="12" cy="12" r="4"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'},
 kids:{n:'خلايا بنات',c:'#ff9ed2',price:260,base:150,d:'خلايا صغيرة بتهاجم معاك',up:['خليتين','3 خلايا','4 خلايا','5 خلايا وبيضربوا نار'],i:'<circle cx="12" cy="12" r="4"/><circle cx="4" cy="7" r="2"/><circle cx="20" cy="9" r="2"/><circle cx="11" cy="21" r="2"/>'},
 blades:{n:'شفرات',c:'#e8f1ff',price:340,base:170,d:'سكاكين بتلف حواليك وتقطع',up:['شفرتين','3 شفرات','4 شفرات','دايرة تانية برة'],i:'<path d="M12 3a9 9 0 0 1 9 9c-3-3-6-3-9 0M12 21a9 9 0 0 1-9-9c3 3 6 3 9 0"/>'},
 pulse:{n:'موجة صدمة',c:'#b7c8ff',price:420,base:180,d:'تزق الأعداء وتمسح طلقاتهم',up:['موجة','موجة أوسع','أوسع وأقوى','موجتين ورا بعض'],i:'<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="10"/>'},
 seek:{n:'صواريخ حية',c:'#ff9a4d',price:560,base:210,d:'صواريخ بتجري ورا الأعداء لوحدها',up:['3 صواريخ','4 صواريخ','5 صواريخ','كل صاروخ بينفجر'],i:'<path d="M20 4c-6 0-10 3-13 8l5 5c5-3 8-7 8-13zM7 12l-4 1 3-5h4M12 17l-1 4 5-3v-4"/><circle cx="14.500" cy="9.500" r="1.500"/>'},
 hole:{n:'ثقب أسود',c:'#c58bff',price:800,base:260,d:'يبلع الأعداء في نقطة واحدة وينفجر',up:['ثقب واحد','أوسع','أوسع وأقوى','ثقبين مرة واحدة'],i:'<circle cx="12" cy="12" r="3.500" fill="currentColor"/><path d="M12 3c6 0 9 4 9 8M12 21c-6 0-9-4-9-8M4 7c2-2 5-3 8-2M20 17c-2 2-5 3-8 2"/>'}};
const WKEYS=Object.keys(WP).filter(k=>k!=='arms'),LAB_MAX=5,labCost=k=>Math.round(WP[k].base*[0,1,1.9,3.2,5][SAVE.own[k]||1]/10)*10,labMul=l=>1+.25*((l||1)-1),startRank=k=>Math.min(4,SAVE.own[k]||1); /* a lab level is also the rank the weapon starts a level with */

/* passives picked only during a level */
const PS={
 skin:{n:'غشا سميك',c:'#ff7b7b',max:3,d:'صحة أكتر بـ 35 وعلاج فوري',i:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'},
 speed:{n:'ديل سريع',c:'#7dfff0',max:3,d:'أسرع 12%',i:'<circle cx="17" cy="12" r="4"/><path d="M13 12c-3-5-5 5-8 0-1-2-2-1-3 0"/>'},
 gut:{n:'معدة كبيرة',c:'#ffc23d',max:3,d:'تجوع أبطأ والأكل ييجي من أبعد',i:'<path d="M9 3v5c0 3-5 3-5 8a5 5 0 0 0 9 3c2-3 7-1 7-7 0-4-7-5-7-1"/>'}};

/* permanent body upgrades */
const BD={
 hp:{n:'صحة',max:6,base:50,k:1.6,d:l=>`+${l*15} صحة`,i:PS.skin.i,c:'#ff7b7b'},
 dmg:{n:'قوة الضرب',max:6,base:70,k:1.65,d:l=>`+${l*8}% ضرر لكل الأسلحة`,i:'<path d="M14 3l7 7-4 1-6 6-4-4 6-6zM7 13l4 4M3 21l5-5"/>',c:'#ffb36b'},
 speed:{n:'سرعة',max:5,base:60,k:1.6,d:l=>`+${l*4}% سرعة`,i:PS.speed.i,c:'#7dfff0'},
 gut:{n:'تحمل الجوع',max:5,base:50,k:1.6,d:l=>`الجوع أبطأ ${l*7}%`,i:PS.gut.i,c:'#ffc23d'},
 regen:{n:'التئام',max:4,base:90,k:1.8,d:l=>`يرجع ${(l*.5).toFixed(1)} صحة كل ثانية`,i:'<path d="M12 21C5 16 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3.500-2 7.500-9 12.500zM12 9v6M9 12h6"/>',c:'#7dffa8'},
 greed:{n:'جينات أكتر',max:5,base:80,k:1.7,d:l=>`+${l*12}% جينات`,i:'<path d="M7 3c0 9 10 9 10 18M17 3c0 9-10 9-10 18M8.500 7h7M8.500 17h7"/>',c:'#c58bff'},
 rage:{n:'هيجان أسرع',max:4,base:90,k:1.7,d:l=>`الهيجان يتشحن أسرع ${l*18}%`,i:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 1 2 2 2 2 2 1-3 0-6 2-9z"/>',c:'#ffd166'},
 slot:{n:'خانة سلاح',max:2,base:220,k:3,d:l=>`${2+l} أسلحة مع الدراعات`,i:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',c:'#5fd4ff'},
 revive:{n:'روح تانية',max:1,base:500,k:1,d:l=>l?'ترجع مرة واحدة بنص صحتك':'لسه مش معاك',i:'<path d="M20 12a8 8 0 1 1-3-6.200M20 3v5h-5"/>',c:'#ff9ed2'}};
const bodyCost=k=>Math.round(BD[k].base*BD[k].k**(SAVE.body[k]||0)/10)*10,slots=()=>2+(SAVE.body.slot||0);

/* ---------- foes: r radius, hp, sp speed, dmg, dna reward ---------- */
const FOE={
 mite:{r:13,hp:8,sp:62,dmg:0,dna:1},
 virus:{r:20,hp:26,sp:98,dmg:9,dna:1},
 spit:{r:24,hp:44,sp:66,dmg:7,dna:2},
 brute:{r:46,hp:190,sp:56,dmg:18,dna:6},
 swarm:{r:12,hp:10,sp:136,dmg:4,dna:1},
 dart:{r:22,hp:48,sp:72,dmg:13,dna:3},
 split:{r:33,hp:80,sp:60,dmg:11,dna:2},
 bud:{r:18,hp:22,sp:105,dmg:7,dna:1},
 bomb:{r:24,hp:40,sp:86,dmg:22,dna:3},
 spark:{r:25,hp:60,sp:64,dmg:9,dna:4},
 shield:{r:29,hp:95,sp:52,dmg:9,dna:5},
 eye:{r:27,hp:70,sp:46,dmg:16,dna:4}};

const RED=[1,.17,.2],ORNG=[1,.42,.1],PINK=[1,.25,.5],GOLD=[1,.72,.2],MINT=[.2,.95,.8],LIME=[.55,1,.3],CYAN=[.3,.8,1],BEAM=[.04,.42,1],YEL=[1,.88,.35],VIO=[.7,.35,1],WAVE=[.65,.78,1];
/* foes: [kind, second it starts, weight] */
const LEVELS=[
 {n:'المستنقع',story:'أول نقطة مية. كل عشان تعيش.',boss:'الملتهم',bossTip:'بيشحن خط أحمر قبل ما يهجم. اطلع من الخط.',hz:'مية هادية، اتعلم فيها',at:115,hp:1,dmg:1,dna:1,first:120,bossHp:2300,rate:1,c:'#3fe0c5',
  foes:[['virus',10,10],['spit',32,4],['brute',62,2]],col:{virus:RED,spit:ORNG,brute:PINK},shot:ORNG,boss_c:[1,.3,.08],
  th:[[.012,.07,.12],[.03,.34,.42],[.45,.1,.07]],root:110,scale:[0,3,5,7,10,12],bpm:92},
 {n:'مجرى الدم',story:'دخلت جسم كبير. القلب بيدق، والتيار بيشيلك.',boss:'العلقة',bossTip:'جسمها طويل. اضرب أي حتة منه وما تتزنقش جواه.',hz:'كل دقة قلب بتزق كل اللي في الدم',at:125,hp:1.7,dmg:1.25,dna:1,first:220,bossHp:6500,rate:1.1,c:'#ff5d6c',
  foes:[['swarm',8,6],['virus',8,6],['dart',28,5],['split',50,4],['brute',85,2]],col:{virus:[.72,.4,1],swarm:[.95,.85,.5],dart:[.5,.6,1],split:[.8,.95,.45],bud:[.8,.95,.45],brute:[.85,.35,1]},shot:[.8,.55,1],boss_c:[.62,.25,.9],
  th:[[.13,.012,.022],[.5,.04,.05],[.6,.2,.06]],root:98,scale:[0,1,5,7,8,12],bpm:104},
 {n:'شبكة الأعصاب',story:'وصلت للمخ. كل فكرة هنا صاعقة.',boss:'العقل',bossTip:'أشعته بتلف. لف معاها وما تقفش.',hz:'صواعق بتضربك وتضرب الأعداء كمان',at:135,hp:3.3,dmg:1.6,dna:1.2,first:380,bossHp:12000,rate:1.15,c:'#8f7bff',
  foes:[['virus',6,5],['spark',10,5],['bomb',26,4],['spit',40,3],['shield',58,3],['swarm',70,3]],col:{virus:RED,spark:[1,.85,.3],bomb:[1,.4,.12],spit:PINK,shield:[.35,1,.75],swarm:[1,.5,.6]},shot:[1,.35,.5],boss_c:[1,.45,.75],
  th:[[.028,.016,.1],[.2,.11,.62],[.08,.5,.85]],root:123.5,scale:[0,2,3,7,9,12],bpm:112},
 {n:'الهاوية',story:'مفيش نور هنا، غير نورك. وحاجة شبهك مستنياك.',boss:'ظلك',bossTip:'عنده أسلحتك كلها، وكل شوية بيتغير.',hz:'دوامات سودا بتشد أي حاجة تقرب منها',at:145,hp:4.2,dmg:1.75,dna:1.5,first:700,bossHp:20000,rate:1.2,c:'#ff8a3c',
  foes:[['virus',5,4],['eye',8,4],['dart',20,4],['split',34,3],['spark',48,3],['shield',60,3],['bomb',72,3],['brute',85,2]],col:{virus:[1,.1,.25],eye:[.6,.9,1],dart:[1,.3,.6],split:[.5,.75,1],bud:[.5,.75,1],spark:[.7,.55,1],shield:[.4,.8,1],bomb:[1,.25,.1],brute:[.9,.15,.35]},shot:[1,.2,.35],boss_c:[1,.16,.12],
  th:[[.02,.018,.026],[.5,.15,.02],[.85,.42,.1]],root:82.4,scale:[0,1,3,6,7,12],bpm:120}];

/* ---------- save: survives closing the browser ---------- */
const KEY='hungry-cell-v2',blank=()=>({v:2,dna:0,own:{arms:1,laser:1},eq:['laser'],body:{},stars:[0,0,0,0],dark:[0,0,0,0],night:false,sel:0,run:null,kills:0,mute:false,gfx:null});
let SAVE=blank(),canSave=true;
const load=()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.v===2)SAVE={...blank(),...s}}catch{canSave=false}
 SAVE.eq=SAVE.eq.filter(k=>WP[k]&&SAVE.own[k]).slice(0,slots());SAVE.sel=clamp(SAVE.sel|0,0,3)};
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(SAVE))}catch{canSave=false}};
const unlocked=i=>i===0||SAVE.stars[i-1]>0;
load();

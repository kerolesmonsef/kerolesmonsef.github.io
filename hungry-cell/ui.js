'use strict';
/* Screens, saving, controls and the frame loop. */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const svg=(i,c='')=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="${c}">${i}</svg>`,DNA=svg(BD.greed.i),STAR='<path d="M12 3l2.700 5.800 6.300.700-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.700z"/>';
const stars=n=>[0,1,2].map(i=>svg(STAR,i<n?'f':'')).join(''),num=v=>Math.floor(v).toLocaleString('en-US'),dna=v=>DNA+num(v);
const PANELS=['menu','shop','evo','paused','end'],show=id=>{for(const p of PANELS)$(p).hidden=p!==id;const g=!id||id==='evo'||id==='paused';if(id){$('intro').hidden=true;$('say').style.opacity=0}$('hud').hidden=$('rage').hidden=$('prog').hidden=!g;if(!g){$('boss').hidden=$('intro').hidden=true;$('own').innerHTML='';$('combo').style.opacity=0}};
const tint=()=>document.body.style.setProperty('--a',LEVELS[S.L].c);
let tab='w',screen='menu',paused=false,evoAt=0;

/* ---------- save a run so it can be continued after closing ---------- */
const keepRun=()=>{if(!S||S.quiet)return;if(S.mode==='play'||S.mode==='evo'){if(S.winT){persist();return}const p=S.p;SAVE.run={L:S.L,night:S.night,t:S.t,lvl:S.lvl,xp:S.xp,evo:S.mode==='evo',ab:S.ab,hp:p.hp,max:p.max,food:p.food,rage:S.rage,kills:S.kills,eaten:S.eaten,gain:S.gain,revived:S.revived,told:S.told,boss:S.boss&&!S.boss.dead?S.boss.hp/S.boss.max:null}}persist()};
const seedFood=()=>{for(let i=0;i<14;i++){const a=rnd(TAU),d=rnd(90,340);addFood(Math.cos(a)*d,Math.sin(a)*d)}};
const begin=(lv,night,run)=>{parts=[];S=fresh('play',lv,night);S.snap=1;equip();fade=1;screen='play';paused=false;
 if(run){Object.assign(S,{t:run.t,lvl:run.lvl,xp:run.xp,rage:run.rage,kills:run.kills,eaten:run.eaten,gain:run.gain,revived:run.revived,told:run.told||{}});/* lab purchases made since the save count too */for(const k in S.ab)S.ab[k]=Math.max(S.ab[k],run.ab[k]||0);for(const k in PS)if(run.ab[k])S.ab[k]=run.ab[k];giveArms();if(rk('kids'))giveKids();const max=maxHp();Object.assign(S.p,{hp:clamp(run.hp+max-run.max,max*.35,max),max,food:Math.max(50,run.food),r:Math.min(60,22+run.lvl*2.9)})}
 seedFood();cam.x=cam.y=0;zoomTo(true);tint();show(null);UI.own();
 if(run&&run.boss!=null)spawnBoss(run.boss);else if(!run)intro(LEVELS[lv].n,LEVELS[lv].hz);
 if(run&&run.evo){S.offer=options();if(S.offer.length){S.mode='evo';UI.evo()}else S.offer=null}keepRun()};
const intro=(b,t)=>{const e=$('intro');e.querySelector('b').textContent=b;e.querySelector('p').textContent=t;e.hidden=true;void e.offsetWidth;e.hidden=false;clearTimeout(intro.t);intro.t=setTimeout(()=>e.hidden=true,3000)};

/* ---------- hooks called by the rules ---------- */
UI.say=(m,ms=2600)=>{const e=$('say');e.textContent=m;e.style.opacity=1;clearTimeout(UI.t);UI.t=setTimeout(()=>e.style.opacity=0,ms)};
UI.own=()=>{if(S.mode==='demo')return;$('own').innerHTML=Object.keys(S.ab).map(k=>`<span style="color:${(WP[k]||PS[k]).c}">${svg((WP[k]||PS[k]).i)}${S.ab[k]}</span>`).join('')};
UI.boss=()=>{$('bn').textContent=L().boss;intro(L().boss,L().bossTip)};
UI.kill=()=>{$('gain').innerHTML=dna(S.gain);if(S.combo>=5){const c=$('combo'),m=comboMul();c.innerHTML=`×${S.combo}${m>1?`<small>جينات ×${m}</small>`:''}`;c.style.opacity=1;c.className='';void c.offsetWidth;c.className='bump'}};
UI.evo=()=>{show('evo');evoAt=performance.now();$('cards').innerHTML=S.offer.map((k,i)=>{const w=WP[k],o=w||PS[k],r=rk(k);return`<button data-i="${i}" class="${w&&r===3?'max':''}" style="--c:${o.c}">${svg(o.i)}<b>${o.n} ${r+1}</b><span>${w?w.up[r]:o.d}</span></button>`}).join('');keepRun()};
UI.finish=()=>{const win=S.over==='win',i=S.L;SAVE.run=null;let n=0;$('stars').innerHTML='';$('stars').hidden=!win;
 if(win){n=1+(S.p.hp>=S.p.max*.5)+(S.t-S.bossAt<55);const a=S.night?SAVE.dark:SAVE.stars;if(!a[i]){const b=L().first*(S.night?2:1);S.gain+=b;SAVE.dna+=b}a[i]=Math.max(a[i],n);$('stars').innerHTML=stars(n);if(i<3&&!S.night)SAVE.sel=i+1}
 const last=win&&i===3;$('et').textContent=last?'كلت ظلك. إنت الأصل!':win?`كلت ${L().boss}!`:S.over==='hunger'?'ماتت من الجوع':'الوحوش كلوها';
 $('ed').textContent=win?(n===3?'3 نجوم، مفيش أحسن من كده.':`${S.p.hp<S.p.max*.5?'نجمة لو خلصت وصحتك فوق النص. ':''}${S.t-S.bossAt>=55?'نجمة لو قتلت الزعيم في أقل من 55 ثانية.':''}`):S.boss?`وصلت للزعيم وفاضل له ${Math.ceil(S.boss.hp/S.boss.max*100)}%. ${L().bossTip}`:'جيناتك معاك. اصرفها في المعمل وارجع أقوى.';
 $('eg').innerHTML='+'+dna(S.gain);$('next').textContent=win&&i<3?'المرحلة الجاية':'العب تاني';labCount();persist();screen='end';show('end')};
const affordable=()=>WKEYS.filter(k=>!SAVE.own[k]&&SAVE.dna>=WP[k].price).length+Object.keys(SAVE.own).filter(k=>SAVE.own[k]<LAB_MAX&&SAVE.dna>=labCost(k)).length+Object.keys(BD).filter(k=>(SAVE.body[k]||0)<BD[k].max&&SAVE.dna>=bodyCost(k)).length;
const labCount=()=>{const n=affordable();$('lab').textContent=$('elab').textContent=n?`المعمل (${n})`:'المعمل'};

/* ---------- map and lab ---------- */
const demo=()=>{const t=S;S=fresh('demo',SAVE.sel,SAVE.night);if(t&&t.L===S.L)S.fo=t.fo;else fade=Math.max(fade,.9);S.snap=1;parts=[];equip();S.lvl=7;S.p.r=42;S.demoT=0;for(let i=0;i<16;i++)addFood(rnd(-260,260),rnd(-320,320));cam.x=0;zoomTo(true);cam.y=camOff();tint()};
const menu=()=>{screen='menu';paused=false;demo();drawMenu();show('menu')};
const drawMenu=()=>{const i=SAVE.sel,l=LEVELS[i],open=unlocked(i),r=SAVE.run&&SAVE.run.L===i&&open?SAVE.run:null,all=SAVE.stars.every(Boolean);if(!all)SAVE.night=false;
 $('mdna').innerHTML=dna(SAVE.dna);$('info').innerHTML=`<b>${l.n}</b>${open?l.story:'اهزم '+LEVELS[i-1].boss+' الأول عشان تفتحها.'}<br><span>الزعيم: ${l.boss}. ${l.hz}.</span>`;
 $('map').innerHTML=LEVELS.map((m,j)=>`<button data-i="${j}" aria-pressed="${j===i}" style="--c:${m.c}" class="${unlocked(j)?'':'lock'}">${unlocked(j)?`<b>${j+1}</b>`:svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')}<span>${m.n}</span>${unlocked(j)?`<span class="st">${stars((SAVE.night?SAVE.dark:SAVE.stars)[j])}</span>`:''}</button>`).join('');
 $('kit').innerHTML='<b>هتبدأ بـ</b>'+['arms',...SAVE.eq].map(k=>`<span style="color:${WP[k].c}">${svg(WP[k].i)}${WP[k].n} ${Math.max(startRank(k),r&&r.ab[k]||0)}</span>`).join('');
 $('go').disabled=!open;$('go').textContent=!open?'مقفولة':r?'كمّل من مكانك':'ابدأ';$('restart').hidden=!r;$('nightL').hidden=!all;$('night').checked=SAVE.night;labCount();
 if(!canSave)$('restart').hidden=false,$('restart').textContent='المتصفح مانع الحفظ، تقدمك هيضيع لو قفلت'};
const shop=()=>{fitMsg='';screen='shop';if(S.mode!=='demo')demo();drawShop();show('shop');$('items').scrollTop=0};
const pips=(n,m)=>`<span class="pips">${Array.from({length:m},(_,i)=>`<i class="${i<n?'f':''}"></i>`).join('')}</span>`;
const buyBtn=(c,k,txt='')=>`<button class="buy" data-buy="${k}" ${SAVE.dna<c?'disabled':''}>${txt}${dna(c)}</button>`;
const drawShop=()=>{$('sdna').innerHTML=dna(SAVE.dna);$('tw').setAttribute('aria-pressed',tab==='w');$('tb').setAttribute('aria-pressed',tab==='b');
 $('slotinfo').textContent=tab==='w'?fitMsg||`مركب ${SAVE.eq.length} من ${slots()} أسلحة. الدراعات معاك دايما.`:'تطوير دايم، شغال في كل المراحل.';
 $('items').innerHTML=tab==='w'?Object.keys(WP).map(k=>{const w=WP[k],o=SAVE.own[k],e=SAVE.eq.includes(k);return`<div class="it ${e||k==='arms'?'eq':''}" style="--c:${w.c}">${svg(w.i)}<div><b>${w.n}</b>${o?pips(o,LAB_MAX):''}<p>${w.d}${o&&o<LAB_MAX?`. الترقية: ${o<4?`تبدأ الدور بـ ${w.up[o]}، و`:''}ضرر +25%`:''}</p></div><div class="act">${o?(o<LAB_MAX?buyBtn(labCost(k),k):'<button disabled>كامل</button>')+(k==='arms'?'':`<button class="${e?'off':''}" data-eq="${k}">${e?'مركب':'ركّب'}</button>`):buyBtn(w.price,k)}</div></div>`}).join('')
 :Object.keys(BD).map(k=>{const b=BD[k],l=SAVE.body[k]||0,m=l>=b.max;return`<div class="it" style="--c:${b.c}">${svg(b.i)}<div><b>${b.n}</b>${pips(l,b.max)}<p>${m?b.d(l):(l?b.d(l)+' ← ':'')+b.d(l+1)}</p></div><div class="act">${m?'<button disabled>كامل</button>':buyBtn(bodyCost(k),k)}</div></div>`}).join('')};
let fitMsg='';
const buy=k=>{fitMsg='';const w=tab==='w',c=w?(SAVE.own[k]?labCost(k):WP[k].price):bodyCost(k);if(SAVE.dna<c)return false;if(w?SAVE.own[k]>=LAB_MAX:(SAVE.body[k]||0)>=BD[k].max)return false;SAVE.dna-=c;
 if(w){if(SAVE.own[k])SAVE.own[k]++;else{SAVE.own[k]=1;const out=SAVE.eq.length>=slots()?SAVE.eq.shift():null;SAVE.eq.push(k);fitMsg=`${WP[k].n} اتركب وهتبدأ بيه.${out?` شال مكانه: ${WP[out].n}.`:''}`}}else SAVE.body[k]=(SAVE.body[k]||0)+1;persist();return true};
const refit=()=>{equip();S.cd={};ring(S.p.x,S.p.y,260,MINT,.7,.05,1);puff(S.p.x,S.p.y,60,GOLD,260,11,.9);drawShop()};
const toggleEq=k=>{fitMsg='';const i=SAVE.eq.indexOf(k);if(i>=0)SAVE.eq.splice(i,1);else{if(SAVE.eq.length>=slots())SAVE.eq.shift();SAVE.eq.push(k)}persist()};

/* ---------- camera and loop ---------- */
const zoomTo=(snap,dt=0)=>{const b=S.boss&&!S.boss.dead,z=Math.sqrt(W*Hh)/(S.mode==='demo'?(screen==='shop'?620:560):600+(S.p.r-26)*5+(b?[130,190,190,170][S.L]:0));zoom=snap?z:lerp(zoom,z,Math.min(1,dt*1.6))};
const camOff=()=>S.mode==='demo'?-Hh/zoom*(screen==='shop'?.27:.17):0;
let last=0,acc=0,frames=0,slow=0,skip=3,hudT=0,saveT=0,dragging=null;
const label=()=>{$('q').textContent=`جرافيك: ${auto?'تلقائي ('+TIERS[tier].n+')':TIERS[tier].n}`;$('snd').textContent=mute?'الصوت مقفول':'الصوت شغال'};
const setTier=t=>{tier=t;if(parts.length>TIERS[t].parts)parts.length=TIERS[t].parts;resize();label();skip=2};
const loop=now=>{requestAnimationFrame(loop);if(gl.isContextLost())return;const raw=(now-last)/1000;last=now;if(raw<=0||raw>.5)return;const dt=Math.min(raw,.05)*(S.slow>0?.35:1);T+=dt;
 acc+=raw;frames++;if(acc>=.5){const f=frames/acc;$('fps').textContent=Math.round(f)+' FPS';if(skip>0)skip--;else if(auto){slow=f<46?slow+1:0;if(slow>=3&&tier>0){slow=0;setTier(tier-1)}}acc=frames=0}
 if(S.mode==='demo'){bot(0);input.x*=.4;input.y*=.4;let n=0;for(const f of S.foes)if(!isMite(f)&&!f.dead)n++;if(n<4&&(S.demoT-=dt)<0){S.demoT=.7;const ks=LEVELS[S.L].foes,f=spawnFoe(ks[rnd()*ks.length|0][0],300);f.sp*=.5;f.hp=f.max=Math.min(f.max,70);if(f.k==='brute')f.r=34}}
 else if(!dragging)keyInput();
 const run=!paused&&S.mode!=='evo'&&S.mode!=='over';
 if(run){update(dt);const heat=!live()?0:S.boss?3:S.t>LEVELS[S.L].at*.5?2:1;if(S.mode!=='dead')music(S.L,heat)}else for(const q of parts){q.x+=q.vx*dt*.15;q.y+=q.vy*dt*.15}
 if(live()&&(saveT-=raw)<0){saveT=3;keepRun()}
 fade=Math.max(0,fade-raw*1.6);shake*=Math.exp(-7*dt);hit=Math.max(0,hit-dt*3);zoomTo(false,dt);const k=Math.min(1,dt*5);cam.x=lerp(cam.x,S.p.x+S.p.vx*.12,k);cam.y=lerp(cam.y,S.p.y+S.p.vy*.12+camOff(),k);
 draw();if((hudT-=raw)<0&&S.mode!=='demo'){hudT=.08;const p=S.p;$('hp').style.width=p.hp/p.max*100+'%';$('fd').style.width=p.food+'%';$('fd').className=p.food<35?'low':'';$('hp').className=p.hp<p.max*.3?'low':'';$('xp').style.width=clamp(S.xp/need()*100,0,100)+'%';$('lv').textContent='تطور '+S.lvl;if(!S.gainInit){S.gainInit=1;$('gain').innerHTML=dna(S.gain)}
  const b=S.boss&&!S.boss.dead&&S.mode!=='over';if(b&&!S.bossAt)S.bossAt=S.t;$('boss').hidden=!b;if(b)$('bh').style.width=S.boss.hp/S.boss.max*100+'%';$('prog').firstElementChild.style.width=clamp(S.t/LEVELS[S.L].at*100,0,100)+'%';
  const g=$('rage');g.style.setProperty('--p',S.rageT>0?S.rageT/6*100+'%':S.rage+'%');g.classList.toggle('on',S.rage>=100);if(S.combo<5)$('combo').style.opacity=0}};

/* ---------- controls ---------- */
const keysClear=()=>{dragging=null;input.x=input.y=0;for(const k in keys)keys[k]=0};
const keyInput=()=>{const x=(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0),y=(keys.ArrowUp||keys.KeyW||0)-(keys.ArrowDown||keys.KeyS||0),m=Math.hypot(x,y)||1;input.x=x/m;input.y=y/m};
const pauseIt=v=>{if(v&&!live())return;paused=v;keysClear();$('pt').textContent='وقفنا';$('resume').hidden=$('quit').hidden=false;show(v?'paused':null);label();if(v)keepRun()};
const choose=i=>{pick(i);if(S.mode==='play'){keysClear();show(null);UI.own();keepRun()}};
addEventListener('keydown',e=>{keys[e.code]=1;if(/Arrow|Space/.test(e.code)&&(e.target===document.body||live()))e.preventDefault();if(S.mode==='evo'&&/^Digit[1-9]$/.test(e.code)&&S.offer[e.code[5]-1])choose(e.code[5]-1);if(e.code==='Space'&&!e.repeat&&!paused)rage();if((e.code==='Escape'||e.code==='KeyP')&&screen==='play')pauseIt(!paused)});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',keysClear);
cv.addEventListener('pointerdown',e=>{if(!live()||paused||dragging)return;dragging={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{const d=dragging;if(!d||d.id!==e.pointerId)return;let x=e.clientX-d.x,y=e.clientY-d.y;const m=Math.hypot(x,y),M=52;if(m>M){d.x+=x*(1-M/m);d.y+=y*(1-M/m);x*=M/m;y*=M/m}input.x=x/M;input.y=-y/M});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{if(dragging&&dragging.id===e.pointerId){dragging=null;input.x=input.y=0}});
$('rage').addEventListener('pointerdown',e=>{e.preventDefault();rage()});
$('go').onclick=()=>{audio();const i=SAVE.sel;if(!unlocked(i))return;const r=SAVE.run&&SAVE.run.L===i?SAVE.run:null;begin(i,r?r.night:SAVE.night,r)};
$('restart').onclick=()=>{if(!SAVE.run)return;audio();SAVE.run=null;begin(SAVE.sel,SAVE.night)};
$('map').onclick=e=>{const b=e.target.closest('button');if(!b)return;audio();SAVE.sel=+b.dataset.i;persist();demo();drawMenu();tone('nav',500,760,.1,.15)};
$('night').onchange=e=>{SAVE.night=e.target.checked;persist();drawMenu()};
$('lab').onclick=$('elab').onclick=()=>{audio();shop()};$('back').onclick=$('emap').onclick=$('quit').onclick=()=>{if(screen==='play')keepRun();menu()};
$('tw').onclick=()=>{tab='w';drawShop();$('items').scrollTop=0};$('tb').onclick=()=>{tab='b';drawShop();$('items').scrollTop=0};
$('items').onclick=e=>{const b=e.target.closest('button');if(!b)return;const y=$('items').scrollTop;if(b.dataset.buy){if(!buy(b.dataset.buy))return;[523,659,784].forEach((f,i)=>setTimeout(()=>tone('by'+i,f,f*1.01,.35,.2,'triangle'),i*70))}else if(b.dataset.eq){toggleEq(b.dataset.eq);tone('eqp',400,700,.12,.2)}else return;refit();$('items').scrollTop=y};
$('cards').onclick=e=>{const b=e.target.closest('button');if(b&&performance.now()-evoAt>350)choose(+b.dataset.i)};
$('pause').onclick=()=>pauseIt(true);$('resume').onclick=()=>{if(screen==='play')pauseIt(false);else show('menu')};
$('set').onclick=()=>{audio();show('paused');$('hud').hidden=$('rage').hidden=$('prog').hidden=true;$('pt').textContent='الإعدادات';$('resume').hidden=false;$('quit').hidden=true;label()};
$('next').onclick=()=>{audio();const w=S.over==='win'&&S.L<3,n=S.night;begin(w?S.L+1:S.L,n)};
$('q').onclick=()=>{if(auto){auto=false;setTier(0)}else if(tier<2)setTier(tier+1);else{auto=true;slow=0;setTier(2)}SAVE.gfx=auto?null:tier;persist()};
$('snd').onclick=()=>{mute=SAVE.mute=!mute;if(master)master.gain.value=mute?0:.5;label();persist()};
let sure=0;$('wipe').onclick=()=>{if(performance.now()-sure>4000){sure=performance.now();$('wipe').textContent='متأكد؟ دوس تاني عشان تمسح';setTimeout(()=>$('wipe').textContent='امسح كل التقدم',4000);return}sure=0;$('wipe').textContent='امسح كل التقدم';SAVE=blank();S.mode='over';persist();menu()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(live()&&!paused)pauseIt(true);keepRun();if(ac)ac.suspend()}else if(ac)ac.resume();skip=3});addEventListener('pagehide',keepRun);
addEventListener('resize',()=>gl&&resize());
if(!gl){$('info').textContent='المتصفح ده مش بيدعم WebGL 2. جرب Chrome أو Safari حديث.';$('go').hidden=$('lab').hidden=true}
else{cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',initGL);initGL();label();if(SAVE.run)SAVE.sel=SAVE.run.L;menu();requestAnimationFrame(loop)}

'use strict';
/* Rules only: no drawing and no page elements, except through the hooks object UI (ui.js). */
let S,parts=[],T=0,shake=0,hit=0,zoom=1,cam={x:0,y:0};
const input={x:0,y:0},keys={},UI={};
const L=()=>LEVELS[S.L],rk=k=>S.ab[k]||0,live=()=>S.mode==='play',on_=()=>live()||S.mode==='demo';
const need=()=>7+(S.lvl-1)*7+(S.lvl-1)**2*1.5;
/* weapon power = lab level x body strength x rage */
const pw=k=>labMul(SAVE.own[k])*(1+.08*(SAVE.body.dmg||0))*(S.rageT>0?1.6:1);
const fresh=(mode,lv,night)=>({mode,L:lv,night:!!night,t:0,p:{x:0,y:0,vx:0,vy:0,r:26,hp:100,max:100,food:100,sq:1,sv:0,lx:0,ly:0,flash:0,seed:rnd(9)},lvl:1,xp:0,ab:{},arms:[],kids:[],foods:[],foes:[],shots:[],darts:[],miss:[],holes:[],zones:[],lines:[],sweeps:[],wells:[],beams:[],bolts:[],rings:[],orbs:[],cd:{},spawn:3,fs:0,eaten:0,kills:0,gain:0,combo:0,comboT:0,rage:0,rageT:0,boss:null,bossT:0,offer:null,winT:0,slow:0,over:null,told:{},fl:{x:0,y:0},fo:{x:0,y:0},beat:0,hzT:8,bladeA:0,revived:false,evo:0});
const say=(m,ms)=>UI.say&&!S.quiet&&UI.say(m,ms);
const tip=(k,m,ms)=>{if(live()&&!S.told[k]){S.told[k]=1;say(m,ms)}};
const puff=(x,y,n,c,v=160,size=9,life=.7)=>{if(S.quiet)return;n=Math.ceil(n*[.35,.7,1.3][tier]);const cap=TIERS[tier].parts;while(n--&&parts.length<cap){const a=rnd(TAU),s=v*Math.sqrt(rnd());parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:life*rnd(.5,1.2),m:life,s:size*rnd(.5,1.3),c})}};
const ring=(x,y,r,c,d=.5,w=.06,fill=.6)=>S.rings.push({x,y,r,c,l:d,m:d,w,fill});
const addFood=(x,y,big,vx=0,vy=0)=>S.foods.push({x,y,vx,vy,big,r:big?10:6.5,age:0,seed:rnd(TAU),c:big?LIME:GOLD});

/* ---------- player growth ---------- */
const giveArms=()=>{const n=2+2*rk('arms');S.arms=Array.from({length:n},(_,i)=>({a:i/n*TAU+.4,x:S.p.x,y:S.p.y,cd:i*.1,tgt:null,held:null,ph:rnd(TAU)}))};
const giveKids=()=>{const n=1+rk('kids');S.kids=Array.from({length:n},(_,i)=>({i,x:S.p.x,y:S.p.y,cd:0,sh:rnd(1),seed:rnd(9)}))};
const grant=k=>{S.ab[k]=rk(k)+1;const p=S.p;if(k==='arms')giveArms();if(k==='kids')giveKids();if(k==='skin'){p.max+=35;p.hp=Math.min(p.max,p.hp+55)}UI.own&&!S.quiet&&UI.own()};
const maxHp=()=>100+15*(SAVE.body.hp||0)+6*(S.lvl-1)+35*rk('skin');
/* everything bought and equipped is there from the first second */
const equip=()=>{S.ab={};const p=S.p;p.max=p.hp=maxHp();for(const k of['arms',...SAVE.eq])S.ab[k]=startRank(k);giveArms();if(rk('kids'))giveKids()};
/* no luck: every weapon you brought and every passive is on the table */
const options=()=>[...['arms',...SAVE.eq].filter(k=>rk(k)&&rk(k)<4),...Object.keys(PS).filter(k=>rk(k)<PS[k].max)];
const evolve=()=>{S.xp-=need();S.lvl++;const p=S.p;p.max+=6;p.hp=Math.min(p.max,p.hp+18);ring(p.x,p.y,p.r*7,MINT,.8,.05,1);ring(p.x,p.y,p.r*4,GOLD,.6);puff(p.x,p.y,70,MINT,260,11,.9);if(!S.quiet)[440,554,659,880].forEach((f,i)=>setTimeout(()=>tone('ev'+i,f,f*1.01,.5,.2,'triangle'),i*80));
 S.offer=options();if(!S.offer.length){S.offer=null;return}S.mode='evo';if(!S.quiet)UI.evo()};
const pick=i=>{if(S.mode!=='evo'||!S.offer[i])return;const k=S.offer[i];S.offer=null;S.mode='play';grant(k);S.rings.push({x:S.p.x,y:S.p.y,r:S.p.r*5,c:MINT,l:.5,m:.5,w:.05,fill:.5});tone('pick',600,1200,.15,.25)};
const rage=()=>{if(!live()||S.rage<100||S.winT)return;S.rage=0;S.rageT=6;const p=S.p;ring(p.x,p.y,420,GOLD,.8,.05,1);puff(p.x,p.y,160,GOLD,420,14,1);shake=14;tone('rage',90,520,.7,.5,'sawtooth');hiss('rage',700,.7,.4);S.shots=[];for(const f of S.foes)if(dist(f,p)<340&&f.r<60){const d=dist(f,p)||1;f.vx+=(f.x-p.x)/d*420;f.vy+=(f.y-p.y)/d*420}say('هيجان! ابلعهم كلهم',1800)};

/* ---------- foes ---------- */
const spawnFoe=(k,at)=>{const b=FOE[k],l=L(),n=S.night,sc=Math.max(W,Hh*.9)/zoom;const a=rnd(TAU),d=typeof at==='number'?at:Math.min(sc/2+70,Math.hypot(W,Hh)/zoom/2+60);
 /* foes evolve as the level goes on */
 const q=S.t/l.at,st=!live()||k==='mite'?0:q>.68&&rnd()<.3?2:q>.34&&rnd()<.38?1:0,h=k==='mite'?1:l.hp*(1+S.t/190)*[1,1.6,2.6][st]*(n?2:1);
 const f={k,st,x:at&&at.x!==undefined?at.x:S.p.x+Math.cos(a)*d,y:at&&at.x!==undefined?at.y:S.p.y+Math.sin(a)*d,vx:0,vy:0,r:b.r*rnd(.92,1.1)*[1,1.14,1.3][st],hp:b.hp*h,max:b.hp*h,sp:b.sp*rnd(.9,1.12)*(1+S.t/700)*(n?1.12:1),dmg:b.dmg*l.dmg*(1+S.t/260)*[1,1.15,1.35][st]*(n?1.4:1),dna:b.dna*[1,2,4][st],c:l.col[k]||LIME,seed:rnd(TAU),cd:rnd(1,2.5),hc:0,flash:0,age:0,wind:0,dash:0};S.foes.push(f);return f};
const near=(o,R,list,skip)=>{let b=null,m=R;for(const f of list){if(f.dead||skip&&skip(f))continue;const d=dist(o,f)-(f.r||0);if(d<m){m=d;b=f}}return b};
const isMite=f=>f.k==='mite',big=f=>f.k==='boss'||f.k==='seg';
const comboMul=()=>S.combo>=60?2:S.combo>=30?1.5:S.combo>=12?1.25:1;
const reward=f=>{if(!live())return;S.kills++;SAVE.kills++;S.combo=S.comboT>0?S.combo+1:1;S.comboT=2.2;const m=comboMul();
 const v=(f.k==='boss'?60:f.dna||1)*L().dna*m*(1+.12*(SAVE.body.greed||0))*(S.night?2:1);S.gain+=v;SAVE.dna+=v;for(let i=0;i<Math.min(6,1+(f.dna||20)/2);i++)S.orbs.push({x:f.x+rnd(-f.r,f.r),y:f.y+rnd(-f.r,f.r),vx:rnd(-160,160),vy:rnd(-160,160),l:2,age:0});
 if(!S.rageT)S.rage=Math.min(100,S.rage+(1.1+(f.dna||1)*.55)*(1+.18*(SAVE.body.rage||0)));if(S.rage>=100)tip('rage','الهيجان جاهز! دوس على الزرار الدهبي',3200);
 if(!S.quiet&&UI.kill)UI.kill(f,v)};
const zone=(x,y,r,l,d,c,all)=>S.zones.push({x,y,r,l,m:l,d,c,all});
const harm=(f,d,c=MINT)=>{if(f.dead)return;if(f.k==='seg'){f.flash=1;puff(f.x,f.y,2,c,140,7,.4);return harm(f.boss,d*.55,c)}if(f.sh>0&&f.k!=='shield')d*=.45;if(f.k==='boss'&&f.guard)d*=.25;
 f.hp-=d;f.flash=1;puff(f.x+rnd(-f.r,f.r)*.5,f.y+rnd(-f.r,f.r)*.5,3,c,140,7,.4);if(f.hp>0)return;
 f.dead=true;const B=f.k==='boss';puff(f.x,f.y,B?500:f.r*1.1,f.c,f.r*7+60,12,.9);puff(f.x,f.y,8,[1,.9,.7],90,16,.4);ring(f.x,f.y,f.r*3.2,f.c);hiss('kill',B?500:1100,B?1.6:.28,.35);tone('kill',190,45,.25,.3);
 if(f.r>30)shake=Math.max(shake,8);reward(f);const n=isMite(f)?2:f.k==='brute'?6:B?14:f.k==='swarm'?1:2;for(let i=0;i<n;i++){const a=rnd(TAU);addFood(f.x,f.y,!isMite(f)&&i%2===0,Math.cos(a)*rnd(40,150),Math.sin(a)*rnd(40,150))}
 if(f.k==='split')for(let i=0;i<2+(f.st>0);i++){const a=rnd(TAU),e=spawnFoe('bud',{x:f.x+Math.cos(a)*14,y:f.y+Math.sin(a)*14});e.vx=Math.cos(a)*240;e.vy=Math.sin(a)*240;e.age=.5}
 if(f.k==='bomb')zone(f.x,f.y,105,.45,f.dmg,f.c,true);
 if(B){S.winT=3;S.slow=1.3;shake=26;S.shots=[];S.zones=[];S.lines=[];S.sweeps=[];S.wells=[];for(const o of S.foes)if(o.k==='seg'){o.dead=true;puff(o.x,o.y,60,o.c,260,12,1);ring(o.x,o.y,120,o.c,.7)}else if(o!==f&&!o.dead){o.dead=true;puff(o.x,o.y,20,o.c)}}};
const hurt=(d,why)=>{const p=S.p;if(!live()||S.winT)return;if(why!=='hunger'){if(S.rageT>0)d*=.35;if(rk('spikes'))d*=1-.06*rk('spikes')}p.hp-=d;p.flash=1;if(why!=='hunger'){hit=1;shake=Math.max(shake,4+d*.35);puff(p.x,p.y,10,RED,190,9,.5);tone('hurt',150,50,.25,.5,'triangle',.1);hiss('hurt',500,.2,.3)}
 if(p.hp>0)return;
 if(SAVE.body.revive&&!S.revived){S.revived=true;p.hp=p.max*.5;p.food=100;S.shots=[];ring(p.x,p.y,500,PINK,1,.05,1);puff(p.x,p.y,200,PINK,420,14,1.2);for(const f of S.foes)if(!big(f)&&dist(f,p)<320)harm(f,120*L().hp);S.slow=.8;tone('rev',220,880,.9,.5,'triangle');say('الروح التانية رجعتك!',2400);return}
 p.hp=0;S.over=why;S.mode='dead';S.deadT=1.5;puff(p.x,p.y,260,MINT,330,14,1.4);puff(p.x,p.y,60,GOLD,180,12,1.2);ring(p.x,p.y,260,MINT,.9);shake=18;tone('die',300,30,1.3,.6,'triangle');hiss('die',900,1,.4)};
const eat=f=>{f.dead=true;const p=S.p;S.eaten++;p.food=Math.min(100,p.food+(f.big?11:7));S.xp+=f.big?1.7:1;p.hp=Math.min(p.max,p.hp+(f.big?.8:.25));p.sv+=2.2;puff(p.x+(f.x-p.x)*.6,p.y+(f.y-p.y)*.6,4,f.c,80,7,.35);tone('eat',420+S.xp/need()*420,900+S.xp/need()*500,.09,.2,'sine',.03)};
const shot=(x,y,a,v,d,r=8,l=4.5)=>S.shots.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l,d,r,c:L().shot});
const segD=(x,y,a,len,o)=>{const c=Math.cos(a),s=Math.sin(a),k=clamp((o.x-x)*c+(o.y-y)*s,0,len);return Math.hypot(o.x-x-c*k,o.y-y-s*k)};
const line=(x,y,a,w,d,tele,f,len=1100,all=false,track=0)=>S.lines.push({x,y,a,w,d,l:tele,m:tele,f,len,all,track,fired:false});

/* ---------- bosses ---------- */
const spawnBoss=hp=>{const l=L(),m=S.night?2:1,b=S.boss=spawnFoe('brute',480);Object.assign(b,{k:'boss',st:0,r:[112,62,118,96][S.L],hp:l.bossHp*m,max:l.bossHp*m,sp:[66,165,34,74][S.L],dmg:[22,16,20,24][S.L]*(S.night?1.4:1),c:l.boss_c,cd:2.6,atk:0,h:0,ph:0,dna:20});if(hp)b.hp=hp*b.max;
 if(S.L===1){b.segs=[];let x=b.x,y=b.y;for(let i=0;i<15;i++){const s=spawnFoe('brute',{x,y});Object.assign(s,{k:'seg',st:0,boss:b,i,r:52-i*2.1,c:b.c,dmg:11*(S.night?1.4:1),hp:1,max:1});b.segs.push(s)}}
 S.bossT=0;UI.boss&&!S.quiet&&UI.boss();tone('boss',60,38,2.2,.7,'sawtooth');shake=14;S.slow=.9;for(const f of S.foes)if(!big(f)&&!isMite(f)&&rnd()<.6)f.dead=true};
const addShots=(f,n,v,off=0,r=9,gap=0)=>{for(let i=0;i<n;i++){if(gap&&i%8<gap)continue;const a=i/n*TAU+off;shot(f.x+Math.cos(a)*f.r*.7,f.y+Math.sin(a)*f.r*.7,a,v,11*L().dmg,r,5.5)}ring(f.x,f.y,f.r*2,f.c);tone('br',200,60,.4,.4,'sawtooth')};
const calls=(f,k,n)=>{for(let i=0;i<n;i++){if(S.foes.length>26)return;spawnFoe(k,{x:f.x+rnd(-110,110),y:f.y+rnd(-110,110)})}};
const dashAt=(f,ux,uy,w,t)=>{f.wind=w;f.dashT=t};
/* each returns the direction and speed it wants */
const BOSS=[
 (f,p,dt,d,ux,uy)=>{const half=f.hp<f.max/2;if(f.cd<0&&!f.wind&&!(f.dash>0)){f.cd=half?2:2.8;const k=f.atk++%3;if(k===0)addShots(f,half?20:14,150,f.atk);else if(k===1)dashAt(f,ux,uy,.9,.8);else calls(f,'virus',3)}return[ux,uy,f.sp,390]},
 /* leech: steers like a snake, whole body hurts */
 (f,p,dt,d,ux,uy)=>{const half=f.hp<f.max/2,want=Math.atan2(uy,ux)+Math.sin(S.t*1.6)*.75;let q=((want-f.h+Math.PI)%TAU+TAU)%TAU-Math.PI;f.h+=clamp(q,-1,1)*(f.rush>0?1.1:1.9)*dt;f.rush=(f.rush||0)-dt;
  if(f.cd<0){f.cd=half?2.1:2.8;const k=f.atk++%3;if(k===0){f.segs.forEach((s,i)=>{if(i%(half?2:3)===0&&!s.dead){const a=Math.atan2(s.dy||0,s.dx||1);for(const o of[1.57,-1.57])shot(s.x,s.y,a+o,135,10*L().dmg,8,5)}});tone('br',200,60,.4,.4,'sawtooth')}else if(k===1){f.rush=1.5;tone('dash',90,260,.5,.5,'sawtooth');shake=Math.max(shake,7)}else calls(f,'swarm',half?6:4)}
  const v=f.sp*(f.rush>0?2.05:1)*(d>620?1.6:1);f.x+=Math.cos(f.h)*v*dt;f.y+=Math.sin(f.h)*v*dt;let o=f;f.segs.forEach(s=>{const g=(o.r+s.r)*.62,e=dist(o,s)||1;s.dx=(o.x-s.x)/e;s.dy=(o.y-s.y)/e;s.x=o.x-s.dx*g;s.y=o.y-s.dy*g;o=s});return null},
 /* mind: turning beams and falling lightning */
 (f,p,dt,d,ux,uy)=>{const half=f.hp<f.max/2;if(f.cd<0){const k=f.atk++%4;f.cd=[5.6,3,3.2,2.6][k]*(half?.85:1);if(k===0){const n=half?3:2,dir=f.atk%8<4?1:-1;S.sweeps.push({f,a:Math.atan2(uy,ux)+Math.PI/n,da:dir*(half?.5:.42),n,tele:1.2,l:4.2,w:20,d:15*L().dmg*(S.night?1.4:1)});tone('sw',120,900,1.2,.25,'sawtooth')}
   else if(k===1){for(let i=0;i<(half?7:5);i++)zone(p.x+p.vx*i*.16+rnd(-30,30)*i,p.y+p.vy*i*.16+rnd(-30,30)*i,82,.95+i*.22,17*L().dmg,f.c)}
   else if(k===2){f.spi=1.8}else calls(f,'spark',2)}
  if(f.spi>0){f.spi-=dt;f.spt=(f.spt||0)-dt;if(f.spt<0){f.spt=.13;f.spa=(f.spa||0)+.37;for(const o of[0,Math.PI])shot(f.x+Math.cos(f.spa+o)*f.r*.7,f.y+Math.sin(f.spa+o)*f.r*.7,f.spa+o,155,9*L().dmg,8,5);tone('spit',500,180,.1,.08,'triangle')}}
  return d<230?[-ux,-uy,20,0]:[ux,uy,d>430?f.sp*3:f.sp,0]},
 /* shadow: three forms */
 (f,p,dt,d,ux,uy)=>{const ph=f.hp<f.max*.33?2:f.hp<f.max*.66?1:0;if(ph>f.ph){f.ph=ph;f.cd=1.6;S.shots=[];ring(f.x,f.y,600,f.c,1,.04,1);shake=20;S.slow=.6;tone('ph',70,300,1,.6,'sawtooth');say(ph===1?'ظلك اتغير! خد بالك من الدوامة':'آخر شكل ليه. ما تقفش!',2400)}
  if(f.cd<0&&!f.wind&&!(f.dash>0)){const m=[['ring','snipe','dash','call'],['well','snipe','dash','ring','zones'],['sweep','dash','well','snipe','ring','dash']][ph],k=m[f.atk++%m.length];f.cd={ring:2,snipe:2.3,dash:2,call:2.2,well:3,zones:2.4,sweep:4.6}[k]*(ph===2?.85:1);
   if(k==='ring'){addShots(f,24,170,f.atk*.3,9,2);if(ph)addShots(f,24,115,f.atk*.3+.13,9,2)}else if(k==='snipe')for(let i=0;i<3;i++)line(f.x,f.y,Math.atan2(uy,ux)+(i-1)*.22,20,20*L().dmg,1.0+i*.18,f,1100,false,i===1?.6:0);
   else if(k==='dash')dashAt(f,ux,uy,.7,.7);else if(k==='call')calls(f,'dart',2);else if(k==='well')S.wells.push({x:p.x+ux*200+rnd(-80,80),y:p.y+uy*200+rnd(-80,80),r:260,l:4.5,m:4.5,core:34});
   else if(k==='zones')for(let i=0;i<8;i++){const a=i/8*TAU;zone(p.x+Math.cos(a)*150,p.y+Math.sin(a)*150,72,1.1+i*.09,17*L().dmg,f.c)}
   else{S.sweeps.push({f,a:Math.atan2(uy,ux)+Math.PI/3,da:f.atk%2?.46:-.46,n:3,tele:1.2,l:3.6,w:20,d:16*L().dmg});tone('sw',120,900,1.2,.25,'sawtooth')}}
  return[ux,uy,d<200?20:f.sp,470]}];

/* ---------- one step ---------- */
const update=dt=>{S.t+=dt;const p=S.p,on=on_(),l0=L();
 S.slow=Math.max(0,S.slow-dt/.3);
 /* the world pushes everything: heartbeat current in the blood */
 S.beat=Math.max(0,S.beat-dt*2.2);
 if(S.L===1){const a=T*.05;S.bt=(S.bt||0)+dt;if(S.bt>1.9){S.bt=0;S.beat=1;if(live()){tone('hb',70,38,.22,.5,'sine',.5);if(!S.quiet)setTimeout(()=>tone('hb2',62,34,.25,.4,'sine',.5),190)}}const v=24+150*S.beat*S.beat;S.fl.x=Math.cos(a)*v;S.fl.y=Math.sin(a)*v}
 S.fo.x+=S.fl.x*dt;S.fo.y+=S.fl.y*dt;
 const pull=o=>{let x=S.fl.x,y=S.fl.y;for(const w of S.wells){const d=dist(o,w)||1;if(d<w.r){const k=(1-d/w.r)*150+35;x+=(w.x-o.x)/d*k;y+=(w.y-o.y)/d*k}}o.x+=x*dt;o.y+=y*dt};
 if(live()&&!S.winT&&S.t>14&&(S.hzT-=dt)<0){
  if(S.L===2){S.hzT=S.boss?11:7;const a=rnd(TAU),o=rnd(-110,110);line(p.x-Math.cos(a)*700-Math.sin(a)*o,p.y-Math.sin(a)*700+Math.cos(a)*o,a,24,16*l0.dmg,1.5,null,1400,true);tip('hz','اطلع من خط الصاعقة، وسيب الأعداء جواه',2800)}
  else if(S.L===3){S.hzT=S.boss?16:10;const a=rnd(TAU);S.wells.push({x:p.x+Math.cos(a)*300,y:p.y+Math.sin(a)*300,r:250,l:6,m:6,core:34});tip('hz','دوامة! بتشدك، بس بتبلع الأعداء كمان',2800)}else S.hzT=9}
 /* player */
 const R=22+S.lvl*2.9;p.r=lerp(p.r,Math.min(R,60)*(S.rageT>0?1.35:1),dt*(S.rageT>0?7:3));
 if(on){const v=(180+S.lvl*1.5)*(1+.12*rk('speed'))*(1+.04*(SAVE.body.speed||0))*(S.rageT>0?1.25:1);p.vx=lerp(p.vx,input.x*v,Math.min(1,dt*6));p.vy=lerp(p.vy,input.y*v,Math.min(1,dt*6))}
 p.x+=p.vx*dt;p.y+=p.vy*dt;if(on)pull(p);p.sv+=(1-p.sq)*170*dt;p.sv*=Math.exp(-9*dt);p.sq+=p.sv*dt;p.lx=lerp(p.lx,input.x,dt*7);p.ly=lerp(p.ly,input.y,dt*7);p.flash=Math.max(0,p.flash-dt*5);
 S.rageT=Math.max(0,S.rageT-dt);if((S.comboT-=dt)<0)S.combo=0;
 if(live()&&!S.winT){p.food=Math.max(0,p.food-dt*4.4*(1-.17*rk('gut'))*(1-.07*(SAVE.body.gut||0)));if(p.food<=0){hurt(dt*20,'hunger');tip('starve','الجوع بيموتك! كل أي حاجة',2500)}else if(p.food<35){tip('hungry','جعانة! الشبع بيخلص',2200);tone('growl',70,48,.4,.25,'sawtooth',1.6)}
  if(live())p.hp=Math.min(p.max,p.hp+dt*((p.food>70?.8:0)+.5*(SAVE.body.regen||0)))}
 /* food: there is always some close by, more when hungry */
 S.fs-=dt;if(S.fs<=0&&on){const hungry=p.food<40;S.fs=hungry?.13:.24;let c=0;for(const f of S.foods)if(dist(f,p)<430)c++;if(c<(hungry?22:15)){const a=rnd(TAU),d=p.r+rnd(110,390);const x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d,n=1+(rnd()*3|0);for(let i=0;i<n;i++)addFood(x+rnd(-32,32),y+rnd(-32,32))}}
 const mag=p.r+38+26*rk('gut')+(S.rageT>0?120:0);
 for(const f of S.foods){f.age+=dt;const d=dist(f,p);if(d>950)f.dead=true;if(f.held)continue;f.vx*=Math.exp(-2*dt);f.vy*=Math.exp(-2*dt);if(on&&f.age>.25&&d<mag){const k=dt*1500*(1.2-d/mag)/(d||1);f.vx+=(p.x-f.x)*k;f.vy+=(p.y-f.y)*k}f.x+=(f.vx+Math.cos(T*.7+f.seed)*7)*dt;f.y+=(f.vy+Math.sin(T*.9+f.seed)*7)*dt;pull(f);if(on&&!f.dead&&d<p.r+4)eat(f)}
 for(const o of S.orbs){o.age+=dt;const d=dist(o,p)||1;if(o.age>.35){const v=300+o.age*700;o.vx=lerp(o.vx,(p.x-o.x)/d*v,dt*8);o.vy=lerp(o.vy,(p.y-o.y)/d*v,dt*8);if(d<p.r+6){o.dead=true;tone('orb',980,1500,.07,.07,'sine',.05)}}else{o.vx*=.96;o.vy*=.96}o.l-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt}
 weapons(dt,p,on);
 foes(dt,p,on,pull);
 hazards(dt,p,on);
 for(const r of S.rings)r.l-=dt;
 for(let i=parts.length;i--;){const q=parts[i];q.l-=dt;if(q.l<=0){parts[i]=parts[parts.length-1];parts.pop();continue}const k=Math.exp(-2.4*dt);q.vx*=k;q.vy*=k;q.x+=(q.vx+S.fl.x)*dt;q.y+=(q.vy+S.fl.y)*dt}
 for(const k of['foods','foes','beams','bolts','rings','darts','shots','miss','holes','zones','lines','sweeps','wells','orbs'])S[k]=S[k].filter(o=>!o.dead&&!(o.l<=0));
 if(live()&&S.winT){S.winT-=dt;if(S.winT<=0){S.mode='over';S.over='win';UI.finish&&!S.quiet&&UI.finish()}}
 S.evo-=dt;if(live()&&!S.winT&&S.xp>=need()&&S.evo<0){S.evo=.6;evolve()}
 if(S.mode==='dead'&&(S.deadT-=dt)<=0){S.mode='over';UI.finish&&!S.quiet&&UI.finish()}};

const reachOf=()=>S.p.r+82+22*Math.min(3,rk('arms'));
const blast=(x,y,r,d,c)=>{ring(x,y,r*1.25,c,.4);for(const f of S.foes)if(!f.dead&&!isMite(f)&&Math.hypot(f.x-x,f.y-y)<r+f.r)harm(f,f.k==='seg'?d*.35:d,c)};
const weapons=(dt,p,on)=>{
 /* arms: grab food, slap enemies */
 const reach=reachOf(),A=rk('arms');
 S.arms.forEach((a,i)=>{a.cd-=dt;const an=a.a+Math.sin(T*.5)*.25,bx=p.x+Math.cos(an)*p.r*.85,by=p.y+Math.sin(an)*p.r*.85;let gx=bx+Math.cos(an+Math.sin(T*1.7+a.ph)*.5)*reach*.5,gy=by+Math.sin(an+Math.sin(T*1.7+a.ph)*.5)*reach*.5,v=6;
  if(a.tgt&&(a.tgt.dead||dist(a.tgt,p)-a.tgt.r>reach*1.1))a.tgt=null;
  if(a.held){if(a.held.dead)a.held=null;else{gx=p.x;gy=p.y;v=9;a.held.x=a.x;a.held.y=a.y;if(dist(a,p)<p.r+5&&on){eat(a.held);a.held=null;a.cd=.12}}}
  else if(!a.tgt&&a.cd<=0&&on){const side=f=>{let q=Math.atan2(f.y-p.y,f.x-p.x)-an;q=Math.abs(((q+Math.PI)%TAU+TAU)%TAU-Math.PI);return q>1.25||f.held||f.age<.3};const e=near(p,reach,S.foes,side),f=near(p,reach,S.foods,side);a.tgt=i%2?(f||e):(e||f)}
  if(a.tgt){gx=a.tgt.x;gy=a.tgt.y;v=15;if(dist(a,a.tgt)<a.tgt.r+8){const t=a.tgt;if(t.max){const D=(9+6*Math.min(3,A))*pw('arms');harm(t,D,MINT);if(A>3)blast(t.x,t.y,46,D*.4,MINT);if(t.r<40&&!big(t)){t.vx+=(t.x-p.x)*1.1;t.vy+=(t.y-p.y)*1.1}a.cd=.55;tone('slap',240,90,.1,.2,'triangle')}else{a.held=t;t.held=true}a.tgt=null}}
  a.bx=bx;a.by=by;a.an=an;a.x=lerp(a.x,gx,Math.min(1,dt*v));a.y=lerp(a.y,gy,Math.min(1,dt*v))});
 const cd=(k,s)=>{S.cd[k]=(S.cd[k]??.4)-dt;if(S.cd[k]<=0){S.cd[k]=s;return true}return false},view=330/Math.min(1,zoom);let l;
 if(on){
  if((l=rk('laser'))&&cd('laser',1.5)){const used=[];for(let i=0;i<Math.min(3,l);i++){const e=near(p,view,S.foes,f=>used.includes(f)||isMite(f));if(e){used.push(e);S.beams.push({e,l:.42,m:.42,w:9+l*2,seed:rnd(1),x:e.x,y:e.y,pierce:l>3})}}if(used.length){tone('las',1500,260,.38,.16,'sawtooth');hiss('las',3200,.35,.14);shake=Math.max(shake,2.5)}else S.cd.laser=.2}
  if(l=rk('spikes')){const fire=()=>{const n=6+Math.min(3,l)*3,o=rnd(TAU);for(let i=0;i<n;i++){const a=o+i/n*TAU;S.darts.push({x:p.x+Math.cos(a)*p.r,y:p.y+Math.sin(a)*p.r,vx:Math.cos(a)*430,vy:Math.sin(a)*430,l:.8,d:(12+5*l)*pw('spikes'),hit:[],n:l>2?3:2,c:[.8,1,.4]})}tone('spk',900,300,.12,.16,'square');p.sv+=3};if(cd('spikes',1.9)){fire();S.spk2=l>3?.28:0}if(S.spk2>0&&(S.spk2-=dt)<=0)fire()}
  if((l=rk('volt'))&&cd('volt',l>2?.95:1.35)){let o=p,n=2+Math.min(3,l)*2;const seen=[],pts=[{x:p.x,y:p.y}];while(n--){const e=near(o,o===p?view*.85:170,S.foes,f=>seen.includes(f)||isMite(f));if(!e)break;seen.push(e);pts.push({x:e.x,y:e.y});harm(e,(12+4*l)*pw('volt'),YEL);if(l>3)blast(e.x,e.y,55,9*pw('volt'),YEL);o=e}if(seen.length){S.bolts.push({pts,l:.24});tone('zap',1900,120,.16,.16,'square');hiss('zap',4500,.14,.2)}else S.cd.volt=.2}
  if(l=rk('pulse')){const q=p.r+130+36*Math.min(3,l),fire=()=>{ring(p.x,p.y,q*1.16,WAVE,.55,.05,1);tone('pul',120,420,.35,.3);for(const s of S.shots)if(dist(s,p)<q){s.l=0;puff(s.x,s.y,4,WAVE,90,7,.4)}for(const f of S.foes){const d=dist(f,p)||1;if(!f.dead&&!isMite(f)&&d<q+f.r){harm(f,(14+9*l)*pw('pulse')*(f.k==='seg'?.3:1),WAVE);if(!big(f)){const k=f.r>40?90:330;f.vx+=(f.x-p.x)/d*k;f.vy+=(f.y-p.y)/d*k}}}};if(cd('pulse',3.4)){fire();S.pul2=l>3?.45:0}if(S.pul2>0&&(S.pul2-=dt)<=0)fire()}
  if(l=rk('blades')){S.bladeA+=dt*2.6;for(const b of bladePos())for(const f of S.foes)if(!f.dead&&!isMite(f)&&!((f.bl||0)>S.t)&&Math.hypot(f.x-b.x,f.y-b.y)<f.r+17){f.bl=S.t+.38;harm(f,(11+4*l)*pw('blades'),[.9,.95,1]);tone('cut',1400,700,.06,.09,'square',.06)}}
  if((l=rk('seek'))&&cd('seek',1.8)){if(near(p,view*1.3,S.foes,isMite)){for(let i=0;i<2+Math.min(3,l);i++){const a=rnd(TAU);S.miss.push({x:p.x+Math.cos(a)*p.r,y:p.y+Math.sin(a)*p.r,vx:Math.cos(a)*260,vy:Math.sin(a)*260,l:2.6,d:(15+5*l)*pw('seek'),x4:l>3})}tone('msl',300,900,.25,.14,'sawtooth')}else S.cd.seek=.3}
  if((l=rk('hole'))&&cd('hole',5.6)){let k=0;const used=[];for(let i=0;i<(l>3?2:1);i++){const e=near(p,view,S.foes,f=>isMite(f)||used.some(u=>dist(u,f)<120));if(e){used.push(e);k=1;S.holes.push({x:e.x,y:e.y,r:105+16*Math.min(3,l),l:1.7,m:1.7,d:l,tk:0})}}if(k)tone('hol',420,40,1.4,.35,'sine');else S.cd.hole=.3}}
 for(const b of S.beams){b.l-=dt;const D=(34+14*Math.min(3,rk('laser')))*pw('laser')*dt/b.m;if(!b.e.dead){b.x=b.e.x;b.y=b.e.y;harm(b.e,D,CYAN);if(!big(b.e)){b.e.vx*=.9;b.e.vy*=.9}}
  if(b.pierce){const a=Math.atan2(b.y-p.y,b.x-p.x);b.x2=p.x+Math.cos(a)*620;b.y2=p.y+Math.sin(a)*620;for(const f of S.foes)if(f!==b.e&&!f.dead&&!isMite(f)&&segD(p.x,p.y,a,620,f)<f.r)harm(f,D*(f.k==='seg'?.4:.8),CYAN)}}
 for(const b of S.bolts)b.l-=dt;
 const K=rk('kids');for(const k of S.kids){k.cd-=dt;const a=T*1.9+k.i/S.kids.length*TAU,q=p.r+48,e=near(p,p.r+150,S.foes,isMite);let gx=p.x+Math.cos(a)*q,gy=p.y+Math.sin(a)*q;if(e&&k.cd<=0){gx=e.x;gy=e.y;if(dist(k,e)<e.r+12){harm(e,(13+5*K)*pw('kids'),[1,.6,.8]);k.cd=.75}}
  if(K>3&&on&&(k.sh-=dt)<0){k.sh=1.1;const t=near(k,300,S.foes,isMite);if(t){const d=dist(k,t)||1;S.darts.push({x:k.x,y:k.y,vx:(t.x-k.x)/d*480,vy:(t.y-k.y)/d*480,l:.7,d:16*pw('kids'),hit:[],n:1,c:[1,.55,.8]})}}
  k.x=lerp(k.x,gx,Math.min(1,dt*7));k.y=lerp(k.y,gy,Math.min(1,dt*7))}
 for(const d of S.darts){d.x+=d.vx*dt;d.y+=d.vy*dt;d.l-=dt;for(const f of S.foes)if(d.l>0&&!f.dead&&!d.hit.includes(f)&&dist(d,f)<f.r+7){harm(f,d.d,d.c);d.hit.push(f);if(d.hit.length>=d.n||f.k==='seg')d.l=0}}
 for(const m of S.miss){m.l-=dt;const e=near(m,520,S.foes,isMite);if(e){const d=dist(m,e)||1;m.vx=lerp(m.vx,(e.x-m.x)/d*430,dt*5);m.vy=lerp(m.vy,(e.y-m.y)/d*430,dt*5);if(d<e.r+9){m.l=0;harm(e,m.d,[1,.6,.3]);puff(m.x,m.y,10,ORNG,150,9,.4);if(m.x4)blast(m.x,m.y,72,m.d*.55,ORNG);hiss('mh',900,.2,.2)}}m.x+=m.vx*dt;m.y+=m.vy*dt;if(rnd()<dt*30)puff(m.x,m.y,1,ORNG,20,7,.35)}
 for(const h of S.holes){h.l-=dt;h.tk-=dt;const tick=h.tk<=0;if(tick)h.tk=.2;for(const f of S.foes){if(f.dead||isMite(f))continue;const d=dist(f,h)||1;if(d<h.r+f.r){if(!big(f)){const k=dt*(f.r>40?70:210)/d;f.x+=(h.x-f.x)*k;f.y+=(h.y-f.y)*k;f.vx*=.92;f.vy*=.92}if(tick)harm(f,(3+1.2*h.d)*pw('hole')*(f.k==='seg'?.35:1),VIO)}}
  if(h.l<=0){blast(h.x,h.y,h.r,(34+13*h.d)*pw('hole'),VIO);puff(h.x,h.y,70,VIO,380,12,.8);shake=Math.max(shake,9);hiss('hx',420,.6,.45)}}};
const bladePos=()=>{const l=rk('blades');if(!l)return[];const p=S.p,o=[],n=1+Math.min(3,l),r=p.r+52+7*l;for(let i=0;i<n;i++){const a=S.bladeA+i/n*TAU;o.push({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r,a})}if(l>3)for(let i=0;i<4;i++){const a=-S.bladeA*.8+i/4*TAU;o.push({x:p.x+Math.cos(a)*(r+58),y:p.y+Math.sin(a)*(r+58),a:a+Math.PI})}return o};

const foes=(dt,p,on,pull)=>{const l0=L();S.spawn-=dt;let mites=0,bad=0;for(const f of S.foes)isMite(f)?mites++:f.k!=='seg'&&bad++;
 if(live()&&!S.winT){if(mites<4&&rnd()<dt)spawnFoe('mite');
  if(S.spawn<=0&&bad<(S.boss?6:22+S.L*2)){const t=S.t;S.spawn=S.boss?3:Math.max(.6,2.3-t/62)/l0.rate;const pool=l0.foes.filter(f=>t>f[1]);if(pool.length){let r=rnd(pool.reduce((s,f)=>s+f[2],0)),k=pool[0][0];for(const f of pool)if((r-=f[2])<0){k=f[0];break}
    if(k==='swarm'){const e=spawnFoe('swarm');for(let i=0;i<4;i++)spawnFoe('swarm',{x:e.x+rnd(-60,60),y:e.y+rnd(-60,60)})}else spawnFoe(k)}}
  if(S.t>12&&S.L===0)tip('foe','ابعد عن الحمر، أسلحتك بتضرب لوحدها',2600);
  if(S.t>l0.at*.36)tip('st1','الوحوش بتتطور!',2000);
  if(S.t>l0.at&&!S.boss)spawnBoss()}
 for(const f of S.foes){f.age+=dt;f.flash=Math.max(0,f.flash-dt*7);f.hc-=dt;f.sh=(f.sh||0)-dt;if(f.dead||f.k==='seg'){if(!f.dead)touch(f,p,on);continue}f.cd-=dt;const d=dist(f,p)||1,ux=(p.x-f.x)/d,uy=(p.y-f.y)/d;let tx=ux,ty=uy,sp=f.sp,dv=0;
  if(f.wind>0){f.wind-=dt;if(f.wind<=0){f.wind=0;f.dash=f.dashT;f.dx=ux;f.dy=uy;tone('dash',90,260,.4,f.k==='boss'?.5:.18,'sawtooth')}}
  if(isMite(f)){const flee=d<130;tx=flee?-ux:Math.cos(T*.4+f.seed*7);ty=flee?-uy:Math.sin(T*.5+f.seed*5);sp=flee?f.sp*1.5:f.sp*.5;if(on&&d<p.r+f.r*.7){f.dead=true;reward(f);eat({x:f.x,y:f.y,big:true,c:LIME});eat({x:f.x,y:f.y,big:true,c:LIME})}}
  else if(f.k==='spit'){if(d<215){tx=-ux;ty=-uy}else if(d<290){tx=-uy;ty=ux}if(f.cd<0&&d<420&&on){f.cd=2.5;const a=Math.atan2(uy,ux);for(let i=-f.st;i<=f.st;i++)shot(f.x,f.y,a+i*.24,165,f.dmg,7,4);tone('spit',500,180,.14,.12,'triangle')}}
  else if(f.k==='swarm'){const w=Math.sin(S.t*5+f.seed*9)*.9;tx=ux-uy*w;ty=uy+ux*w}
  else if(f.k==='dart'){dv=430;if(!f.wind&&!(f.dash>0)){if(d<240&&f.cd<0&&on){f.cd=2.7;f.wind=.6;f.dashT=.5}else if(d<200){tx=-uy;ty=ux}}}
  else if(f.k==='bomb'){if(f.fuse>0){sp=20;f.fuse-=dt;if(f.fuse<=0){f.dead=true;zone(f.x,f.y,105+f.st*18,.01,f.dmg,f.c,true)}}else if(d<p.r+f.r+34&&on){f.fuse=.75;tone('fuse',500,1300,.7,.12,'square')}}
  else if(f.k==='spark'){if(d<120){tx=-ux;ty=-uy}if(f.cd<0&&d<230&&on){f.cd=3.1;f.chg=.85}if(f.chg>0){sp=12;f.chg-=dt;if(f.chg<=0){const q=150+f.st*22;S.zap=q;ring(f.x,f.y,q*1.15,f.c,.4,.05,.8);if(d<q+p.r*.5){hurt(f.dmg*1.5,'foe');S.bolts.push({pts:[{x:f.x,y:f.y},{x:p.x,y:p.y}],l:.24,c:f.c,own:1})}tone('zap2',1500,90,.25,.2,'square')}}}
  else if(f.k==='shield'){if(d<250){tx=-uy;ty=ux}for(const o of S.foes)if(o!==f&&!big(o)&&!isMite(o)&&dist(o,f)<165)o.sh=.15}
  else if(f.k==='eye'){if(d<270){tx=-ux;ty=-uy}else if(d<380){tx=-uy;ty=ux}if(f.cd<0&&d<520&&on){f.cd=3.6;line(f.x,f.y,Math.atan2(uy,ux),13+f.st*4,f.dmg,1.15,f,900,false,1);tone('aim',700,1100,.5,.06)}}
  else if(f.k==='boss'){const r=on&&!S.winT?BOSS[S.L](f,p,dt,d,ux,uy):null;if(!r){touch(f,p,on);continue}[tx,ty,sp,dv]=r;if(d>540)sp*=2.6}
  if(f.dash>0){f.dash-=dt;f.vx=f.dx*dv;f.vy=f.dy*dv;if(rnd()<dt*30)puff(f.x,f.y,1,f.c,60,f.r*.35,.5)}
  else{if(f.wind>0)sp=6;const e=Math.min(1,dt*(f.r>40?1.8:3));f.vx=lerp(f.vx,tx*sp,e);f.vy=lerp(f.vy,ty*sp,e)}
  f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.k!=='boss'){pull(f);if(d>1100)f.dead=true}
  touch(f,p,on)}
 for(let i=0;i<S.foes.length;i++){const a=S.foes[i];if(a.k==='seg'||S.L===1&&a.k==='boss')continue;for(let j=i+1;j<S.foes.length;j++){const b=S.foes[j];if(b.k==='seg'||S.L===1&&b.k==='boss')continue;const d=dist(a,b)||1,m=(a.r+b.r)*.8;if(d<m){const k=(m-d)/d*.5,wa=b.r/(a.r+b.r),x=(a.x-b.x)*k,y=(a.y-b.y)*k;a.x+=x*wa;a.y+=y*wa;b.x-=x*(1-wa);b.y-=y*(1-wa)}}}};
const touch=(f,p,on)=>{if(!f.dmg||f.dead||!on||f.hc>0)return;const d=dist(f,p)||1;if(d>p.r*.92+f.r*.72)return;
 /* rage swallows anything smaller than you */
 if(S.rageT>0&&!big(f)&&f.r<p.r){f.hp=0;harm(f,1,GOLD);p.food=Math.min(100,p.food+4);p.hp=Math.min(p.max,p.hp+2);p.sv+=4;tone('gulp',180,70,.14,.35,'sine',.05);return}
 f.hc=.65;if(f.k!=='bomb')hurt(f.dmg*(f.dash>0||f.rush>0?1.3:1),'foe');if(f.r<40&&!big(f)){f.vx=(f.x-p.x)/d*260;f.vy=(f.y-p.y)/d*260;f.dash=0}if(rk('spikes'))harm(f,(10+8*rk('spikes'))*pw('spikes'))};

const hazards=(dt,p,on)=>{
 for(const s of S.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.l-=dt;if(on&&s.l>0&&dist(s,p)<p.r*.9+s.r*.6){s.l=0;hurt(s.d,'foe')}}
 for(const z of S.zones){z.l-=dt;if(z.l<=0){ring(z.x,z.y,z.r*1.15,z.c,.45,.07,1);puff(z.x,z.y,26,z.c,z.r*3,11,.6);hiss('zn',800,.35,.3);tone('zn',220,40,.3,.3,'triangle');if(dist(z,p)<z.r+p.r*.4)hurt(z.d,'foe');if(z.all)for(const f of S.foes)if(!f.dead&&!big(f)&&dist(z,f)<z.r+f.r)harm(f,z.d*2.2,z.c)}}
 for(const b of S.lines){b.l-=dt;if(!b.fired){if(b.f){if(b.f.dead){b.l=0;continue}b.x=b.f.x;b.y=b.f.y;if(b.track&&b.l>.38){const w=Math.atan2(p.y-b.y,p.x-b.x);let q=((w-b.a+Math.PI)%TAU+TAU)%TAU-Math.PI;b.a+=q*Math.min(1,dt*5*b.track)}}
   if(b.l<=0){b.fired=true;b.l=b.m=.32;tone('snp',1200,160,.3,.22,'sawtooth');hiss('snp',2600,.3,.2);shake=Math.max(shake,4);if(segD(b.x,b.y,b.a,b.len,p)<b.w+p.r*.62)hurt(b.d,'foe');if(b.all)for(const f of S.foes)if(!f.dead&&!big(f)&&segD(b.x,b.y,b.a,b.len,f)<b.w+f.r)harm(f,60*L().hp,CYAN)}}}
 for(const s of S.sweeps){if(s.f.dead){s.l=0;continue}if(s.tele>0){s.tele-=dt;continue}s.l-=dt;s.a+=s.da*dt;for(let i=0;i<s.n;i++)if(segD(s.f.x,s.f.y,s.a+i/s.n*TAU,900,p)<s.w*.7+p.r*.6&&!(S.swh>S.t)){S.swh=S.t+.55;hurt(s.d,'foe')}}
 for(const w of S.wells){w.l-=dt;const c=w.core;if(dist(w,p)<c+p.r*.5&&!(S.wlh>S.t)){S.wlh=S.t+.5;hurt(12*L().dmg,'foe')}for(const f of S.foes)if(!big(f)&&!f.dead&&dist(w,f)<c+f.r*.4)harm(f,dt*150*L().hp,VIO)}};

/* ---------- autopilot: moves the menu cell and plays test runs ---------- */
const bot=lv=>{const p=S.p;let x=0,y=0;const f=near(p,900,S.foods);if(f){const d=dist(p,f)||1;x=(f.x-p.x)/d;y=(f.y-p.y)/d}
 if(lv>0){const flee=(ox,oy,z,d,w=2.6)=>{if(d<z){const k=(1-d/z)*w,e=Math.hypot(p.x-ox,p.y-oy)||1;x+=(p.x-ox)/e*k;y+=(p.y-oy)/e*k}},far=lv>1?115:70;
  for(const e of S.foes)if(e.dmg&&!e.dead){const small=S.rageT>0&&e.r<p.r;flee(e.x,e.y,e.k==='boss'?(S.L===2?170:230):far,dist(p,e)-e.r-p.r,small?-2:2.6)}
  for(const s of S.shots)flee(s.x+s.vx*.15,s.y+s.vy*.15,far*.8,dist(p,s)-p.r);for(const z of S.zones)flee(z.x,z.y,z.r+p.r+30,dist(p,z),5);for(const w of S.wells)flee(w.x,w.y,w.r,dist(p,w),4);
  for(const b of[...S.lines.filter(b=>!b.fired),...S.sweeps.flatMap(s=>Array.from({length:s.n},(_,i)=>({x:s.f.x,y:s.f.y,a:s.a+i/s.n*TAU+s.da*.35,len:900})))]){const c=Math.cos(b.a),s=Math.sin(b.a),k=clamp((p.x-b.x)*c+(p.y-b.y)*s,0,b.len);flee(b.x+c*k,b.y+s*k,p.r+70,Math.hypot(p.x-b.x-c*k,p.y-b.y-s*k),5)}
  if(S.rage>=100&&S.foes.length>8)rage()}
 const m=Math.hypot(x,y)||1;input.x=x/Math.max(1,m);input.y=y/Math.max(1,m)};

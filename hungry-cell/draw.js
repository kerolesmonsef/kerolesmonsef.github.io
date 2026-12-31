'use strict';
/* Turns the state into sprites, then runs the passes. */
const th=LEVELS[0].th.map(a=>[...a]);let fade=1;
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const limb=(x0,y0,x1,y1,x2,y2,w0,w1,c,ph,al=1,tipc=GOLD)=>{const n=TIERS[tier].seg;let px=x0,py=y0;for(let i=1;i<=n;i++){const t=i/n,u=1-t;let x=u*u*x0+2*u*t*x1+t*t*x2,y=u*u*y0+2*u*t*y1+t*t*y2;const dx=x2-x0,dy=y2-y0,l0=Math.hypot(dx,dy)||1,s=Math.sin(t*7-T*5+ph)*7*t*(1-t*.55);x-=dy/l0*s;y+=dx/l0*s;const l=Math.hypot(x-px,y-py),w=lerp(w0,w1,t);sp(5,(x+px)/2,(y+py)/2,l*.5+1,w,Math.atan2(y-py,x-px),c,al,ph);if(i%2)sp(0,x,y,w*1.5,w*1.5,0,tipc,.45*al);px=x;py=y}};
const shadow=(x,y,r,a=.5)=>sp(17,x+r*.22,y-r*.34,r*1.35,r*1.25,0,GOLD,a);
const crackle=(a,c,col,al,w=13)=>{const n=tier?7:4,D=dist(a,c)||1;let x=a.x,y=a.y;for(let j=1;j<=n;j++){const t=j/n,o=j<n?rnd(-15,15):0,nx=lerp(a.x,c.x,t)-(c.y-a.y)/D*o,ny=lerp(a.y,c.y,t)+(c.x-a.x)/D*o;sp(3,(x+nx)/2,(y+ny)/2,Math.hypot(nx-x,ny-y)/2+2,w,Math.atan2(ny-y,nx-x),col,al,.4,0,.2);x=nx;y=ny}};
const ray=(x,y,a,len,w,c,al,seed=.5)=>sp(3,x+Math.cos(a)*len/2,y+Math.sin(a)*len/2,len/2,w,a,c,al,seed,0,len/260);

/* far and near scenery that belongs to each level */
const scenery=(cx,cy,vw,vh)=>{const Q=TIERS[tier],lv=S.L;
 const grid=(g,par,n,fn)=>{const ox=cx*par-S.fo.x*(lv===1?par*1.6:0),oy=cy*par-S.fo.y*(lv===1?par*1.6:0);for(let i=Math.floor((ox-vw/2)/g)-1;i<=(ox+vw/2)/g&&n>0;i++)for(let j=Math.floor((oy-vh/2)/g)-1;j<=(oy+vh/2)/g&&n>0;j++){const h=hash(i,j+par*99),k=hash(j+9,i+par*57);if(h<.25)continue;n--;fn((i+h)*g-ox+cx,(j+k)*g-oy+cy,h,k)}};
 const st=[[.45,.85,1],[1,.45,.4],[.6,.55,1],[1,.5,.2]][lv];
 for(let l=0;l<2;l++)grid([150,210][l],[.35,.6][l],Q.stars/2,(x,y,h,k)=>{const s=[2.6,5][l]*(.6+k),up=lv===3?(T*(14+20*h))%60:0;sp(0,x+Math.sin(T*.3+h*9)*8,y+up,s,s,0,h>.8?[1,.6,.35]:st,[.9,.7][l]*(.6+.4*Math.sin(T*2+h*20)))});
 if(lv===0)grid(330,.75,tier?12:5,(x,y,h,k)=>{const r=10+k*26,q=(T*(9+h*12))%90;sp(4,x+Math.sin(T+h*9)*7,y+q,r,r,0,[.5,.95,1],.3,0,0,.07,.3);sp(0,x-r*.35,y+q+r*.35,r*.3,r*.3,0,[1,1,1],.35)});
 if(lv===1){grid(210,.5,tier?22:9,(x,y,h,k)=>{const r=20+k*18;sp(13,x,y,r,r*(.55+.45*Math.abs(Math.sin(T*.5+h*20))),T*(.2+h*.4)+h*9,[.62,.05,.06],.8)});grid(380,.8,tier?12:5,(x,y,h,k)=>{const r=34+k*22;sp(13,x,y,r,r*(.5+.5*Math.abs(Math.sin(T*.4+h*30))),T*(.15+h*.3)+k*9,[.8,.08,.08],.72)})}
 if(lv===2)grid(520,.7,tier?7:3,(x,y,h,k)=>{const r=26+k*20,b=Math.pow(.5+.5*Math.sin(T*1.3+h*20),8);for(let i=0;i<5;i++){const a=i/5*TAU+h*6;limb(x,y,x+Math.cos(a+.3)*r*2,y+Math.sin(a+.3)*r*2,x+Math.cos(a)*r*4.4,y+Math.sin(a)*r*4.4,r*.24,1.5,[.26,.18,.7],i+h*9,.6,CYAN)}sp(19,x,y,r,r,h*6,[.35,.25,.85],.85,h);sp(0,x,y,r*3,r*3,0,[.4,.75,1],.15+b*.7)});
 if(lv===3)grid(460,.7,tier?8:3,(x,y,h,k)=>{const r=26+k*42;sp(10,x,y,r,r*(.6+.4*h),h*9+T*.04,[.11,.09,.1],.95);sp(0,x,y-r*.5,r*1.6,r,0,[1,.35,.08],.16)})};

const eyes=(f,r,lx,ly,c=[1,.9,.7])=>{const a=Math.atan2(ly,lx);for(const o of[-.5,.5])sp(12,f.x+Math.cos(a+o)*r*.62,f.y+Math.sin(a+o)*r*.62,r*.3,r*.3,0,c,1,f.seed,f.flash*.5,0,lx*.8,ly*.8)};
const drawFoe=(f,p)=>{const a=Math.min(1,f.age*2),r=f.r,lx0=p.x-f.x,ly0=p.y-f.y,m=Math.hypot(lx0,ly0)||1,lx=lx0/m,ly=ly0/m,an=Math.atan2(f.vy,f.vx);
 shadow(f.x,f.y,r,.45*a);
 /* evolved foes carry horns and a gold ring */
 if(f.st){const n=f.st===2?10:6;for(let i=0;i<n;i++){const q=i/n*TAU+T*.5+f.seed;sp(8,f.x+Math.cos(q)*r*1.25,f.y+Math.sin(q)*r*1.25,r*.5,5,q,GOLD,.95*a)}sp(4,f.x,f.y,r*1.75,r*1.75,0,GOLD,.4*a,0,0,.04,f.st===2?.5:0)}
 if(f.sh>0)sp(4,f.x,f.y,r*1.6,r*1.6,0,[.35,1,.75],.6*a,0,0,.07,.5);
 switch(f.k){
 case'mite':for(const o of[-.4,0,.4])limb(f.x,f.y,f.x-Math.cos(an+o)*r*1.4,f.y-Math.sin(an+o)*r*1.4,f.x-Math.cos(an+o)*r*2.5,f.y-Math.sin(an+o)*r*2.5,2.4,.6,f.c,f.seed+o,a*.6);sp(1,f.x,f.y,r*1.62,r*1.62,0,f.c,a,f.seed,f.flash,1.4,Math.cos(an),Math.sin(an),0);break;
 case'virus':sp(2,f.x,f.y,r*1.75,r*1.75,T*.8+f.seed,f.c,a,f.seed,f.flash,0,9);break;
 case'spit':sp(2,f.x,f.y,r*1.75,r*1.75,-T*.5+f.seed,f.c,a,f.seed,f.flash,0,5,clamp(1-f.cd,0,1));break;
 case'swarm':limb(f.x,f.y,f.x-Math.cos(an)*r*1.6,f.y-Math.sin(an)*r*1.6,f.x-Math.cos(an)*r*3.2,f.y-Math.sin(an)*r*3.2,3,.6,f.c,f.seed*5,a*.8);sp(9,f.x,f.y,r*1.9,r*1.25,an,f.c,a,f.seed,f.flash,1.5,0,.7);break;
 case'dart':{const q=f.wind>0?Math.atan2(ly,lx):an;if(f.wind>0)ray(f.x,f.y,q,250,16*(1-f.wind)+5,RED,.55);for(const o of[-.25,.25])limb(f.x-Math.cos(q)*r*1.3,f.y-Math.sin(q)*r*1.3,f.x-Math.cos(q+o)*r*2.2,f.y-Math.sin(q+o)*r*2.2,f.x-Math.cos(q+o)*r*3.4,f.y-Math.sin(q+o)*r*3.4,3.5,.7,f.c,f.seed+o*9,a*.8);sp(9,f.x,f.y,r*2.3,r*1.25,q,f.c,a,f.seed,f.flash,1.85,0,f.wind>0?2:.8);break}
 case'split':case'bud':{const q=f.seed+T*.5,w=f.k==='split'?.42+.08*Math.sin(T*3+f.seed):0;for(const s of w?[-1,1]:[0])sp(1,f.x+Math.cos(q)*r*w*s,f.y+Math.sin(q)*r*w*s,r*(w?1.25:1.62),r*(w?1.25:1.62),0,f.c,a,f.seed+s,f.flash,1.6,lx,ly,0);break}
 case'brute':for(let i=0;i<7;i++){const q=i/7*TAU+Math.sin(T*.6+i)*.3+f.seed;limb(f.x+Math.cos(q)*r*.8,f.y+Math.sin(q)*r*.8,f.x+Math.cos(q+.3)*r*1.4,f.y+Math.sin(q+.3)*r*1.4,f.x+Math.cos(q+.1)*r*1.85,f.y+Math.sin(q+.1)*r*1.85,6,1.4,f.c,i+f.seed,a)}sp(1,f.x,f.y,r*1.62,r*1.62,0,f.c,a,f.seed,f.flash,1.3,lx,ly,0);sp(18,f.x+lx*r*.3,f.y+ly*r*.3,r*.52,r*.52,f.seed,f.c,a,0,f.flash,.4+.4*Math.sin(T*4+f.seed),9);break;
 case'bomb':{const k=f.fuse>0?1+.5*(1-f.fuse/.75)+.08*Math.sin(T*50):1+.06*Math.sin(T*5+f.seed);sp(2,f.x,f.y,r*1.7*k,r*1.7*k,T*.3,f.c,a,f.seed,Math.max(f.flash,f.fuse>0?.5+.5*Math.sin(T*40):0),0,14,1);if(f.fuse>0)sp(4,f.x,f.y,120,120,0,RED,.8,0,0,.03,.8);break}
 case'spark':sp(11,f.x,f.y,r*2.3,r*2.3,0,f.c,a,f.seed%1,f.flash,f.chg>0?1:0);if(f.chg>0){const q=(150+f.st*22)*1.16;sp(4,f.x,f.y,q,q,0,RED,.8,0,0,.025,.6*(1-f.chg/.85))}break;
 case'shield':sp(4,f.x,f.y,180,180,0,f.c,.32*a,0,0,.02,.35);sp(10,f.x,f.y,r*1.75,r*1.75,T*.3+f.seed,f.c,a,f.seed,f.flash);break;
 case'eye':{const c=clamp(1-(f.cd-2.4)/1.2,0,1);const aim=f.cd>2.4;for(let i=0;i<5;i++){const q=i/5*TAU+f.seed+Math.sin(T+i)*.2;limb(f.x+Math.cos(q)*r*.7,f.y+Math.sin(q)*r*.7,f.x+Math.cos(q+.3)*r*1.5,f.y+Math.sin(q+.3)*r*1.5,f.x+Math.cos(q)*r*2.1,f.y+Math.sin(q)*r*2.1,4,1,f.c,i+f.seed,a*.8)}sp(12,f.x,f.y,r*1.6,r*1.6,0,f.c,a,f.seed%1,f.flash,aim?.9:0,lx,ly);break}
 case'boss':drawBoss(f,r,a,lx,ly)}
 if(f.max>30&&f.hp<f.max&&!big(f)){const w=r*.9;sp(3,f.x,f.y+r*1.45,w*f.hp/f.max,5,0,f.c,.8,0,0,.1)}};
const drawBoss=(f,r,a,lx,ly)=>{const w=f.wind>0?1.2:0;if(w)ray(f.x,f.y,Math.atan2(ly,lx),540,36*(1-f.wind)+8,RED,.6);
 if(S.L===0){sp(0,f.x,f.y,r*3.6,r*3.6,0,f.c,.35+w*.5);for(let i=0;i<13;i++){const q=i/13*TAU+T*.12,k=1+.12*Math.sin(T*2+i);limb(f.x+Math.cos(q)*r*.85,f.y+Math.sin(q)*r*.85,f.x+Math.cos(q+.35)*r*1.45,f.y+Math.sin(q+.35)*r*1.45,f.x+Math.cos(q+.05)*r*1.9*k,f.y+Math.sin(q+.05)*r*1.9*k,13,2.5,f.c,i,a)}
  sp(2,f.x,f.y,r*1.7,r*1.7,T*.15,f.c,a*.9,1,f.flash*.12,0,18);sp(1,f.x,f.y,r*1.5,r*1.5,0,f.c,a,f.seed,f.flash*.1+w*.12,1.5,0,0,1);sp(18,f.x+lx*r*.16,f.y+ly*r*.16,r*.68,r*.68,T*.3,f.c,a,0,f.flash*.12,clamp(.35+.35*Math.sin(T*2.6)+w,0,1),13)}
 else if(S.L===1){for(let i=f.segs.length;i--;){const s=f.segs[i];if(s.dead)continue;shadow(s.x,s.y,s.r,.5);const q=Math.atan2(s.dy||0,s.dx||1);for(const o of[1.9,-1.9]){const wv=Math.sin(T*6-i*.7)*.35;limb(s.x+Math.cos(q+o)*s.r*.7,s.y+Math.sin(q+o)*s.r*.7,s.x+Math.cos(q+o+wv)*s.r*1.3,s.y+Math.sin(q+o+wv)*s.r*1.3,s.x+Math.cos(q+o+wv)*s.r*1.75,s.y+Math.sin(q+o+wv)*s.r*1.75,5,1,PINK,i,a*.9)}sp(19,s.x,s.y,s.r*1.2,s.r*1.2,q,i%3?f.c:[.95,.3,.55],a,i*.13,s.flash*.12);sp(6,s.x,s.y,s.r*.8,s.r*.8,0,[1,.35,.6],.7)}
  const q=f.h;sp(0,f.x,f.y,r*3.4,r*3.4,0,f.c,f.rush>0?.9:.35);for(const o of[-.7,-.35,.35,.7])limb(f.x+Math.cos(q+o)*r*.8,f.y+Math.sin(q+o)*r*.8,f.x+Math.cos(q+o*1.3)*r*1.5,f.y+Math.sin(q+o*1.3)*r*1.5,f.x+Math.cos(q+o)*r*2.1,f.y+Math.sin(q+o)*r*2.1,8,1.5,PINK,o*9,a);sp(19,f.x,f.y,r*1.3,r*1.3,q,f.c,a,.5,f.flash*.12);sp(18,f.x+Math.cos(q)*r*.35,f.y+Math.sin(q)*r*.35,r*.78,r*.78,q,f.c,a,0,f.flash*.12,f.rush>0?1:.4+.3*Math.sin(T*5),11);for(const o of[-1.15,1.15])sp(12,f.x+Math.cos(q+o)*r*.8,f.y+Math.sin(q+o)*r*.8,r*.34,r*.34,0,[1,.85,.3],a,f.seed%1,0,0,lx,ly)}
 else if(S.L===2){sp(0,f.x,f.y,r*3.8,r*3.8,0,f.c,.35);for(let i=0;i<11;i++){const q=i/11*TAU-T*.1,k=1+.15*Math.sin(T*1.5+i*2);limb(f.x+Math.cos(q)*r*.8,f.y+Math.sin(q)*r*.8,f.x+Math.cos(q-.4)*r*1.5,f.y+Math.sin(q-.4)*r*1.5,f.x+Math.cos(q)*r*2.1*k,f.y+Math.sin(q)*r*2.1*k,9,1.6,[.55,.35,1],i,a,CYAN);sp(0,f.x+Math.cos(q)*r*2.1*k,f.y+Math.sin(q)*r*2.1*k,20,20,0,CYAN,.8)}sp(15,f.x,f.y,r*1.35,r*1.35,Math.sin(T*.4)*.12,f.c,a,.3,f.flash*.12);const c=S.sweeps.length?1:0;sp(12,f.x+lx*r*.1,f.y+ly*r*.1,r*.72,r*.72,0,[.35,.85,1],a,.4,f.flash*.12,c,lx,ly)}
 else{const c=[[.55,.5,.62],[.75,.3,1],[1,.16,.12]][f.ph];sp(0,f.x,f.y,r*4,r*4,0,c,.4);const n=8+f.ph*3;for(let i=0;i<n;i++){const q=i/n*TAU+Math.sin(T*.5)*.25,k=1+.18*Math.sin(T*2.2+i*1.7),e=r*2.6*k;limb(f.x+Math.cos(q)*r*.85,f.y+Math.sin(q)*r*.85,f.x+Math.cos(q+.45)*r*1.7,f.y+Math.sin(q+.45)*r*1.7,f.x+Math.cos(q+.1)*e,f.y+Math.sin(q+.1)*e,r*.15,3,[.16,.13,.2],i,a,c);sp(6,f.x+Math.cos(q+.1)*e,f.y+Math.sin(q+.1)*e,15,15,0,c,a)}
  if(f.ph>0)for(let i=0;i<16;i++){const q=i/16*TAU-T*.4;sp(8,f.x+Math.cos(q)*r*1.2,f.y+Math.sin(q)*r*1.2,r*.45,7,q,c,.9)}sp(14,f.x,f.y,r*2.3,r*2.3,0,c,.75*a,f.seed%1);sp(1,f.x,f.y,r*1.5,r*1.5,0,c.map(v=>v*.55),a,f.seed,f.flash*.12,1.4+f.ph,lx,ly,0);eyes(f,r*.8,lx,ly,c);if(f.ph===2)sp(18,f.x-lx*r*.05,f.y-ly*r*.05,r*.36,r*.36,T,c,a,0,0,.8,9)}};

const drawPlayer=(p)=>{const hunger=clamp(1-p.food/40,0,1),hot=S.rageT>0?Math.min(1,S.rageT):0,pc=MINT.map((v,i)=>lerp(lerp(v,[.75,.55,.5][i],hunger*.7),[1,.62,.12][i],hot)),r=p.r,l=rk;
 shadow(p.x,p.y,r*1.05,.5);if(hot){sp(0,p.x,p.y,r*5,r*5,0,GOLD,.6*hot);for(let i=0;i<12;i++){const a=i/12*TAU+T*2;sp(8,p.x+Math.cos(a)*r*1.35,p.y+Math.sin(a)*r*1.35,r*.7,7,a,GOLD,.8*hot)}}
 const m=Math.hypot(p.vx,p.vy),an=m>5?Math.atan2(p.vy,p.vx):-Math.PI/2;for(const o of l('speed')?[-.3,.3,0]:[0])limb(p.x-Math.cos(an)*r*.8,p.y-Math.sin(an)*r*.8,p.x-Math.cos(an+o)*r*1.6,p.y-Math.sin(an+o)*r*1.6,p.x-Math.cos(an+o)*r*2.6,p.y-Math.sin(an+o)*r*2.6,4.5,1,pc,o*5,.9);
 const rr=reachOf();for(const a of S.arms){limb(a.bx||p.x,a.by||p.y,p.x+Math.cos(a.an||0)*rr*.75,p.y+Math.sin(a.an||0)*rr*.75,a.x,a.y,r*.17+2,2.6,pc,a.ph);sp(6,a.x,a.y,13,13,0,a.tgt&&a.tgt.max?RED:GOLD,1)}
 if(l('skin'))for(let i=0;i<l('skin');i++)sp(4,p.x,p.y,r*(1.3+i*.13),r*(1.3+i*.13),0,[1,.5,.5],.5,0,0,.035,0);
 if(l('spikes'))for(let i=0,n=8+l('spikes')*4;i<n;i++){const a=i/n*TAU+T*.2;sp(8,p.x+Math.cos(a)*r*1.12,p.y+Math.sin(a)*r*1.12,r*.42,4.5,a,[.8,1,.4],.9)}
 const q=r*1.62*p.sq;sp(0,p.x,p.y,r*3.4,r*3.4,0,pc,.22);sp(1,p.x,p.y,q,r*1.62*(2-p.sq),0,pc,1,p.seed,p.flash*.3,1+hunger,p.lx,p.ly,1);
 /* weapons grow on the body */
 if(l('laser')){const a=Math.atan2(p.ly,p.lx),k=Math.max(0,1-(S.cd.laser??1)/.6);for(let i=0;i<Math.min(3,l('laser'));i++){const o=a+(i-(Math.min(3,l('laser'))-1)/2)*.8;sp(12,p.x+Math.cos(o)*r*.72,p.y+Math.sin(o)*r*.72,r*.3,r*.3,0,[.2,.6,1],1,.2,0,k*.6,p.lx,p.ly)}}
 if(l('volt')){const n=l('volt')+1;for(let i=0;i<n;i++){const a=i/n*TAU-T*.5;sp(11,p.x+Math.cos(a)*r*.95,p.y+Math.sin(a)*r*.95,r*.42,r*.42,0,YEL,.95,i*.21)}}
 if(l('seek'))for(let i=0;i<4;i++){const a=i/4*TAU+.8+Math.sin(T*.7)*.1;sp(9,p.x+Math.cos(a)*r*.9,p.y+Math.sin(a)*r*.9,r*.34,r*.18,a,ORNG,1,i*.2,0,1.8,0,1)}
 if(l('hole'))sp(14,p.x,p.y,r*.62,r*.62,0,VIO,.95,.3);if(l('pulse')){const k=(T*.6)%1;sp(4,p.x,p.y,r*(.6+k*.9),r*(.6+k*.9),0,WAVE,.6*(1-k),0,0,.06,0)}
 for(const b of bladePos()){sp(0,b.x,b.y,30,30,0,[.6,.8,1],.35);sp(16,b.x,b.y,19,19,b.a+T*9,[.75,.88,1],1)}
 for(const k of S.kids){shadow(k.x,k.y,11,.4);sp(1,k.x,k.y,18,18,0,[1,.5,.75],1,k.seed,0,1.6,0,0,0)}};

const draw=()=>{nS=0;const p=S.p,vw=W/zoom,vh=Hh/zoom,cx=cam.x,cy=cam.y,Q=TIERS[tier],up=S.mode!=='over'&&S.mode!=='dead';
 scenery(cx,cy,vw,vh);
 const vis=o=>Math.abs(o.x-cx)<vw/2+(o.r||20)*3&&Math.abs(o.y-cy)<vh/2+(o.r||20)*3;
 for(const w of S.wells){const k=Math.min(1,w.l*2,(w.m-w.l)*2);sp(14,w.x,w.y,w.r*k,w.r*k,0,[1,.45,.12],.95,.7)}
 for(const h of S.holes){const k=Math.min(1,(h.m-h.l)*5,h.l*6);sp(14,h.x,h.y,h.r*k,h.r*k,0,VIO,1,.2)}
 for(const z of S.zones)if(z.l>0){const k=1-z.l/z.m;sp(4,z.x,z.y,z.r*1.16,z.r*1.16,0,RED,.95,0,0,.03,.35);sp(4,z.x,z.y,z.r*1.16*k,z.r*1.16*k,0,RED,.7,0,0,.03,.9)}
 for(const b of S.lines){if(!b.fired){const k=1-b.l/b.m;ray(b.x,b.y,b.a,b.len,b.w*(.35+k*.75),RED,.25+k*.45)}else if(b.all){for(let i=0;i<2;i++)crackle(b,{x:b.x+Math.cos(b.a)*b.len,y:b.y+Math.sin(b.a)*b.len},[.55,.85,1],b.l/b.m*1.3,30)}else{ray(b.x,b.y,b.a,b.len,b.w*3*b.l/b.m,RED,1.4)}}
 for(const s of S.sweeps)for(let i=0;i<s.n;i++){const a=s.a+i/s.n*TAU;if(s.tele>0)ray(s.f.x,s.f.y,a,900,7,RED,.5);else{const k=Math.min(1,s.l*3);ray(s.f.x,s.f.y,a,900,s.w*2.3*k,s.f.c,1.25,i*.3);sp(0,s.f.x+Math.cos(a)*s.f.r,s.f.y+Math.sin(a)*s.f.r,70,70,0,s.f.c,1.2)}}
 for(const f of S.foods)if(vis(f)){const a=Math.min(1,f.age*2.5),s=f.r*2.5*(1+.1*Math.sin(T*4+f.seed));sp(6,f.x,f.y,s,s,0,f.c,a)}
 for(const f of S.foes)if(f.k!=='seg'&&(f.k==='boss'||vis(f)))drawFoe(f,p);
 if(up)drawPlayer(p);
 for(const o of S.orbs){sp(8,o.x,o.y,11+Math.hypot(o.vx,o.vy)*.02,5,Math.atan2(o.vy,o.vx),VIO,1);sp(0,o.x,o.y,15,15,0,VIO,.8)}
 for(const d of S.darts)sp(8,d.x,d.y,20,5,Math.atan2(d.vy,d.vx),d.c,1);
 for(const d of S.miss){const a=Math.atan2(d.vy,d.vx);sp(9,d.x,d.y,14,7.5,a,ORNG,1,0,0,1.8,0,1);sp(0,d.x-Math.cos(a)*12,d.y-Math.sin(a)*12,20,20,0,ORNG,.9)}
 for(const s of S.shots){sp(8,s.x-s.vx*.06,s.y-s.vy*.06,24,s.r,Math.atan2(s.vy,s.vx),RED,.7);sp(6,s.x,s.y,s.r*2.5,s.r*2.5,0,s.c,1);sp(0,s.x,s.y,s.r,s.r,0,[1,1,1],.9)}
 for(const b of S.beams){const bx=b.pierce?b.x2||b.x:b.x,by=b.pierce?b.y2||b.y:b.y,dx=bx-p.x,dy=by-p.y,D=Math.hypot(dx,dy)||1,k=Math.sin(Math.PI*clamp(b.l/b.m,0,1)**.7),ox=p.x+dx/D*p.r*.6,oy=p.y+dy/D*p.r*.6,l=Math.max(1,D-p.r*.6);sp(3,ox+dx/D*l/2,oy+dy/D*l/2,l/2+4,b.w*2.6*k+1,Math.atan2(dy,dx),BEAM,1.3*k,b.seed,0,l/260);sp(0,b.x,b.y,62*k,62*k,0,BEAM,1.6);sp(0,b.x,b.y,24*k,24*k,0,[1,1,1],1.6);sp(0,ox,oy,38*k,38*k,0,BEAM,1.4)}
 for(const b of S.bolts){const al=b.l/.24;for(let i=1;i<b.pts.length;i++){const c=b.pts[i];crackle(i===1&&!b.own?p:b.pts[i-1],c,b.c||YEL,al);sp(0,c.x,c.y,46,46,0,b.c||YEL,al*1.3)}}
 for(const q of parts){const k=q.l/q.m,v=Math.hypot(q.vx,q.vy);if(tier)sp(8,q.x,q.y,q.s*.6+v*.045,q.s*.55*Math.min(1,k*2),v>4?Math.atan2(q.vy,q.vx):0,q.c,Math.min(1,k*1.5));else sp(0,q.x,q.y,q.s,q.s,0,q.c,k*1.4)}
 for(const r of S.rings){const k=1-r.l/r.m,s=r.r*(1-(1-k)**3);sp(4,r.x,r.y,s,s,0,r.c,(1-k)*1.1,0,0,r.w*(1.2-k*.6),r.fill*.4)}
 if(!tier){/* cheap glow in place of bloom */const n=nS;for(let i=0;i<n&&nS<MAXS-1;i++){const o=i*16,t=F[o+5];if(t===1||t===2)sp(0,F[o],F[o+1],F[o+2]*1.35,F[o+3]*1.35,0,[F[o+8],F[o+9],F[o+10]],.3*F[o+11])}}
 /* passes */
 const bossOn=S.boss&&!S.boss.dead,want=L().th;th.forEach((c,i)=>c.forEach((v,j)=>c[j]=lerp(v,want[i][j]*(bossOn?[1,.75,1.5][i]:1),S.snap?1:.02)));S.snap=0;
 const sx=calm?0:rnd(-shake,shake),sy=calm?0:rnd(-shake,shake),tt=T%1000;
 into(scene);gl.disable(gl.BLEND);const bg=bgProg(S.L);let u=bg.u;gl.useProgram(bg.p);tex(u.N,noise,0);gl.uniform2f(u.view,vw,vh);gl.uniform2f(u.cam,cx,cy);gl.uniform2f(u.flow,S.fo.x,S.fo.y);gl.uniform1f(u.T,tt);gl.uniform1f(u.Q,tier);gl.uniform1f(u.beat,calm?0:S.beat);gl.uniform3fv(u.c1,th[0]);gl.uniform3fv(u.c2,th[1]);gl.uniform3fv(u.c3,th[2]);quad();
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);u=pr.sp.u;gl.useProgram(pr.sp.p);tex(u.N,noise,0);gl.uniform2f(u.view,vw,vh);gl.uniform2f(u.cam,cx+sx,cy+sy);gl.uniform1f(u.T,tt);gl.uniform1f(u.Q,tier);
 gl.bindVertexArray(vs);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,F,0,nS*16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,nS);gl.disable(gl.BLEND);
 if(Q.bloom){u=pr.dn.u;gl.useProgram(pr.dn.p);let s=scene;chain.forEach((c,i)=>{into(c);tex(u.S,s,0);gl.uniform2f(u.px,1/s.w,1/s.h);gl.uniform1f(u.first,i?0:1);quad();s=c});
  u=pr.up.u;gl.useProgram(pr.up.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=chain.length-1;i>0;i--){into(chain[i-1]);tex(u.S,chain[i],0);gl.uniform2f(u.px,.5/chain[i].w,.5/chain[i].h);quad()}gl.disable(gl.BLEND)}
 into(null);u=pr.fin.u;gl.useProgram(pr.fin.p);tex(u.S,scene,0);tex(u.B,chain[0],1);gl.uniform1f(u.bl,Q.bloom?.62:0);gl.uniform1f(u.T,tt%10);gl.uniform1f(u.hit,calm?0:hit);gl.uniform1f(u.Q,tier);gl.uniform1f(u.fade,clamp(fade,0,1));const h=live()?clamp(1-p.food/30,0,1)*(.6+.4*Math.sin(T*5)):0,g=S.rageT>0?.3:0;gl.uniform3f(u.edge,hit*.75+h*.42+g,h*.22+g*.6,h*.02);quad()};

'use strict';
/* WebGL 2 renderer, shaders and generated sound. Tiers change looks only, never rules. */
const TIERS=[{n:'واطي',res:.45,parts:150,bloom:0,stars:14,seg:8},{n:'متوسط',res:.7,parts:500,bloom:3,stars:34,seg:13},{n:'عالي',res:1,parts:1600,bloom:5,stars:80,seg:20}];
let tier=2,auto=true;
if(SAVE.gfx!==null){tier=SAVE.gfx;auto=false}
const cv=$('c'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});

const V=`#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`,H=`#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;`;
const NOISE=H+`
float h(vec2 p,float s){p=fract(p*vec2(.1031,.1130)+s*.137);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*17.);}
float n(vec2 p,float w,float s){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
return mix(mix(h(mod(i,w),s),h(mod(i+vec2(1,0),w),s),f.x),mix(h(mod(i+vec2(0,1),w),s),h(mod(i+1.,w),s),f.x),f.y);}
float fb(vec2 p,float w,float s,float r){float a=.5,t=0.;for(int i=0;i<7;i++){float k=n(p*w,w,s+float(i));t+=a*mix(k,1.-abs(2.*k-1.),r);a*=.5;w*=2.;}return t;}
void main(){o=vec4(fb(v,4.,1.,0.),fb(v,3.,9.,1.),fb(v,5.,21.,0.),fb(v,12.,33.,1.));}`;

/* one background per level, same uniforms */
const BGH=H+`
uniform sampler2D N;uniform vec2 view,cam,flow;uniform float T,Q,beat;uniform vec3 c1,c2,c3;
float g(float x,float w){x/=w;return exp(-x*x);}`;
const BGS=[
/* 0 swamp: nebula water, caustics, light shafts */`
void main(){vec2 w=(v-.5)*view;vec4 a=texture(N,(w+cam*.22)/1500.);float m=a.r,f=a.g,red=a.b;
if(Q>.5){vec4 b=texture(N,(w+cam*.4)/980.+(a.rb-.5)*.4+T*.0035);m=mix(m,b.r,.45);red=mix(red,b.b,.5);f=mix(f,b.g,.5);
if(Q>1.5){vec4 c=texture(N,(w+cam*.12)/2300.+(b.bg-.5)*.3-T*.0025);m=mix(m,c.r,.4);f=max(f,c.g*.98);red+=(c.a-.5)*.3;}}
vec3 col=c1*(.35+m*.9);col+=c2*pow(smoothstep(.38,.78,m),1.6)*.75;col+=c3*pow(smoothstep(.46,.8,red),1.5)*.6;
col+=(c2*.7+c3*.3)*pow(smoothstep(.5,.92,f),4.)*.8;col*=.8+.75*smoothstep(.2,.7,m);
vec2 p=(w+cam*.55)/620.;float k=texture(N,p+vec2(T*.006,T*.004)).g*texture(N,p*1.3-vec2(T*.005,-T*.003)).g;col+=c2*pow(k*1.55,5.)*.9;
float s=texture(N,vec2((w.x+w.y*.4+cam.x*.1)/1700.,T*.004)).r;col+=(c2+vec3(.05,.1,.08))*smoothstep(.48,.78,s)*.5*v.y;o=vec4(col,1);}`,
/* 1 blood: long streaks that ride the current, heartbeat glow */`
void main(){vec2 w=(v-.5)*view;vec2 p=w+cam*.35-flow*.6;float an=T*.05;vec2 d=vec2(cos(an),sin(an));vec2 q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x)));
vec4 a=texture(N,(w+cam*.18-flow*.3)/1600.);vec4 b=texture(N,vec2(q.x/2600.,q.y/520.)+(a.rb-.5)*.12);
float m=mix(a.r,b.r,.6);vec3 col=c1*(.5+m*1.1);col+=c2*pow(smoothstep(.36,.8,m),1.5)*(.75+.7*beat);
col+=c3*pow(smoothstep(.5,.95,b.g),3.)*(.35+.6*beat);
if(Q>.5){vec4 c=texture(N,vec2(q.x/1300.+T*.01,q.y/210.)+(b.bg-.5)*.1);col+=c3*pow(smoothstep(.55,.95,c.a),3.)*.35;col*=.7+.6*smoothstep(.25,.7,c.r);}
float ve=texture(N,(w+cam*.1)/2400.).g;col*=1.-.55*smoothstep(.62,.9,ve);o=vec4(col,1);}`,
/* 2 nerves: glowing threads with signals running through them */`
float web(vec2 p,out float s){vec4 a=texture(N,p*.5);vec4 b=texture(N,p+(a.rb-.5)*.35);s=a.b*9.+b.b*5.;return b.r-.5;}
void main(){vec2 w=(v-.5)*view;vec4 a=texture(N,(w+cam*.15)/1700.+T*.001);vec3 col=c1*(.5+a.r*1.2)+c2*pow(smoothstep(.42,.82,a.b),2.)*.5;float s;
float r=web((w+cam*.25)/1500.,s);float l=g(r,.011);col+=c2*l*.9+c2*g(r,.05)*.35;
col+=c3*l*pow(.5+.5*sin(s*2.2-T*1.7),14.)*1.8;
if(Q>.5){float s2;float r2=web((w+cam*.5)/1050.+.37,s2);float l2=g(r2,.008);col+=mix(c2,c3,.4)*l2*.6;col+=(c3+.25)*l2*pow(.5+.5*sin(s2*2.6-T*2.4),18.)*2.4;}
o=vec4(col*(1.+beat*.8),1);}`,
/* 3 abyss: cracked black plates over embers */`
vec2 hh(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float vor(vec2 x){vec2 n=floor(x),f=x-n;float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 r=g+hh(n+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){vec2 w=(v-.5)*view;vec4 a=texture(N,(w+cam*.3)/1300.);vec2 p=(w+cam*.42)/310.+(a.rb-.5)*1.6;float c=vor(p);
float hot=smoothstep(.45,.75,texture(N,(w+cam*.42)/2100.+T*.002).r);float fl=.6+.4*sin(T*.9+a.b*14.);
vec3 col=c1*(.5+a.a*1.3)*(.5+smoothstep(0.,.5,c));col+=c2*g(c,.05)*(.25+1.7*hot)*fl;col+=c3*g(c,.016)*hot*1.5*fl;col+=c2*g(c,.3)*hot*.22;
if(Q>.5){float c4=vor((w+cam*.2)/760.+7.);col+=c2*g(c4,.02)*.14;col+=vec3(.07,.05,.14)*smoothstep(.5,.8,a.b);}
o=vec4(col,1);}`].map(s=>BGH+s);

const SV=`#version 300 es
precision highp float;layout(location=0)in vec2 a;layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;layout(location=3)in vec4 i2;layout(location=4)in vec4 i3;
uniform vec2 cam,view;out vec2 q;flat out vec4 A,C,P;
void main(){q=a;A=i1;C=i2;P=i3;float c=cos(i1.x),s=sin(i1.x);vec2 p=a*i0.zw;p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+i0.xy-cam;gl_Position=vec4(p/view*2.,0,1);}`;
const SF=`#version 300 es
precision highp float;precision highp int;in vec2 q;flat in vec4 A,C,P;out vec4 o;uniform sampler2D N;uniform float T,Q;
float g(float x,float w){x/=w;return exp(-x*x);}
/* bodies are lit as spheres from the top left */
vec3 nrm(vec2 u){float z=sqrt(max(0.,1.-dot(u,u)));float c=cos(A.x),s=sin(A.x);return vec3(u.x*c-u.y*s,u.x*s+u.y*c,z);}
float dif(vec3 n){return max(0.,dot(n,vec3(-.42,.56,.71)));}
float spc(vec3 n,float p){return pow(max(0.,dot(n,normalize(vec3(-.42,.56,1.71)))),p);}
void main(){int ty=int(A.y+.5);float d=length(q),s=A.z;vec3 c=C.rgb;
if(ty==0){float f=max(0.,1.-d);o=vec4(c*C.a*f*f*f,0);return;}
if(ty==17){float f=smoothstep(1.,.25,d);o=vec4(0,0,0,f*C.a);return;}
if(ty==8){float f=max(0.,1.-d);o=vec4((c+f*f*.8)*C.a*f*sqrt(f)*1.6,0);return;}
if(ty==3){float y=abs(q.y),e=smoothstep(1.,.96,abs(q.x));float k=.8+.4*texture(N,vec2(q.x*P.x-T*2.2,s)).r;
o=vec4((vec3(.9)*g(y,.1)+c*g(y,.3)*1.1+c*g(y,.55)*.35*(1.-y))*C.a*e*k,0);return;}
if(ty==4){float f=g(d-.86,P.x)+.35*smoothstep(.2,.86,d)*step(d,.86)*P.y;o=vec4(c*C.a*f*smoothstep(1.,.95,d),0);return;}
if(ty==5){float y=abs(q.y);float al=smoothstep(1.,.8,y);float k=texture(N,vec2(q.x*.05+s,q.y*.1)).a;
vec3 n=nrm(vec2(0,q.y*.98));vec3 l=c*(.1+.55*dif(n)+.35*k*(1.-y)+.8*g(y-.78,.16))+vec3(.6)*spc(n,24.);o=vec4(l*al*C.a,al*.85*C.a);return;}
if(ty==6){float b=smoothstep(.5,.44,d);vec3 n=nrm(q*2.);vec3 l=(c*(.18+.75*dif(n)+.7*g(d-.4,.08))+vec3(1.)*spc(n,30.))*b;
float f=max(0.,1.-d);o=vec4((l+c*f*f*.55)*C.a,b*.6*C.a);return;}
if(ty==9){vec2 p=vec2(q.x*P.x,q.y);float hl=P.x-1.;vec2 dd=p-vec2(clamp(p.x,-hl,hl),0.);float e=length(dd)/.6;float in_=smoothstep(1.,.94,e);vec3 n=nrm(dd/.6);
float k=texture(N,vec2(p.x*.16+s,p.y*.2)).a;vec3 l=c*(.1+.6*dif(n)+.35*k)+vec3(.9)*spc(n,30.)+c*g(e-.95,.07)*1.1;l+=vec3(1.,.8,.5)*g(e,.3)*(.5+.5*sin(p.x*7.+T*5.))*.7+vec3(1.,.3,.2)*P.z*g(p.x-hl,.5)*1.6;
l=mix(l,vec3(1.5),A.w);float f=max(0.,1.-length(dd));o=vec4((l*in_+c*f*f*.5*(1.-in_))*C.a,in_*.92*C.a);return;}
if(ty==11){float an=atan(q.y,q.x);float k=texture(N,vec2(an/3.14159,T*.35+s)).r,k2=texture(N,vec2(an/3.14159+.5,s-T*.5)).b;float e=max(0.,1.-d);
vec3 l=c*g(d-(.12+.75*k),.045)*1.7+(c+.4)*g(d-(.1+.6*k2),.03)*1.3;l*=smoothstep(1.,.7,d);l+=(c+.7)*g(d,.17)*(1.3+P.x*2.)+c*e*e*(.55+P.x);float b=smoothstep(.36,.28,d);l+=c*g(d-.32,.04)*1.5;l=mix(l,vec3(1.5),A.w*b);o=vec4(l*C.a,b*.8*C.a);return;}
if(ty==14){float an=atan(q.y,q.x)/6.28318;float k=texture(N,vec2(an*2.+.35/(d+.15)-T*.35,d*.3-T*.12+s)).r;float b=smoothstep(.36,.31,d);
vec3 l=c*g(d-.37,.05)*2.2+vec3(1.)*g(d-.36,.018)*1.2+c*pow(smoothstep(.3,.75,k),2.)*smoothstep(1.,.34,d)*1.8;l*=1.-b;o=vec4(l*C.a,max(b,.55*smoothstep(1.,.3,d))*C.a);return;}
if(d>1.)discard;
if(ty==16){float a=smoothstep(.96,.9,d)*smoothstep(.72,.78,length(q-vec2(.42,.12)));float n=.5+.5*q.y;vec3 l=mix(c*.35,vec3(1.15),n)*a+c*g(d-.92,.05)*a+c*(1.-d)*.35;o=vec4(l*C.a,a*C.a);return;}
if(ty==13){float k=mix(-.75,1.,smoothstep(.25,.72,d));vec3 n=normalize(vec3(nrm(q).xy*k,.75));float b=smoothstep(1.,.93,d);vec3 l=c*(.14+.75*dif(n)+.2*smoothstep(.55,.8,d))+vec3(.5,.3,.3)*spc(n,18.);o=vec4(l*b*C.a,b*C.a);return;}
float an=atan(q.y,q.x);
if(ty==10){float k=6.28318/6.;float id=floor(.5+an/k);float e=cos(id*k-an)*d/.72;float w=fwidth(d)*2.+.01;float in_=smoothstep(1.,1.-w,e);float fa=id*k;vec3 n=nrm(vec2(cos(fa),sin(fa))*.62);
vec3 l=c*(.12+.65*dif(n));if(e<.5)l=c*(.3+.4*dif(nrm(q)))+vec3(.4)*spc(nrm(q*1.2),12.);l+=c*g(e-.94,.045)*1.4+c*g(e-.5,.03)+c*g(d,.16)*1.8;l+=c*smoothstep(.06,.0,abs(fract(an/k)-.5))*step(.5,e)*.6;
l=mix(l,vec3(1.4),A.w);float f=max(0.,1.-d);o=vec4((l*in_+c*f*.5*(1.-in_))*C.a,in_*.95*C.a);return;}
if(ty==12){float e=d/.66;float in_=smoothstep(1.,.96,e);vec2 u=q/.66,lk=P.yz*.36;vec3 n=nrm(u);float ve=texture(N,u*.3+s).g;float z=length(u-lk);
vec3 l=mix(vec3(.62,.6,.58),c*.7,.35+.5*pow(ve,3.))*(.12+.8*dif(n));float ir=smoothstep(.5,.46,z);float ra=texture(N,vec2(atan(u.y-lk.y,u.x-lk.x)/3.14159*2.,s)).a;
l=mix(l,c*(.25+1.2*ra)*(1.+P.x*2.),ir);l+=c*g(z-.48,.035)*1.3;l=mix(l,vec3(.0),smoothstep(.2,.15,length((u-lk)*vec2(1.9-P.x,.8))));l+=vec3(1.,.2,.15)*P.x*g(z,.18)*2.;
l+=vec3(1.)*spc(n,60.)*1.2;l*=1.-.6*smoothstep(.7,1.,e);l=mix(l,vec3(1.4),A.w);float f=max(0.,1.-d);o=vec4((l*in_+c*f*(.6+P.x)*(1.-in_))*C.a,in_*C.a);return;}
if(ty==15){vec2 u=q/.78;float e=length(u)*(1.+.03*sin(an*9.));float in_=smoothstep(1.,.97,e);float k=texture(N,u*.21+s).r+.12*texture(N,u*.5+s).r;float gy=smoothstep(.0,.75,abs(sin(k*34.)));
vec3 n=nrm(u);n.xy+=(gy-.5)*.5*vec2(-.42,.56);n=normalize(n);vec3 l=c*(.08+.62*dif(n))*(.3+.9*gy)+vec3(.8)*spc(n,22.)*gy*.6;l*=1.-.75*g(u.x+.05*sin(u.y*9.),.05);
l+=vec3(.3,.85,1.)*pow(1.-gy,3.)*pow(.5+.5*sin(k*20.-T*4.),6.)*1.3;l+=c*g(e-.96,.04)*.9;l=mix(l,vec3(1.4),A.w);float f=max(0.,1.-d);o=vec4((l*in_+c*f*1.2*(1.-in_))*C.a,in_*C.a);return;}
if(ty==18){float op=P.x;float tt=abs(fract(an/6.28318*P.y+s)-.5)*2.;float R=.5+.2*op;float r2=R-.3*(1.-op*.45)*(1.-tt);float w=fwidth(d)*1.5+.005;
vec3 n=nrm(q);vec3 l=c*(.12+.6*dif(n))+c*g(d-.9,.06);l=mix(vec3(1.,.93,.78)*(.35+.75*dif(n)),l,smoothstep(R-w,R+w,d));l=mix(l,mix(vec3(.9,.12,.03)*(.15+op),vec3(.02,0,.01),smoothstep(.0,.3,d)),smoothstep(r2+w,r2-w,d));l+=c*g(d-R,.03);
l=mix(l,vec3(1.3),A.w);float b=smoothstep(1.,.96,d);o=vec4(l*b*C.a,b*C.a);return;}
if(ty==19){vec2 u=q/.86;float e=length(u);float in_=smoothstep(1.,.95,e);vec3 n=nrm(u);float bd=.5+.5*sin(u.x*13.+sin(u.y*3.)*1.2);float k=texture(N,u*.3+s).a;vec3 l=c*(.07+.72*dif(n))*(.45+.55*bd)*(.6+.7*k)+vec3(.95)*spc(n,34.)+c*g(e-.95,.06)*.9;
l=mix(l,vec3(1.3),A.w);float f=max(0.,1.-d);o=vec4((l*in_+c*f*(1.-in_))*C.a,in_*C.a);return;}
if(ty==2){float sp=pow(.5+.5*cos(an*P.y),5.);float br=.5+.5*sin(T*3.+s);float R=.4+(.3+.07*br)*sp;float e=d/R,w=fwidth(d)/R*1.5+.02;float in_=smoothstep(1.,1.-w,e);
float k=texture(N,q*.3+s).g;vec3 n=nrm(q/.72);vec3 l=c*(.06+.6*dif(n)*(.6+.5*k)+.3*pow(e,3.)+1.2*pow(k,5.))+c*g(e-.93,.06)*1.1+vec3(.8)*spc(n,26.);
float nu=g(d,.13);l+=(c*1.3+vec3(.5,.35,.2))*nu*(1.+P.z*2.);l+=vec3(1.,.5,.3)*sp*smoothstep(.55,.75,d)*1.3;
l=mix(l,vec3(1.5),A.w);float f=max(0.,1.-d);o=vec4((l*in_+c*f*f*.7*(1.-in_))*C.a,in_*.92*C.a);return;}
float wb=sin(an*3.+T*1.6+s)+.6*sin(an*5.-T*2.1+s*2.)+.35*sin(an*8.+T*2.7+s*3.);
float R=.62*(1.+P.x*.045*wb);float e=d/R,w=fwidth(d)/R*1.5+.01;float in_=smoothstep(1.,1.-w,e);vec2 u=q/R;vec3 n=nrm(u);
float k1=texture(N,q*.28+vec2(s,T*.012)).r,k2=texture(N,q*.45+k1*.25-vec2(T*.015,s)).g;
vec3 l=c*(.05+.36*pow(e,4.)+.5*k1*k1+.65*pow(k2,4.))*(.45+.85*dif(n));
l+=c*g(e-.955,.032)*1.4+vec3(.35)*g(e-.965,.014);l+=c*g(e-.85,.02)*.4;
for(int i=0;i<(Q>.5?6:3);i++){float f=float(i);float aa=f*2.4+s+T*(.12+.05*f)*(mod(f,2.)<1.?1.:-1.);vec2 p=vec2(cos(aa),sin(aa))*(.48+.17*sin(f*3.+s));float z=length(u-p);
vec3 oc=mix(c,vec3(1.,.72,.28)*P.w+c.gbr*(1.-P.w),.6);l+=oc*(g(z,.075)*.8+g(z-.1,.02)*.5);l+=vec3(.5)*g(length(u-p-vec2(-.03,.04)),.03);}
vec2 nc=P.yz*.24;float z=length(u-nc);vec3 nk=mix(c*1.2,vec3(1.,.66,.2),P.w);
l=mix(l,nk*.22,smoothstep(.34,.3,z)*.75);l+=nk*g(z-.3,.03)*1.2;float ray=.6+.4*sin(atan(u.y-nc.y,u.x-nc.x)*14.+s);l+=nk*smoothstep(.3,.12,z)*ray*.7;
l+=(nk+.5)*g(length(u-nc*1.45),.085)*1.5;
l+=vec3(.8,.97,1.)*spc(n,40.)*1.1+vec3(.5,.7,.8)*g(length((u-vec2(-.42,.5))*vec2(1.,1.7)),.16)*.35+c*g(length((u-vec2(.42,-.55))*vec2(1.,1.5)),.2)*.45;
l=mix(l,vec3(1.4),A.w);float f=max(0.,1.-d)/.38;vec3 ha=c*pow(clamp(f,0.,1.),2.4)*.6*(1.-in_);
o=vec4((l*in_+ha)*C.a,in_*.82*C.a);}`;
const DOWN=H+`uniform sampler2D S;uniform vec2 px;uniform float first;void main(){vec3 c=texture(S,v).rgb*4.;c+=texture(S,v+px).rgb+texture(S,v-px).rgb+texture(S,v+vec2(px.x,-px.y)).rgb+texture(S,v+vec2(-px.x,px.y)).rgb;c/=8.;
if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.32,.95,l);}o=vec4(c,1);}`;
const UP=H+`uniform sampler2D S;uniform vec2 px;void main(){vec3 c=vec3(0);c+=texture(S,v+vec2(-2,0)*px).rgb+texture(S,v+vec2(2,0)*px).rgb+texture(S,v+vec2(0,2)*px).rgb+texture(S,v+vec2(0,-2)*px).rgb;
c+=2.*(texture(S,v+px).rgb+texture(S,v-px).rgb+texture(S,v+vec2(px.x,-px.y)).rgb+texture(S,v+vec2(-px.x,px.y)).rgb);o=vec4(c/12.,1);}`;
const FIN=H+`uniform sampler2D S,B;uniform float bl,T,hit,Q,fade;uniform vec3 edge;void main(){vec2 u=v-.5;vec3 c;float r=dot(u,u);
if(Q>1.5){vec2 k=u*(r*.012+hit*.012);c=vec3(texture(S,v+k).r,texture(S,v).g,texture(S,v-k).b);}else c=texture(S,v).rgb;
c+=texture(B,v).rgb*bl;c=1.-exp(-c*1.4);c=max(vec3(0),mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.32));c*=1.-r*.95;c+=edge*smoothstep(.12,.5,r);c*=1.-fade;
c+=(fract(sin(dot(gl_FragCoord.xy+T,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;o=vec4(c,1);}`;

const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
const target=(w,h,rep)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const m=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,m);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,m);
 const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
const MAXS=7000,F=new Float32Array(MAXS*16);let nS=0,pr,vq,vs,ib,noise,scene,chain=[],W=innerWidth||1,Hh=innerHeight||1;
const into=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.f:null);gl.viewport(0,0,t?t.w:cv.width,t?t.h:cv.height)};
const tex=(u,t,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u,n)};
const quad=()=>{gl.bindVertexArray(vq);gl.drawArrays(gl.TRIANGLES,0,3)};
/* backgrounds compile on first use, so the first screen opens fast */
const bgProg=i=>pr.bg[i]||(pr.bg[i]=prog(V,BGS[i]));
const initGL=()=>{pr={noise:prog(V,NOISE),bg:[],sp:prog(SV,SF),dn:prog(V,DOWN),up:prog(V,UP),fin:prog(V,FIN)};
 vq=gl.createVertexArray();gl.bindVertexArray(vq);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 vs=gl.createVertexArray();gl.bindVertexArray(vs);b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,F.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(1+i,1)}
 noise=target(1024,1024,true);into(noise);gl.disable(gl.BLEND);gl.useProgram(pr.noise.p);quad();scene=null;chain=[];resize()};
const resize=()=>{const dpr=Math.min(devicePixelRatio||1,3);let k=dpr*TIERS[tier].res;W=innerWidth||1;Hh=innerHeight||1;k=Math.min(k,2200/Math.max(W,Hh));cv.width=Math.max(1,W*k|0);cv.height=Math.max(1,Hh*k|0);
 for(const t of[scene,...chain])if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f)}
 scene=target(cv.width,cv.height);chain=[];let w=cv.width,h=cv.height;for(let i=0;i<Math.max(1,TIERS[tier].bloom);i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);chain.push(target(w,h))}};
/* one instance = x y halfW halfH | rot type seed flash | r g b a | 4 params */
const sp=(ty,x,y,hw,hh,rot,c,a=1,seed=0,flash=0,p0=0,p1=0,p2=0,p3=0)=>{if(nS>=MAXS)return;const o=nS++*16;F[o]=x;F[o+1]=y;F[o+2]=hw;F[o+3]=hh;F[o+4]=rot;F[o+5]=ty;F[o+6]=seed;F[o+7]=flash;F[o+8]=c[0];F[o+9]=c[1];F[o+10]=c[2];F[o+11]=a;F[o+12]=p0;F[o+13]=p1;F[o+14]=p2;F[o+15]=p3};

/* ---------- sound, all generated ---------- */
let ac,master,drone,mute=SAVE.mute,lastS={},quiet=false;
const audio=()=>{if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=mute?0:.5;const cmp=ac.createDynamicsCompressor();master.connect(cmp).connect(ac.destination);
 drone=ac.createBiquadFilter();drone.type='lowpass';drone.frequency.value=240;const g=ac.createGain();g.gain.value=.08;drone.connect(g).connect(master);drone.osc=[.5,.504,.75].map(m=>{const o=ac.createOscillator();o.type='sawtooth';o.m=m;o.frequency.value=110*m;o.connect(drone);o.start();return o});
 const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.07;lg.gain.value=120;l.connect(lg).connect(drone.frequency);l.start()}catch{ac=null}};
const note=(t,f0,f1,d,v,type)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d)};
const gate=(k,gap)=>{if(!ac||mute||quiet)return 0;const t=ac.currentTime;if(t-(lastS[k]||0)<gap)return 0;return lastS[k]=t||1e-6};
const tone=(k,f0,f1,d,v,type='sine',gap=.04)=>{const t=gate(k,gap);if(t)note(t,f0,f1,d,v,type)};
let nb;const hiss=(k,fr,d,v,gap=.05)=>{const t=gate('h'+k,gap);if(!t)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;f.type='bandpass';f.frequency.setValueAtTime(fr,t);f.frequency.exponentialRampToValueAtTime(fr*.25,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f).connect(g).connect(master);s.start(t);s.stop(t+d)};
/* step music: every level has its own scale and speed, and the boss adds drums */
let mT=0,mI=0,mL=-1;
const music=(L,heat)=>{if(!ac||mute||document.hidden)return;const l=LEVELS[L],now=ac.currentTime;if(mL!==L){mL=L;for(const o of drone.osc)o.frequency.setTargetAtTime(l.root*o.m,now,.6)}
 if(mT<now)mT=now+.05;while(mT<now+.12){const i=mI++,s=60/(l.bpm*(heat>2?1.18:1))/4,bar=i>>4,P=[0,2,1,4,3,2,5,1],f=x=>l.root*2**(x/12);
  if(i%8===0)note(mT,f(l.scale[bar%4===3?1:0])*.5,f(0)*.5,s*7,.2,'triangle');
  if(heat>0&&i%2===0&&(i*7+bar*3)%5<2+heat)note(mT,f(l.scale[P[(i/2+bar)%8]]+12),f(l.scale[P[(i/2+bar)%8]]+12),.28,.045,'triangle');
  if(heat>1&&i%8===4)note(mT,f(l.scale[(bar*2)%6]+24),f(l.scale[(bar*2)%6]+24)*.99,.6,.03,'sine');
  if(heat>2){if(i%4===0)note(mT,130,38,.18,.42,'sine');if(i%16===14)note(mT,130,38,.18,.3,'sine');if(i%4===2)note(mT,f(l.scale[1]),f(0),.12,.07,'sawtooth')}
  mT+=s}};

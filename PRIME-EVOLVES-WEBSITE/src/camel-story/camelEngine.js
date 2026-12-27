// PRIME EVOLVES – camel story renderer.
// Draws one exact picture for one story time `t`, so scrolling up is a perfect reverse.
// Units: the scene is always 1080 units high; its width follows the screen.
/* eslint-disable */
import {createFigures,loadImage,mk,tex,cl,lerp,ss,sss,D} from './camelFigures';
export const T_START=1.55,T_END=23.4;

export async function createCamelEngine({base,maxDpr=2}){
const [figs3,earthImg,cloudImg]=await Promise.all([createFigures({base}),loadImage(base+'earth.webp'),loadImage(base+'clouds.webp')]);
const {G,uu,camel,rider,TR,ap,mul,ST,DUTY,setSweep}=figs3;
let W=1920,H=1080,hero={x:960,y:236,s:.5,travel:1020};
const kf=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0])return lerp(k[i-1][1],k[i][1],sss(k[i-1][0],k[i][0],t));return k[k.length-1][1]};
/* ---------- GL ---------- */
const E=mk(`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`,`#version 300 es
precision highp float;out vec4 o;uniform sampler2D E,C;uniform vec2 ctr;uniform float R,roll,dark,px,vh;uniform vec3 hot;
const float d=1.55;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=(vec2(gl_FragCoord.x*px,vh-gl_FragCoord.y*px)-ctr)/R;float r=length(p);if(r>1.003){o=vec4(0);return;}
 float cov=clamp((1.-r)*R/px+.5,0.,1.);r=min(r,.99999);
 float tm=sqrt(1./(d*d-1.));float al=atan(r*tm);float th=asin(min(d*sin(al),1.))-al;
 vec2 q=normalize(p);vec3 N=vec3(q.x*sin(th),-q.y*sin(th),cos(th));
 float cr=cos(roll),sr=sin(roll);vec3 M=vec3(cr*N.x-sr*N.y,sr*N.x+cr*N.y,N.z);
 float la0=-.50;vec3 V=vec3(M.x,cos(la0)*M.y+sin(la0)*M.z,-sin(la0)*M.y+cos(la0)*M.z);
 float lat=asin(clamp(V.y,-1.,1.)),lon=atan(V.x,V.z)+.40;vec2 uv=vec2(lon/6.2831853+.5,.5-lat/3.14159265);
 vec3 t=texture(E,uv).rgb;t=pow(t,vec3(1.08))*.98;float g=n(uv*2600.)*.5+n(uv*6100.)*.3+n(uv*900.)*.4;
 float land=smoothstep(.02,.12,t.r-t.b*.55);t*=mix(1.,.72+.46*g,land);
 float cd=texture(C,uv+vec2(.013,0)).a;t=mix(t,vec3(.72,.73,.82),cd*.45);
 vec3 L=normalize(vec3(-.25,.75,.62));float df=clamp(dot(N,L)*1.15+.08,0.,1.);
 vec3 col=t*(df*.92+.04);
 float e=(1.-r)*R;float rim=exp(-e/9.)*.55+exp(-e/70.)*.20;col+=vec3(.42,.30,.98)*rim;
 float hx=(gl_FragCoord.x*px-hot.x);col+=vec3(1.,.62,.22)*hot.z*exp(-hx*hx/(hot.y*hot.y))*(exp(-e/16.)*.55+exp(-e/90.)*.22);
 col=mix(col,vec3(.022,.010,.055),dark*smoothstep(10.,260.,e));
 col=mix(col,vec3(.03,.015,.07),.45*smoothstep(150.,520.,e)*(1.-dark));
 o=vec4(col*cov,cov);}`);
E.bindBuffer(E.ARRAY_BUFFER,E.createBuffer());E.bufferData(E.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),E.STATIC_DRAW);{const l=E.getAttribLocation(E.p,'a');E.enableVertexAttribArray(l);E.vertexAttribPointer(l,2,E.FLOAT,false,0,0)}
const ue={};for(const n of['E','C','ctr','R','roll','dark','hot','px','vh'])ue[n]=E.u(n);
/* ---------- choreography ---------- */
// travelled angle of the camel: cruise then ease to a stop
const cruise=(t,a,b,ta,tb,din,dout)=>{const T=tb-ta,v=(b-a)/(T-din/2-dout/2);let u=cl(t-ta,0,T);let s=0;s+=u<din?v*u*u/(2*din):v*din/2+v*(u-din);const x=u-(T-dout);if(x>0)s-=v*x*x/(2*dout);return a+s};
const PG=t=>hero.travel*sss(1.55,4.7,t),AR=14*1.0/1500/D;
const reach=()=>Math.asin(Math.min(.965,(W/2+205)/1500))/D,angIn=()=>Math.min(27,reach()),angOut=reach;
const cIn=t=>cruise(t,-angIn(),AR,6.6,12.1,.01,1.2),cOut=t=>cruise(t,0,angOut(),15.1,23.4,1.1,.01);
const sink2=a=>a<-17?-440*Math.pow((-17-a)/9,2):0;
function state(t){const S={cx:W/2,z:1,sc:1};S.ay=kf(t,[[1.6,800],[3.9,768],[4.0,768],[6.2,478]]);S.R=kf(t,[[1.6,2700],[4.6,1700],[6.2,1500]]);S.roll=.05*ss(1.6,6.2,t)-.03;return S}
function limb(S,a,x,y,s,h=0,flip=1){const r=S.R+h;return TR(S.cx+r*Math.sin(a*D),S.ay+S.R-r*Math.cos(a*D),x,y,a*D,s*flip,s)}
function chars(t,S){let cm,rm,cs={phase:0,amp:0,drop:0,pitch:0,neck:0,air:0,tail:.05*Math.sin(t*1.9),ground:0,saddle:0},rs={seat:1,phase:0,amp:0,gait:1,flap:.05*Math.sin(t*1.4),flail:0,tog:1,lift:0,ft:t*5};
 const hs=hero.s,HX=hero.x,HY=hero.y;
 if(t<5.9){ // man falls the moment scrolling starts; the logo camel leaves with the page
  const tf=1.8,u=Math.max(0,t-tf),slip=ss(1.55,tf,t),g=386;
  cs.neck=.34*ss(1.9,2.3,t);cs.saddle=ss(1.8,2.1,t);cm=TR(HX,HY-PG(t),383,290,0,hs);
  const seat=ap(TR(HX,HY,383,290,0,hs),332,235);
  rm=TR(seat[0]-8*slip+(W/2+8-seat[0])*ss(.3,2.2,u),seat[1]-3*slip+(-60*u+.5*g*u*u),332,235,-.16*slip-.30*ss(0,.5,u)+1.0*ss(.35,1.6,u)-.45*ss(1.5,2.3,u),lerp(hs,.9,ss(0,2,u)));
  const off=ss(0,.3,u);rs.seat=1-off;rs.tog=1-ss(-.2,.05,t-tf);rs.flap=lerp(rs.flap,1.15,ss(.15,.8,u))+.15*Math.sin(u*9)*off;rs.flail=off*(.8+.35*Math.sin(u*6));rs.gait=0;rs.ft=u*12;rs.amp=off;rs.free=t>1.55;rs.hide=t>4.6;
 }else{
  const ride=t>=15.1,a=ride?AR+cOut(t):cIn(t),dist=(ride?cOut(t):cIn(t)-AR)*D*1500;
  cs.phase=dist/(2*ST/DUTY);cs.amp=ride?ss(15.1,15.9,t):1-ss(11.2,12.05,t);cs.ground=1;
  const kn=ss(12.15,13.05,t)*(1-ss(14.0,15.0,t));cs.drop=47*kn;cs.pitch=.13*(ss(12.1,12.5,t)-ss(12.5,13.05,t))-.10*(ss(13.95,14.4,t)-ss(14.5,15,t));cs.neck=.10*kn;cs.saddle=1-ss(13.45,13.85,t);cs.tail+=.10*Math.sin(cs.phase*6.28)*cs.amp;
  cm=limb(S,a,365,456,S.sc,ride?0:sink2(a));
  if(t<13.95){ // he climbs up over the horizon at the centre, sees the camel coming, waits
   const up=ss(5.95,7.3,t),st=1-ss(6.9,7.4,t);rs.seat=0;rs.tog=0;rs.phase=(t-5.95)*1.25;rs.amp=st;rs.gait=1;rs.flap=.10*Math.sin(t*1.7)+.10;
   const fl=Math.cos(Math.PI*(ss(7.7,8.1,t)-ss(11.9,12.3,t))),F=Math.sign(fl||1)*Math.max(.3,Math.abs(fl));
   rm=limb(S,0,332,349,S.sc,-270*(1-up)+st*2*Math.cos(rs.phase*4*Math.PI)+1.2*Math.sin(t*2.1)*(1-st),F);
   const u=cl((t-13.1)/.8);if(u>0){const e=ss(0,1,u),p0=ap(rm,332,235),p1=ap(mul(cm,TR(330,320+cs.drop,330,320,cs.pitch,1)),332,235),cq=ss(0,.18,u)*(1-ss(.18,.35,u)),ue=ss(.15,1,u);
    rm=TR(lerp(p0[0],p1[0],ue),lerp(p0[1],p1[1],ue)-62*Math.sin(Math.PI*ue)*(1-ue*.35)+8*cq,332,235,.20*Math.sin(Math.PI*ue),S.sc);rs.lift=Math.sin(Math.PI*cl(ue*1.1));rs.seat=ss(.82,1,ue);rs.tog=ss(.9,1,ue);rs.flap=lerp(rs.flap,.7*Math.sin(Math.PI*ue),ss(0,.3,ue))}
  }else{cs.drop-=4*Math.sin((t-13.95)*9)*Math.exp(-(t-13.95)*4.5);rs.flap=.16*cs.amp+.05*Math.sin(t*1.6)+.4*Math.exp(-(t-13.95)*5)*ss(13.95,14.1,t);rs.amp=.15+cs.amp*.5;rs.seated=1}
  if(t>14.7&&t<16)setSweep(lerp(-.4,1.7,(t-14.7)/1.3))}
 return{cm,cs,rm,rs,rein:0}}

tex(E,earthImg,0,true);tex(E,cloudImg,1,true);E.uniform1i(ue.E,0);E.uniform1i(ue.C,1);
const af=E.getExtension('EXT_texture_filter_anisotropic');if(af)for(const u of[0,1]){E.activeTexture(E.TEXTURE0+u);E.texParameterf(E.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,8)}
const halo=document.createElement('canvas'),glow=document.createElement('canvas'),hx2=halo.getContext('2d'),gx=glow.getContext('2d');
// Shown through plain 2D canvases: Chrome can cut off a raw WebGL canvas that sits under a solid fixed navbar.
const figs=document.createElement('canvas'),planet=document.createElement('canvas'),fx=figs.getContext('2d'),px2=planet.getContext('2d');
const show=(c,src)=>{c.globalCompositeOperation='copy';c.drawImage(src,0,0)};
let pxE=1;
function resize(w,h){const k=h/1080,dpr=Math.min(window.devicePixelRatio||1,maxDpr),de=Math.min(dpr,1.25);W=w/k;H=1080;
 G.canvas.width=Math.round(w*dpr);G.canvas.height=Math.round(h*dpr);E.canvas.width=Math.round(w*de);E.canvas.height=Math.round(h*de);
 figs.width=G.canvas.width;figs.height=G.canvas.height;planet.width=E.canvas.width;planet.height=E.canvas.height;
 halo.width=Math.ceil(w/3);halo.height=Math.ceil(h/3);glow.width=Math.ceil(w/4);glow.height=Math.ceil(h/4);pxE=H/E.canvas.height;return k}
function draw(t,{dark=true}={}){const S=state(t);setSweep(-9);const Cx=S.cx,Cy=S.ay+S.R,R=S.R;
 // light around the planet
 const q3=halo.height/H;hx2.setTransform(q3,0,0,q3,0,0);hx2.clearRect(0,0,W+9,H+9);hx2.globalCompositeOperation='lighter';
 let g=hx2.createRadialGradient(Cx,Cy,R-4,Cx,Cy,R+230);g.addColorStop(0,'rgba(120,80,255,.50)');g.addColorStop(.06,'rgba(110,60,240,.27)');g.addColorStop(.3,'rgba(84,34,190,.10)');g.addColorStop(1,'rgba(40,10,110,0)');hx2.fillStyle=g;hx2.fillRect(0,0,W+9,H);
 const ha=ss(3.5,4.3,t)*(1-ss(6.6,8.4,t));
 if(ha>0){hx2.save();hx2.translate(Cx,S.ay);hx2.scale(2.6,.6);g=hx2.createRadialGradient(0,0,0,0,0,210);g.addColorStop(0,`rgba(255,196,96,${.62*ha})`);g.addColorStop(.35,`rgba(255,140,50,${.2*ha})`);g.addColorStop(1,'rgba(255,110,30,0)');hx2.fillStyle=g;hx2.fillRect(-300,-300,600,600);hx2.restore()}
 // rider and camel
 G.viewport(0,0,G.canvas.width,G.canvas.height);G.uniform2f(uu.view,W,H);G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT);
 const q=chars(t,S);const B=camel(q.cm,q.cs);const rm=(q.rs.seated||t<=T_START)?B:q.rm;if(!q.rs.hide)rider(rm,q.rs);
 show(fx,G.canvas);
 gx.clearRect(0,0,glow.width,glow.height);gx.drawImage(G.canvas,0,0,glow.width,glow.height);glow.style.opacity=.5+.5*Math.exp(-(((t-15.2)/.5)**2));
 // the planet hides whatever is behind it
 E.viewport(0,0,E.canvas.width,E.canvas.height);E.uniform1f(ue.px,pxE);E.uniform1f(ue.vh,H);E.uniform2f(ue.ctr,Cx,Cy);E.uniform1f(ue.R,R);E.uniform1f(ue.roll,S.roll);E.uniform1f(ue.dark,dark?ss(4.2,6.2,t)*.93:0);
 const fp=ap(q.cm,350,456);if(ha>.02&&t<8.6)E.uniform3f(ue.hot,Cx,260,ha*.9);else E.uniform3f(ue.hot,fp[0],190,.42*ss(8.6,10,t));
 E.drawArrays(E.TRIANGLES,0,3);show(px2,E.canvas);
 return{heroY:PG(t),next:sss(4.1,6.3,t)}}
return{layers:{halo,figures:figs,glow,earth:planet},resize,draw,setHero:h=>{hero={...hero,...h}},
 dispose(){for(const g of[G,E]){g.getExtension('WEBGL_lose_context')?.loseContext()}figs.remove();planet.remove();halo.remove();glow.remove()}}
}

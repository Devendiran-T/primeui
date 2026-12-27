// PRIME EVOLVES – camel story renderer.
// Draws one exact picture for one story time `t`, so scrolling up is a perfect reverse.
// Units: the scene is always 1080 units high; its width follows the screen.
/* eslint-disable */
const PARTS=['body','tail','tog','seat','cape','rider','rn','rf','fn','ff'];
const loadImage=src=>new Promise((res,rej)=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=()=>rej(new Error('Camel story: cannot load '+src));i.src=src});
export const T_START=1.55,T_END=23.4;

export async function createCamelEngine({base,maxDpr=2}){
const [parts,earthImg,cloudImg]=await Promise.all([Promise.all(PARTS.map(n=>loadImage(base+n+'.webp'))),loadImage(base+'earth.webp'),loadImage(base+'clouds.webp')]);
let W=1920,H=1080,hero={x:960,y:236,s:.5,travel:1020};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ss=(a,b,t)=>{t=cl((t-a)/(b-a));return t*t*(3-2*t)},sss=(a,b,t)=>{t=cl((t-a)/(b-a));return t*t*t*(t*(6*t-15)+10)},D=Math.PI/180;
const kf=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0])return lerp(k[i-1][1],k[i][1],sss(k[i-1][0],k[i][0],t));return k[k.length-1][1]};
/* ---------- GL ---------- */
function mk(vs,fs,aa){const cv=document.createElement('canvas');const g=cv.getContext('webgl2',{antialias:aa,alpha:true,premultipliedAlpha:true});if(!g)throw new Error('WebGL2 not available');
 const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw g.getShaderInfoLog(h);g.attachShader(p,h)}
 g.linkProgram(p);g.useProgram(p);g.u=n=>g.getUniformLocation(p,n);g.p=p;return g}
function tex(g,img,unit,rep){const t=g.createTexture();g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!rep);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);const w=rep?g.REPEAT:g.CLAMP_TO_EDGE;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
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
const G=mk(`#version 300 es
in vec2 a;in vec2 b;in vec4 k;uniform vec2 view;out vec2 v;out vec4 q;void main(){v=b;q=k;gl_Position=vec4(a.x/view.x*2.-1.,1.-a.y/view.y*2.,0,1);}`,`#version 300 es
precision highp float;in vec2 v;in vec4 q;out vec4 o;uniform sampler2D T;uniform float useT,A,sw;void main(){vec4 c=useT>.5?texture(T,v,-.4):vec4(q.rgb*q.a,q.a);
 float l=max(c.r,max(c.g,c.b));if(sw>-1.){float s=v.x+v.y*.35-sw;c.rgb+=c.rgb*exp(-s*s/.004)*1.1*step(.2,l);c.rgb=min(c.rgb,vec3(c.a));}o=c*A;}`,true);
const vb=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,vb);[['a',2,0],['b',2,8],['k',4,16]].forEach(([n,s,o])=>{const l=G.getAttribLocation(G.p,n);G.enableVertexAttribArray(l);G.vertexAttribPointer(l,s,G.FLOAT,false,32,o)});
G.enable(G.BLEND);G.blendFunc(G.ONE,G.ONE_MINUS_SRC_ALPHA);
const T={};const uu={};for(const n of['useT','A','sw','view'])uu[n]=G.u(n);const ue={};for(const n of['E','C','ctr','R','roll','dark','hot','px','vh'])ue[n]=E.u(n);let sweep=-9;
function tri(vs,t,A=1){if(A<=.003)return;G.uniform1f(uu.useT,t?1:0);G.uniform1f(uu.A,A);G.uniform1f(uu.sw,t?sweep:-9);if(t)G.bindTexture(G.TEXTURE_2D,T[t]);G.bufferData(G.ARRAY_BUFFER,new Float32Array(vs),G.DYNAMIC_DRAW);G.drawArrays(G.TRIANGLES,0,vs.length/32*4|0)}
/* matrix: [a,b,c,d,e,f] */
const ap=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const TR=(px,py,x,y,r,sx,sy=Math.abs(sx))=>{const C=Math.cos(r),S=Math.sin(r);return[C*sx,S*sx,-S*sy,C*sy,px-(C*sx*x-S*sy*y),py-(S*sx*x+C*sy*y)]};
const inv=m=>{const d=m[0]*m[3]-m[1]*m[2];return[m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d]};
/* textured grid with warp function in logo coords */
function grid(name,x0,y0,x1,y1,nx,ny,w,A){const P=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=lerp(x0,x1,i/nx),y=lerp(y0,y1,j/ny),q=w(x,y);P.push([q[0],q[1],(x-200)/370,(y-100)/370,1,1,1,1])}
 const o=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;for(const k of[a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1])o.push(...P[k])}tri(o,name,A)}
/* tapered neon ribbon through control points [x,y,halfwidth,[r,g,b]] */
function cr(p,n=10){const o=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],q=p[i+1],d=p[Math.min(p.length-1,i+2)];for(let k=0;k<n;k++){const u=k/n,f=(j)=>.5*(2*b[j]+(q[j]-a[j])*u+(2*a[j]-5*b[j]+4*q[j]-d[j])*u*u+(3*b[j]-a[j]-3*q[j]+d[j])*u*u*u);o.push([f(0),f(1),lerp(b[2],q[2],u),b[3].map((v,z)=>lerp(v,q[3][z],u))])}}o.push(p[p.length-1]);return o}
function ribbon(m,p,A=1){p=cr(p);const e=p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const w=Math.max(q[2],.15);return[[...ap(m,q[0]-dy*w,q[1]+dx*w),0,0,...q[3],1],[...ap(m,q[0]+dy*w,q[1]-dx*w),0,0,...q[3],1]]});const o=[];for(let i=0;i<e.length-1;i++)o.push(...e[i][0],...e[i][1],...e[i+1][0],...e[i][1],...e[i+1][1],...e[i+1][0]);tri(o,null,A)}
const Y=[1,.84,.38],Go=[1,.76,.29],Or=[1,.56,.2],Dk=[1,.47,.1],Bl=[.2,.42,.78],Cy=[.15,.62,.86],Vi=[.22,.2,.65];
/* ---------- camel ---------- */
const LEG={rn:{x0:228,x1:292,cx:[[330,262],[355,247],[380,247],[405,249],[440,249],[462,250]],f:0,g:452,k:-1},rf:{x0:262,x1:326,cx:[[330,302],[365,282],[395,280],[425,290],[440,298],[462,300]],f:0,g:449,k:-1},
 fn:{x0:326,x1:400,cx:[[330,362],[355,355],[385,352],[415,346],[440,345],[462,348]],f:1,g:461,k:1},ff:{x0:370,x1:426,cx:[[330,398],[365,390],[385,391],[410,393],[440,402],[462,410]],f:1,g:461,k:1}};
const cxAt=(L,y)=>{const c=L.cx;for(let i=1;i<c.length;i++)if(y<=c[i][0])return lerp(c[i-1][1],c[i][1],cl((y-c[i-1][0])/(c[i][0]-c[i-1][0])));return c[c.length-1][1]};
const YA=439,N=96;
function fk(L,h,k,ft){const o=[];let px=cxAt(L,328),py=328,pc=px;for(let i=0;i<=N;i++){const y=lerp(328,465,i/N);let th=h*ss(328,350,y)+k*ss(358,404,y);th=lerp(th,ft,ss(428,444,y));const cx=cxAt(L,y);if(i){const dx=cx-pc,dy=137/N,C=Math.cos(th),S=Math.sin(th);px+=C*dx-S*dy;py+=S*dx+C*dy}pc=cx;o.push([y,cx,px,py,th])}return o}
const ankT=new Map();const ANKN=36;
function ank(L,h,k,ft){let c=ankT.get(L);if(!c){c=[];for(let i=0;i<=ANKN;i++){const y=328+111*i/ANKN;c.push([cxAt(L,y),ss(328,350,y),ss(358,404,y),ss(428,444,y)])}ankT.set(L,c)}
 let px=c[0][0],py=328;const dy=111/ANKN;for(let i=1;i<=ANKN;i++){const q=c[i];let th=h*q[1]+k*q[2];th+=(ft-th)*q[3];const dx=q[0]-c[i-1][0],C=Math.cos(th),S=Math.sin(th);px+=C*dx-S*dy;py+=S*dx+C*dy}return[px,py]}
function ik(L,tx,ty,ft){ // knee from reach, hip from direction, then damped refinement
 const hx=cxAt(L,328),py=334,D0=Math.hypot(tx-hx,ty-py),at=Math.atan2(tx-hx,ty-py);
 const cost=(h,k)=>{const a=ank(L,h,k,ft);return Math.hypot(a[0]-tx,a[1]-ty)};
 let k=0,bd=1e9;for(let i=0;i<=36;i++){const kk=L.k*i*.075,a=ank(L,-L.k*Math.abs(kk)*.5,kk,ft),d=Math.abs(Math.hypot(a[0]-hx,a[1]-py)-D0);if(d<bd){bd=d;k=kk}}
 let h=-k*.5;for(let i=0;i<4;i++){const a=ank(L,h,k,ft);h+=Math.atan2(a[0]-hx,a[1]-py)-at}
 let e=cost(h,k),lam=4;for(let i=0;i<40&&e>.05;i++){const a=ank(L,h,k,ft),ex=tx-a[0],ey=ty-a[1],q=.002,b=ank(L,h+q,k,ft),c=ank(L,h,k+q,ft),a1=(b[0]-a[0])/q,b1=(b[1]-a[1])/q,a2=(c[0]-a[0])/q,b2=(c[1]-a[1])/q,A=a1*a1+b1*b1+lam,M=a1*a2+b1*b2,C=a2*a2+b2*b2+lam,g1=a1*ex+b1*ey,g2=a2*ex+b2*ey,dt=A*C-M*M;
  const h2=h+cl((C*g1-M*g2)/dt,-.3,.3),k2=L.k*cl(L.k*(k+cl((A*g2-M*g1)/dt,-.3,.3)),0,2.9),e2=cost(h2,k2);if(e2<e){h=h2;k=k2;e=e2;lam*=.4}else lam*=5}
 return[h,k]}
const PH={rn:0,fn:.14,rf:.5,ff:.64},DUTY=.62,ST=33;
function camel(m,s){ // s:{phase,amp,drop,pitch,neck,air,tail,hero}
 const bob=s.amp*(10+1.6*Math.cos(s.phase*4*Math.PI)),B=mul(m,TR(330,320+s.drop+bob,330,320,s.pitch+s.amp*.012*Math.sin(s.phase*2*Math.PI),1)),Bi=mul(inv(B),m);
 const nk=s.neck+s.amp*.035*Math.sin(s.phase*4*Math.PI+.6);
 const warpN=(x,y)=>{if(x<=392)return ap(B,x,y);let px=392,py=286,th=0;const n=Math.ceil((x-392)/6),dx=(x-392)/n;for(let i=0;i<n;i++){th=nk*ss(392,455,392+(i+.5)*dx);px+=Math.cos(th)*dx;py+=Math.sin(th)*dx}return ap(B,px-Math.sin(th)*(y-286),py+Math.cos(th)*(y-286))};
 s.halter=warpN(486,276);
 const tw=s.tail;grid('tail',214,244,280,326,1,16,(x,y)=>{const th=tw*ss(246,330,y);const cx=lerp(274,226,ss(244,320,y));const q=[cx+Math.cos(th)*(x-cx)-Math.sin(th)*(y-250)*.9,y-(1-Math.cos(th))*(y-250)];return ap(B,...q)});
 grid('body',210,236,556,346,48,10,warpN);
 for(const n of['ff','rf','fn','rn']){const L=LEG[n];let h=0,k=0,ft=0;
  if(s.air>0){const f=s.phase*2*Math.PI*1+PH[n]*6.28;h=(L.f?-.35:.35)+.38*Math.sin(f);k=L.k*(.55+.4*Math.sin(f+1.2));h*=s.air;k*=s.air;ft=(h+k)*.8}
  else if(s.ground){const p=((s.phase+PH[n])%1+1)%1;let ox,oy=0,fa=0;if(p<DUTY){ox=lerp(ST,-ST,p/DUTY);const v=ss(.42,DUTY,p);oy=-7*v;fa=.30*v}else{const u=(p-DUTY)/(1-DUTY);ox=lerp(-ST,ST,u*u*(3-2*u));oy=-7*(1-ss(0,.8,u))-13*Math.sin(Math.PI*u);fa=.30*(1-ss(0,.8,u))+.35*Math.sin(Math.PI*u)*(1-u*.7)}
   const base=ank(L,0,0,0);const off=Math.min(0,456-L.g)*s.ground+(456-L.g>0?(456-L.g)*cl((s.drop+bob)/10):0);const kn=cl(s.drop/47);const tx=base[0]+ox*s.amp+(L.f?-26:20)*kn,ty=base[1]+off+oy*s.amp;const q=ap(Bi,tx,ty);ft=fa*s.amp-s.pitch;[h,k]=ik(L,q[0],q[1],ft)}
  
  const o=fk(L,h,k,ft);const P=[];for(const[y,cx,px,py,th]of o)for(const x of[L.x0,L.x1]){const q=ap(B,px+Math.cos(th)*(x-cx),py+Math.sin(th)*(x-cx));P.push([...q,(x-200)/370,(y-100)/370,1,1,1,1])}
  const v=[];for(let i=0;i<N;i++){const a=i*2;for(const z of[a,a+1,a+2,a+1,a+3,a+2])v.push(...P[z])}
  s.legs=s.legs||{};tri(v,n)}
 if(s.saddle>0)ribbon(B,[[279,250,.6,Go],[292,253,2,Go],[308,262,2.4,Go],[324,265,2.2,Go],[338,262,.8,Go]],s.saddle);
 return B}
/* ---------- rider ---------- */
function rider(m,s){ // s:{seat 0..1,phase,amp,flap,flail,tog,lift}
 const id=(x,y)=>ap(m,x,y),st=1-s.seat;
 if(st>.01){const f=s.phase*2*Math.PI,g=s.gait*s.amp;
  const leg=(ph,b)=>{const a=(g*.46*Math.sin(f+ph)+s.flail*(b?-.55:.5)),kn=g*Math.max(0,.75*Math.cos(f+ph))+s.flail*(b?.9:.5)+(b?s.lift*1.3:0);const aa=a+(b?s.lift*.9:0);const hx=331,hy=262,l=41;const kx=hx+Math.sin(aa)*l,ky=hy+Math.cos(aa)*l;const fx=kx+Math.sin(aa-kn)*l,fy=ky+Math.cos(aa-kn)*l;const t=-(aa-kn)*.35-(g>0?0:0);
   ribbon(m,[[hx,hy,3,Go],[kx,ky,4.2,Go],[lerp(kx,fx,.6),lerp(ky,fy,.6),3,Or],[fx,fy,3,Or],[fx+5*Math.cos(t),fy+3,3.4,Dk],[fx+15*Math.cos(t),fy+4-Math.sin(t)*12,1.2,Dk]],st)};
  leg(Math.PI,0);leg(0,1);
  const sw=g*7*Math.sin(f)+s.flap*10,hy=316-s.lift*14,bk=[[307,228],[302,255],[297+sw*.4-g*3,285],[291+sw-g*4,hy]],fr=[[357,230],[361,252],[362+sw*.3+g*3,282],[360+sw*.7+g*5,hy-2]];
  const fl=(p,c)=>p.map((q,i)=>[q[0],q[1],c[i][0],c[i][1]]);
  const a=cr(fl(bk,[[1,Vi],[1,Vi],[1,Vi],[1,Vi]])),b=cr(fl(fr,[[1,Vi],[1,Vi],[1,Vi],[1,Vi]]));const v=[],dk=[.022,.018,.062,.95];for(let i=0;i<a.length-1;i++){const q=[a[i],b[i],a[i+1],b[i],b[i+1],a[i+1]];for(const z of q)v.push(...ap(m,z[0],z[1]),0,0,...dk)}tri(v,null,st);
  ribbon(m,fl(bk,[[1.2,Vi],[2.2,Bl],[2.8,Bl],[2,Cy]]),st);ribbon(m,fl(fr,[[1,Y],[2,Y],[2.4,Go],[1.6,Go]]),st);
  ribbon(m,[[...bk[3],1.6,Cy],[lerp(bk[3][0],fr[3][0],.35),hy+5,2.8,Go],[lerp(bk[3][0],fr[3][0],.7),hy+4,2.4,Go],[...fr[3],1.2,Go]],st);
  ribbon(m,[[336,240,.3,Y],[334,262,1.6,Y],[331+sw*.4,288,1.7,Go],[328+sw*.6,306,.2,Go]],st);
  ribbon(m,[[307,234,.4,Go],[325,241,1.9,Y],[343,240,2,Y],[358,234,.5,Y]],st)}
 grid('seat',284,225,366,292,1,1,id,s.seat);grid('tog',346,224,398,250,1,1,id,s.tog);
 const fp=s.flap,ft=s.ft||0;grid('cape',268,146,348,236,8,14,(x,y)=>{const w=ss(165,225,y)*ss(330,300,x);return id(x+w*(-fp*13+3.5*Math.sin(ft-y*.05)*(Math.abs(fp)+s.amp*.35)),y-w*fp*20)});
 grid('rider',300,106,402,246,1,1,id)}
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
  if(t>14.7&&t<16)sweep=lerp(-.4,1.7,(t-14.7)/1.3)}
 return{cm,cs,rm,rs,rein:0}}

PARTS.forEach((n,i)=>{T[n]=tex(G,parts[i],0)});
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
function draw(t,{dark=true}={}){const S=state(t);sweep=-9;const Cx=S.cx,Cy=S.ay+S.R,R=S.R;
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

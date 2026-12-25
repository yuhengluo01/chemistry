// glass / liquid / fluid-splat toolkit for the ammonia fountain film
import * as E from '../../kit/eng.js';
const {THREE,V,cl,P,ss,eo,ei,mix,kf,hsh}=E;
export const U={tB:{value:null},uI:{value:1},uK:{value:1},uT:{value:0},uEa:{value:0}};
export const ZB=-9,BW=36,BH=20.25;
export const LIB=`
uniform sampler2D tB;uniform float uI,uK,uT,uEa;
vec3 bgc(vec2 q){vec2 u=q/vec2(${BW.toFixed(1)},${BH.toFixed(2)})+.5;return texture2D(tB,clamp(u,.003,.997)).rgb*uI;}
float bx(vec2 p,vec2 c,vec2 h,float s){vec2 d=smoothstep(h+s,h-s,abs(p-c));return d.x*d.y;}
vec3 env(vec3 d){vec2 a=vec2(atan(d.x,d.z)+uEa,asin(clamp(d.y,-1.,1.)));vec3 c=vec3(.016,.026,.034)*(1.+d.y);
 float w=bx(a,vec2(-.98,.34),vec2(.27,.46),.025);w*=1.-.75*bx(a,vec2(-.98,.34),vec2(.012,1.),.008);w*=1.-.75*bx(a,vec2(-.98,.40),vec2(1.,.014),.008);
 c+=vec3(1.,.97,.93)*3.4*w;c+=vec3(.72,.9,1.)*2.6*bx(a,vec2(1.32,.12),vec2(.085,.74),.03);c+=vec3(.9,.95,1.)*.7*smoothstep(.75,1.3,a.y);c+=vec3(.25,.17,.10)*.5*smoothstep(-.3,-1.1,a.y);return c*uK;}
vec3 scn(vec3 p,vec3 d){if(d.z<-.06){float s=(${ZB.toFixed(1)}-p.z)/d.z;return bgc((p+d*s).xy);}return env(d);}
`;
export const OUT=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const VS=`varying vec3 n,p,o;
#ifdef USE_INSTANCING_COLOR
varying vec3 ic;
#endif
void main(){vec4 q=vec4(position,1.);vec3 m=normal;o=position;
#ifdef USE_INSTANCING
q=instanceMatrix*q;m=mat3(instanceMatrix)*m;
#endif
vec4 w=modelMatrix*q;p=w.xyz;n=normalize(mat3(modelMatrix)*m);gl_Position=projectionMatrix*viewMatrix*w;}`;
const SM=o=>new THREE.ShaderMaterial({vertexShader:VS,...o,uniforms:{...U,...(o.uniforms||{})}});
const PRE={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
// thin-walled clear glass. side Front = outer wall, Back = far wall (dimmer)
export const glassM=(o={})=>SM({...PRE,side:o.back?THREE.BackSide:THREE.FrontSide,uniforms:{uG:{value:o.g??1},uE:{value:o.edge??1},uA:{value:1},uTi:{value:new THREE.Color(o.tint||'#dff3f0')}},fragmentShader:`varying vec3 n,p,o;${LIB}uniform float uG,uE,uA;uniform vec3 uTi;
void main(){vec3 N=normalize(n),I=normalize(p-cameraPosition);if(dot(I,N)>0.)N=-N;float c=clamp(-dot(I,N),0.,1.);float F=.045+.955*pow(1.-c,5.);vec3 R=reflect(I,N);
 float ed=smoothstep(.52,.02,c)*uE;vec3 d2=normalize(I-N*(.25+1.3*ed));
 vec3 col=env(R)*F*2.1*uG+scn(p,d2)*uTi*ed*.62+uTi*ed*ed*.05;float a=clamp(ed*.80+F*.35,0.,1.);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*uA,a*uA);}`});
const WV=`uniform float uL,uW,uWf;float wv(vec2 q){return uW*(sin(q.x*9.+uT*7.)+sin(q.y*11.-uT*8.3+1.)+sin(q.x*17.-q.y*13.+uT*12.)*.6+sin(length(q)*uWf-uT*15.)*1.1)*.33;}`;
// liquid body: drawn on the inner profile, lens-refracts the backdrop, absorbs by chord length
export const liqU=(o={})=>({uL:{value:-1.3},uW:{value:.012},uWf:{value:19},uAb:{value:new THREE.Color(...(o.ab||[.22,4.2,1.5]))},uSc:{value:new THREE.Color(...(o.sc||[.46,.004,.10]))},uO:{value:V()},uGl:{value:o.gl??0},uAl:{value:o.al??.9},uTop:{value:9}});
export const bodyM=u=>SM({...PRE,uniforms:u,fragmentShader:`varying vec3 n,p,o;${LIB}${WV}uniform vec3 uAb,uSc,uO;uniform float uAl,uGl;
void main(){vec3 q=p-uO;float lv=uL+wv(q.xz);if(q.y>lv)discard;vec3 N=normalize(n);N=normalize(vec3(N.x,N.y*.45,N.z));vec3 I=normalize(p-cameraPosition);float c=clamp(-dot(I,N),0.,1.);float r=length(q.xz);vec3 d=refract(I,N,.752);float ch=2.*r*max(-dot(d,N),.05);
 vec3 p2=p+d*ch,N2=normalize(vec3(p2.x-uO.x,q.y*.0,p2.z-uO.z));N2=normalize(vec3(N2.xz*length(N.xz),N.y)).xzy;vec3 d2=refract(d,-N2,1.33);if(dot(d2,d2)<.1)d2=reflect(d,-N2);
 vec3 T=exp(-uAb*ch);float up=smoothstep(.55,0.,lv-q.y);vec3 col=scn(p2,d2)*1.25*T;float bl=dot(bgc(p.xy),vec3(.33))*1.2+.10;col+=uSc*bl*(1.-exp(-ch*2.2))*(1.+.7*up);
 col+=uSc*uGl*(.5+.5*c);float ln=smoothstep(.035,.0,lv-q.y);col+=(uSc*1.2+.16)*ln*.55;float F=.02+.98*pow(1.-c,5.);col=mix(col,scn(p,normalize(I-N*1.4))*T*.5,smoothstep(.45,.05,c)*.7);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor*=uAl;}`});
export const topM=u=>new THREE.ShaderMaterial({...PRE,side:THREE.DoubleSide,uniforms:{...U,...u},vertexShader:`varying vec3 p;varying vec2 q;uniform vec3 uO;uniform float uT;${WV}void main(){vec4 w=modelMatrix*vec4(position,1.);q=w.xz-uO.xz;w.y=uO.y+uL+wv(q);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec3 p;varying vec2 q;${LIB}${WV}uniform vec3 uAb,uSc;uniform float uAl;
void main(){float e=.012;float h=wv(q);vec3 N=normalize(vec3(-(wv(q+vec2(e,0.))-h)/e,1.,-(wv(q+vec2(0.,e))-h)/e));vec3 I=normalize(p-cameraPosition);if(dot(I,N)>0.)N=-N;float c=-dot(I,N);float F=.03+.97*pow(1.-c,4.);vec3 R=reflect(I,N);vec3 rc=scn(p,R);
 vec3 T=exp(-uAb*.55);float bl=dot(bgc(p.xy),vec3(.33))*1.2+.12;vec3 b=scn(p,normalize(refract(I,N,.75)+vec3(0.,.35,0.)))*T*.8+uSc*bl*1.3;vec3 col=mix(b,rc,F)+vec3(1.)*pow(max(dot(R,normalize(vec3(-.3,.75,-.55))),0.),60.)*1.6;
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor*=mix(uAl,1.,F)*.92;}`});
// ---------------------------------------------------------------- lab backdrop, painted out of focus
export const labTex=(o={})=>{const c=document.createElement('canvas');c.width=1536;c.height=864;const x=c.getContext('2d');const cx=768+(o.cx||0),cy=o.cy??400;
 x.fillStyle=o.edge||'#04090d';x.fillRect(0,0,1536,864);
 if(!o.plain){x.filter='blur(5px)';const S=o.seed||3;for(const[y0,h0,al]of[[215,74,.55],[318,84,.75],[425,92,.95]]){x.globalAlpha=al;x.fillStyle='#122028';x.fillRect(0,y0,1536,5);let X=-20;for(let i=0;X<1560;i++){const w=15+24*hsh(i,S+y0),h=h0*(.45+.5*hsh(i,S+1+y0)),k=hsh(i,S+2+y0);const col=k<.25?'#5c2c0c':k<.45?'#0f4f55':k<.6?'#8a5a1e':k<.8?'#27414c':'#1c3a2c';const g=x.createLinearGradient(X,0,X+w,0);g.addColorStop(0,col);g.addColorStop(.25,k<.6?'#d99a50':'#8fc0c8');g.addColorStop(.4,col);g.addColorStop(1,'#071014');x.fillStyle=g;x.beginPath();x.roundRect(X,y0-h,w,h,6);x.fill();x.fillRect(X+w*.3,y0-h-11,w*.4,13);X+=w+5+24*hsh(i,S+4)}}
  for(const[X,Y]of[[330,96],[1230,120]]){const q=x.createRadialGradient(X,Y,4,X,Y,150);q.addColorStop(0,'rgba(255,214,150,.95)');q.addColorStop(.12,'rgba(255,180,96,.5)');q.addColorStop(1,'rgba(255,150,70,0)');x.fillStyle=q;x.fillRect(X-150,Y-150,300,300)}x.globalAlpha=1;x.filter='none'}
 const g=x.createRadialGradient(cx,cy,10,cx,cy,o.rad||520);const hc=o.halo||['215,238,240','96,160,172','22,62,76'];g.addColorStop(0,`rgba(${hc[0]},${o.h0??.60})`);g.addColorStop(.14,`rgba(${hc[0]},${(o.h0??.60)*.62})`);g.addColorStop(.30,`rgba(${hc[1]},.40)`);g.addColorStop(.58,`rgba(${hc[2]},.22)`);g.addColorStop(1,'rgba(4,9,13,0)');x.fillStyle=g;x.fillRect(0,0,1536,864);
 const v=x.createLinearGradient(0,480,0,864);v.addColorStop(0,'rgba(3,6,9,0)');v.addColorStop(.45,'rgba(3,6,9,.75)');v.addColorStop(1,'rgba(3,6,9,.96)');x.fillStyle=v;x.fillRect(0,480,1536,384);
 for(let i=0;i<(o.bokeh??16);i++){const X=hsh(i,71)*1536,Y=60+hsh(i,72)*420,R=8+16*hsh(i,73);const q=x.createRadialGradient(X,Y,R*.6,X,Y,R),w=i%3?'255,196,120':'150,225,235';q.addColorStop(0,`rgba(${w},.10)`);q.addColorStop(.9,`rgba(${w},.17)`);q.addColorStop(1,`rgba(${w},0)`);x.fillStyle=q;x.fillRect(X-R,Y-R,2*R,2*R)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t};
export const backPlane=par=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(BW,BH),new THREE.ShaderMaterial({uniforms:U,depthWrite:false,vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec3 p;${LIB}void main(){gl_FragColor=vec4(bgc(p.xy),1.);${OUT}}`}));m.position.z=ZB;m.renderOrder=-10;par.add(m);return m};
// ---------------------------------------------------------------- screen-space fluid (gaussian splats -> smooth liquid surface)
const NM=9000;const a0=new THREE.InstancedBufferAttribute(new Float32Array(NM*4),4),a1=new THREE.InstancedBufferAttribute(new Float32Array(NM*4),4);a0.setUsage(THREE.DynamicDrawUsage);a1.setUsage(THREE.DynamicDrawUsage);
const fg=new THREE.InstancedBufferGeometry();{const q=new THREE.PlaneGeometry(2,2);fg.index=q.index;fg.setAttribute('position',q.attributes.position);fg.setAttribute('a0',a0);fg.setAttribute('a1',a1)}
const RT=new THREE.WebGLRenderTarget(E.r.domElement.width,E.r.domElement.height,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const fS=new THREE.Scene();const fm=new THREE.Mesh(fg,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uS:{value:.75}},vertexShader:`attribute vec4 a0,a1;uniform float uS;varying vec2 q;varying float s,k;void main(){q=position.xy;s=a0.w;k=a1.w;vec4 m=viewMatrix*vec4(a0.xyz,1.);vec3 v=mat3(viewMatrix)*a1.xyz;float l=length(v.xy);vec2 d=l>1e-4?v.xy/l:vec2(0.,1.);float st=1.+min(l*uS,3.2);m.xy+=(d*q.y*st+vec2(d.y,-d.x)*q.x/sqrt(sqrt(st)))*s;gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec2 q;varying float s,k;void main(){float r=dot(q,q);if(r>1.)discard;float w=(1.-r)*(1.-r);gl_FragColor=vec4(w,w*k,w*s,0.);}`}));fm.frustumCulled=false;fS.add(fm);
let fn=0;export const FB=()=>{fn=0};export const drop=(x,y,z,s,vx=0,vy=0,vz=0,k=1)=>{if(fn>=NM||s<=1e-4)return;const i=fn*4;const A=a0.array,B=a1.array;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=s;B[i]=vx;B[i+1]=vy;B[i+2]=vz;B[i+3]=k;fn++};
export const flU={tF:{value:RT.texture},uPx:{value:new THREE.Vector2(1/1920,1/1080)},uHk:{value:1},uAb:{value:new THREE.Color(.14,3.6,1.35)},uSc:{value:new THREE.Color(.80,.015,.20)},uTh:{value:7},uSo:{value:0},uPp:{value:.004}};
export const fluidPlane=(par)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({...PRE,uniforms:{...U,...flU},vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec3 p;${LIB}uniform sampler2D tF;uniform vec2 uPx;uniform float uHk,uTh,uSo,uPp;uniform vec3 uAb,uSc;
float hh(vec2 u){vec4 s=texture2D(tF,u);return pow(s.b,.55)*smoothstep(.05,.5,s.r);}
void main(){vec2 u=gl_FragCoord.xy*uPx;vec4 s=texture2D(tF,u);if(s.r<.06)discard;float a=smoothstep(.13,.30,s.r);float k=s.g/s.r;
 float e=1.4;vec2 g=vec2(hh(u+vec2(e,0.)*uPx)-hh(u-vec2(e,0.)*uPx),hh(u+vec2(0.,e)*uPx)-hh(u-vec2(0.,e)*uPx))/(2.*e*uPp)*.11*uHk;
 vec3 nv=normalize(vec3(-g,1.));vec3 N=normalize((vec4(nv,0.)*viewMatrix).xyz);vec3 I=normalize(p-cameraPosition);float c=clamp(-dot(I,N),0.,1.);float F=.03+.97*pow(1.-c,4.);
 vec3 d=normalize(refract(I,N,.70));float th=1.-exp(-s.b*uTh);vec3 T=mix(vec3(1.),exp(-uAb*(.16+1.5*th)),k);float bl=dot(bgc(p.xy),vec3(.33));
 vec3 col=(scn(p,d)*1.55+.17)*T;col+=mix(vec3(.10,.13,.14),uSc,k)*(.10+.42*bl)*(.35+.9*th);col=mix(col,env(reflect(I,N))*1.1+scn(p,reflect(I,N))*.2,F*.85);
 vec3 H=normalize(normalize(vec3(-.55,.62,.56))-I);col+=vec3(1.,.97,.95)*pow(max(dot(N,H),0.),90.)*2.6;H=normalize(normalize(vec3(.8,.25,.2))-I);col+=vec3(.8,.93,1.)*pow(max(dot(N,H),0.),70.)*1.2;
 if(uSo>.5){float D=1.-exp(-s.r*.13);col=mix(vec3(1.,.16,.45),vec3(.62,.0,.13),D*D);a=D*min(1.,k);}
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor*=a;}`}));m.renderOrder=5;par.add(m);return m};
window.DBG=()=>{const o=[];for(let i=0;i<fn;i+=Math.floor(fn/14))o.push([...a0.array.slice(i*4,i*4+4),...a1.array.slice(i*4,i*4+4)].map(v=>+v.toFixed(3)));const b=new Float32Array(4);const L=[];for(const [x,y] of [[1190,1080-200],[1190,1080-300],[1100,1080-250]]){const h=new Uint16Array(4);E.r.readRenderTargetPixels(RT,x,y,1,1,h);L.push([...h].map(THREE.DataUtils.fromHalfFloat))}return{fn,o,L}};
export const FE=(plane)=>{const cam=E.cam,r=E.r;plane.visible=fn>0;if(!fn)return;fg.instanceCount=fn;a0.needsUpdate=a1.needsUpdate=true;const W=r.domElement.width,H=r.domElement.height;flU.uPx.value.set(1/W,1/H);const D=cam.position.distanceTo(plane.position);flU.uPp.value=2*Math.tan(cam.fov*Math.PI/360)*D/H*(1080/1080);flU.uHk.value=1;const tm=r.toneMapping;r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(RT);r.setClearColor(0,0);r.clear();r.render(fS,cam);r.setRenderTarget(null);r.toneMapping=tm;plane.quaternion.copy(cam.quaternion)};
// ---------------------------------------------------------------- the fountain itself: pure function of time
// o:{x,y,z offset; t0 start, t1 stop, pw 0..1 jet strength, L pool level, tip:[x,y], n density}
export const fountain=(t,o={})=>{const ox=o.x||0,oy=o.y||0,oz=o.z||0,t0=o.t0??-99,t1=o.t1??1e9,pw=o.pw??1,L=o.L??-1.2,tx=o.tx??-.05,ty=o.ty??.05,d=o.n??1,S=o.s??1,sl=o.slow??1;t*=sl;const T0=t0*sl,T1=t1*sl;
 const D=(x,y,z,s,a,b,c,k)=>{if(y<L-.02)return;drop(ox+x*S,oy+y*S,oz+z*S,s*S,a*S,b*S,c*S,k)};const TJ=.36,H=.97-ty,full=pw>.93;const vy0=full?H/TJ+1.0*TJ:Math.sqrt(2*3.4*H*pw*1.0);const G=full?2.0:3.4;
 const life=(i,l,sd)=>{const q=t/l+hsh(i,sd);const n=Math.floor(q);return[(q-n)*l,n]};
 // core: twisting ropes that flare out under the ceiling
 for(let i=0;i<1700*d;i++){const TL=full?TJ:2*vy0/G*.62;const[u,n]=life(i,TL,1);const b=t-u;if(b<T0||b>T1)continue;const f=u/TJ;const rope=i%7,a=rope/7*6.283+f*2.2+t*3+1.6*(hsh(i+n*7.1,2)-.5),q=1.05*Math.sqrt(hsh(i+n*3.3,3));const vk=full?1:.62+.38*hsh(i+n*2.9,64);const y=ty+vy0*vk*u-.5*G*u*u;const fl=full?Math.max(0,f-.62)/.38:0;const w=(.026+.150*f*(full?1:1.0)+.30*fl**2.0)*(1+.35*Math.sin(b*21+rope*2.4)*f);const x=tx+Math.cos(a)*q*w,z=Math.sin(a)*q*w;const s=(.010+.017*f+.026*hsh(i+n*1.3,5)**3)*(.6+.4*E.cl(u*20));if(Math.hypot(x,y,z)>.965-s*1.3)continue;D(x,y,z,s,Math.cos(a)*fl*1.6,(vy0-G*u)*(1-.8*fl)*.8,0,E.cl(u/.05))}
 // sheath: ragged strands that peel off and arc over
 for(let i=0;i<900*d;i++){const c=i%23;const TL=1.05;const u0=t/TL+hsh(c,61)*.93;const cn=Math.floor(u0*3)/3;const v=(full?.60+.42*hsh(c+cn*31,4):.55+.45*hsh(c+cn*31,4))*(full?2.7:vy0);const[u,n]=life(i,TL,6);const b=t-u;if(b<T0||b>T1)continue;const bb=Math.floor(b*7+hsh(c,62));const a=c/23*6.283+2.4*hsh(c+bb,7),vr=(.12+.50*hsh(c+bb*1.7,8))*(full?1:.7),vv=(full?.62+.38*hsh(c+bb*2.3,4):.6+.4*hsh(c+bb,4))*(full?2.7:vy0);const g=3.5;const jx=(hsh(i+n*3,63)-.5)*.10;const y=ty+vv*u-.5*g*u*u;const x=tx+Math.cos(a+jx)*vr*u,z=Math.sin(a+jx)*vr*u;const r=Math.hypot(x,y,z);const s=.008+.024*hsh(i+n,9)**2+.010*Math.max(0,1-u*1.4);if(r>.965-s*1.3)continue;D(x,y,z,s,Math.cos(a)*vr,vv-g*u,Math.sin(a)*vr,E.cl(u/.05))}
 // tiny spray
 for(let i=0;i<520*d;i++){const[u,n]=life(i,.95,21);const b=t-u;if(b<T0||b>T1)continue;const j=i+n*13.7,a=hsh(j,22)*6.283,vr=.15+.75*hsh(j,23),v=(1.1+1.7*hsh(j,24))*(full?1:.6*Math.sqrt(pw)+.2);const g=3.5;const x=tx+Math.cos(a)*vr*u,z=Math.sin(a)*vr*u,y=ty+v*u-.5*g*u*u;if(Math.hypot(x,y,z)>.96)continue;D(x,y,z,.006+.010*hsh(j,25)**2,Math.cos(a)*vr,v-g*u,Math.sin(a)*vr,E.cl(u/.05))}
 if(full){// ceiling impact: radial fan then rivulets clinging to the wall
 for(let i=0;i<2300*d;i++){const TL=1.9;const[u,n]=life(i,TL,31);const b=t-u-TJ;if(b<T0||b>T1)continue;const j=i+n*5.7;const c=i%22,cw=hsh(c,32);const ph=c/22*6.283+.5*hsh(c,33);const sp=(hsh(j,34)-.5);const vv=.75+.5*hsh(j,35);const th=.05+vv*(1.25*(1-Math.exp(-u*2.6))/1.0*.62+.42*u+.24*u*u);if(th>2.95)continue;const nar=Math.exp(-th*1.5);const a=ph+sp*(.030+.75*nar)*(1+.6*cw)+.10*Math.sin(th*5+c*2.1+t*.7)*(1-nar);if(th>.75&&cw<.34&&hsh(j,39)<.8)continue;const s=(.034*nar+.010+.019*cw*hsh(j,37)**2)*(hsh(j,38)<.06&&th>1?1.8:1);const R=.965-s*.8;const st=Math.sin(th),ct=Math.cos(th);const x=R*st*Math.cos(a),y=R*ct,z=R*st*Math.sin(a);const w=vv*(.9*Math.exp(-u*2.6)*1.6+.42+.48*u);const m=2.1;D(x+tx*nar,y,z,s,ct*Math.cos(a)*w*m,-st*w*m,ct*Math.sin(a)*w*m,1)}
 // drips falling off the ceiling
 for(let i=0;i<420*d;i++){const TL=1.15;const[u,n]=life(i,TL,41);const b=t-u-TJ-.1;if(b<T0||b>T1)continue;const j=i+n*9.1;const c=Math.floor(hsh(j,42)*34)+n*34;const th=.18+.85*hsh(c,43),a=hsh(c,44)*6.283;const vr=.25*Math.exp(-th);const y=.94*Math.cos(th)-.5*3.3*u*u-.12*u-.05*hsh(j,46);const x=.94*Math.sin(th)*Math.cos(a)+Math.cos(a)*vr*u*.6,z=.94*Math.sin(th)*Math.sin(a);if(Math.hypot(x,y,z)>.97)continue;D(x,y,z,.012+.026*hsh(j,45)**2.4,0,-3.3*u,0,1)}}
 // pool splashes
 const rp=Math.min(.8,Math.sqrt(Math.max(.05,1-L*L))*.8);if(L>-1.25)for(let i=0;i<300*d;i++){const[u,n]=life(i,.42,51);const b=t-u-.8;if(b<T0||b>T1)continue;const c=Math.floor(i/9)+n*33;const px=(hsh(c,52)-.5)*2*rp,pz=(hsh(c,53)-.5)*2*rp;if(px*px+pz*pz>rp*rp)continue;const j=i+n*3.1,a=hsh(j,54)*6.283,vr=.12+.2*hsh(j,55),v=.55+.6*hsh(j,56);D(px+Math.cos(a)*vr*u,L+v*u-.5*4*u*u,pz+Math.sin(a)*vr*u,.007+.012*hsh(j,57)**2,Math.cos(a)*vr,v-4*u,0,1)}};
// ---------------------------------------------------------------- the apparatus
const lp=(p0,p1,p2,n)=>Array.from({length:n},(_,i)=>{const u=i/(n-1),v=1-u;return[p0[0]*v*v+2*p1[0]*u*v+p2[0]*u*u,p0[1]*v*v+2*p1[1]*u*v+p2[1]*u*u]});
const TN=2.72;const flaskPts=(d=0)=>{const R=1-d,a=[];for(let i=0;i<=64;i++){const q=Math.max(.004,i/64*TN);a.push([R*Math.sin(q),R*Math.cos(q)])}const e=a[a.length-1];a.push(...lp(e,[.275-d,-1.02],[.27-d,-1.16],9).slice(1));a.push([.27-d,-1.2],[.27-d,-1.24]);if(!d)a.push(...lp([.27,-1.26],[.275,-1.31],[.325,-1.33],6),[.330,-1.355],[.31,-1.38],[.26,-1.38]);return a.reverse()};
export const FP=flaskPts(.03);export const rAt=y=>{for(let i=0;i<FP.length-1;i++)if(y<=FP[i+1][1]){const f=(y-FP[i][1])/(FP[i+1][1]-FP[i][1]);return mix(FP[i][0],FP[i+1][0],cl(f))}return .01};
export const BK={top:-1.93,bot:-2.95,r:.92};
let G_;const geo=()=>G_||(G_={fo:E.lathe(flaskPts(),128),fi:E.lathe(FP,112),disc:(()=>{const g=new THREE.RingGeometry(.0001,1,96,26);g.rotateX(-Math.PI/2);return g})(),
 bo:E.lathe([[.0,BK.bot],[BK.r-.08,BK.bot],[BK.r-.02,BK.bot+.03],[BK.r,BK.bot+.1],[BK.r,BK.top-.06],[BK.r+.015,BK.top-.02],[BK.r+.05,BK.top]],128),bi:E.lathe([[.0,BK.bot+.05],[BK.r-.1,BK.bot+.05],[BK.r-.045,BK.bot+.08],[BK.r-.035,BK.bot+.14],[BK.r-.035,BK.top]],112),rim:new THREE.TorusGeometry(BK.r+.05,.018,14,128),lip:new THREE.TorusGeometry(.318,.024,14,72),
 tube:E.lathe([[.052,-2.78],[.052,-.16],[.050,-.10],[.034,-.02],[.026,.04],[.024,.05],[.016,.05]],40),tin:E.lathe([[.030,-2.78],[.030,-.16],[.028,-.10],[.018,-.02],[.013,.05],[0,.05]],28),stop:E.lathe([[0,-1.10],[.235,-1.10],[.243,-1.115],[.292,-1.48],[.285,-1.50],[0,-1.50]],72),
 dg:E.lathe([[.040,-1.64],[.040,-1.06],[.034,-1.01],[.016,-.88],[.013,-.82]],32),di:E.lathe([[.029,-1.62],[.029,-1.06],[.024,-1.01],[.009,-.88],[0,-.82]],24),bulb:E.lathe([[0,-1.96],[.03,-1.957],[.060,-1.94],[.074,-1.90],[.076,-1.84],[.070,-1.76],[.056,-1.69],[.050,-1.66],[.056,-1.65],[.056,-1.57],[.044,-1.565],[0,-1.565]],48)});
const decal=(fn,w=512,h=512)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');fn(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
let MT;export const mats=(envT)=>MT||(MT={rub:new THREE.MeshStandardMaterial({color:'#7a2f1c',roughness:.62}),blk:new THREE.MeshStandardMaterial({color:'#15181b',roughness:.55}),st:new THREE.MeshStandardMaterial({color:'#c3c9cf',metalness:1,roughness:.24}),bul:new THREE.MeshStandardMaterial({color:'#9c1f1a',roughness:.42}),clip:new THREE.MeshStandardMaterial({color:'#2a6fb0',roughness:.4}),iron:new THREE.MeshStandardMaterial({color:'#2b3338',metalness:.5,roughness:.45})});
export class Rig{constructor(par,o={}){const g=this.g=new THREE.Group();par.add(g);const G=geo(),M=mats();const A=(ge,m,ro,p=[0,0,0],pr=g,c=0)=>{const q=new THREE.Mesh(ge,m);q.position.set(...p);q.renderOrder=ro;q.castShadow=!!c;q.receiveShadow=!!c;pr.add(q);return q};
 this.fl=new THREE.Group();g.add(this.fl);this.bk=new THREE.Group();g.add(this.bk);this.tb=new THREE.Group();g.add(this.tb);this.dr=new THREE.Group();g.add(this.dr);
 this.gb=glassM({back:1,g:2.2,edge:.7});this.gf=glassM({});this.gt=glassM({edge:1.1});
 A(G.fo,this.gb,1,[0,0,0],this.fl);A(G.fo,this.gf,7,[0,0,0],this.fl);const lip=A(G.lip,glassM({edge:1.3}),7,[0,-1.355,0],this.fl);lip.rotation.x=Math.PI/2;
 this.pu=liqU({});this.body=A(G.fi,bodyM(this.pu),6,[0,0,0],this.fl);this.top=A(G.disc,topM(this.pu),3,[0,0,0],this.fl);
 this.wu=liqU({ab:[.30,.10,.07],sc:[.20,.29,.31],al:.80});this.wu.uW.value=.004;A(G.bo,this.gbB=glassM({back:1,g:1.6,edge:.6}),1,[0,0,0],this.bk);this.wbody=A(G.bi,bodyM(this.wu),6,[0,0,0],this.bk);this.wtop=A(G.disc,topM(this.wu),3,[0,0,0],this.bk);A(G.bo,glassM({edge:.9}),7,[0,0,0],this.bk);const rm=A(G.rim,glassM({edge:1.4}),7.5,[0,BK.top,0],this.bk);rm.rotation.x=Math.PI/2;
 const dk=decal(x=>{x.fillStyle=x.strokeStyle='rgba(255,255,255,.85)';x.font="700 54px 'Noto Sans CJK SC'";x.textAlign='left';for(let i=0;i<7;i++){const y=470-i*66;x.fillRect(210,y,i%2?60:110,6);if(i%2==0&&i)x.fillText(String(i*50),336,y+20)}x.font="700 44px 'Noto Sans CJK SC'";x.fillText('mL',336,36)});
 const cy=new THREE.CylinderGeometry(BK.r+.004,BK.r+.004,.70,40,1,true,-.42,.84);A(cy,new THREE.MeshBasicMaterial({map:dk,transparent:true,opacity:.42,depthWrite:false}),8,[0,-2.50,0],this.bk);
 this.tx=-.075;A(G.tin,this.tiM=bodyM(this.tu=liqU({ab:[.5,.2,.14],sc:[.62,.86,.92],al:.95,gl:.50})),4,[this.tx,0,0],this.tb);this.tu.uW.value=0;A(G.tube,this.gt,4.5,[this.tx,0,0],this.tb);
 A(G.stop,M.rub,0,[0,0,0],g,1);
 this.dx=.135;A(G.di,bodyM(this.du=liqU({ab:[.5,.2,.14],sc:[.62,.86,.92],al:.95,gl:.50})),4,[this.dx,0,0],this.dr);this.du.uW.value=0;A(G.dg,glassM({edge:1.1}),4.5,[this.dx,0,0],this.dr);this.bulb=A(G.bulb,M.bul,0,[this.dx,0,0],this.dr,1);
 // pinch clip on the tube
 this.clip=new THREE.Group();g.add(this.clip);const c1=A(new THREE.BoxGeometry(.30,.035,.05),M.clip,5,[.02,.024,.07],this.clip,1),c2=A(new THREE.BoxGeometry(.30,.035,.05),M.clip,5,[.02,-.024,.07],this.clip,1);this.c1=c1;this.c2=c2;this.clip.position.set(this.tx-.06,-1.62,0);this.clip.visible=false;
 // stand
 const s=this.st=new THREE.Group();g.add(s);const cz=-.62,cx=o.rod??.95;A(new THREE.CylinderGeometry(.036,.036,5.4,24),M.st,0,[cx,-.40,cz],s,1);A(new THREE.BoxGeometry(1.5,.10,1.1),M.iron,0,[cx-.35,-3.05,cz+.1],s,1);const arm=A(new THREE.CylinderGeometry(.026,.026,Math.hypot(cx-.25,cz),16),M.st,0,[(cx+.25)/2,-1.12,cz/2],s,1);arm.rotation.set(Math.PI/2,0,0);arm.quaternion.setFromUnitVectors(V(0,1,0),V(cx-.25,0,cz).normalize());A(new THREE.BoxGeometry(.15,.17,.15),M.iron,0,[cx,-1.12,cz],s,1);const kn=A(new THREE.CylinderGeometry(.05,.05,.12,20),M.st,0,[cx+.13,-1.12,cz],s,1);kn.rotation.z=Math.PI/2;for(const q of[-1.17,-1.31]){const t=A(new THREE.TorusGeometry(.305,.022,12,60,Math.PI*1.16),M.iron,0,[0,q+.12,0],s,1);t.rotation.set(Math.PI/2,0,-Math.PI*1.02)}A(new THREE.BoxGeometry(.10,.20,.12),M.iron,0,[.31,-1.12,-.12],s,1)}
 set(o={}){const g=this.g;g.visible=o.vis??true;if(!g.visible)return;g.position.set(o.x||0,o.y||0,o.z||0);const O=g.position;for(const u of[this.pu,this.wu,this.tu,this.du])u.uO.value.copy(O);this.tu.uO.value.x+=this.tx;this.du.uO.value.x+=this.dx;
 const L=o.L??-1.29;this.body.visible=this.top.visible=L>-1.09;this.pu.uL.value=L;this.pu.uW.value=o.W??.014;this.top.scale.setScalar(rAt(L)*.985);const c=o.pc||[[.22,4.2,1.5],[.46,.004,.10]];this.pu.uAb.value.setRGB(...c[0]);this.pu.uSc.value.setRGB(...c[1]);
 const B=o.B??-2.28;this.wu.uL.value=B;this.wu.uW.value=o.BW??.004;this.wtop.scale.setScalar(BK.r-.038);const wc=o.wc||[[.30,.10,.07],[.20,.29,.31]];this.wu.uAb.value.setRGB(...wc[0]);this.wu.uSc.value.setRGB(...wc[1]);
 this.tu.uL.value=o.T??B;const q=o.bulb??0;this.bulb.scale.set(1+.34*q,1+.04*q,1-.60*q);this.bulb.position.y=0;this.du.uL.value=mix(-.82,-1.60,o.dre??0);
 this.st.visible=o.st??true;this.bk.visible=o.bk??true;this.fl.visible=o.fl??true;this.dr.visible=o.dr??true;this.tb.visible=o.tb??true;this.clip.visible=o.clip!=null;if(o.clip!=null){this.c1.position.y=.024+.05*o.clip;this.c2.position.y=-.024-.05*o.clip}}}
// dark polished lab bench: blurred mirror of the backdrop + contact shade + pink caustic
export const bU={uPk:{value:0},uCx:{value:0},uRa:{value:.85}};
export const bench=(par,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(36,16),new THREE.ShaderMaterial({transparent:true,uniforms:{...U,...bU},vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec3 p;${LIB}uniform float uPk,uCx,uRa;float h2(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 I=normalize(p-cameraPosition);float gr=n2(p.xz*vec2(3.,40.))*.5+n2(p.xz*vec2(9.,130.))*.5;vec3 N=normalize(vec3((gr-.5)*.03,1.,(n2(p.xz*30.)-.5)*.02));vec3 R=reflect(I,N);float c=max(-dot(I,N),0.);float F=.05+.75*pow(1.-c,4.);
 vec3 b=vec3(0.);for(int i=0;i<5;i++){float k=float(i)-2.;b+=scn(p,normalize(R+vec3(k*.035,abs(k)*.03,0.)));}b*=.2;vec2 q=p.xz-vec2(uCx,0.);float d=length(q);
 vec3 a=mix(vec3(.030,.026,.024),vec3(.060,.045,.034),gr);float ao=1.-.75*exp(-max(d-uRa,0.)*4.);vec3 col=(a*(.6+3.*(.25*exp(-p.x*p.x*.03)))+b*F*.55)*ao;col+=vec3(.9,.05,.30)*uPk*exp(-d*d*.35)*.10;
 gl_FragColor=vec4(col,smoothstep(-8.8,-3.2,p.z));${OUT}}`}));m.rotation.x=-Math.PI/2;m.position.set(0,y,-1);m.renderOrder=-5;par.add(m);return m};
// free-floating water drop: refracts the backdrop, turns red from the skin inwards (uR = radius of the still-clear core, 0..1)
export const dropU=()=>({uR:{value:1},uW:{value:.03},uC:{value:V()},uRad:{value:1},uAl:{value:.8},uAb:{value:new THREE.Color(.25,3.4,1.2)}});
export const dropM=u=>new THREE.ShaderMaterial({...PRE,uniforms:{...U,...u},vertexShader:`uniform float uT,uW,uRad;uniform vec3 uC;varying vec3 n,p;
float f(vec3 q){return uW*(sin(q.x*3.+uT*3.1)*sin(q.y*2.6-uT*2.3)+.7*sin(q.y*4.1+uT*3.7+q.z*3.)+.5*sin(q.z*5.3-uT*4.6+q.x*2.));}
void main(){vec3 q=normalize(position);float e=.02;vec3 a=normalize(cross(q,vec3(.13,1.,.07))),b=cross(q,a);vec3 P0=q*(1.+f(q)),q1=normalize(q+a*e),q2=normalize(q+b*e);vec3 P1=q1*(1.+f(q1)),P2=q2*(1.+f(q2));n=normalize(cross(P2-P0,P1-P0));if(dot(n,q)<0.)n=-n;p=uC+P0*uRad;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`varying vec3 n,p;${LIB}uniform float uR,uRad,uAl;uniform vec3 uC,uAb;
void main(){vec3 N=normalize(n),I=normalize(p-cameraPosition);float c=clamp(-dot(I,N),0.,1.);float F=.02+.98*pow(1.-c,5.);vec3 d=refract(I,N,.752);float ch=2.*max(-dot(d,N),.03);vec3 p2=p+d*ch*uRad;vec3 N2=normalize(p2-uC);vec3 o=refract(d,-N2,1.33);if(dot(o,o)<.1)o=reflect(d,-N2);
 vec3 l=(p-uC)/uRad;float b=dot(l,d);float dd=dot(l,l)-b*b;float inn=uR*uR-dd;float cl_=inn>0.?2.*sqrt(inn):0.;float red=max(ch-cl_,0.)*step(uR,.995);
 vec3 T=exp(-uAb*red*.75)*exp(-vec3(.22,.06,.03)*ch);vec3 col=(scn(p2,o)*1.45+.03)*T;col+=vec3(.55,.01,.14)*(1.-exp(-red*1.6))*(.35+.5*c);
 vec3 R=reflect(I,N);col=mix(col,vec3(.03,.07,.09)*T,smoothstep(.42,.05,c)*.75);col+=(env(R)*1.5+scn(p,R)*.3)*F;col+=env(R)*.10;vec3 L=normalize(vec3(-.5,.65,.57));col+=vec3(1.)*pow(max(dot(R,L),0.),220.)*6.;col+=vec3(.7,.9,1.)*T*pow(max(dot(normalize(p2-uC),normalize(vec3(.45,-.75,.1))),0.),14.)*.55;
 float a=clamp(uAl+F+smoothstep(.45,.05,c),0.,1.);gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor*=a;}`});
export const deepTex=(a,b,c,o={})=>{const k=document.createElement('canvas');k.width=1536;k.height=864;const x=k.getContext('2d');const g=x.createRadialGradient(o.x??768,o.y??400,10,o.x??768,o.y??400,o.r??640);g.addColorStop(0,a);g.addColorStop(.35,b);g.addColorStop(1,c);x.fillStyle=g;x.fillRect(0,0,1536,864);const n=o.n??26;for(let i=0;i<n;i++){const X=hsh(i,171)*1536,Y=hsh(i,172)*864,R=(o.rmin||8)+(o.rr||26)*hsh(i,173);const q=x.createRadialGradient(X,Y,R*.5,X,Y,R),w=(o.bc||['150,225,255','255,150,200'])[i%2];q.addColorStop(0,`rgba(${w},${.10})`);q.addColorStop(.9,`rgba(${w},.16)`);q.addColorStop(1,`rgba(${w},0)`);x.fillStyle=q;x.fillRect(X-R,Y-R,2*R,2*R)}const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t};

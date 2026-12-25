// candles, flames, smoke, glass, fog overlay
import * as E from '../../kit/eng.js';
export const {THREE,V,cl,P,ss,eo,ei,mix,kf,r,cam,mesh,lathe}=E;
export const hsh=(i,s=0)=>{let h=Math.imul((Math.floor(i*8)|0)^0x9E3779B9,0x85EBCA6B)^Math.imul((Math.floor(s*8)|0)+0x7F4A7C15,0xC2B2AE35);h=Math.imul(h^(h>>>15),0x2C1B3C6D);h=Math.imul(h^(h>>>12),0x297A2D39);return((h^(h>>>15))>>>0)/4294967296};
export const NF=8,ga=x=>Math.exp(-x*x);
export const G={uFP:{value:Array.from({length:NF},()=>new THREE.Vector4(0,0,0,0))},uFC:{value:new THREE.Color(1,.50,.17)},uGrab:{value:null},uRes:{value:new THREE.Vector2(1920,1080)},uEnv:{value:null},uEnvI:{value:.5}};
export const setFl=b=>{const a=b.filter(q=>q[3]>.003);for(let i=0;i<NF;i++){const q=a[i];G.uFP.value[i].set(...(q||[0,-50,0,0]))}};
const NZ=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export {NZ};
// add candle-flame lighting to a standard material. table: candles throw round shadows under themselves. wax: subsurface glow
export const lit=(m,{table=0,wax=null,k=1}={})=>{m.onBeforeCompile=s=>{s.uniforms.uFP=G.uFP;s.uniforms.uFC=G.uFC;if(wax)Object.assign(s.uniforms,wax);
 s.vertexShader='varying vec3 vWp;'+(wax?'attribute float aD;varying float vD;':'')+'\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 vec4 wq=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wq=instanceMatrix*wq;
 #endif
 vWp=(modelMatrix*wq).xyz;${wax?'vD=aD;':''}`);
 const ph=m.isMeshPhongMaterial;s.fragmentShader=(ph?'#define roughnessFactor .42\n':'')+`varying vec3 vWp;uniform vec4 uFP[${NF}];uniform vec3 uFC;${wax?'varying float vD;uniform float uOwn,uTop;':''}
`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 a=vec3(0.);for(int i=0;i<${NF};i++){vec4 f=uFP[i];if(f.w<=.002)break;vec3 d=f.xyz-vWp;float l2=dot(d,d);vec3 D=d/sqrt(l2);float w=max(0.,(dot(wn,D)+${wax?'.55':'.12'})/${wax?'1.55':'1.12'});
 ${table?'float R=length(d.xz);w*=.25+.75*smoothstep(.17,.55,R);':''}
 ${wax?'if(length(d.xz)<.24)w=0.;':''}
 vec3 rf=reflect(-normalize(cameraPosition-vWp),wn);float sp=pow(max(dot(rf,D),0.),mix(220.,8.,sqrt(roughnessFactor)))*(1.-roughnessFactor);
 a+=f.w*(diffuseColor.rgb*w*${wax?'.55':'1.'}/(l2*1.6+.10)+vec3(${table?'.5':'.35'})*sp/(l2*.6+.3));}
 totalEmissiveRadiance+=a*uFC*${(k*.62).toFixed(3)};
 ${wax?`float d=max(vD,0.);vec3 g=vec3(exp(-d/.34),exp(-d/.17)*.60,exp(-d/.075)*.36);totalEmissiveRadiance+=uOwn*g*(1.15+.25*sin(vWp.y*9.+vWp.x*7.));`:''}}`)};m.customProgramCacheKey=()=>'lit'+table+(wax?1:0)+k;return m};
// ---------- candle: lathe-like body with rim, melt pool, drips
export class Candle{constructor(par,{x=0,z=0,h=.8,R=.17,seed=1,col='#efe2c8'}){this.x=x;this.z=z;this.h=h;this.R=R;this.seed=seed;this.g=new THREE.Group();this.g.position.set(x,0,z);par.add(this.g);
  const NU=88,prof=[];// [radiusFactor, y, isOuter]
  prof.push([1.0,0]);for(let i=1;i<=46;i++)prof.push([1,h*((i/46)**1.0)*.965]);for(let i=1;i<=9;i++){const a=i/9*Math.PI*.62;prof.push([1-.085*(1-Math.cos(a)),h*.965+.0+.030*Math.sin(a)])}
  const yr=prof[prof.length-1][1];for(let i=1;i<=7;i++){const f=i/7;prof.push([mix(prof[55][0],.80,ss(f)),mix(yr,h-.045,ss(f))])}prof.push([.5,h-.048],[.0,h-.048]);
  const dr=[];const nd=7+Math.floor(hsh(seed,1)*3);for(let k=0;k<nd;k++)dr.push({a:k/nd*6.283+hsh(seed,k+2)*.8,l:(.14+.74*hsh(seed,k+20)**1.3)*h,w:.105+.05*hsh(seed,k+40),t:.021+.012*hsh(seed,k+60)});
  const pos=[],aD=[],ix=[];const np=prof.length;for(let j=0;j<np;j++)for(let i=0;i<=NU;i++){const a=i/NU*Math.PI*2;let[f,y]=prof[j];let q=R*f;const o=f>.93||j<57;
    if(j<58){let b=.004*Math.sin(a*3+seed*2+y*3)+.003*Math.sin(a*7+seed+y*11)+.0022*Math.sin(y*37+a*2+seed);for(const d of dr){let da=Math.atan2(Math.sin(a-d.a),Math.cos(a-d.a));const ye=h-d.l;const s=(y-ye)/.05;const w=d.w*(1+.55*ga((y-ye-.02)/.04));const th=d.t*(.62+.55*ga((y-ye-.018)/.032)+.15*Math.sin(y*40+d.a));const m=s>=0?1:Math.sqrt(Math.max(0,1-(s*1.6)**2));if(s>-.7)b+=th*m*Math.exp(-((da/w)**4))}q+=b;const base=Math.exp(-y/.022);q+=base*(.022+.010*Math.sin(a*3+seed*5)+.006*Math.sin(a*5+seed))}
    if(j>=47&&j<64)y+=.010*Math.sin(a*2+seed*3)+.006*Math.sin(a*5+seed);
    pos.push(Math.cos(a)*q,y,-Math.sin(a)*q);aD.push(j<47?h-y:Math.min(h-y,.02))}
  for(let j=0;j<np-1;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;ix.push(a,b,d,a,d,c)}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('aD',new THREE.Float32BufferAttribute(aD,1));ge.setIndex(ix);ge.computeVertexNormals();{const n=ge.attributes.normal;for(let j=0;j<np;j++){const a=j*(NU+1),b=a+NU;const m=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,m.x,m.y,m.z);n.setXYZ(b,m.x,m.y,m.z)}}
  this.wu={uOwn:{value:1},uTop:{value:h}};this.m=lit(new THREE.MeshStandardMaterial({color:col,roughness:.42,envMapIntensity:.55}),{wax:this.wu});this.b=mesh(ge,this.m,[0,0,0],this.g);
  this.pm=new THREE.MeshStandardMaterial({color:'#f2dcb0',roughness:.04,transparent:true,opacity:.62,envMapIntensity:1.6,emissive:'#ff9a3a',emissiveIntensity:.5});this.pool=mesh(new THREE.CircleGeometry(R*.845,64).rotateX(-Math.PI/2),this.pm,[0,h-.020,0],this.g,0);
  // wick
  const wc=new THREE.CatmullRomCurve3([V(0,h-.05,0),V(.002,h+.02,0),V(.006,h+.065,.002),V(.020,h+.098,.004)]);this.wk=mesh(new THREE.TubeGeometry(wc,24,.0085,10),new THREE.MeshStandardMaterial({color:'#17110d',roughness:.95}),[0,0,0],this.g);
  this.em=new THREE.MeshBasicMaterial({color:'#ff5a14',transparent:true,toneMapped:false});this.emb=mesh(new THREE.SphereGeometry(.0125,16,12).scale(.85,1.5,.85),this.em,[.0185,h+.092,.004],this.g,0);
  this.wt=[x+.012,h+.080,z];
  this.fl=flameMesh(par);this.gl=E.glow(par,'#ff8a34',1.9,[x,h+.24,z],.0);this.gl.renderOrder=6;this.gl2=E.glow(par,'#ffb060',.62,[x,h+.24,z],0);this.gl2.renderOrder=6;this.sm=smokeMesh(par)}
 // s: flame state from flame()   ; returns light entry
 set(s,t,o={}){const{x,z,h}=this;const I=s.I;this.wu.uOwn.value=I*(o.own??1);this.pm.emissiveIntensity=.55*I;const c=o.cool??0;
  setFlame(this.fl,s,t,[x,h+.045,z],this.seed,o.fs??1);const L=I*Math.min(1.2,s.h);this.gl.material.opacity=.16*L*(o.glow??1);this.gl2.material.opacity=.22*L*(o.glow??1);this.gl.position.y=this.gl2.position.y=h+.1+.17*s.h;
  const e=s.ember;this.emb.visible=e>.01;this.em.color.setRGB(1.7*e,.46*e**1.6,.07*e*e);this.em.opacity=Math.min(1,e*2);
  setSmoke(this.sm,this.wt,t-s.tout,o.wind??0,s.tout<1e8&&t>s.tout,this.seed,o.smoke??1);
  return[x+s.bx*.1,h+.07+.17*s.h,z,L*(1+.05*Math.sin(t*11+this.seed*4)+.04*Math.sin(t*17.3+this.seed))]}
 get vis(){return this.g.visible}set vis(v){this.g.visible=v;if(!v)for(const k of['fl','gl','gl2','sm'])this[k].visible=false}}
// flame life. tout: moment it dies, tin: (re)ignition time, warn: how long it struggles
export const flame=(t,tout=1e9,{warn=.9,tin=-1e9,press=0}={})=>{const a=P(t,tout-warn,warn);let h=1,I=1,lift=0,blue=0,bx=0,jit=0;if(t<tin){return{I:0,h:0,lift:0,blue:0,bx:0,jit:0,ember:0,tout:1e9}}
 if(t<tin+.6){const u=t-tin;h=E.el(t,tin,13,6);h=Math.max(.05,h);I=Math.min(1,u/.08)*(1+.5*ga((u-.12)/.08))}
 if(a>0){jit=ss(cl(a*2.2));h*=mix(1,.40,ss(cl(a*1.25)))*(1+.16*jit*Math.sin(t*37+tout)+.09*jit*Math.sin(t*61));I*=mix(1,.62,a);bx=jit*(.55*Math.sin(t*23+tout*3)+.30*Math.sin(t*41));blue=ss(P(a,.45,.55));const z=P(t,tout-.17,.17);lift=ei(z)*.42;h*=1-.55*z;I*=1-ei(z)*.97}
 if(t>=tout)I=h=0;h*=1-.35*press;return{I,h,lift,blue,bx,jit,press,ember:t<tout?0:Math.exp(-(t-tout)/1.1)*(1+.12*Math.sin(t*21)),tout}};
const flV=`varying vec2 u;uniform vec3 uP;uniform float uS;void main(){u=vec2(uv.x-.5,uv.y*1.5-.18);vec3 rt=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 w=uP+rt*(u.x*.62*uS)+vec3(0.,u.y*.46*uS,0.);vec4 m=viewMatrix*vec4(w,1.);m.z+=.12;gl_Position=projectionMatrix*m;}`;
const flF=`varying vec2 u;uniform float uT,uI,uH,uL,uB,uBl,uSd,uJ,uPr;uniform float uDim;
#include <common>
void main(){float X=u.x*.62/.46;float y0=u.y-uL;float H=max(uH,.04);float y=y0/H; // units: flame height
 float yy=clamp(y,0.,1.4);
 float sw=.018*sin(uT*2.3+uSd*7.)+.013*sin(uT*5.1+uSd*3.-yy*2.)+.006*sin(uT*9.7-yy*5.+uSd);float x=X-(sw*yy*yy*1.6+uB*.16*yy*yy)*H-.020*(1.-smoothstep(0.,.35,yy));
 x+=uJ*.030*sin(yy*9.-uT*46.+uSd)*yy;
 float W0=.165*(1.+.55*uPr+.32*(1.-H))*sqrt(H)*(1.+.03*sin(uT*7.+uSd*5.));
 float stretch=1.+.045*sin(uT*3.1+uSd*11.)+.03*sin(uT*6.7+uSd);float q=y/stretch;
 float a=clamp(q+.055,0.,1.2);float w=W0*pow(a,.52)*max(0.,1.-pow(clamp(a/1.055,0.,1.),1.55))/.50;
 float rr=abs(x)/max(w,.0005);float body=sqrt(max(0.,1.-rr*rr));
 float edge=1.-smoothstep(.55,1.12,rr); if(w<.0006)edge=0.;
 float inside=smoothstep(-.055,.03,q)*(1.-smoothstep(.84,1.05,q));
 // luminous soot zone: starts above the wick, wraps around the dark cone
 float cone=smoothstep(.0,1.,length(vec2(x/(W0*.62),(q-.10)/.27)));
 float lum=smoothstep(.06,.42,q+.10*rr*rr)*mix(.18,1.,cone)*(1.-.45*uBl);
 float e=pow(body,.95)*lum*edge*inside*(1.-.35*smoothstep(.7,1.,q));
 float ax=1.-.55*pow(clamp(q,0.,1.),1.6);vec3 c=vec3(1.,.36,.05)*smoothstep(0.,.45,e)*1.05+vec3(1.,.60,.15)*smoothstep(.16,.80,e)*1.35+vec3(1.,.80,.42)*smoothstep(.50,1.,e)*1.7*ax;
 // orange veil near wick
 c+=vec3(.95,.34,.09)*.38*edge*inside*body*(1.-lum)*smoothstep(.02,.2,q);
 // blue cup
 float sh=smoothstep(.25,.93,rr)*(1.-smoothstep(.93,1.10,rr))+.28*edge;float bl=sh*(1.-smoothstep(.02,.34+.5*uBl,q))*smoothstep(-.075,.0,q);
 c+=vec3(.05,.20,1.)*bl*(1.15+uBl*.4)*inside+vec3(.06,.22,.9)*uBl*edge*body*inside*.22;
 // soft outer glow hugging the shape
 float dx=max(0.,abs(x)-w*.92),dy=max(0.,max(-.02-q,q-.96));float g=exp(-(dx*dx*170.+dy*dy*H*H*45.+dx*5.+dy*H*3.5));c+=vec3(1.,.38,.08)*g*.17*(1.-uBl*.7)*smoothstep(-.17,.0,u.y);
 c*=uI*uDim; if(max(c.r,c.b)<.002)discard;
 float al=clamp(max(max(c.r,c.g),c.b)*.9,0.,1.);gl_FragColor=vec4(c,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function flameMesh(par){const m=new THREE.ShaderMaterial({uniforms:{uP:{value:V()},uS:{value:1},uT:{value:0},uI:{value:1},uH:{value:1},uL:{value:0},uB:{value:0},uBl:{value:0},uSd:{value:0},uJ:{value:0},uPr:{value:0},uDim:{value:1}},vertexShader:flV,fragmentShader:flF,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});const o=new THREE.Mesh(new THREE.PlaneGeometry(1,1,1,1),m);o.frustumCulled=false;o.renderOrder=5;par.add(o);return o}
export const setFlame=(o,s,t,p,sd=0,S=1,dim=1)=>{o.visible=s.I>.01;if(!o.visible)return;const u=o.material.uniforms;u.uP.value.set(...p);u.uS.value=S;u.uT.value=t;u.uI.value=s.I;u.uH.value=s.h;u.uL.value=s.lift;u.uB.value=s.bx;u.uBl.value=s.blue;u.uSd.value=sd;u.uJ.value=s.jit;u.uPr.value=s.press||0;u.uDim.value=dim};
// ---------- smoke: a sheet of silky filaments (streak lines) evaluated analytically
const NFm=80,NS=190;let smG;const smGeo=()=>{if(smG)return smG;const a=[],ix=[];for(let i=0;i<NFm;i++)for(let j=0;j<NS;j++){a.push(i/(NFm-1)-.5,j/(NS-1),hsh(i,3));if(j<NS-1){const k=i*NS+j;ix.push(k,k+1)}}smG=new THREE.BufferGeometry();smG.setAttribute('position',new THREE.Float32BufferAttribute(a,3));smG.setIndex(ix);return smG};
export function smokeMesh(par){const m=new THREE.ShaderMaterial({uniforms:{uP:{value:V()},uA:{value:0},uW:{value:0},uSd:{value:0},uO:{value:1},uH:{value:1.7},uC:{value:new THREE.Color('#cfd6e2')}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform vec3 uP;uniform float uA,uW,uSd,uO,uH;varying float vA;
 void main(){float o=position.x,q=position.y,rn=position.z;float life=3.4;float a=q*life;float born=uA-a;
  float y=uH*(1.-exp(-a*.62))*1.15;float g=smoothstep(.02,.48,q);float am=.008+.20*g*(.45+.55*g);float ph=born*2.0+uSd*9.;
  float x=am*(sin(y*7.5-ph*1.6)+.60*sin(y*13.-ph*2.3+o*1.5)+.34*sin(y*23.-ph*3.1+o*2.6));
  float w=.009+.20*g*g+.07*g;x+=o*w*(1.0+1.3*sin(y*6.1-ph*1.3+1.));x+=uW*a*a*.10;
  float z=o*w*1.2*cos(y*5.-ph)+am*.8*cos(y*8.-ph*1.4);y+=.050*g*sin(y*15.-ph*2.4+o*4.)+.10*g*o*sin(y*9.-ph*1.2);
  vA=uO*smoothstep(0.,.10,born)*exp(-max(born,0.)/2.4)*smoothstep(0.,.02,q)*pow(1.-q,1.1)*(.16+.55*smoothstep(0.,.3,g))*(1.-.45*g)*(.45+.9*rn);
  gl_Position=projectionMatrix*viewMatrix*vec4(uP+vec3(x,y,z),1.);}`,fragmentShader:`varying float vA;uniform vec3 uC;void main(){if(vA<.002)discard;gl_FragColor=vec4(uC*vA*.27,1.);}`});const o=new THREE.LineSegments(smGeo(),m);o.frustumCulled=false;o.renderOrder=7;o.visible=false;par.add(o);return o}
export const setSmoke=(o,p,age,wind,on,sd,op=1)=>{o.visible=!!on&&age<7.5&&op>0;if(!o.visible)return;const u=o.material.uniforms;u.uP.value.set(...p);u.uA.value=age;u.uW.value=wind;u.uSd.value=sd;u.uO.value=op};
// ---------- glass (refracts a half-res copy of the scene behind it)
export const glassMat=(o={})=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:o.back?THREE.BackSide:THREE.FrontSide,uniforms:{uFP:G.uFP,uGrab:G.uGrab,uRes:G.uRes,uEnv:G.uEnv,uEnvI:G.uEnvI,uTint:{value:new THREE.Color(o.tint||'#dff2f4')},uK:{value:o.k??.07},uOp:{value:1},uPow:{value:o.pow??2.2}},vertexShader:'varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec3 vN,vW;uniform vec4 uFP[${NF}];uniform sampler2D uGrab,uEnv;uniform vec2 uRes;uniform vec3 uTint;uniform float uK,uOp,uEnvI,uPow;
#include <common>
vec3 env(vec3 d,float b){vec2 q=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);return min(textureLod(uEnv,q,b).rgb,vec3(14.));}
void main(){vec3 N=normalize(vN),v=normalize(cameraPosition-vW);if(dot(N,v)<0.)N=-N;float nv=clamp(dot(N,v),0.,1.);float ed=pow(1.-nv,uPow);float F=.045+.955*pow(1.-nv,5.);
 vec3 R=reflect(-v,N);vec3 sp=env(R,2.)*uEnvI*(F*1.15+.02);
 for(int i=0;i<${NF};i++){vec4 f=uFP[i];if(f.w<.003)break;vec3 D=normalize(f.xyz-vW);float s=max(dot(R,D),0.);sp+=vec3(1.,.62,.26)*f.w*(pow(s,420.)*5.+pow(s,40.)*.10)*(.25+F*2.5);}
 ${o.back?`vec3 c=sp*.75+uTint*ed*.05;float a=clamp(ed*.25,0.,1.)*uOp;gl_FragColor=vec4(c*uOp,a);`:`
 vec3 nvw=mat3(viewMatrix)*N;vec2 uv=gl_FragCoord.xy/uRes-nvw.xy*vec2(.5625,1.)*uK*(.15+3.*ed);vec3 bg=texture2D(uGrab,clamp(uv,.002,.998)).rgb;
 float dk=mix(1.,.34,smoothstep(.45,.98,1.-nv));vec3 c=bg*uTint*dk;float a=clamp(smoothstep(.18,.72,1.-nv),0.,1.);a=max(a*.92,.05)*uOp;c=c*a+sp*uOp;gl_FragColor=vec4(c,a);`}
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
// solid glass (thick base, rods): always fully refracted
export const solidGlass=(o={})=>{const m=glassMat({k:o.k??.22,tint:o.tint,pow:1});m.fragmentShader=m.fragmentShader.replace('float a=clamp(smoothstep(.18,.72,1.-nv),0.,1.);a=max(a*.92,.05)*uOp;','float a=.96*uOp;c*=.62;');return m};
export const CUP={rt:.36,rb:.285,h:.98};
export const cupGeo=(()=>{const{rt,rb,h}=CUP,w=.016;const p=[];p.push([.0,0],[rb-.03,0],[rb-.008,.006],[rb,.028]);for(let i=1;i<=14;i++)p.push([mix(rb,rt,i/14),mix(.028,h-.008,i/14)]);p.push([rt+.001,h-.002],[rt-w*.5,h+.004],[rt-w,h-.002]);const out=lathe(p,128);const q=[];for(let i=0;i<=14;i++)q.push([mix(rt-w,rb-w-.004,i/14),mix(h-.004,.105,i/14)]);q.push([rb-w-.03,.082],[0,.078]);const inn=lathe(q,128);const b=lathe([[0,.002],[rb-.03,.002],[rb-.007,.008],[rb-.002,.028],[rb+.001,.07],[rb-.02,.080],[0,.076]],128);return{out,inn,b}})();
export class Cup{constructor(par){this.g=new THREE.Group();par.add(this.g);const add=(g,m,ro)=>{const o=new THREE.Mesh(g,m);o.renderOrder=ro;o.frustumCulled=false;o.userData.glass=1;this.g.add(o);return o};this.ms=[glassMat({back:1}),glassMat({back:1}),solidGlass({}),glassMat({k:.035}),glassMat({k:.05})];add(cupGeo.out,this.ms[0],10);add(cupGeo.inn,this.ms[1],11);add(cupGeo.b,this.ms[2],12);add(cupGeo.inn,this.ms[3],13);add(cupGeo.out,this.ms[4],14);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(CUP.rt-.008,.0085,12,128).rotateX(Math.PI/2),glassMat({k:.1,pow:.8}));rim.position.y=CUP.h;rim.renderOrder=15;rim.userData.glass=1;this.g.add(rim);this.ms.push(rim.material)}
 // lip = world position of the pouring lip, a = tilt toward +x (rad)
 pose(lip,a,z=0){const{rt,h}=CUP;const c=Math.cos(a),s=Math.sin(a);this.g.rotation.set(0,0,-a);this.g.position.set(lip[0]-(rt*c+h*s),lip[1]-(-rt*s+h*c),z);return this}
 up(p,ry=0){this.g.rotation.set(0,ry,0);this.g.position.set(...p)}
 op(v){for(const m of this.ms)m.uniforms.uOp.value=v}}
// ---------- render with half-res grab for refraction
const _b=new THREE.Box3(),_v=V();const gbox_=(os,c)=>{let a=1,b=1,d=0,e=0;for(const o of os){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const q=o.geometry.boundingBox;o.updateWorldMatrix(true,false);for(let i=0;i<8;i++){_v.set(i&1?q.max.x:q.min.x,i&2?q.max.y:q.min.y,i&4?q.max.z:q.min.z).applyMatrix4(o.matrixWorld).project(c);const x=(_v.x+1)/2,y=(_v.y+1)/2;a=Math.min(a,x);d=Math.max(d,x);b=Math.min(b,y);e=Math.max(e,y)}}a=cl(a-.11);b=cl(b-.16);d=cl(d+.11);e=cl(e+.16);return d>a&&e>b?[a,b,d,e]:null};
let RT;export const draw=(s,c=cam,grab=1)=>{const w=r.domElement.width,h=r.domElement.height;G.uRes.value.set(w,h);if(grab){if(!RT){RT=new THREE.WebGLRenderTarget(w>>1,h>>1,{type:THREE.HalfFloatType,generateMipmaps:false});G.uGrab.value=RT.texture}const hid=[];s.traverseVisible(o=>{if(o.userData.glass)hid.push(o)});if(!hid.length)return draw(s,c,0);for(const o of hid)o.visible=false;const sa=r.shadowMap.autoUpdate;G.uGrab.value=null;const bx=gbox_(hid,c);r.setRenderTarget(null);RT.scissorTest=false;RT.viewport.set(0,0,RT.width,RT.height);r.setRenderTarget(RT);r.setClearColor('#120b07',1);r.clear();r.setRenderTarget(null);if(bx){const X=Math.floor(bx[0]*RT.width),Y=Math.floor(bx[1]*RT.height);RT.scissor.set(X,Y,Math.ceil(bx[2]*RT.width)-X,Math.ceil(bx[3]*RT.height)-Y);RT.scissorTest=true}r.setRenderTarget(RT);r.clear();r.render(s,c);RT.scissorTest=false;r.setRenderTarget(null);G.uGrab.value=RT.texture;for(const o of hid)o.visible=true;r.shadowMap.autoUpdate=false;r.render(s,c);r.shadowMap.autoUpdate=sa}else{r.setRenderTarget(null);r.render(s,c)}};

// ---------- volumetric gas sequences (seq/<name>/NNN.jpg: B=alpha G=side light R=top light, sqrt coded), drawn on a plane that fills the sim camera
const TL2=new THREE.TextureLoader(),FC=new Map();const ftex=async(n,i)=>{const k=n+'/'+String(i).padStart(3,'0');if(FC.has(k)){const v=FC.get(k);FC.delete(k);FC.set(k,v);return v}let t;try{t=await TL2.loadAsync('seq/'+k+'.jpg')}catch(e){console.error('missing seq '+k);t=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true}t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.flipY=true;FC.set(k,t);if(FC.size>14){const o=FC.keys().next().value;FC.get(o).dispose();FC.delete(o)}return t};
export const COL={cool:{a:'#aeeeff',b:'#1a9cc8',s:'#074a6a'},warm:{a:'#ffd08a',b:'#ff7a2a',s:'#7a2408'},white:{a:'#f2f7ff',b:'#9fb6cf',s:'#4a5b70'}};
export class Fog{constructor(par,name,n,cp,cl_,fov,{ro=8,col='cool',dist=null}={}){this.name=name;this.n=n;const p=V(...cp),l=V(...cl_),d=dist||p.distanceTo(l);const f=l.clone().sub(p).normalize();const hh=2*d*Math.tan(fov*Math.PI/360);const C=COL[col];
  this.m=new THREE.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},mx:{value:0},op:{value:1},cA:{value:new THREE.Color(C.a)},cB:{value:new THREE.Color(C.b)},cS:{value:new THREE.Color(C.s)},uFP:G.uFP,uFl:{value:1},uB:{value:1},uK:{value:1},uX:{value:new THREE.Vector4(-9,9,-9,9)}},transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
   fragmentShader:`varying vec2 u;varying vec3 w;uniform sampler2D a,b;uniform float mx,op,uFl,uK,uB;uniform vec3 cA,cB,cS;uniform vec4 uFP[${NF}],uX;
#include <common>
void main(){if(w.x<uX.x||w.x>uX.y)discard;vec3 p=texture2D(a,u).rgb;if(mx>.001)p=mix(p,texture2D(b,u).rgb,mx);p=max(p-.012,0.);p*=p;float A=min(p.b*uK,1.)*op;if(A<.0015)discard;float k=op*min(uK,1./max(p.b,.001));float R=p.r*k,S=p.g*k;
 vec3 c=(cA*R*.62+cB*S*.42+cS*(A)*.30)*uB;if(uFl>0.){vec3 fl=vec3(0.);for(int i=0;i<${NF};i++){vec4 f=uFP[i];if(f.w<.003)break;vec2 d=f.xy-w.xy;fl+=vec3(1.,.52,.18)*f.w*exp(-dot(d,d)*7.)*.9;}c+=fl*A*uFl*(.35+.65*S/max(A,.02));}
 gl_FragColor=vec4(c,A);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});const o=this.o=new THREE.Mesh(new THREE.PlaneGeometry(hh*16/9,hh),this.m);const z=f.clone().negate(),x=V(0,1,0).cross(z).normalize(),y=z.clone().cross(x);o.matrixAutoUpdate=false;const M=new THREE.Matrix4().makeBasis(x,y,z);M.setPosition(p.clone().addScaledVector(f,d));o.matrix.copy(M);o.frustumCulled=false;o.renderOrder=ro;par.add(o);o.visible=false}
 async set(f,op=1,k=1){const o=this.o;if(op<=.002||f<0){o.visible=false;return}f=Math.min(f,this.n-1.001);const i=Math.floor(f),m=f-i;const u=this.m.uniforms;u.a.value=await ftex(this.name,i);if(m>.02){u.b.value=await ftex(this.name,Math.min(this.n-1,i+1));u.mx.value=m}else{u.b.value=u.a.value;u.mx.value=0}u.op.value=op;u.uK.value=k;o.visible=true}
 hide(){this.o.visible=false}}

// refraction copy for one half of a split screen (x,w in output pixels)
export const grabHalf=(s,c,x,w,h)=>{if(!RT){RT=new THREE.WebGLRenderTarget(r.domElement.width>>1,r.domElement.height>>1,{type:THREE.HalfFloatType,generateMipmaps:false})}G.uRes.value.set(r.domElement.width,r.domElement.height);const hid=[];s.traverseVisible(o=>{if(o.userData.glass)hid.push(o)});for(const o of hid)o.visible=false;G.uGrab.value=null;if(x==0){RT.scissorTest=false;RT.viewport.set(0,0,RT.width,RT.height);r.setRenderTarget(RT);r.setClearColor('#120b07',1);r.clear();r.setRenderTarget(null)}RT.viewport.set(x>>1,0,w>>1,h>>1);RT.scissor.set(x>>1,0,w>>1,h>>1);RT.scissorTest=true;r.setRenderTarget(RT);r.clear();r.render(s,c);r.setRenderTarget(null);RT.scissorTest=false;RT.viewport.set(0,0,RT.width,RT.height);G.uGrab.value=RT.texture;for(const o of hid)o.visible=true};

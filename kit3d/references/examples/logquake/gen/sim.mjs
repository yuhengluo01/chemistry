// 1000 balls: #0 the single "5级" ball, 31.. see groups. writes sim.bin (int16 pos*600,int8 quat) frames 30fps from t=7.6 to 20.5
import {createRequire} from 'module';import fs from 'fs';
const R=(await import('./node_modules/@dimforge/rapier3d-compat/rapier.mjs').catch(()=>import('./node_modules/@dimforge/rapier3d-compat/rapier.es.js'))).default;
await R.init();
export const RD=8,DP=1.6;
const prof=d=>{if(d>=RD+1.2)return 0;const u=d/RD;const y=-DP*(1-u*u);if(d>RD-1){const q=(d-(RD-1))/2.2;const a=-DP*(1-((RD-1)/RD)**2);return a*(1-q)*(1-q)*(1+q*.6)}return y};
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const w=new R.World({x:0,y:-55,z:0});const S=120;w.timestep=1/S;w.integrationParameters.numSolverIterations=6;
const vs=[],ix=[];const NR=70,NA=72;for(let i=0;i<=NR;i++)for(let j=0;j<NA;j++){const d=i/NR*16,a=j/NA*Math.PI*2;vs.push(d*Math.cos(a),prof(d),d*Math.sin(a))}
for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const a=i*NA+j,b=i*NA+(j+1)%NA,c=a+NA,d=b+NA;ix.push(a,b,c,b,d,c)}
w.createCollider(R.ColliderDesc.trimesh(new Float32Array(vs),new Uint32Array(ix)).setFriction(.6).setRestitution(.3));
// flat table: ring made of 4 boxes outside r=16 plus a deep floor
for(const[x,z,a,b]of[[-66,0,50.05,120],[66,0,50.05,120],[0,-66,120,50.05],[0,66,120,50.05]])w.createCollider(R.ColliderDesc.cuboid(a,5,b).setTranslation(x,-5,z).setFriction(.6).setRestitution(.3));
// corners between circle r16 and square: flat pads (thin) at y<=0 outside circle handled by trimesh ring extension
{const v=[],q=[];for(let j=0;j<NA;j++){const a=j/NA*Math.PI*2;v.push(16*Math.cos(a),0,16*Math.sin(a),24*Math.cos(a),0,24*Math.sin(a))}for(let j=0;j<NA;j++){const a=j*2,b=((j+1)%NA)*2;q.push(a,b,a+1,b,b+1,a+1)}w.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(q)).setFriction(.6).setRestitution(.3))}
const N=1000,B=[];const t0=7.6,t1=20.5;const spawn=[];const g=55;
// #0
spawn.push({t:7.60,p:[-12.15,2.35,2.25],v:[.5,-1,0]});
for(let i=1;i<=32;i++){const tl=12.72+.68*(i-1)/31;const h=16;const v0=10;const tf=(-v0+Math.sqrt(v0*v0+2*g*h))/g;const a=rnd()*6.283,d=3.2*Math.sqrt(rnd());spawn.push({t:tl-tf,p:[d*Math.cos(a),h-1.5+rnd(),d*Math.sin(a)-.5],v:[0,-v0,0]})}
for(let i=33;i<N;i++){const u=(i-33)/(N-34);const tl=15.74+2.3*(u*.92+.08*Math.sqrt(u));const h=24,v0=18;const tf=(-v0+Math.sqrt(v0*v0+2*g*h))/g;const a=rnd()*6.283,d=4.6*Math.sqrt(rnd());spawn.push({t:tl-tf,p:[d*Math.cos(a),h+rnd()*1.2,d*Math.sin(a)-1],v:[(rnd()-.5)*4,-v0,(rnd()-.1)*7]})}
const F=Math.round((t1-t0)*30)+1;const out=Buffer.alloc(F*N*10);let k=0;const ev=[];const pv=new Float32Array(N*3);
for(let s=0;s<=(F-1)*S/30;s++){const t=t0+s/S;
 for(let i=0;i<N;i++)if(!B[i]&&spawn[i].t<=t){const o=spawn[i];const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...o.p).setLinvel(...o.v).setAngvel(i?{x:rnd()*8-4,y:rnd()*8-4,z:rnd()*8-4}:{x:0,y:0,z:-3}).setLinearDamping(i?.12:.9).setAngularDamping(i?1.6:9).setCcdEnabled(true));w.createCollider(R.ColliderDesc.ball(.5).setFriction(.45).setRestitution(i?.28:.34).setDensity(1),b);B[i]=b}
 if(s%(S/30)==0){for(let i=0;i<N;i++){const o=(k*N+i)*10;if(!B[i]){out.writeInt16LE(32767,o);continue}const p=B[i].translation(),q=B[i].rotation();const c=v=>Math.max(-32000,Math.min(32000,Math.round(v*600)));out.writeInt16LE(c(p.x),o);out.writeInt16LE(c(p.y),o+2);out.writeInt16LE(c(p.z),o+4);[q.x,q.y,q.z,q.w].forEach((v,j)=>out.writeInt8(Math.round(v*127),o+6+j))}k++}
 w.step();let e=0,n=0;for(let i=0;i<N;i++)if(B[i]){const v=B[i].linvel();const d=Math.hypot(v.x-pv[i*3],v.y-pv[i*3+1]+g/S,v.z-pv[i*3+2]);if(d>3){e+=d;n++}pv[i*3]=v.x;pv[i*3+1]=v.y;pv[i*3+2]=v.z}ev.push([+t.toFixed(3),n,Math.round(e)])}
fs.writeFileSync('../sim.bin',out);fs.writeFileSync('../hits.json',JSON.stringify(ev.filter(e=>e[1])));
let inside=0,lo=0,mx=0,my=0;for(const b of B){const p=b.translation();const d=Math.hypot(p.x,p.z);if(d<12.5)inside++;if(p.y<-3)lo++;mx=Math.max(mx,d);my=Math.max(my,p.y)}
const p=B[0].translation();console.log(F,k,'inside',inside,'lost',lo,'maxd',mx,'top',my,'b0',p.x,p.y,p.z);

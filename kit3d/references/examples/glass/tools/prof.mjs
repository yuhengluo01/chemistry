import {open} from '../../../kit/cap.mjs';
const {p,close}=await open('glass');
const T=async(t,js)=>p.evaluate(async([t,js])=>{const D=window.DBG;const A=D.A,M=D.M,r=D.r;await D.frame(t);const px=new Uint8Array(4),gl=r.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const undo=new Function('A','M','r','D',js)(A,M,r,D);await D.frame(t);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const o=[];for(let i=0;i<3;i++){const a=performance.now();await D.frame(t+i*1e-3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);o.push(Math.round(performance.now()-a))}if(undo)undo();const F0=performance.now();await window.F(t);return [o.join('/'),Math.round(performance.now()-F0)]},[t,js]);
const L=process.argv.slice(2);
for(const s of L){const i=s.indexOf(':');console.log(s,await T(+s.slice(0,i),s.slice(i+1)))}
console.log(await p.evaluate(()=>[DBG.M.sh.nv,DBG.A.T.children.length]));
await close();

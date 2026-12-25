import {open} from '../../../kit/cap.mjs';
const {p,close}=await open('glass');
console.log(await p.evaluate(async()=>{const D=window.DBG,r=D.r,gl=r.getContext(),px=new Uint8Array(4);const tm=async()=>{const v=[];for(let i=0;i<4;i++){const a=performance.now();await D.frame(7.5);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);v.push(performance.now()-a)}return Math.round(Math.min(...v))};const o=['full '+await tm()];for(const c of D.A.sing.children){c.layers.set(5);o.push('without '+(c.geometry.index?.count/3)+' '+await tm());c.layers.set(0)}return o.join('\n')}));await close();

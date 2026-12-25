import {open} from '../../../kit/cap.mjs';import fs from 'fs';
const T=[0,3.9,4.6,7.5,9,13,15.2,18.6,22,27.5,32.5,34.5,36.5,40.8,43.5,45.5,48.6,53.4,60,63.5,67,69.5,71.9,73.4,74.3,75.4,79.4,83,84.3,87,89.2,92,94.2,97,99.5,102.2,104,107.9,110.6,112.5,113.66];
fs.mkdirSync('/tmp/gp',{recursive:true});
for(const[k,o]of[['a',T],['b',[...T].reverse()]]){const{p,close}=await open('glass');for(const t of o){const d=await p.evaluate(t=>window.F(t),t);fs.writeFileSync(`/tmp/gp/${t}_${k}.jpg`,Buffer.from(d.split(',')[1],'base64'))}await close()}

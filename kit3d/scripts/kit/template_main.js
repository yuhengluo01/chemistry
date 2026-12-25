// starting point for ep/<slug>/main.js: two shots, title, loop back to the first frame
import * as E from '../../kit/eng.js';const{THREE,V,r,cam,look,mesh,P,kf,el,eo}=E;
let S,ball,floor;const END=()=>window.DUR;
const reset=()=>{ball.visible=true;ball.scale.setScalar(1)};              // every shot starts from a clean state
const A=t=>{look(kf(t,[[0,[0,1.1,5]],[4,[.6,1.3,5.6]]]),[0,.8,0],32)};
const B=t=>{ball.scale.setScalar(.6+.4*el(t,2,14,5));look([0,2.4,6.5],[0,.6,0],30)};
E.start({topic:'知识点',hl:['关键词'],bloom:.25,warm:[0],
 init:async()=>{window.DUR=(await(await fetch('meta.json')).json()).dur;S=new THREE.Scene();S.environment=await E.hdr('studio_small_09');S.environmentIntensity=.6;S.background=E.backdrop(['#23424c','#0d181f','#040609']);E.sun(S,'#fff2e0',2.4,[-3,6,4],4);
  floor=mesh(new THREE.CircleGeometry(12,64),await E.pbr('wood_table_worn',4,4),[0,0,0],S,0);floor.rotation.x=-Math.PI/2;S.fog=new THREE.Fog('#0d181f',7,14);
  ball=mesh(new THREE.SphereGeometry(.8,96,64),new THREE.MeshPhysicalMaterial({color:'#c8371f',roughness:.2,clearcoat:1}),[0,.8,0],S)},
 frame:async t=>{reset();const D=END();(t<2?A:t<D-1?B:()=>A(t-D))(t);r.render(S,cam)},
 over:(x,t)=>{const D=END();x.globalAlpha=t<3?1-P(t,1.7,.3):P(t,D-.4,.35);if(x.globalAlpha>0){E.word(x,'[一句钩子]',960,190,150);E.word(x,'第二行？',960,350,104)}x.globalAlpha=1}});

// instanced ball molecules (N blue, H white, O red) sharing three InstancedMeshes per scene
import * as E from '../../kit/eng.js';const {THREE,V,hsh}=E;
const SG=new THREE.SphereGeometry(1,30,20);const q=new THREE.Quaternion(),e=new THREE.Euler(),v=V();
const SI=.940,CO=-.341;const H3=[0,1,2].map(k=>V(Math.cos(k*2.0944)*SI,CO,Math.sin(k*2.0944)*SI));
const T4=[V(0,1,0),V(.943,-.333,0),V(-.471,-.333,.816),V(-.471,-.333,-.816)];const W2=[V(.79,-.61,0),V(-.79,-.61,0)];
export class Mols{constructor(par,n=900,o={}){const M=(c,em,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:.2,metalness:0,emissive:em,emissiveIntensity:o.em??.25,envMapIntensity:o.env??1.5,...x});this.mN=M('#1f5fff','#1238c8');this.mH=M('#f2f6ff','#7f8ea8');this.mO=M('#f0301f','#a01408');this.mP=M('#ff3fa8','#ff1f86');
  this.N=E.pts(n,this.mN,par,SG);this.H=E.pts(n*3,this.mH,par,SG);this.O=E.pts(n,this.mO,par,SG);for(const m of[this.N,this.H,this.O]){m.castShadow=!!o.sh;m.receiveShadow=!!o.sh}this.b()}
 b(){this.kn=this.kh=this.ko=0}end(){E.fin(this.N,this.kn);E.fin(this.H,this.kh);E.fin(this.O,this.ko)}
 _at(m,k,p,s){E.put(m,k,p[0],p[1],p[2],s)}
 R(r){return Array.isArray(r)?q.setFromEuler(e.set(r[0],r[1],r[2])):q.copy(r)}
 arms(L,p,s,d,rad){for(const h of L){v.copy(h).applyQuaternion(q).multiplyScalar(d*s);E.put(this.H,this.kh++,p[0]+v.x,p[1]+v.y,p[2]+v.z,rad*s)}}
 nh3(p,r,s=1){if(s<.001)return;this.R(r);E.put(this.N,this.kn++,...p,.56*s);this.arms(H3,p,s,.70,.34)}
 nh4(p,r,s=1){this.R(r);E.put(this.N,this.kn++,...p,.56*s);this.arms(T4,p,s,.72,.34)}
 h2o(p,r,s=1,k=2){if(s<.001)return;this.R(r);E.put(this.O,this.ko++,...p,.54*s);this.arms(W2.slice(0,k),p,s,.70,.34)}
 di(m,p,r,s){this.R(r);v.set(.42*s,0,0).applyQuaternion(q);const M=m=='N'?this.N:this.O;for(const g of[-1,1]){E.put(M,m=='N'?this.kn++:this.ko++,p[0]+g*v.x,p[1]+g*v.y,p[2]+g*v.z,.5*s)}}
 air(i,p,r,s){this.di(i%5==0?'O':'N',p,r,s)}}
export {H3,T4,W2,SG};

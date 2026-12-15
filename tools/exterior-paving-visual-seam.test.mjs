import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {makeExterior,roadY} from '../src/exterior-walk.mjs';
import {makeEastPublic,eastPublicRoute,eastPublicSeamX as seam,eastPublicAllowed,eastPublicFloor} from '../src/exterior-east-public.mjs';

const scene=new T.Scene();
const west=makeExterior(scene,[],{dressingLimit:seam});west.visible=true;
const east=makeEastPublic(scene);
const eastPaving=east.getObjectByName('人民大道东段 · 灰铺公共路面');
scene.updateMatrixWorld(true);
const uv=(o,x,y)=>{
 const r=new T.Raycaster(new T.Vector3(x,.235,-y),new T.Vector3(0,-1,0),0,.15).intersectObject(o);
 assert.ok(r.length,'missing geometry '+[x,y]);return r[0].uv;
};
const phase=(a,b,eps)=>assert.ok(Math.abs((a-b)-Math.round(a-b))<eps,'phase discontinuity '+[a,b]);
const rep=[(116-(-124))*Math.hypot(1,.23)/2.4,2.8];
for(const dy of [-22.85,-22.15,-21.45,-20.75,-20.05,-19.35,-18.65,-17.95,-17.25]){
 const y=roadY(seam)+dy;
 const a=uv(west,seam-.0002,y),b=uv(eastPaving,seam+.0002,y);
 phase(a.x*rep[0],b.x,.001);phase(a.y*rep[1],b.y,.001);
}
for(const y of [-126.7,-125.8,-124.9,-124,-123.1,-122.2]){
 const a=uv(eastPaving,50-.0002,y),b=uv(eastPaving,50+.0002,y);
 phase(a.x,b.x,.001);phase(a.y,b.y,.001);
}
for(const [x,y] of [[39,-90],[55,-87],[73,-83],[56,-121],[66,-116]]){
 const a=uv(eastPaving,x,y);
 phase(a.x,x/2.4,.0002);phase(a.y,y/2.4,.0002);
}
for(const x of [38.2,40.2,42.2,44.2,46.2,48.2]){
 const y=eastPublicRoute.find(([a])=>a>=x)[1]-.45;
 const dx=uv(eastPaving,x+.025,y).sub(uv(eastPaving,x,y)).multiplyScalar(40);
 const dy=uv(eastPaving,x,y+.025).sub(uv(eastPaving,x,y)).multiplyScalar(40);
 assert.ok(dx.x>.397&&dx.x<.66, 'unstable U repeat or backwards tiles');
 assert.ok(dx.y<.02&&dx.y>-.125, 'unstable skew along the texture');
 assert.ok(Math.abs(dy.x)<.001&&dy.y>.406&&dy.y<.420,'no widening across the footway');
}
const digest=createHash('sha256');
for(const o of east.children){
 const a=o.geometry.attributes.position.array;digest.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
 if(o.isInstancedMesh){const a=o.instanceMatrix.array;digest.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}
}
assert.equal(digest.digest('hex'),'aed75348a0be9e89ece04072c0695162efdb785d8147b9f265cd0c55caec6a56','all east street vertex positions and instance matrices equal the pre-patch scene');
const routes=createHash('sha256');
for(const r of [eastPublicRoute,[...eastPublicRoute].reverse()]){
 for(let i=1;i<r.length;i++){
  const [x,y]=r[i-1],[u,v]=r[i],n=Math.ceil(Math.hypot(u-x,v-y)/.05);
  for(let j=0;j<=n;j++){
   const a=x+(u-x)*j/n,b=y+(v-y)*j/n;
   routes.update(JSON.stringify([eastPublicAllowed(a,b),eastPublicFloor(a,b)]));
  }
 }
}
assert.equal(routes.digest('hex'),'2753e67d6377ac102aafca6c479633e4d72105c71360f280045e3534ff12e6f2','both step-5 cm profiles bit-for-bit unchanged');
console.log('Actual paving meshes agree in repeat phase at both seams. UV derivative is bounded, and original road geometry and two-way elevation profiles are bitwise unchanged.');

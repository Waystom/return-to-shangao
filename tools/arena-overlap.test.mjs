import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {makeExteriorRoute,exteriorAllowed} from '../src/exterior-route.mjs';
import {COMMERCE_GYM_ROUTE} from '../src/exterior-commerce.mjs';
import {prepareArenaOverlap,prepareExteriorFitnessLegacy} from '../src/exterior-legacy-fitness.mjs';
const B=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=B.readUInt32LE(),meta=JSON.parse(B.toString('utf8',4,4+len)),faces=meta.blocks[45][0];
const off=4+4*Math.ceil(len/4)+40*meta.blocks.slice(0,45).reduce((n,a)=>n+a[0],0);
const raw=new Int32Array(B.buffer,B.byteOffset+off,faces*10),pos=new Float32Array(faces*9);
for(let j=0;j<faces;j++)for(let k=0;k<9;k+=3){
 pos[j*9+k]=raw[j*10+k]/1000;
 pos[j*9+k+1]=raw[j*10+k+2]/1000;
 pos[j*9+k+2]=-raw[j*10+k+1]/1000;
}
const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.BufferAttribute(pos,3));
assert.ok(prepareExteriorFitnessLegacy(geo,45,raw));
const initial=structuredClone(geo.groups),mt=new T.MeshBasicMaterial({side:T.DoubleSide}),o=new T.Mesh(geo,[mt]);
const damaged=raw.slice();damaged[15112*10-1]++;
assert.ok(!prepareArenaOverlap(geo,45,damaged)&&!prepareArenaOverlap(geo,44,raw));
const swap=prepareArenaOverlap(geo,45,raw);
const scene=new T.Group(),route=makeExteriorRoute(scene,undefined,{defer:null});
route.visible=true;
const move=(x,y,expected)=>{
 route.userData.update(x,y);
 const active=route.userData.arenaVisible();
 assert.equal(active,expected);swap(active);
 assert.equal(geo.groups[0].start,expected?15112*3:0);
 assert.equal(geo.groups[0].count+geo.groups[0].start,initial[0].count);
 assert.deepEqual(geo.groups.slice(1),initial.slice(1));
};
move(0,-120,false);move(-204.24,91.5,true);move(-360,730,false);move(-204.24,91.5,true);
const rays=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const facesAt=(x,y,h,d)=>{
 rays.set(new T.Vector3(x,h,-y),d);return rays.intersectObject(o).map(p=>p.faceIndex);
};
const sight=new T.Vector3(0,.11,1).normalize();
swap(false);const old=facesAt(-204.24,91.5,1.75,sight);assert.ok(old[0]<15112);
swap(true);assert.deepEqual(facesAt(-204.24,91.5,1.75,sight),old.filter(i=>i>=15112));
o.material=mt;assert.deepEqual(facesAt(-204.24,91.5,1.75,sight),old);o.material=[mt];
let checked=0;
for(let i=1;i<COMMERCE_GYM_ROUTE.length;i++){
 const [x,y]=COMMERCE_GYM_ROUTE[i-1],[u,v]=COMMERCE_GYM_ROUTE[i];
 for(let j=0;j<=10;j++){
  const a=x+(u-x)*j/10,b=y+(v-y)*j/10;
  assert.ok(exteriorAllowed(a,b));
  swap(false);const before=facesAt(a,b,1.75,down);
  swap(true);assert.deepEqual(facesAt(a,b,1.75,down),before);
  checked++;
 }
}
swap(false);assert.deepEqual(geo.groups,initial);
console.log('Original 72-bay hall hidden only while new hall visible. Entry rays untouched:',checked,'First obscuring face:',old[0]);

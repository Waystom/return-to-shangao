import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {smoothWestPavilionFascia} from '../src/exterior-walk.mjs';

const b=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=b.readUInt32LE(0),meta=JSON.parse(b.subarray(4,len+4));
const start=4+4*Math.ceil(len/4)+40*meta.blocks.slice(0,5).reduce((s,[n])=>s+n,0);
const raw=new Int32Array(b.buffer,b.byteOffset+start,481100);
const before=new Float32Array(432990);
for(let j=0;j<48110;j++)for(let v=0;v<3;v++){
 const r=j*10+v*3,p=j*9+v*3;
 before.set([raw[r]/1000,raw[r+2]/1000,-raw[r+1]/1000],p);
}
const after=before.slice(),keep=raw.slice();
assert.equal(smoothWestPavilionFascia(after,raw),true);
assert.deepEqual(raw,keep,'original collision input is not mutated');
assert.deepEqual(after.subarray(0,36108*9),before.subarray(0,36108*9));
assert.deepEqual(after.subarray(36216*9),before.subarray(36216*9),'other wing, pier-cap repair, round pavilion and wall unchanged');
const along=(x,z)=>x-.146*z,kind=(p,i)=>p[i]-p[i+2]*.146;
const caps=[];
for(let b=0;b<3;b++){
 const start=(36108+36*b)*9;
 for(let i=start;i<start+216;i+=3){ // masonry and glass plan positions untouched
  assert.equal(before[i],after[i]);assert.equal(before[i+2],after[i+2]);
  if(before[i+1]===0)assert.equal(after[i+1],0,'brick footing stays put');
  assert.ok(Math.abs(after[i+1]-before[i+1])<=.100,'painted façade no wholesale relocation');
 }
 const old=before.slice(start+216,start+324),newer=after.slice(start+216,start+324);
 const xs=Array.from({length:36},(_,i)=>kind(old,3*i)),mid=(Math.min(...xs)+Math.max(...xs))*.5;
 const ends=(p,east)=>Array.from(new Set(xs.flatMap((x,j)=>east===(x>mid)?[p.slice(j*3,j*3+3).join(',')]:[]))).sort();
 caps.push({oldNear:ends(old,true),oldFar:ends(old,false),near:ends(newer,true),far:ends(newer,false)});
}
assert.deepEqual(caps[0].near,caps[0].oldNear,'near photographed anchor profile exact');
assert.deepEqual(caps[2].far,caps[2].oldFar,'terminal beyond cropped source unchanged');
for(let b=0;b<2;b++){assert.deepEqual(caps[b].far,caps[b+1].near,'two joined sides meet at identical XY and roof heights');}
const foil=(p)=>{
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(
  [36132,36168,36204].flatMap(t=>Array.from(p.subarray(9*t,9*(t+12)))),3));
 return new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
};
const frame=foil(after),norm=Math.hypot(1,.146);
let tested=0;
for(let t=0.03;t<.97;t+=.005){
 const from=(-21.334-.146*84.0),to=(-16.723-.146*83.30),ax=from+(to-from)*t;
 for(const d of [.08,.29,-.29]){
  const x=(ax+.146*(80.854-d))/(norm*norm),y=.146*x-80.854+d;
  assert.ok(Math.abs(along(x,-y)-ax)<1e-6);
  const cast=new T.Raycaster(new T.Vector3(x,5.4,-y),new T.Vector3(0,-1,0),0,1);
  assert.ok(cast.intersectObject(frame).length>0,'joined eaves cover original width without slit');
  tested++;
 }
}
assert.ok(tested>=550);
for(const i of [36108,36240,35784]){
 const edited=raw.slice(),safe=before.slice();edited[10*i]++;
 assert.equal(smoothWestPavilionFascia(safe,edited),false);
 assert.deepEqual(safe,before,'fail closed if nearby source signature is no longer original');
}
console.log(tested+' roof queries across three photo-supported bays, exact joins and preserved terminal profiles.');

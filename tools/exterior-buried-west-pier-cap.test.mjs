import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {detailCampusFrontage} from '../src/exterior-walk.mjs';

const b=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const size=b.readUInt32LE(0),meta=JSON.parse(b.subarray(4,4+size));
const off=4+4*Math.ceil(size/4)+40*meta.blocks.slice(0,5).reduce((a,[n])=>a+n,0);
const raw=new Int32Array(b.buffer,b.byteOffset+off,10*48110);
const keep=raw.slice(),paint=new Uint8Array(9*48110);
const positions=()=>{
 const p=new Float32Array(9*48110);
 for(let i=0;i<48110;i++)for(let j=0;j<3;j++){
  const k=i*10+j*3,l=i*9+j*3;
  p.set([raw[k]/1000,raw[k+2]/1000,-raw[k+1]/1000],l);
 }
 return p;
};
const original=positions(),fixed=original.slice(),wrong=raw.slice();
assert.ok(detailCampusFrontage(new T.Scene(),fixed,paint,raw));
assert.deepEqual(raw,keep,'source used by collision must be untouched');
for(const row of [36540,42840,42852]){
 wrong[row*10]++;
 const other=positions(),colors=paint.slice();
 assert.ok(detailCampusFrontage(new T.Scene(),other,colors,wrong));
 for(let i=0;i<48110*9;i++)if(i<42852*9||i>=42864*9)
  assert.equal(fixed[i],other[i], 'all other rendered triangles retain original processing');
 assert.deepEqual(colors,paint,'same surface colors');
 assert.deepEqual(other.subarray(42852*9,42864*9),original.subarray(42852*9,42864*9),
  'different cap or masonry context keeps all original render geometry');
 wrong[row*10]--;
}
for(let i=42852*9;i<42864*9;i+=9){
 assert.notDeepEqual(original.subarray(i,i+3),original.subarray(i+3,i+6));
 assert.deepEqual(fixed.subarray(i,i+3),fixed.subarray(i+3,i+6));
 assert.deepEqual(fixed.subarray(i,i+3),fixed.subarray(i+6,i+9));
 assert.deepEqual(fixed.subarray(i,i+3),original.subarray(i,i+3));
}
const subset=(p)=>{
 const pieces=[[36504,36516],[36540,36552],[36564,36576],[38844,38868],[42840,42864]];
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(
  pieces.flatMap(([l,r])=>Array.from(p.subarray(9*l,9*r))),3));
 return new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
};
const A=subset(original),B=subset(fixed),wallY=x=>-80.854+.146*x;
const along=(object,x,h,side)=>{
 const z=-(wallY(x)+1.25*side);
 const hit=new T.Raycaster(new T.Vector3(x,h,z),new T.Vector3(0,0,side),0,2.5).intersectObject(object)[0];
 return hit?1.25-hit.distance:NaN;
};
let samples=0;
for(const side of [-1,1])
 for(let x=-35.45;x<-34.94;x+=.028){
  for(let h=2.311;h<2.430;h+=.022){
   assert.ok(along(A,x,h,side)>.39,'original mid-wall protrusion exists');
   const d=along(B,x,h,side);
   assert.ok(d>.238&&d<.247,'same solid brick body, no visible hole after removing redundant lower cap');
   samples++;
  }
  for(const h of [.20,.99,1.14,1.60,2.14,2.64,2.81]){
   assert.equal(along(A,x,h,side),along(B,x,h,side),'original masonry or low-fence surface untouched');
  }
 }
assert.ok(samples>=200);
console.log(samples+' rays from both sides confirm the solid wall remains; only 12 redundant render triangles collapse.');

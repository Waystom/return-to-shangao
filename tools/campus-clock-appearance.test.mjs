import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {correctCampusClockAppearance as finish} from '../src/campus-clock-appearance.mjs';
const n=43444,fixture=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const m=fixture.readUInt32LE(0),off=4+(m+3&~3),data=new Int32Array(fixture.buffer,fixture.byteOffset+off,n*10);
const spec=JSON.parse(fixture.subarray(4,4+m).toString());assert.equal(spec.blocks[0][0],n);
const pos=new Float32Array(n*9),c=new Uint8Array(n*9),k=new Uint8Array(n*3);
for(let j=0;j<n;j++){
 const v=spec.mats[data[j*10+9]];
 for(let a=0;a<3;a++) {
  const i=j*9+a*3,r=j*10+a*3;
  pos.set([data[r]/1000,data[r+2]/1000,-data[r+1]/1000],i);
  c.set(v.slice(0,3).map(x=>Math.floor(x*255)),i);k[j*3+a]=v[3];
 }
}
const g=new T.BufferGeometry();
g.setAttribute('position',new T.BufferAttribute(pos,3));
g.setAttribute('color',new T.BufferAttribute(c,3,true));
g.setAttribute('kind',new T.BufferAttribute(k,1));
const pp=pos.slice(),cc=c.slice(),kk=k.slice(),fixtureCopy=data.slice(),mut=data.slice();
mut[3000]+=1;
assert.equal(finish(g,1,data),false);assert.equal(finish(g,0,mut),false);
assert.deepEqual(pos,pp);assert.deepEqual(c,cc);assert.deepEqual(k,kk);
assert.equal(finish(g,0,data),true);assert.deepEqual(data,fixtureCopy);
const first=30760,bakedEnd=first+1068,matEnd=first+2820;
let oldDisk=0,newHighlights=0,unaffected=0;
for(let j=0;j<n;j++){
 const p=j*9;const p0=Array.from(pp.subarray(p,p+9));
 const expected=j>=first+120&&j<bakedEnd,mats=j>=bakedEnd&&j<matEnd;
 assert.deepEqual(Array.from(pos.subarray(p,p+9)),expected?[...p0.slice(0,3),...p0.slice(0,3),...p0.slice(0,3)]:p0);
 if(expected)oldDisk++;
 if(mats){assert.equal(k[j*3],0);newHighlights++;}
 else {assert.deepEqual(c.subarray(p,p+9),cc.subarray(p,p+9));assert.deepEqual(k.subarray(j*3,j*3+3),kk.subarray(j*3,j*3+3));}
 if(!expected&&!mats)unaffected++;
}
assert.equal(oldDisk,948);assert.equal(newHighlights,1752);assert.equal(unaffected,40744);
console.log('948 disc triangles hidden after route load; 1752 raised marks/hands recolored in place; 40744 including crown, axle and other faces exact; raw unchanged; unrelated block and modified signature fail closed.');

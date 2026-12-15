import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {courtyardLampBoxes,courtyardLampMask} from '../src/courtyard-lamps.mjs';

const blob=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const length=blob.readUInt32LE(0),{blocks}=JSON.parse(blob.subarray(4,4+length));
const off=4+Math.ceil(length/4)*4+4*10*blocks.slice(0,6).reduce((total,[n])=>total+n,0);
const original=new Int32Array(blob.buffer,blob.byteOffset+off,blocks[6][0]*10);
const keep=courtyardLampMask(6,original);
assert.ok(keep);assert.equal(keep.length,(3288-4*180)*3);
const expected=[264,468,1848,2052];
for(let t=0,i=0;t<3288;t++){
 if(expected.some(a=>t>=a&&t<a+180))continue;
 assert.equal(keep[i++],3*t);assert.equal(keep[i++],3*t+1);assert.equal(keep[i++],3*t+2);
}
assert.equal(courtyardLampMask(12,original),null);
assert.equal(courtyardLampMask(6,original.subarray(10)),null);
for(const [i,value] of [[264*10+9,255],[264*10,100000]]){
 const unknown=original.slice();unknown[i]=value;assert.equal(courtyardLampMask(6,unknown),null);
}
const [frame,panels]=courtyardLampBoxes();
assert.equal(frame.length,16);assert.equal(panels.length,192);
for(const [x,y,z,w,h,d] of [...frame,...panels]) {
 assert.ok(y-h/2>-.00001&&y+h/2<=4.051);
 assert.ok(Math.abs(Math.abs(x)-14.04)+w/2<=.33600001);
 assert.ok(Math.min(Math.abs(z-17.12),Math.abs(z-25.82))+d/2<=.33600001);
}
console.log('Four exact legacy lamps visually swapped; the rest of the world index, lamp envelopes, and original collision source are preserved.');

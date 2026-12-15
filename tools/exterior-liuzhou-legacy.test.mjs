import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {prepareExteriorParkLegacy,LEGACY_PARK_RANGES} from '../src/exterior-legacy-park.mjs';

const bin=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=bin.readUInt32LE(),meta=JSON.parse(bin.toString('utf8',4,4+len));
const block=37,count=meta.blocks[block][0],offset=4+4*Math.ceil(len/4)+40*meta.blocks.slice(0,block).reduce((s,[n])=>s+n,0);
const raw=new Int32Array(bin.buffer,bin.byteOffset+offset,count*10);
const length=count*3+4800;
const mock=()=>new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(length*3),3));
const geometry=mock(),position=geometry.attributes.position;
assert.ok(prepareExteriorParkLegacy(geometry,block,raw));
assert.equal(geometry.index,null,'no extra global index');
assert.equal(geometry.attributes.position,position,'no patch writes the school vertices');
assert.equal(geometry.groups.length,5);
assert.equal(geometry.groups.reduce((sum,g)=>sum+g.count,0),length-5616*3);
assert.equal(geometry.groups.at(-1).start+geometry.groups.at(-1).count,length,'preserve trailing paint-subdivision data');
const drawn=i=>geometry.groups.some(({start,count})=>start<=3*i&&3*i<start+count);
for(const [a,b] of LEGACY_PARK_RANGES){
 assert.ok(!drawn(a)&&!drawn(b-1)&&drawn(a-1)&&drawn(b));
 for(let i=a;i<b;i++)for(let j=0;j<3;j++){
  const v=i*10+j*3;
  assert.ok(raw[v]>=119018&&raw[v]<=206355&&raw[v+1]>=-102422&&raw[v+1]<=-63083,
   'the legacy overlay must not touch the real school boundary or the north pavilion');
 }
}
const bad=raw.slice();bad[LEGACY_PARK_RANGES[2][0]*10]++;
const unknown=mock();assert.ok(!prepareExteriorParkLegacy(unknown,block,bad));
assert.deepEqual(unknown.groups,[]);
console.log('Four exact legacy ranges replaced only in district mode: 5,616 triangles omitted, intact nearby road / campus and paint buffers.');

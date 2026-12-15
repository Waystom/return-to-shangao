import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {LEGACY_FITNESS_RANGES as ranges,prepareExteriorFitnessLegacy as prep} from '../src/exterior-legacy-fitness.mjs';

const B=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const l=B.readUInt32LE(),m=JSON.parse(B.toString('utf8',4,4+l)),faces=m.blocks[45][0];
const off=4+4*Math.ceil(l/4)+40*m.blocks.slice(0,45).reduce((n,a)=>n+a[0],0);
const raw=new Int32Array(B.buffer,B.byteOffset+off,faces*10),pos=new Float32Array(faces*9);
for(let j=0;j<faces;j++)for(let k=0;k<9;k+=3){
 pos[j*9+k]=raw[j*10+k]/1000;
 pos[j*9+k+1]=raw[j*10+k+2]/1000;
 pos[j*9+k+2]=-raw[j*10+k+1]/1000;
}
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
for(const [first] of ranges){const wrong=raw.slice();wrong[first*10+7]++;assert.ok(!prep(g,45,wrong));}
assert.ok(!prep(g,44,raw)&&!prep(g,45,raw.subarray(10)));
assert.equal(g.groups.length,0);
assert.ok(prep(g,45,raw));
assert.deepEqual(g.groups,[{start:0,count:71544,materialIndex:0},{start:75630,count:14886,materialIndex:0},{start:93018,count:28728,materialIndex:0}]);
assert.equal(g.getAttribute('position').array,pos);
const mt=new T.MeshBasicMaterial(),o=new T.Mesh(g,mt);
const hidden=p=>ranges.some(([first,end])=>p.faceIndex>=first&&p.faceIndex<end);
const ray=(x,y,angle)=>new T.Raycaster(new T.Vector3(x,1.743,-y),new T.Vector3(Math.sin(angle),0,-Math.cos(angle)),0,80);
for(const yaw of [1.1,1.23,1.36,1.49,1.61]){
 const r=ray(-331.63772,197,yaw);
 const all=r.intersectObject(o),before=all.find(hidden);
 assert.ok(before&&before.distance<16.5);
 o.material=[mt];
 const exterior=r.intersectObject(o);
 assert.ok(exterior.every(p=>!hidden(p)));
 assert.deepEqual(exterior.map(p=>p.faceIndex),all.filter(p=>!hidden(p)).map(p=>p.faceIndex));
 o.material=mt;
 assert.deepEqual(r.intersectObject(o).map(p=>p.faceIndex),all.map(p=>p.faceIndex));
}
console.log('Exactly 2196 old triangles hidden in exterior material groups; benchmark rays confirm legacy road view and restored campus mesh.');

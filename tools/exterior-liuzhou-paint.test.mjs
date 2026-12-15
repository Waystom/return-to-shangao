import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {makeEastPublic,eastPublicEvidence} from '../src/exterior-east-public.mjs';

// A module-level ray test cannot detect the original campus pack covering the
// new paint. Sample the actual overlapping legacy geometry at the new crossing.
const data=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=data.readUInt32LE(),meta=JSON.parse(data.toString('utf8',4,4+len));
const position=[];
let off=4+4*Math.ceil(len/4);
for(let k=0;k<meta.blocks.length;k++){
 const [count,plant]=meta.blocks[k];
 if(plant||k===43){off+=count*40;continue}  // Exterior mode hides only legacy street batch 43.
 for(let i=0;i<count;i++,off+=40){
  const p=[];
  for(let j=0;j<3;j++)p.push([data.readInt32LE(off+j*12)/1000,data.readInt32LE(off+j*12+8)/1000,-data.readInt32LE(off+j*12+4)/1000]);
  if(p.some(v=>v[1]>.24||v[1]<-.45))continue;
  if(p.every(v=>v[0]<92)||p.every(v=>v[0]>108)||p.every(v=>v[2]<106)||p.every(v=>v[2]>115))continue;
  position.push(...p.flat());
 }
}
assert.ok(position.length>0);
const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(position,3));
const old=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));old.updateMatrixWorld(true);
const newer=makeEastPublic(new T.Scene());
newer.updateMatrixWorld(true);
const stripe=newer.getObjectByName('南支 · 既有横道（估建）');
assert.ok(stripe);
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,1);
let covered=0;
for(let i=3;i<17;i++)for(const dy of [-1.25,0,1.25]){
 const x=90.76+i*.995,y=eastPublicEvidence.crosswalkAxisY+dy;
 ray.ray.origin.set(x,.42,-y);
 const painted=ray.intersectObject(stripe)[0]?.point.y;
 const legacy=ray.intersectObject(old)[0]?.point.y;
 assert.ok(Number.isFinite(painted),'missing core stripe');
 if(legacy!==undefined){
  covered++;
  assert.ok(painted>legacy+.001,'original mesh hides crossing paint '+[x,y,painted,legacy]);
 }
}
assert.ok(covered>20,'samples must exercise the original overlay');
console.log(covered+' actual legacy-mesh overlap checks; new crossing paint stays on top.');

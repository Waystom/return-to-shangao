import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {vegetationPatches,fitVegetationPatch} from '../src/vegetation-spatial.mjs';
const raw=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const meta=JSON.parse(raw.toString('utf8',4,4+raw.readUInt32LE()));
let plants=0,patches=0;
for(const [name,rows] of Object.entries(meta.plants)){
 const list=rows.map(vals=>new T.Matrix4().set(vals[0],vals[2],-vals[1],vals[3],vals[8],vals[10],-vals[9],vals[11],-vals[4],-vals[6],vals[5],-vals[7],0,0,0,1));
 const partition=vegetationPatches(name,list);
 if(!name.startsWith('背景林')){
  assert.equal(partition.length,1);
  assert.equal(partition[0].list,list);assert.equal(partition[0].spatial,false);
  continue;
 }
 assert.equal(partition.length,18);
 assert.equal(new Set(partition.flatMap(x=>x.list)).size,list.length,'unique original transforms, never disappear');
 patches+=partition.length;plants+=list.length;
 for(const patch of partition){
  assert.ok(patch.spatial);
  assert.equal(new Set(patch.list.map(m=>[12,14].map(i=>Math.floor(m.elements[i]/160)).join(':'))).size,1);
 }
}
// Verify expanded bounds for a canopy whose transformed crown spans several bins.
const sections=vegetationPatches('背景林 · 大叶',[
 new T.Matrix4().makeRotationY(.733).scale(new T.Vector3(3,1.8,2)).setPosition(159,2,159),
 new T.Matrix4().makeRotationX(-.266).scale(new T.Vector3(3,2.7,1)).setPosition(182,1,164)
]);
const geo=new T.SphereGeometry(4,16,12).translate(-.2,5,.4);
for(const {list} of sections){
 const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),list.length);
 fitVegetationPatch(mesh,list);
 assert.ok(mesh.frustumCulled);
 const v=new T.Vector3(),attr=geo.attributes.position;
 for(const matrix of list)for(let i=0;i<attr.count;i++){
  v.fromBufferAttribute(attr,i).applyMatrix4(matrix);
  assert.ok(mesh.boundingBox.containsPoint(v)&&mesh.boundingSphere.containsPoint(v));
 }
}
console.log(plants+' original background transforms partitioned into '+patches+' culled cells, with tested geometry padding.');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {useCourtFloorShadows} from '../src/court-floor-shadows.mjs';

const b=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=b.readUInt32LE(0),meta=JSON.parse(b.subarray(4,len+4));
const offset=4+4*Math.ceil(len/4)+40*meta.blocks.slice(0,31).reduce((a,[n])=>a+n,0);
const raw=new Int32Array(b.buffer,b.byteOffset+offset,meta.blocks[31][0]*10);
const rawBefore=raw.slice();
const fresh=()=>{
 const geo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(17860*9),3));
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial());mesh.castShadow=true;mesh.receiveShadow=true;
 return mesh;
};
const mesh=fresh(),before=mesh.geometry,mat=mesh.material;
assert.ok(useCourtFloorShadows(mesh,31,raw));
assert.equal(mesh.geometry,before);
assert.equal(mesh.material,mat);
assert.equal(mesh.geometry.groups.length,0);
assert.equal(mesh.customDepthMaterial.depthPacking,T.RGBADepthPacking);
assert.equal(mesh.castShadow,true);assert.equal(mesh.receiveShadow,true);
assert.deepEqual(raw,rawBefore);
const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <clipping_planes_fragment>'};
mesh.customDepthMaterial.onBeforeCompile(shader);
const tops=[...shader.vertexShader.matchAll(/tri>=(\d+)&&tri<=(\d+)/g)].flatMap(([,a,b])=>[+a,+b]);
assert.deepEqual(tops,[2,3,14,15,1098,1099,2182,2183,10538,10539,10550,10551,11634,11635,12718,12719,13802,13803]);
assert.match(shader.vertexShader,/gl_VertexID\/3/);
assert.match(shader.fragmentShader,/if\(courtTop>\.5\)discard/);
for(const tri of tops){
 const [x,y,z,a,b,h,c,d,l,m]=raw.subarray(tri*10,tri*10+10);
 assert.ok([79,80].includes(m));assert.equal(z,h);assert.equal(z,l);
 assert.ok([82,84,120].includes(z));
 assert.ok(Math.abs((a-x)*(d-y)-(b-y)*(c-x))/2e6>200,
  'only wide upper slabs, not decorative pieces or painted stripes');
}
const changed=raw.slice();changed[(2*10)+1]++;
for(const [block,mask] of [[31,changed],[30,raw],[31,raw.subarray(10)]]){
 const other=fresh();assert.equal(useCourtFloorShadows(other,block,mask),false);
 assert.equal(other.customDepthMaterial,undefined);
}
const oldDepth=mesh.customDepthMaterial;
assert.equal(useCourtFloorShadows(mesh,31,raw),false);
assert.equal(mesh.customDepthMaterial,oldDepth);
const changedGeo=fresh();changedGeo.geometry.setIndex([0,1,2]);
assert.equal(useCourtFloorShadows(changedGeo,31,raw),false);
const incompatible={vertexShader:'#include <different_chunk>',fragmentShader:'#include <clipping_planes_fragment>'};
const original={...incompatible};oldDepth.onBeforeCompile(incompatible);
assert.deepEqual(incompatible,original);
console.log('Exactly 18 verified slab triangles omit self-casting, with source, camera geometry, receiveShadow and other casters unchanged.');

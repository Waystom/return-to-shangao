import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {useCampusEastWalkShadow} from '../src/campus-east-walk-shadow.mjs';

const b=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=b.readUInt32LE(0),meta=JSON.parse(b.subarray(4,len+4));
const offset=4+4*Math.ceil(len/4)+40*meta.blocks.slice(0,40).reduce((a,[n])=>a+n,0);
const raw=new Int32Array(b.buffer,b.byteOffset+offset,meta.blocks[40][0]*10);
const keep=raw.slice();
const fresh=()=>{
 const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(meta.blocks[40][0]*9),3));
 const m=new T.Mesh(g,new T.MeshStandardMaterial());m.receiveShadow=true;m.castShadow=true;return m;
};
const mesh=fresh(),before=mesh.geometry,mat=mesh.material;
assert.ok(useCampusEastWalkShadow(mesh,40,raw));assert.equal(mesh.geometry,before);assert.equal(mesh.material,mat);
assert.ok(mesh.castShadow&&mesh.receiveShadow);
assert.deepEqual(keep,raw);
assert.equal(mesh.customDepthMaterial.depthPacking,T.RGBADepthPacking);
const shader={vertexShader:'#include <project_vertex>',fragmentShader:'preserve the unchanged fragment code'};
mesh.customDepthMaterial.onBeforeCompile(shader);
assert.equal(shader.fragmentShader,'preserve the unchanged fragment code');
assert.match(shader.vertexShader,/gl_VertexID>=2382&&gl_VertexID<2388/);
for(const i of [794,795]){
 const [x,y,z,a,b,h,c,d,l,m]=raw.subarray(10*i,10*(i+1));
 assert.equal(z,54);assert.equal(h,54);assert.equal(l,54);assert.equal(m,47);
 assert.equal(Math.abs((a-x)*(d-y)-(b-y)*(c-x))/2e6,1113);
}
for(const which of [782,794]){
 const wrong=raw.slice();wrong[which*10+1]++;
 const m=fresh();assert.equal(useCampusEastWalkShadow(m,40,wrong),false);
 assert.equal(m.customDepthMaterial,undefined);
}
assert.equal(useCampusEastWalkShadow(fresh(),41,raw),false);
const indexed=fresh();indexed.geometry.setIndex([0,1,2]);
assert.equal(useCampusEastWalkShadow(indexed,40,raw),false);
const mounted=mesh.customDepthMaterial;assert.equal(useCampusEastWalkShadow(mesh,40,raw),false);
assert.equal(mesh.customDepthMaterial,mounted);
console.log('Only the original eastern path top (2 validated triangles) is clipped from the shadow pass, preserving original surface, curb, and caster/receiver flags.');

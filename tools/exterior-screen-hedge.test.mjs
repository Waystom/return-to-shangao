// Reproduce the actual source crop and shader leaf-card expansion in the old binary.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {makeExterior,roadY,exteriorPositionAllowed,prepareExteriorScreenPlanter} from '../src/exterior-walk.mjs';

const bin=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const length=bin.readUInt32LE(),m=JSON.parse(bin.subarray(4,4+length));
const block=m.blocks.findIndex(([,name])=>name==='黄杨|0');
const count=m.blocks[block][0],off=4+4*Math.ceil(length/4)+40*m.blocks.slice(0,block).reduce((n,[v])=>n+v,0);
const faces=new Int32Array(bin.buffer,bin.byteOffset+off,count*10);
const raw=new Float32Array(count*9),col=new Uint8Array(count*9);
const P=new T.Vector3(),Q=new T.Vector3(),R=new T.Vector3(),v=new T.Vector3(),u=new T.Vector3(),b=new T.Vector3();
for(let i=0;i<count;i++){
 const mid=m.mats[faces[10*i+9]],k=i*9;
 for(let j=0;j<3;j++){
  const a=i*10+j*3,n=k+j*3;
  raw[n]=faces[a]/1000;raw[n+1]=faces[a+2]/1000;raw[n+2]=-faces[a+1]/1000;
  col.set(mid.slice(0,3).map(t=>Math.floor(t*255)),n);
 }
 if(mid[3]!==8)continue;
 P.fromArray(raw,k);Q.fromArray(raw,k+3);R.fromArray(raw,k+6);
 v.copy(Q).sub(P);u.copy(R).sub(P);const len=v.length();
 if(len<=0)continue;
 u.addScaledVector(v,-u.dot(v)/len**2);const h2=u.length();
 if(h2<=.0001)continue;
 const limit=Math.min(len*1.84,.27);
 b.copy(P).add(Q).add(R).multiplyScalar(1/3);
 v.multiplyScalar(limit/len*.57);u.multiplyScalar(limit/h2);
 P.copy(b).sub(v).addScaledVector(u,-.333).toArray(raw,k);
 Q.copy(b).add(v).addScaledVector(u,-.333).toArray(raw,k+3);
 R.copy(b).addScaledVector(u,.667).toArray(raw,k+6);
}
const source=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(raw,3)).setAttribute('color',new T.BufferAttribute(col,3,true));
const leaf={geometry:source,material:new T.MeshStandardMaterial({vertexColors:true})};
const sampleScene=new T.Scene(),world=makeExterior(sampleScene,[{name:'黄杨',meshes:[leaf,leaf]}]);
const got=world.getObjectByName('照壁暗红矮篱 · 收在石槽内');
assert.ok(got?.isInstancedMesh,'reuse a single foliage batch');
assert.equal(got.count,44);
assert.equal(got.geometry.getAttribute('position'),source.getAttribute('position'),'keep shared base geometry and UV ordering');
assert.notEqual(got.geometry.getAttribute('color'),source.getAttribute('color'),'recolour only the screen hedge');
const wall=x=>-80.854+.146*x;
const bounds=Matrix=>{
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let leak=0;
 for(let i=0;i<Matrix.length;i++)for(let j=0;j<raw.length;j+=3){
  P.fromArray(raw,j).applyMatrix4(Matrix[i]);const d=P.z+wall(P.x);
  if(d>1.50||P.x<8.8||P.x>23.45)leak++;
  for(const [j,z] of [P.x,P.y,d].entries()){min[j]=Math.min(min[j],z);max[j]=Math.max(max[j],z)}
 }
 return {min,max,leak};
};
const old=[];
for(let x=9.16;x<23.32;x+=.405){
 const v=Math.sin(81*x);
 old.push(new T.Matrix4().makeRotationY(x*.81).scale(new T.Vector3(.867,.76+v*.043,.85)).setPosition(x,.283,-wall(x)+1.14));
}
const before=bounds(old);
assert.ok(before.leak>1000,'old full size crop would leak through the front and sides');
const matrices=[];
for(let i=0;i<got.count;i++){const a=new T.Matrix4();got.getMatrixAt(i,a);matrices.push(a);}
const after=bounds(matrices);
assert.equal(after.leak,0,'neither a front depth overhang nor a side plant may stick out');
assert.ok(after.min[0]>=8.8&&after.max[0]<=23.45);
assert.ok(after.min[2]>=.75&&after.max[2]<=1.45,'source vertices fit fully inside the stone ledge');
assert.ok(after.max[1]>.77&&after.max[1]<.842,'hedge remains below the plates, not pared down to bare stone');
// A long opaque box at leaf height could hide an otherwise correct batch.
const surrounding=[];
for(const o of world.children){
 if(o===got||!o.isInstancedMesh||o.geometry.type!=='BoxGeometry')continue;
 const mat=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion();
 for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,mat);mat.decompose(pos,rot,scale);
  const depth=pos.z+wall(pos.x);
  if(Math.abs(pos.x-16.095)<.01&&depth>.9&&depth<1.6&&scale.x>14&&scale.x<15)
   surrounding.push([pos.y,scale.y]);
 }
}
assert.ok(surrounding.some(([y,s])=>Math.abs(y+s/2-.3525)<.0001),'thin dark soil below hedge');
assert.ok(surrounding.every(([y,s])=>y+s/2<.37),'no opaque stand-in covering the front of the leaves');
assert.ok(exteriorPositionAllowed(17,roadY(17)+25.2),'render did not make the original outer walk blocked');
assert.ok(!exteriorPositionAllowed(17,wall(17)-.89),'render did not open the planter');
console.log('Old vs localized geometric overhang:',before,'→',after);


const facadeBlock=5,facadeCount=m.blocks[5][0],facadeOff=4+4*Math.ceil(length/4)+40*m.blocks.slice(0,5).reduce((n,[v])=>n+v,0);
const facade=new Int32Array(bin.buffer,bin.byteOffset+facadeOff,facadeCount*10);
const makeFront=()=>new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(facadeCount*9),3));
const front=makeFront();const pos=front.getAttribute('position');
assert.ok(prepareExteriorScreenPlanter(front,facadeBlock,facade));
assert.equal(front.getAttribute('position'),pos,'no writes to the campus scene source');
assert.equal(front.index,null,'no additional index or piece by piece mesh');
assert.deepEqual(front.groups,[{start:0,count:38436*3,materialIndex:0},{start:38844*3,count:(48110-38844)*3,materialIndex:0}]);
for(let i=38436;i<38844;i++){
 assert.equal(facade[10*i+9],(i-38436)%24<12?16:32);
 for(let j=0;j<3;j++){
  const k=i*10+j*3,x=facade[k]/1000,y=facade[k+1]/1000,z=facade[k+2]/1000,depth=wall(x)-y;
  assert.ok(x>=8.765&&x<=23.402&&z>=.183&&z<=.764&&depth>=.672&&depth<=1.152);
 }
}
const wrong=facade.slice();wrong[38436*10]--;
for(const [k,raw] of [[4,facade],[5,facade.subarray(10)],[5,wrong]]){
 const original=makeFront();
 assert.equal(prepareExteriorScreenPlanter(original,k,raw),false);
 assert.deepEqual(original.groups,[]);
}
console.log('408 precise planter faces skipped only by the exterior material array; untouched position and original campus buffers.');

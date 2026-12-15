import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {vegetationPatches} from '../src/vegetation-spatial.mjs';
import {refreshVegetation} from '../src/vegetation-refresh.mjs';
import {exteriorRoute,roadY} from '../src/exterior-route.mjs';
import {commerceSuppressLegacyTree} from '../src/exterior-commerce.mjs';
import {westSuppressLegacyVegetation} from '../src/exterior-west.mjs';

const group=list=>[0,1].map(()=>new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),list.length));
const listOf=(x,y)=>new T.Matrix4().makeRotationY((x+y)*.12).setPosition(x,0,-y);
const known=[listOf(5,0),listOf(21,0),listOf(55,0),listOf(240,0),listOf(-3,1)];
const meshes=group(known);
refreshVegetation(known,meshes,0,0,null);
assert.equal(meshes[0].count,3);
assert.deepEqual(meshes[0].instanceMatrix.updateRanges,[{start:0,count:48}]);
let version=meshes[0].instanceMatrix.version;
refreshVegetation(known,meshes,0,0,null);
assert.equal(meshes[0].instanceMatrix.version,version,'no new buffer upload when everything already matches');
meshes[0].instanceMatrix.clearUpdateRanges();
refreshVegetation(known,meshes,0,0,x=>x===-3);
assert.equal(meshes[0].count,2);
assert.equal(meshes[0].instanceMatrix.version,version,'count-only shrink does not dirty the data');
refreshVegetation(known,meshes,0,0,null);
assert.equal(meshes[0].count,3);
assert.equal(meshes[0].instanceMatrix.version,version,'re-exposed suffix already exists');
refreshVegetation(known,meshes,0,0,x=>x===21);
assert.deepEqual(meshes[0].instanceMatrix.updateRanges,[{start:16,count:16}]);
refreshVegetation(known,meshes,0,0,x=>x===5);
assert.equal(meshes[0].instanceMatrix.version,version+2);
assert.deepEqual(meshes[0].instanceMatrix.updateRanges,[{start:0,count:32}],'accumulate while mesh is not uploaded');
assert.deepEqual(Array.from(meshes[0].instanceMatrix.array.slice(0,32)),Array.from(Float32Array.from([...known[1].elements,...known[4].elements])));

const raw=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const meta=JSON.parse(raw.toString('utf8',4,4+raw.readUInt32LE()));
const vegetation=[];
for(const [name,rows] of Object.entries(meta.plants)){
 const list=rows.map(a=>new T.Matrix4().set(a[0],a[2],-a[1],a[3],a[8],a[10],-a[9],a[11],-a[4],-a[6],a[5],-a[7],0,0,0,1));
 for(const patch of vegetationPatches(name,list))vegetation.push({list:patch.list,meshes:group(patch.list)});
}
const positions=[[-50.34,-24.32,false],[-57,10.03,false]];
let prev=null;
for(let i=1;i<exteriorRoute.length;i++){
 const [x,y]=exteriorRoute[i-1],[a,b]=exteriorRoute[i],n=Math.ceil(Math.hypot(a-x,b-y)/3);
 for(let k=i===1?0:1;k<=n;k++){
  const p=[x+(a-x)*k/n,y+(b-y)*k/n,true];
  if(!prev||Math.hypot(p[0]-prev[0],p[1]-prev[1])>28){positions.push(p);prev=p;}
 }
}
positions.push([-50.34,-24.32,false],[7.32,-45.4,false],[-666,916,true],[-666,916,true]);
const omit=(x,y)=>{
 if(commerceSuppressLegacyTree(x,y)||westSuppressLegacyVegetation(x,y))return true;
 return x>=-175&&x<=116&&y-roadY(x)>-25&&y-roadY(x)<(x>=-135&&x<=38?28.5:23);
};
let parity=0,fullFloats=0,updateFloats=0,updates=0;
for(const [x,y,exterior] of positions){
 for(const {list,meshes} of vegetation){
  const selected=[[],[]];
  for(const m of list){
   const a=m.elements[12],b=-m.elements[14],d=(a-x)**2+(b-y)**2;
   if(d>51529||exterior&&omit(a,b))continue;
   selected[d>49*49?1:0].push(m);
  }
  refreshVegetation(list,meshes,x,y,exterior?omit:null);
  for(let k=0;k<2;k++){
   const {instanceMatrix:attr,count}=meshes[k];
   assert.equal(count,selected[k].length);
   for(let i=0;i<count;i++)for(let z=0;z<16;z++){
    assert.equal(attr.array[i*16+z],Math.fround(selected[k][i].elements[z]));
    parity++;
   }
   const ranges=attr.updateRanges;
   fullFloats+=attr.array.length;
   for(const {start,count} of ranges){
    assert.ok(start>=0&&count>0&&start+count<=attr.array.length);
    updateFloats+=count;updates++;
   }
   attr.clearUpdateRanges();
  }
 }
}
assert.ok(updateFloats<fullFloats/3);
console.log(positions.length+' positions, '+parity+' transform value parity checks. '+updates+' active ranges; '+fullFloats+' capacity floats vs '+updateFloats+' dirty range floats before WebGL culling (not GPU timing).');

// Frozen input actually contains legacy trunks and hedge specimens projecting
// into the separately modelled public road, not just background overhang.
const westLegacy=Object.values(meta.plants).flatMap(rows=>rows.map(a=>[a[3],a[7]]));
const masked=westLegacy.filter(([x,y])=>westSuppressLegacyVegetation(x,y));
assert.equal(masked.length,123);
assert.ok(!westSuppressLegacyVegetation(0,-96),'no campus ground affected');
const {westRoadY,westPositionAllowed}=await import('../src/exterior-west.mjs');
assert.equal(masked.filter(([x,y])=>westPositionAllowed(x,y)).length,18);
assert.ok(masked.every(([x,y])=>x>=-295.1&&x<-175&&Math.abs(y-westRoadY(x))<23.2));
for(const x of [-294,-273,-252,-181]){
 assert.ok(westSuppressLegacyVegetation(x,westRoadY(x)));
 assert.ok(!westSuppressLegacyVegetation(x,westRoadY(x)-26));
 assert.ok(!westSuppressLegacyVegetation(x,westRoadY(x)+25.3));
}
console.log('Exterior-only scope: excludes 123 old vegetation instances through this west road, including 18 traced walk-footprint conflicts.');

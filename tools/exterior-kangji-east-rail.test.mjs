import assert from 'node:assert/strict';
import * as T from 'three';
import {KANGJI_EAST_RAIL,paintKangjiEastRail} from '../src/exterior-kangji-east-rail.mjs';
import {commerceCenterX} from '../src/exterior-commerce.mjs';
import {makeEndpoint} from '../src/exterior-endpoint.mjs';
import {exteriorAllowed,exteriorFloorHeight} from '../src/exterior-route.mjs';
const center=y=>commerceCenterX(y)+KANGJI_EAST_RAIL.eastOffset;
const scene=new T.Scene(), endpoint=makeEndpoint(scene);
scene.updateMatrixWorld(true);
const rail=endpoint.getObjectByName('康济东园 · 临路石栏');
assert.ok(rail && rail.children.length===1 && rail.children[0].isInstancedMesh);
let forbidden=0;
for(let i=0;i<=260;i++) for(let j=0;j<=24;j++){
 const y=881.25+i*.05,x=center(y)-.30+j*.025;
 assert.equal(exteriorAllowed(x,y),false);forbidden++;
}
for(const d of [10,11,13,15,18,22]){
 const x=commerceCenterX(878)+d;
 assert.ok(exteriorAllowed(x,878));
 assert.ok(Number.isFinite(exteriorFloorHeight(x,878)));
}
const r=(y,h,includeOthers=false)=>{
 let x=center(y)-1.5;
 const ray=new T.Raycaster(new T.Vector3(x,h,-y),new T.Vector3(1,0,0),0,3);
 return ray.intersectObjects(includeOthers?scene.children:rail.children,true);
};
// Main bays have real apertures along the center of each segment, not
// painted black placeholders; slabs and capping intercept the same rays.
let checked=0;
for(const [a,b] of [[885.34,887.50],[887.50,889.66],[889.66,891.83],[891.83,894]]){
 for(const f of [.22,.35,.51,.65,.77]){
 const y=a+f*(b-a);
 assert.ok(r(y,.22).length>0);
 assert.equal(r(y,.47).length,0);
 assert.ok(r(y,.595).length>0);
 checked+=3;
 }
}
const starts=[],span=[];
paintKangjiEastRail({box:(x,y,h,w,d,t)=>starts.push([x,y,h,w,d,t]),span:(...p)=>span.push(p)},commerceCenterX);
assert.equal(starts.length,21);assert.equal(span.length,18);
assert.ok(starts.every(([x,y,h,w,d,t])=>y>=881.5&&y<=894&&h+t/2<.701));
assert.ok(starts[2][2]<starts[5][2]&&starts[5][2]<starts[8][2]);
for(const y of [878,880,895.2,897.6])for(const h of [.13,.33,.59])assert.equal(r(y,h).length,0);
console.log(`East park low stone rail: ${forbidden} off-route samples and ${checked} real open-slot/stone rays; original entrance and bridge limit stay clear.`);

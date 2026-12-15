import assert from 'node:assert/strict';
import * as T from 'three';
import {LUOXING_EAST_COLONNADE,luoxingEastColonnadePoint,paintLuoxingEastColonnade} from '../src/exterior-luoxing-colonnade.mjs';
import {makeCommerce} from '../src/exterior-commerce.mjs';
import {exteriorAllowed,exteriorFloorHeight} from '../src/exterior-route.mjs';
const scene=new T.Scene(),street=makeCommerce(scene);
scene.updateMatrixWorld(true);
const row=street.getObjectByName('罗星路东南 · 薄檐下细圆柱');
assert.ok(row&&row.count===6);
assert.equal(paintLuoxingEastColonnade({},1,[]),false);
assert.equal(paintLuoxingEastColonnade({},LUOXING_EAST_COLONNADE.way,[[1,2]]),false);
const [lo,hi]=LUOXING_EAST_COLONNADE.y;
let sampled=0;
for(let i=0;i<=240;i++)for(let j=0;j<=13;j++){
 const p=luoxingEastColonnadePoint(lo+(hi-lo)*i/240,-.025+j*1.195/13);
 assert.equal(exteriorAllowed(...p),false);sampled++;
}
const views=[[-343.296,635],[-365.301,637.5],[-344.035,644]];
const hit=(a,b)=>{
 const d=b.clone().sub(a);
 return new T.Raycaster(a,d.normalize(),0,a.distanceTo(b)+.06).intersectObject(street,true).at(0);
};
let hits=0;
for(const [x,y] of views){
 assert.ok(exteriorAllowed(x,y));
 const a=new T.Vector3(x,exteriorFloorHeight(x,y)+1.64,-y);
 let seen=0;
 for(const t of [628.4,632.55,636.7,640.85,645,648.8]){
  const [u,v]=luoxingEastColonnadePoint(t,.944);
  for(const z of [1.41,2.88,3.54])if(hit(a,new T.Vector3(u,z,-v))?.object===row)seen++;
 }
 assert.ok(seen>=11,`Only ${seen} clear rays from ${x},${y}`);hits+=seen;
}
for(const t of [628.4,632.55,636.7,640.85,645,648.8]){
 const [u,v]=luoxingEastColonnadePoint(t,.96),k=new T.Raycaster(new T.Vector3(u,4.025,-v),new T.Vector3(0,-1,0),0,.08).intersectObject(street,true)[0];
 assert.ok(k && Math.abs(k.point.y-3.97)<.006, 'the thin canopy stays above each column');
}
console.log(`Luoxing east: ${sampled} off-route positions, ${hits} actual column visibility rays, 6 canopy junctions and 3 original public camera sites.`);

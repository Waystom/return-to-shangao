import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import { marketPhotoModel, MARKET_FRONT, MARKET_HALL } from '../src/district-market.mjs';
import { photoModel } from '../src/district-evidence.mjs';
import { meshTile } from '../src/district.mjs';

const rows=JSON.parse(readFileSync(new URL('../docs/assets/district/-2_3.json',import.meta.url))).filter(([id])=>id===MARKET_FRONT||id===MARKET_HALL);
assert.equal(rows.length,2);const detailed=meshTile(rows,true);assert.equal(detailed.children.length,2,'replaces, rather than layers over, both generic building masses');
assert.ok(meshTile(rows,false).children.length>0,'keep outer/coarse mesh');
const [id, ,h,p]=rows.find(row=>row[0]===MARKET_FRONT);
const building=photoModel(id,p,h);
assert.equal(building.children.length,2);
assert.match(building.name,/沿街/);
assert.equal(marketPhotoModel(0,p,h),null);
const altered=p.map(([x,y])=>[x+5,y]);
assert.equal(marketPhotoModel(id,altered,h).children.length,1,'future altered footprint needs re-survey');
building.updateMatrixWorld(true);
const n=new T.Vector3(.9894,0,-.1453), t=new T.Vector3(-.1453,0,-.9894);
const start=new T.Vector3(-445.5,0,-1434.3);
const ray=(u,y)=>{
 const o=start.clone().addScaledVector(t,u).addScaledVector(n,3);o.y=y;
 return new T.Raycaster(o,n.clone().negate(),0,10).intersectObject(building,true)[0];
};
const signHit=ray(32,4.4), recessHit=ray(31,1.6);
assert.equal(signHit.object.name,'2022 深绿底市场横招');assert.equal(signHit.object.material.color.getHex(),0x254b3c);
assert.match(recessHit.object.name,/凹进/);
assert.ok(recessHit.distance-signHit.distance>1.65,'opening visual depth');
for(const u of [2,12,20,32,42,49,61])assert.ok(ray(u,6).distance>2.96);
for(const [id,,h,p] of rows){
 const b=new T.Box3().setFromObject(photoModel(id,p,h));
 assert.ok(b.min.y>=-.002&&b.max.y<=h+.003);
 for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z])assert.ok(Math.hypot(x+17,-z-111)<1499,'inside the 1.5km detailed region');
}
console.log('Market overview: two existing footprints replaced once; sightline confirms dated sign, recessed entrance, and no geometry protrusion into street.');

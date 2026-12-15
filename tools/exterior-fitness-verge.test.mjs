import assert from 'node:assert/strict';
import * as T from 'three';
import district from '../docs/assets/exterior-commerce.json' with {type:'json'};
import {makeCommerce,commerceCenterX,commercePositionAllowed,commerceEvidence} from '../src/exterior-commerce.mjs';
import {paintFitnessWestFacade} from '../src/exterior-fitness-west-facade.mjs';
import {moveExteriorRoute} from '../src/exterior-route.mjs';
const e=commerceEvidence.fitnessVerge;
assert.equal(e.way,1301941056);
assert.equal(e.capture,'2022-12');
assert.deepEqual(e.y,[168,222]);
assert.equal(e.sameIn2025,null);

// The optional façade branch must match exactly the two verified west faces.
let matched=0;
for(const [id,,h,s] of district.footprints){
 const p=T.ShapeUtils.isClockWise(s.map(q=>new T.Vector2(...q)))?[...s].reverse():s;
 for(let i=0;i<p.length;i++){
  const [x,y]=p[i],[bx,by]=p[(i+1)%p.length],len=Math.hypot(bx-x,by-y);
  const batches=[];
  if(paintFitnessWestFacade(id,y,by,(...args)=>batches.push(args),len,h)){
   assert.equal(id,e.way);assert.ok(batches.length>20);
   assert.ok(batches.every(a=>a.every(Number.isFinite)));matched++;
  }
 }
}
assert.equal(matched,2);

const scene=new T.Scene(),group=makeCommerce(scene);group.visible=true;scene.updateMatrixWorld(true);
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.9);
const top=(x,y)=>{ray.ray.origin.set(x,.8,-y);return ray.intersectObject(group,true)[0]?.point.y;};
let floor=0,hedge=0,moves=0;
for(let y=168.015;y<221.987;y+=.227){
 const x=commerceCenterX(y);
 for(const d of [8.37,9.52,10.33,10.91,12.24,13.30]){
  if(!commercePositionAllowed(x+d,y))continue; // original trees and benches
  const h=top(x+d,y);
  assert.ok(h>.1029&&h<.1119,'new ground rises into walk '+[y,d,h]);
  floor++;
 }
 const h=top(x+11.555,y);
 assert.ok(h>.109&&h<.111,'old guide disappeared '+[y,h]);
 if(y>168.6&&y<221.4){
  const edge=top(x+15.04,y);
  assert.ok(edge>.55&&edge<.71,'raise local green hedge only at its original edge '+[y,edge]);
  assert.ok(!commercePositionAllowed(x+15.04,y));hedge++;
 }
}
for(const s of [10.8,11.73,12.45,13.0]){
 for(const [a,b] of [[166.7,223.7],[223.7,166.7]]){
  let pos=[commerceCenterX(a)+s,a],n=Math.ceil(Math.abs(b-a)/.072);
  for(let i=1;i<=n;i++){
   const y=a+(b-a)*i/n,x=commerceCenterX(y)+s;
   pos=moveExteriorRoute(...pos,x-pos[0],y-pos[1]);
   assert.ok(Math.hypot(pos[0]-x,pos[1]-y)<1e-7,'fitness walk changed '+[x,y,s]);
   moves++;
  }
 }
}
console.log(floor+' path rays, '+hedge+' true outside hedge rays, '+moves+' two-way sidewalk steps and exactly two existing west faces.');

assert.deepEqual(commerceEvidence.eastMid.y,[512,550]);
assert.equal(commerceEvidence.eastMid.way,1344086062);
let midRays=0;
for(let y=512.007;y<549.993;y+=.141){
 const x=commerceCenterX(y);
 for(const d of [8.73,9.68,10.72,11.28,11.82,12.63,13.42]){
  if(!commercePositionAllowed(x+d,y))continue;
  const h=top(x+d,y);
  assert.ok(h>=.10353&&h<=.108,'east mid paved overlay crosses path or shows a gap '+[y,d,h]);
  midRays++;
 }
 assert.ok(Math.abs(top(x+11.555,y)-.110)<.0002, 'old public guide colour/height priority');
 assert.ok(Math.abs(top(x+8.052,y)-.14514)<.0002, 'old curb tint was not bound to its cap');
 assert.ok(!commercePositionAllowed(x,y),'do not create a crossing');
}
assert.ok(Math.abs(top(commerceCenterX(551)+13.2,551)-.103)<.001,'overlay leaks out of confirmed frame span');
console.log(midRays+' separate mid-street east paving rays; existing curb, guides and crossing kept.');

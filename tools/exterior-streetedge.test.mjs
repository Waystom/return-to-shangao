import assert from 'node:assert/strict';
import * as T from 'three';
import {makeCommerce,commerceEvidence,commerceCenterX,commercePositionAllowed} from '../src/exterior-commerce.mjs';
import {makeEndpoint,ENDPOINT_EVIDENCE,endpointPositionAllowed} from '../src/exterior-endpoint.mjs';
const scene=new T.Scene(),commerce=makeCommerce(scene),mid=makeEndpoint(scene);
commerce.visible=true;mid.visible=true;mid.userData.update(-408,1240);
scene.updateMatrixWorld(true);
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,1.49);
function ground(group,x,y){
 ray.ray.origin.set(x,1.23,-y);
 return ray.intersectObject(group,true)[0]?.point.y;
}
assert.equal(commerceEvidence.eastPublicVerge.stop,11888735748);
let east=0;
for(let y=733.021;y<770.99;y+=.193){
 const cx=commerceCenterX(y);
 for(const off of [12.073,12.49,13.351]){
  assert.ok(commercePositionAllowed(cx+off,y));
  const g=ground(commerce,cx+off,y);assert.ok(g>=.1039&&g<=.109,JSON.stringify([cx,y,off,g]));
  east++;
 }
 assert.ok(Math.abs(ground(commerce,cx+11.553,y)-.110)<.0002,'no interference with yellow guide');
}
const ev=ENDPOINT_EVIDENCE.northGap;
assert.equal(ev.west.way,1353393313);
assert.equal(ev.east.way,1360853702);
assert.ok(ev.aprons.west[0]>1226&&ev.aprons.east[0]>1226);
assert.ok(Math.max(ev.aprons.west[1],ev.aprons.east[1])<1250);
let midRays=0;
for(let y=1233.01;y<1249.97;y+=.151){
 const cx=-406.2-(y-1210)*9.9/105;
 for(const off of [-10.54,-9.28,-7.1,7.1,9.28,10.54]){
  assert.ok(endpointPositionAllowed(cx+off,y));
  const g=ground(mid,cx+off,y);
  assert.ok(g>=.1005&&g<.12,'local apron projects into existing walk '+[cx,y,off,g]);
  midRays++;
 }
 assert.ok(!endpointPositionAllowed(cx,y));
}
console.log(east+' 1 mm east-strip floor rays with old yellow guide preserved; '+midRays+' north gap footway rays.');

const {makeWest,westEvidence,westPositionAllowed,westRoadY}=await import('../src/exterior-west.mjs');
const west=makeWest(new T.Scene());
west.updateMatrixWorld(true);
assert.deepEqual(westEvidence.avenueSouth.span,[-273,-252]);
let renmin=0;
for(let x=-272.99;x< -252.01;x+=.143)
 for(const s of [17.055,17.41,18.8,18.981,19.44,20.9,22.245]){
  const y=westRoadY(x)-s;
  assert.ok(westPositionAllowed(x,y));
  const h=ground(west,x,y);
  assert.ok(h>.11055&&h<.11151,'flat south two-tone paver overlay '+[x,s,h]);
  renmin++;
 }
for(const x of [-273.15,-251.8,-155.6])assert.ok(Math.abs(ground(west,x,westRoadY(x)-20.40)-.11)<.001);
console.log(renmin+' south Renmin two-tone floor rays; old walk and apron unaffected.');

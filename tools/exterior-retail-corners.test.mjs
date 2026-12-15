import assert from 'node:assert/strict';
import * as T from 'three';
import {makeWest,westPositionAllowed,westRoadY,westEvidence} from '../src/exterior-west.mjs';
import {commerceCenterX,commercePositionAllowed,commerceEvidence,makeCommerce} from '../src/exterior-commerce.mjs';

const scene=new T.Scene(),west=makeWest(scene),commerce=makeCommerce(scene);commerce.visible=true;
scene.updateMatrixWorld(true);
assert.equal(westEvidence.retailCorner.way,1301941124);
assert.equal(commerceEvidence.luoxingWest.way,1333418187);
const body=west.getObjectByName('Renmin Shijia folded retail corner');
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,30);
function top(group,x,y,height){ray.ray.origin.set(x,height,-y);return ray.intersectObject(group,true)[0]?.point.y}
assert.ok(Math.abs(top(body,-329.4,-145,20)-12.46)<.0001,'missing set-back roof');
assert.ok(Math.abs(top(body,-330,-130.15,20)-10.46)<.0001,'roof should step back behind outer wall');
let measurements=0;
for(let x=-342.2;x<=-309;x+=.281)
 for(const s of [17.11,18.32,19.55,21.8,22.35]){
  const y=westRoadY(x)+s;
  if(!westPositionAllowed(x,y))continue;
  const h=top(west,x,y,1.47);
  assert.ok(h>.074&&h<.126,'west decorative steps may not project into route '+[x,y,h]);
  measurements++;
 }
for(let y=627.5;y<649.5;y+=.31)
 for(const s of [-13.2,-12,-10.4,-8.45]){
  const x=commerceCenterX(y)+s;
  if(!commercePositionAllowed(x,y))continue;
  const h=top(commerce,x,y,1.47);
  assert.ok(h>.075&&h<.134,'bow-front street verge must not raise public walk '+[x,y,h]);
  measurements++;
 }
for(const y of [638.5,641.2,644.2,647.4]){
 const x=commerceCenterX(y)-18.7;
 assert.ok(!commercePositionAllowed(x,y),'stone markers stay off walk');
 const h=top(commerce,x,y,1.47);
 assert.ok(h>.48&&h<.54,'low sphere, no tall revised barricade '+h);
 assert.ok(commercePositionAllowed(commerceCenterX(y)-10.9,y));
}
assert.ok(measurements>600);
console.log(measurements+' pavement clearance rays and independent roof/setback and four low stone marker tests.');

const {makeEndpoint,endpointPositionAllowed,ENDPOINT_EVIDENCE}=await import('../src/exterior-endpoint.mjs');
const endpoint=makeEndpoint(null);endpoint.visible=true;endpoint.userData.update(-398,1208);
endpoint.updateMatrixWorld(true);
assert.deepEqual(ENDPOINT_EVIDENCE.middle.ways,[1353393314,1353393315]);
assert.equal(ENDPOINT_EVIDENCE.middle.date,'2022-12');
const center=(y)=>y<1210?-402.5-(y-1164.4)*3.7/45.6:-406.2-(y-1210)*9.9/105;
const epRay=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,5);
let floors=0,podium=0;
for(let y=1190.03;y<1225.99;y+=.318){
 for(const s of [-10.52,-9.6,-7.1,7.1,9.6,10.52]){
  const x=center(y)+s;
  if(s>9.82&&y>1216&&y<1224.9){assert.ok(!endpointPositionAllowed(x,y));continue;}
  assert.ok(endpointPositionAllowed(x,y),'existing walk cut '+[x,y]);
  epRay.ray.origin.set(x,.9,-y);
  const hit=epRay.intersectObject(endpoint,true)[0]?.point.y;
  assert.ok(hit>.08&&hit<.128,'street objects entered the walk '+[x,y,hit]);
  floors++;
 }
 const x=center(y)-15.1;
 assert.ok(!endpointPositionAllowed(x,y),'podium should stay beyond the walk');
 epRay.ray.origin.set(x,3.85,-y);
 const height=epRay.intersectObject(endpoint,true).find(e=>e.point.y>3.66&&e.point.y<3.8)?.point.y;
 assert.ok(height>3.66,'plinth interrupted at '+y);
 podium++;
}
assert.ok(floors>600&&podium>100);
console.log(floors+' paired west/east footway rays and '+podium+' continuous podium rays, no access change.');

import assert from 'node:assert/strict';
import * as T from 'three';
import {makeCommerce,commercePositionAllowed,commerceCenterX} from '../src/exterior-commerce.mjs';
import {makeEndpoint,endpointPositionAllowed,ENDPOINT_EVIDENCE} from '../src/exterior-endpoint.mjs';
import {LUOXING_GAPS} from '../src/exterior-luoxing-gaps.mjs';

const scene=new T.Scene(),commerce=makeCommerce(scene),endpoint=makeEndpoint(scene);
commerce.visible=true;endpoint.visible=true;endpoint.userData.update(-395,1163);
scene.updateMatrixWorld(true);
assert.deepEqual(LUOXING_GAPS.ways,[1333418176,1333418184,1333418187]);
const ray=new T.Raycaster();
const intersect=(group,x,y,h,d,max)=>{
 ray.ray.origin.set(x,h,-y);ray.ray.direction.set(...d);ray.far=max;
 return ray.intersectObject(group,true);
};
for(const y of [555,556.5,559,562.2,566.8,568,571]){
 const above=intersect(commerce,-382.6,y,6.49,[0,-1,0],2.4);
 assert.ok(above.some(a=>Math.abs(a.point.y-5.08)<.001),'north deck absent '+y);
 const below=intersect(commerce,-378,y,1.74,[-1,0,0],4);
 assert.equal(below.length,0,'view under north deck is obstructed '+y);
 assert.ok(!commercePositionAllowed(-382.6,y),'visual deck must not open access');
}
for(const y of [481.3,484,487.3,489]){
 assert.equal(intersect(commerce,-382.6,y,6.49,[0,-1,0],3.49).length,0,'southern gap must keep open sky '+y);
}
assert.equal(ENDPOINT_EVIDENCE.luoxingWest.platform,11888735752);
assert.equal(ENDPOINT_EVIDENCE.luoxingWest.capture,'2022-12');
const cx=y=>y<=1164.4?-399.3-(y-1124.7)*3.2/39.7:-402.5-(y-1164.4)*3.7/45.6;
let walks=0,roofs=0;
for(let y=1158.01;y<=1178.24;y+=.139){
 const x=cx(y);
 for(const s of [-10.48,-9.7,-8.7,-7.0,7.0,8.7,9.7,10.48]){
  assert.ok(endpointPositionAllowed(x+s,y));
  const h=intersect(endpoint,x+s,y,1.39,[0,-1,0],1.55)[0]?.point.y;
  assert.ok(h>.08&&h<.123,'new furnishing narrows unchanged west/east path '+[x,y,s,h]);
  walks++;
 }
 const sx=x-12.04;
 assert.ok(!endpointPositionAllowed(sx,y));
 const h=intersect(endpoint,sx,y,3.2,[0,-1,0],1.0)[0]?.point.y;
 if(y>=1159.861&&y<=1167.46){assert.ok(h>2.503&&h<2.551,'one low shelter roof '+[sx,y,h]);roofs++;}
}
console.log(walks+' footway and '+roofs+' canopy checks; raised north link and open south gap; no route change.');

const east=ENDPOINT_EVIDENCE.luoxingEast,west=ENDPOINT_EVIDENCE.luoxingWest;
assert.equal(east.platform,11888735753);
assert.ok(Math.abs(west.axisY-east.axisY-35.9)<1e-9);
let eastRays=0;
for(let y=1124.30;y<=1131.30;y+=.116){
 const cx=y<=1124.7?-397.3-(y-1100.9)*2/23.8:-399.3-(y-1124.7)*3.2/39.7;
 for(const s of [-10.48,-9.1,-7.0,7.0,9.1,10.48]){
  assert.ok(endpointPositionAllowed(cx+s,y));
  const h=intersect(endpoint,cx+s,y,1.39,[0,-1,0],1.55)[0]?.point.y;
  assert.ok(h>.08&&h<.123,'east shelter intrudes on old walk '+[cx,y,s,h]);
  eastRays++;
 }
 const roof=intersect(endpoint,cx+12.04,y,3.2,[0,-1,0],1.0)[0]?.point.y;
 assert.ok(roof>2.47&&roof<2.52,'independent east roof '+[cx,y,roof]);
 assert.ok(!endpointPositionAllowed(cx+12.04,y));
}
console.log(eastRays+' east footway checks, distinct roof and correct 35.9 m longitudinal stagger.');

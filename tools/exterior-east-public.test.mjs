import assert from 'node:assert/strict';
import * as T from 'three';
import { makeLiuzhouFront } from '../src/exterior-liuzhou-front.mjs';
import {roadY,exteriorPositionAllowed as old} from '../src/exterior-walk.mjs';
import {eastPublicAllowed as ok,eastPublicFloor as floor,eastPublicRoute as p,eastPublicRouteLength,eastPublicHandoff,makeEastPublic} from '../src/exterior-east-public.mjs';

assert.ok(old(...p[0]));
assert.deepEqual(eastPublicHandoff,[124.9,-93]);
assert.ok(eastPublicRouteLength>94&&eastPublicRouteLength<108);
const scene=new T.Scene(),mesh=makeEastPublic(scene,{frontGroup:makeLiuzhouFront(null,{showCrossing:false})});scene.updateMatrixWorld(true);
const ray=(x,y)=>new T.Raycaster(new T.Vector3(x,.4,-y),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];
const allow=(x,y)=>old(x,y)||ok(x,y);
let tests=0;
for(const route of [p,[...p].reverse()]){
 let prevZ=null;
 for(let i=1;i<route.length;i++){
  const [x,y]=route[i-1],[a,b]=route[i],dx=a-x,dy=b-y,n=Math.ceil(Math.hypot(dx,dy)/.05);
  for(let k=0;k<=n;k++){
   const q=[x+dx*k/n,y+dy*k/n];
   assert.ok(allow(...q),'gap at '+q);
   if(!ok(...q))continue;
   const hit=ray(...q);
   assert.ok(hit,'invisible floor at '+q);
   const z=floor(...q);
   assert.ok(Math.abs(hit.point.y-z)<.022,'wrong grade at '+q+' '+hit.point.y+' '+z);
   assert.ok(prevZ===null||Math.abs(z-prevZ)<.022,'unexpected step at '+q);
   tests++;prevZ=z;
  }
 }
}
for(const [a,b] of [[39,78],[92,108]]){
 for(let x=a;x<=b;x+=.16){
  const y=x<90?
   (function(){
    for(let z=-140;z<-98;z+=.036)if(ok(x,z))return z+2.44;
    return Infinity;
   }()):-109.86;
  for(const d of [-1.19,0,1.19]){
   assert.ok(ok(x,y+d),'minimum 2.38 m clear gameplay strip, not real survey: '+[x,y+d]);
   assert.ok(ray(x,y+d),'missing pavement '+[x,y+d]);
  }
 }
}
const R=(x,y,yaw)=>new T.Raycaster(new T.Vector3(x,1.70,-y),new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),0,1.1).intersectObject(mesh).length;
assert.equal(R(102,-109.86,Math.PI/2),0,'no fence in the documented stripe');
assert.equal(R(110.02,-109.86,Math.PI/2),0,'rail gap remains open at the public plaza');
assert.equal(R(110.02,-103,Math.PI/2)>0,false,'rail below eye height');
for(const [x,y] of [[60,-85],[64,-74],[54,-134],[99.3,-74],[99.3,-97],[99.3,-116],
 [109.7,-103],[110.66,-102],[120,-92],[129,-92],[129,-105],[20,-95]]){
 assert.ok(!ok(x,y),'opened an unverified shortcut '+[x,y]);
}
for(const s of [-23.0,-20.1,-17.15]){
 const y=roadY(38)+s;
 assert.equal(ok(38,y),s>-22.56);
 assert.ok(Math.abs(ray(38.03,y).point.y-.11)<.001);
}
assert.equal(floor(33,-125),undefined);
// The raised visual north curb joins the legacy cap at x38. This is a
// sub-ankle curb fascia only; it must not add an eye-height obstruction.
let skirts=0;
for(let x=38.005;x<83.99;x+=.25){
 const edge=roadY(x)+16.35;
 for(const h of [.027,.065,.105,.131,1.7]){
  const r=new T.Raycaster(new T.Vector3(x,h,-edge+.24),new T.Vector3(0,0,-1),0,.48);
  const hits=r.intersectObject(mesh).filter(o=>o.object.name.includes('非通行路沿'));
  assert.equal(hits.length>0,h<.135,'missing fascia or unexpected new obstacle '+[x,h]);
  if(h<.135)assert.ok(Math.abs(hits[0].distance-.24)<.00015);
  skirts++;
 }
}
console.log(skirts+' road-facing curb closure and eye-height checks; no change to navigation.');
console.log('East public spur:',eastPublicRouteLength.toFixed(1),'m each way;',tests,'continuous profile samples, lane widths and rejected shortcuts passed.');

// World.bin block 37 has older independent geometry in this same street.
// A disconnected prototype can pass all walk tests while old asphalt/paint
// occludes the stripes. Preserve and test those representative upper planes.
function background(x,w,top){
 const o=new T.Mesh(new T.BoxGeometry(w,.05,12),new T.MeshBasicMaterial());
 o.position.set(x,top-.025,109.86);scene.add(o);
}
background(98,20,.023);   // original ring road
for(const x of [97.80,98.20])background(x,.12,.034); // original double yellow
background(110,4,.076);   // original ring road east-side sidewalk
scene.updateMatrixWorld(true);
for(let i=0;i<19;i++)for(const y of [-111.47,-109.86,-108.32]){
 const x=90.76+.995*i;
 const hit=new T.Raycaster(new T.Vector3(x,.35,-y),new T.Vector3(0,-1,0)).intersectObjects(scene.children)[0];
 assert.equal(hit.object.name,'南支 · 既有横道（估建）','original street covered new paint '+[x,y]);
 assert.ok(Math.abs(hit.point.y-floor(x,y)-.003)<.007);
}
for(const [x,y] of [[88.8501,-109.86],[108.05,-109.86],[109.66,-109.86],[109.70,-109.86],[111.3,-109.3],[112.49,-107.84]]){
 const hit=new T.Raycaster(new T.Vector3(x,.35,-y),new T.Vector3(0,-1,0)).intersectObjects(scene.children)[0];
 assert.ok(Math.abs(hit.point.y-floor(x,y))<.009,'grade depression/occlusion '+[x,y]);
}
console.log('19 painted stripes × 3 probes over the legacy road, yellow paint and old curb; both kerb ramp joins verified.');

import assert from 'node:assert/strict';
import * as T from 'three';
import {marketLinkAxis,marketLinkAllowed,marketLinkFloor,MARKET_LINK_ROUTE,MARKET_LINK_EVIDENCE} from '../src/exterior-market-link.mjs';
import {marketNorthStart,marketNorthEnd,marketNorthAxis,marketNorthWaypoints} from '../src/exterior-market-north.mjs';
import {exteriorAllowed,exteriorRoute,exteriorRouteLength,exteriorRouteLocation,makeExteriorRoute,moveExteriorRoute} from '../src/exterior-route.mjs';

const x=y=>marketNorthAxis(y,marketLinkAxis),way=marketNorthWaypoints(marketLinkAxis);
assert.deepEqual(MARKET_LINK_EVIDENCE.north.pano,['0902450012221221114746261AI','0902450012221221114744761AI','0902450012221221114742808AI','0902450012221221114740667AI']);
assert.equal(marketNorthStart,1471.4);
assert.equal(marketNorthEnd,1514);
assert.equal(exteriorRoute.at(-1)[1],1341);
assert.ok(exteriorRouteLength>1810&&exteriorRouteLength<1812);
assert.match(exteriorRouteLocation(...way.at(-1)),/诸和路前.*本段终点/);
assert.ok(!exteriorAllowed(x(marketNorthEnd+.001)-6.8,marketNorthEnd+.001));
assert.ok(!marketLinkAllowed(-462,1467),'market interior stays off limits');

const route=[MARKET_LINK_ROUTE.at(-1),...MARKET_LINK_ROUTE.slice(-2,-1),...way];
const world=makeExteriorRoute(new T.Scene(),[]);world.visible=true;
world.userData.prepareAt(...way[1]);world.updateMatrixWorld(true);
const canvas=[];
world.traverseVisible(o=>{if(o.isMesh)canvas.push(o);});
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.12);
let hits=0,legal=0,moves=0,newLength=0;
for(const p of [route,[...route].reverse()]){
 let pos=p[0];
 for(let i=1;i<p.length;i++){
  const [a,b]=p[i-1],[c,d]=p[i],n=Math.ceil(Math.hypot(c-a,d-b)/.078);
  for(let j=1;j<=n;j++){
   const u=a+(c-a)*j/n,v=b+(d-b)*j/n;
   pos=moveExteriorRoute(...pos,u-pos[0],v-pos[1]);
   assert.ok(Math.hypot(pos[0]-u,pos[1]-v)<1e-7,'path discontinuity '+[u,v]);
   moves++;
  }
 }
}
for(let i=1;i<way.length;i++)newLength+=Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]);
assert.ok(newLength>42&&newLength<44);
for(let y=1470.8;y<=1514;y+=.093){
 for(const o of [5.811,6.123,6.8,7.456,7.788]){
  const xx=x(y)-o;
  assert.ok(exteriorAllowed(xx,y));
  assert.equal(marketLinkFloor(xx,y),.11,'no eye-height ridge');
  ray.ray.origin.set(xx,.84,-y);
  const h=ray.intersectObjects(canvas,false)[0]?.point.y;
  assert.ok(h>=.1029&&h<=.10455,'surface discontinuity '+[xx,y,h]);
  hits++;
 }
 if(y>marketNorthStart){
  for(const d of [-9.5,-8,-5.6,-4,0,5.8,6.8,8])assert.ok(!exteriorAllowed(x(y)+d,y));
  legal++;
 }
}
for(const y of [1471.401,1480,1497,1514,1518,1520,1535,1546]){
 const mid=y<=1525.73?x(y):-445.64-(y-1525.73)*3.16/21.77;
 ray.ray.origin.set(mid,.84,-y);
 const h=ray.intersectObjects(canvas,false)[0]?.point.y;
 assert.ok(h>=.002&&h<=.006,'planned centreline requires inert roadway backdrop '+[mid,y,h]);
 assert.ok(!exteriorAllowed(mid,y),'backdrop must not invite movement');
}
const far=moveExteriorRoute(...way.at(-1),-.25,1.8);
assert.ok(far[1]<=marketNorthEnd&&far[1]>1513.8,'walk must stop cleanly before intersection');
console.log(newLength.toFixed(2)+' m newer west sidewalk, '+moves+' two-way connected steps, '+hits+' floor samples and '+legal+' roadside/market boundary rows. No crossing or entry added.');

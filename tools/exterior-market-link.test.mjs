import {marketNorthAxis,marketNorthEnd} from '../src/exterior-market-north.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MARKET_LINK_ROUTE as L, MARKET_LINK_EVIDENCE,marketLinkAllowed,marketLinkAxis,marketLinkFloor} from '../src/exterior-market-link.mjs';
import {makeExteriorRoute, exteriorAllowed, exteriorFloorHeight, moveExteriorRoute, exteriorRoute, exteriorRouteLocation} from '../src/exterior-route.mjs';

const p=[exteriorRoute.at(-1),...L];
const total=p.slice(1).reduce((s,v,i)=>s+Math.hypot(v[0]-p[i][0],v[1]-p[i][1]),0);
assert.ok(total>131&&total<134);
assert.equal(MARKET_LINK_EVIDENCE.bridgeWay,1269578312);
let moves=0;
for(const line of [p,[...p].reverse()]){
 let at=line[0];
 for(const v of line.slice(1)){
  const dx=v[0]-at[0],dy=v[1]-at[1],n=Math.ceil(Math.hypot(dx,dy)/.079);
  for(let i=0;i<n;i++){
   at=moveExteriorRoute(...at,dx/n,dy/n);moves++;
   assert.ok(exteriorAllowed(...at));
  }
  assert.ok(Math.hypot(v[0]-at[0],v[1]-at[1])<1e-5,'cannot join the prior sidewalk '+at+' -> '+v);
 }
}
for(let y=1351;y<1471.1;y+=.17){
 const x=marketLinkAxis(y);
 for(const offset of [-5.81,-6.15,-6.8,-7.14])assert.ok(exteriorAllowed(x+offset,y));
 for(const offset of [0,-4.91,6.7,...(y<1465.8||y>1468.2?[-12]:[])])assert.ok(!marketLinkAllowed(x+offset,y));
}
assert.equal(marketLinkAllowed(-462,1467),false,'market interior is inaccessible');
assert.ok(marketLinkAllowed(marketLinkAxis(1471.5)-6.8,1471.5),'old west walk connects');
assert.ok(!marketLinkAllowed(marketNorthAxis(marketNorthEnd+.001,marketLinkAxis)-6.8,marketNorthEnd+.001),'new segment stops before Zhuhe Road');
assert.match(exteriorRouteLocation(marketLinkAxis(1467)-6.8,1467),/施家路农贸市场/);
const s=new T.Scene(),g=makeExteriorRoute(s,[]);
g.visible=true;g.userData.prepareAt(-434.861,1403);s.updateMatrixWorld(true);
const bridge=g.getObjectByName('施家路桥 · 通往农贸市场的西侧支路');
assert.ok(bridge.visible);
assert.equal(bridge.children.filter(o=>o.name.includes('沿街商用外壳')).length,1,'no duplicate market shell');
const meshes=[];g.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,2.4);
function floor(x,y){ray.ray.origin.set(x,.43,-y);return ray.intersectObjects(meshes,false)[0]?.point.y}
let n=0;
for(let y=1351;y<1469;y+=.65){
 for(const offset of [-6.0,-6.7,-7.11]){
  const x=marketLinkAxis(y)+offset;
  assert.ok(Math.abs(floor(x,y)-exteriorFloorHeight(x,y))<.025, 'unsupported sidewalk '+[x,y,floor(x,y)]);
  n++;
 }
}
for(const x of [-447,-445,-443]){
 const y=1394.5+(x+447.9)*(9.7/27.5);
 assert.ok(Math.abs(floor(x,y)+.77)<.005,'the backdrop must not cover the canal '+[x,y,floor(x,y)]);
}
assert.ok(Math.abs(floor(-448.7,1467)-marketLinkFloor(-448.7,1467))<.025);
console.log('Market spur: '+total.toFixed(2)+'m, '+moves+' two-way movement steps, '+n+' pavement rays, 3 real canal openings and no roadway or market entry.');

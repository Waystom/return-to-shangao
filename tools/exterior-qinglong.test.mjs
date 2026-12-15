import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {QINGLONG_ROUTE as path,QINGLONG_EVIDENCE as sources} from '../src/exterior-qinglong.mjs';
import {ENDPOINT_EAST_ROUTE as eastSide,makeEndpoint} from '../src/exterior-endpoint.mjs';
import {makeExteriorRoute,exteriorAllowed,exteriorRouteLocation,moveExteriorRoute} from '../src/exterior-route.mjs';

assert.deepEqual(sources.road.ways,[480247332,835963000,835963001]);
assert.equal(sources.road.edited,'2024-09-26');
assert.equal(sources.road.terminus,4732502430);
assert.equal(sources.crossing.waterway,480247336);
assert.equal(sources.crossing.bridgeName,null);
assert.equal(sources.crossing.shoreVersion,20);
assert.equal(sources.crossing.shoreEdited,'2025-05-28');
assert.equal(sources.buildings.photoDate,null);
assert.equal(sources.buildings.blockMatch,null);
assert.match(sources.estimates,/不声称通往环东路/);
assert.deepEqual(path.slice(8,10),[[-133,1025.5],[-114.7,1029.4]]);
assert.deepEqual(path.at(-1),[19.5,1035.7]);
assert.ok(path.every(([x,y])=>Math.hypot(x+17,y-111)<1500));
assert.match(exteriorRouteLocation(...path.at(-1)),/终点/);
assert.match(exteriorRouteLocation(-125,1027),/青龙桥港/);
assert.match(exteriorRouteLocation(-63,1035.33),/青龙花苑/);

const scene=new T.Scene(),world=makeExteriorRoute(scene,[]),endpoint=world.getObjectByName('康济滨河公园 · 施家路至解放东路');
world.visible=true;
world.userData.update(0,-97);
assert.ok(!endpoint.children.some(c=>c.name.includes('青龙桥港')));
world.userData.update(-144,1023.4);
const qinglong=endpoint.children.find(c=>c.name==='嘉善塘北岸 · 青龙桥港');
assert.ok(qinglong.visible);
world.userData.update(-725,940);
assert.equal(qinglong.visible,false);
world.userData.update(-144,1023.4);
assert.equal(endpoint.children.filter(c=>c.name===qinglong.name).length,1);
assert.ok(qinglong.visible);
scene.updateMatrixWorld(true);

const eastMesh=qinglong.children.find(o=>!o.isInstancedMesh);
let draw=0,instances=0,triangles=0;
qinglong.traverse(o=>{
 if(!o.isMesh)return;
 draw++;
 if(o.isInstancedMesh)instances+=o.count;
 else triangles+=o.geometry.attributes.position.count/3;
 for(const buf of [o.geometry.attributes.position,o.instanceMatrix,o.instanceColor]){
  assert.ok(!buf||buf.array.every(Number.isFinite),String(o.name));
 }
});
assert.ok(draw<=3&&instances<820&&triangles<11000,'exterior east mesh budget');
const d=new T.Vector3(0,-1,0);
const ground=new T.Raycaster(undefined,d,0,3.25);
const eastY=path[0][1],a=eastSide[1],b=eastSide[2],[c,f]=eastSide[3];
const join=[b[0]+(eastY-b[1])*(c-b[0])/(f-b[1]),eastY];
assert.ok(exteriorAllowed(...join));
assert.ok(Math.hypot(join[0]-path[0][0],join[1]-path[0][1])<1.5);
const bank=[a,b,join,...path];
let moves=0,deck=0,clear=0,length=0;
function trace(x,y,meshes,eye=.45){
 ground.ray.origin.set(x,eye,-y);
 return ground.intersectObjects(meshes,false)[0]?.point.y;
}
for(const [sign,route] of [bank,bank.slice().reverse()].entries()){
 let p=route[0];
 for(let i=1;i<route.length;i++){
  const [x,y]=route[i-1],[u,v]=route[i],l=Math.hypot(u-x,v-y),n=Math.ceil(l/.071);
  const branch=Math.min(x,u)>=path[0][0];
  if(!sign&&branch)length+=l;
  for(let j=0;j<=n;j++){
   const a=x+(u-x)*j/n,b=y+(v-y)*j/n;
   p=moveExteriorRoute(...p,a-p[0],b-p[1]);moves++;
   assert.ok(Math.hypot(p[0]-a,p[1]-b)<.0005,'failed movement '+[a,b]);
   if(j%13)continue;
   world.userData.update(...p);
   assert.ok(qinglong.visible);
   const meshes=[];world.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
   for(const side of branch?[-1.85,0,1.85]:[0]){
    const xx=a+(v-y)*side/l,yy=b-(u-x)*side/l;
    assert.ok(exteriorAllowed(xx,yy),'collision narrower than the deck '+[xx,yy]);
    const h=trace(xx,yy,meshes);
    assert.ok(h>.05&&h<.19,'hole or protrusion at '+[xx,yy,h]);deck++;
   }
  }
 }
}
assert.ok(length>417&&length<419);

// Include a waist-high sweep so bank-side planting cannot impale the player.
const obstruction=new T.Raycaster(undefined,undefined,0,1.9);
for(let i=1;i<path.length;i++){
 const [x,y]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-y),n=Math.ceil(l/2);
 for(let j=0;j<=n;j++)for(const s of [-1,1]){
  obstruction.set(new T.Vector3(x+(u-x)*j/n,.59,-(y+(v-y)*j/n)),new T.Vector3((v-y)*s/l,0,(u-x)*s/l));
  assert.equal(obstruction.intersectObject(endpoint,true).length,0,'blocked '+[i,j,s]);clear++;
 }
}
// Edge of main channel, the narrow canal on either side of the span, and
// the north arm: the floor must actually be sunk, not paint over terrain.
for(const [x,y] of [[-127,1020],[-130,1038],[-81,1000],[-139,1100]]){
 assert.ok(!exteriorAllowed(x,y));
 assert.ok(Math.abs(trace(x,y,[eastMesh])+1.18)<.004);
}
assert.ok(!exteriorAllowed(-388,983.4)); // no mid-block crossing to the west
assert.ok(!exteriorAllowed(23,1035.7)); // do not imply route through the next development
assert.ok(!exteriorAllowed(87,1051.6));
for(const s of [-1,1]){
 const p=moveExteriorRoute(-123.85,1027.45,0,s*16);
 assert.ok(exteriorAllowed(...p)&&Math.abs(p[1]-1027.45)<2.1);
}

// Compare road-side blocks to independent footprint bake, including mapped
// small assets. Check the player cannot occupy balconies or buildings.
const tile=key=>JSON.parse(readFileSync(new URL('../docs/assets/district/'+key+'.json',import.meta.url)));
const outlines=new Map(['-1_2','0_2'].flatMap(tile).map(row=>[row[0],row]));
ground.far=20;
let roofChecks=0;
for(const id of [...sources.buildings.qings,...sources.buildings.yis]){
 const row=outlines.get(id);
 if(!row)continue; // the independent district bake omits very small buildings
 const [,,,pts,historic]=row;
 assert.equal(historic,1);
 const xy=pts.reduce(([x,y],[a,b])=>[x+a/pts.length,y+b/pts.length],[0,0]);
 assert.ok(!exteriorAllowed(...xy));
 const height=trace(...xy,[eastMesh],17);
 if(id===1368221450||id===1368221451)assert.ok(height>2.5&&height<4,String(id));
 else if(sources.buildings.yis.includes(id))assert.ok(height>11&&height<12,String(id));
 else assert.ok(height>13&&height<15,String(id));
 roofChecks++;
}
assert.ok(roofChecks>=13&&outlines.has(1368221447)&&outlines.has(1360853751));

const original=globalThis.document;
let labelled;
try{
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 labelled=makeEndpoint(new T.Scene());labelled.userData.update(-150,1023);
}finally{
 if(original===undefined)delete globalThis.document;
 else globalThis.document=original;
}
labelled.updateMatrixWorld(true);
for(const [x,y,a,b,z,expected] of [
 [-150,1022.34,-135.002,1021.9855,1.87,'青龙桥港'],
 [-103,1031,-112.698,1032.9144,1.87,'青龙桥港'],
 [-376,989,-368.3657,985.8269,2.06,'往青龙桥港']
]){
 assert.ok(exteriorAllowed(x,y));
 const origin=new T.Vector3(x,1.75,-y);
 const hit=new T.Raycaster(origin,new T.Vector3(a,z,-b).sub(origin).normalize(),0,24).intersectObject(labelled,true)[0];
 assert.match(hit.object.name,/青龙桥港 · 招牌/);
 const labels=hit.object.parent.userData.signs,row=Math.floor((1-hit.uv.y)*Math.ceil(labels.length/2));
 assert.equal(labels[row*2+Math.floor(hit.uv.x*2)],expected);
}
console.log(`East bank: ${length.toFixed(1)}m, ${moves} movements, ${deck} deck rays, ${clear} clearance rays, 4 water checks and 3 sign views; ${instances} instances in ${draw} opaque draws.`);


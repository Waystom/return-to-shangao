import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {JIEFANG_ROUTES as paths,jiefangY,jiefangAllowed,JIEFANG_EVIDENCE as evidence} from '../src/exterior-jiefang.mjs';
import {moveExteriorRoute,exteriorAllowed,exteriorRouteLocation,makeExteriorRoute} from '../src/exterior-route.mjs';
import {ENDPOINT_ROUTE as oldRoute,makeEndpoint} from '../src/exterior-endpoint.mjs';

const part='解放东路西段 · 永安里与日晖桥港',isWing=o=>o.name===part;
const scene=new T.Scene(),g=makeExteriorRoute(scene,[]),endpoint=g.getObjectByName('康济滨河公园 · 施家路至解放东路');g.visible=true;
g.userData.update(0,-97);
assert.ok(!endpoint.children.some(isWing),'street was eagerly loaded near the campus');
g.userData.update(-150,1022.34);
assert.ok(!endpoint.children.some(isWing),'west wing should not load at east spur checkpoint');
g.userData.update(-429,1310);
const seg=endpoint.children.find(isWing);
assert.ok(seg.visible);
g.userData.update(-668,920.13);
assert.equal(seg.visible,false);
g.userData.update(-700,1295);
assert.ok(seg.visible);
assert.equal(endpoint.children.filter(isWing).length,1);
assert.ok(evidence.road.ways.includes(828073031));
assert.equal(evidence.road.edited,'2025-01-26');
assert.equal(evidence.water.outline,1110088684);
assert.equal(evidence.water.bridgeName,null);
assert.equal(evidence.southHomes.blockMatch,null);
assert.deepEqual(evidence.bus.platforms,[11888735756,11888735757]);
assert.equal(evidence.bus.edited,'2025-05-19');
assert.equal(evidence.bus.southShelter.platform,11888735757);
assert.equal(evidence.bus.southShelter.capture,'2020-03');
assert.match(evidence.bus.southShelter.source,/0902450012200326141452759HC/);
assert.match(evidence.bus.southShelter.confidence,/2025 外观未核/);
assert.equal(evidence.bus.northShelter.capture,null);
assert.match(exteriorRouteLocation(-508.8,jiefangY(-508.8)-8.12),/南棚参考 2020 街景/);
assert.match(exteriorRouteLocation(-556.4,jiefangY(-556.4)+8.12),/北棚估建/);
assert.match(exteriorRouteLocation(-508.8,jiefangY(-508.8)-8.12),/永安里公交站/);
assert.match(exteriorRouteLocation(-556.4,jiefangY(-556.4)+8.12),/永安里公交站/);
assert.match(exteriorRouteLocation(-725,jiefangY(-725)-8.12),/日晖桥港桥段/);
assert.equal(evidence.roadBridge.capture,'2022-12');
assert.deepEqual(evidence.roadBridge.span,[-746.6,-692.2]);
assert.notEqual(evidence.roadBridge.north.pano,evidence.roadBridge.south.pano);

assert.ok(paths.flat().every(([x,y])=>Math.hypot(x+17,y-111)<1500));
assert.equal(evidence.shops.length,4);
assert.ok(evidence.shops.every(s=>s.edited<='2025-06-30'));

// Assert ways and bridge approaches exist in the independent source bake.
const overview=JSON.parse(readFileSync(new URL('../docs/assets/district/overview.json',import.meta.url)));
for(const [a,b] of [
 [[-745.9,1279.7],[-692.2,1286]],[[-692.2,1286],[-509.4,1304]],
 [[-693,1291.7],[-746.6,1284.9]],[[-614.1,1300],[-693,1291.7]]
]){
 assert.ok(overview.roads.some(([p,q])=>p[0]===a[0]&&p[1]===a[1]&&q[0]===b[0]&&q[1]===b[1]));
}
const baked=new Set(Object.values(overview.coarse).flat().map(q=>q[0]));
assert.ok(evidence.footprints.filter(id=>baked.has(id)).length>=20);

scene.updateMatrixWorld(true);
const mesh=seg.children.find(c=>!c.isInstancedMesh);
const ground=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,4);
const wall=new T.Raycaster(undefined,undefined,0,1.30);
function ray(x,y,objects){
 ground.ray.origin.set(x,.44,-y);
 return ground.intersectObjects(objects)[0]?.point.y;
}
// Preserve the original movement envelope at the south stop while upgrading
// only the existing object. Check the actual roof slope, not just metadata.
const stopX=-508.8,stopAxis=jiefangY(stopX);
const roofRay=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,4);
const topAt=(x,y)=>{
 roofRay.ray.origin.set(x,3.81,-y);
 return roofRay.intersectObject(mesh)[0]?.point.y;
};
const heights=[10.01,10.59,11.06,11.62,12.13].map(d=>topAt(stopX,stopAxis-d));
assert.ok(heights[2]>3.08 && heights[2]<3.13 && heights[2]-heights[0]>.32);
assert.ok(heights[0]<heights[1]&&heights[1]<heights[2]&&heights[2]>heights[3]&&heights[3]>heights[4]);
assert.ok(topAt(stopX-3.3,jiefangY(stopX-3.3)-11.06)<.20,'both eaves belong to one shelter');
assert.ok(topAt(stopX+3.3,jiefangY(stopX+3.3)-11.06)<.20,'old shelter has not been duplicated');
for(let n=0;n<81;n++){
 const x=stopX-8+n*.20,y=jiefangY(x);
 for(const d of [6.723,7.13,8.12,9.155,9.512]){
  assert.ok(jiefangAllowed(x,y-d),'south-side passage narrowed at '+[x,d]);
  const h=ray(x,y-d,[mesh]);
  assert.ok(h>.15&&h<.178,'detail crosses original usable surface at '+[x,d,h]);
 }
 for(const d of [6.71,9.53])assert.ok(!jiefangAllowed(x,y-d));
}
const nRoofY=jiefangY(-556.4)+11.14;
roofRay.ray.origin.set(-556.4,3.81,-nRoofY);
assert.ok(Math.abs(roofRay.intersectObject(seg,true)[0]?.point.y-2.7315)<1e-5,'north shelter was changed');
let samples=0,deck=0,clear=0,length=0;
for(const route of paths){
 const y=route[0][1];
 const i=oldRoute.findIndex(([,b])=>y<b);
 const [a,b]=oldRoute[i-1],[c,d]=oldRoute[i];
 const join=[a+(c-a)*(y-b)/(d-b),y];
 const open=[join,...route];
 for(const [dir,path] of [open,open.slice().reverse()].entries()){
  let p=path[0];
  for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],[a,b]=path[i],span=Math.hypot(a-x,b-y),n=Math.ceil(span/.076);
   if(dir===0)length+=span;
   for(let k=0;k<=n;k++){
    const u=x+(a-x)*k/n,v=y+(b-y)*k/n;
    p=moveExteriorRoute(...p,u-p[0],v-p[1]);samples++;
    assert.ok(Math.hypot(p[0]-u,p[1]-v)<.0005,'gap '+[u,v,path[i]]);
    if(k%17)continue;
    g.userData.update(...p);
    assert.ok(seg.visible);
    const meshes=[];g.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
    for(const dy of [-1.27,0,1.27]){
     assert.ok(exteriorAllowed(u,v+dy),'walk strip narrowed '+[u,v+dy]);
     const h=ray(u,v+dy,meshes);
     assert.ok(h>.06&&h<.19,'incorrect top '+[u,v+dy,h]);deck++;
    }
    for(const s of [-1,1]){
     wall.set(new T.Vector3(u,.55,-v),new T.Vector3(0,0,s));
     assert.equal(wall.intersectObject(seg,true).length,0,'blocked '+[u,v,s]);clear++;
    }
   }
  }
 }
}
assert.ok(length/2>344&&length/2<350);
for(const [x,y] of [[-721,1306],[-724,1267],[-722,1320]]){
 assert.ok(!exteriorAllowed(x,y));
 assert.ok(Math.abs(ray(x,y,[mesh])+1.18)<.003);
}
let publicBridgeRays=0;
const railRay=new T.Raycaster(undefined,undefined,0,.86);
for(const side of [-1,1]){
 let holes=0,bars=0;
 for(let x=-746.21;x<-692.55;x+=.063){
  const y=jiefangY(x);
  for(const d of [6.812,7.21,8.15,9.415]){
   assert.ok(jiefangAllowed(x,y+side*d),'historic bridge path lost '+[x,y,d]);
   const h=ray(x,y+side*d,[mesh]);
   assert.ok(h>.1549&&h<.1642,'historic bridge pavement fragmented '+[x,y,d,h]);
   publicBridgeRays++;
  }
  assert.ok(!jiefangAllowed(x,y+side*6.51),'yellow kerb opened unexpected movement');
  assert.ok(Math.abs(ray(x,y+side*6.55,[mesh])-.1715)<.0002,
    'yellow edge is not a continuous curb skin '+x);
  const yy=y+side*9.12;
  railRay.set(new T.Vector3(x,.645,-yy),new T.Vector3(0,0,-side));
  const hit=railRay.intersectObject(seg,true)[0];
  if(!hit)holes++;
  else {assert.ok(hit.distance>.47,'bar extends into footway');bars++;}
  railRay.set(new T.Vector3(x,1.058,-yy),new T.Vector3(0,0,-side));
  const handrail=railRay.intersectObject(seg,true)[0];
  assert.ok(handrail&&handrail.distance>.47,'missing cap at '+[x,y,side]);
 }
 assert.ok(holes>410&&bars>120,'both true gaps and upright frames render: '+[side,holes,bars]);
}
console.log(publicBridgeRays+' historic road bridge paving rays, paired rail through-slots and continuous yellow edge; no access change.');

assert.deepEqual(evidence.eastPaving.span,[-690,-660.8]);
assert.equal(evidence.eastPaving.clippedAtNorthWay,1350656518);
let existingEastFootway=0;
for(let x=-689.99;x< -660.81;x+=.13)
 for(const side of [-1,1])for(const d of [6.821,7.36,7.81,8.27,9.0,9.39]){
  const y=jiefangY(x)+side*d;
  assert.ok(jiefangAllowed(x,y));
  const h=ray(x,y,[mesh]);
  assert.ok(h>.1557&&h<.1566,'east overlay thicker than 1.5 mm at '+[x,y,h]);
  if(d===7.81)assert.ok(Math.abs(h-(side>0?.1565:.1558))<.00021,'do not mirror north tint to south');
  assert.ok(!jiefangAllowed(x,jiefangY(x)+side*5.3));
  existingEastFootway++;
 }
console.log(existingEastFootway+' bridge-east sidewalk rays; same slopes, different north/south finish only.');
assert.ok(!exteriorAllowed(-740,jiefangY(-740))); // no advertised pedestrian access to traffic
assert.ok(!exteriorAllowed(-774,jiefangY(-774)-8.12)); // estimated continuation is visual only
assert.ok(!exteriorAllowed(-617,1318)); // building, no playable interior
for(const s of [-1,1]){
 const y=jiefangY(-720)+s*8.12;
 for(const d of [-1,1]){
  const dest=moveExteriorRoute(-720,y,0,d*16);
  assert.ok(Math.abs(dest[1]-y)<1.5);
 }
}
let instances=0,draws=0,tri=0;
seg.traverse(o=>{
 if(!o.isMesh)return;
 draws++;
 if(o.isInstancedMesh)instances+=o.count;else tri+=o.geometry.attributes.position.count/3;
 for(const b of [o.geometry.attributes.position,o.instanceColor,o.instanceMatrix]){
  assert.ok(!b||b.array.every(Number.isFinite));
 }
});
assert.ok(instances<700&&draws<=3&&tri<14050,'west wing exceeds mesh budget (including dated bridge pavers): '+[instances,draws,tri]);

const document0=globalThis.document;
let lg;
try {
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 lg=makeEndpoint(new T.Scene());lg.userData.update(-508,1310);
}finally{
 if(document0===undefined)delete globalThis.document;
 else globalThis.document=document0;
}
lg.updateMatrixWorld(true);
const west=lg.children.find(isWing),labels=west.userData.signs,labelMesh=west.children.at(-1);
for(const [i,[x,y],name] of [
 [0,[-553.4,jiefangY(-553.4)+8.12],'永安里'],[2,[-507.2,jiefangY(-507.2)-8.12],'永安里'],
 [4,[-687.7,jiefangY(-687.7)+8.12],'日晖桥港'],[5,[-751,jiefangY(-751)-8.12],'日晖桥港']
]){
 const p=labelMesh.geometry.attributes.position;
 const target=new T.Vector3().fromBufferAttribute(p,i*6).lerp(new T.Vector3().fromBufferAttribute(p,i*6+2),.5);
 const eye=new T.Vector3(x,1.73,-y);
 const hit=new T.Raycaster(eye,target.sub(eye).normalize(),0,18).intersectObject(lg,true)[0];
 assert.match(hit.object.name,/永安里与日晖桥港 · 招牌/);
 const row=Math.floor((1-hit.uv.y)*Math.ceil(labels.length/2));
 assert.equal(labels[row*2+Math.floor(hit.uv.x*2)],name);
}
console.log('Jiefang west:',(length/2).toFixed(1)+'m per side,',samples,'moves,',deck,'deck rays,',clear,'body rays, 3 water rays, 4 sign views;',instances,'instances,',draws,'opaque draws,',tri,'triangles.');


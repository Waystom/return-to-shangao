import assert from 'node:assert/strict';
import * as T from 'three';
import {RIHUI_ROUTE as spur} from '../src/exterior-rihui.mjs';
import {moveExteriorRoute,exteriorAllowed,exteriorRouteLocation} from '../src/exterior-route.mjs';
import {readFileSync} from 'node:fs';
import {makeEndpoint, endpointPositionAllowed as ok, endpointLocation,
  ENDPOINT_ROUTE as west, ENDPOINT_EAST_ROUTE as east, ENDPOINT_PARK_PATHS as paths,
  ENDPOINT_EVIDENCE as evidence, ENDPOINT_FOOTPRINT as lot} from '../src/exterior-endpoint.mjs';

// Check the endpoint choice rather than merely asserting that a store name renders.
const {shop,park,junction}=evidence;
const inside=([x,y],p)=>p.reduce((state,[a,b],i)=>{
 const [u,v]=p[(i+1)%p.length];
 return (b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a?!state:state;
},false);
assert.equal(evidence.license,'ODbL 1.0');
assert.equal(shop.node,12495843251);
assert.equal(shop.way,1350656528);
assert.equal(shop.edited,'2025-01-12');
assert.equal(shop.branchName,null); // Do not infer a specific store address or franchise.
assert.match(shop.confidence,/map-poi/);
assert.match(evidence.estimates,/估建/);
assert.equal(park.name,'康济滨河公园');
assert.ok(inside(shop.xy,lot));
assert.equal(lot.length,9);
assert.ok(shop.xy[0]<junction.center[0]&&shop.xy[1]>junction.center[1]);
assert.ok(!ok(...shop.xy)&&!ok(...junction.center));
const overview=JSON.parse(readFileSync(new URL('../docs/assets/district/overview.json',import.meta.url)));
for(const [a,b] of [
 [[-381.3,897.6],[-386.4,966.2]], [[-386.4,966.2],[-387.8,983.5]],
 [[-416.1,1315],[-416.6,1321.1]], [[-416.6,1321.1],[-418.3,1333.2]],
 [[-416.6,1321.1],[-503,1310.9]], [[-416.1,1315],[-401,1316.6]]
]){
 assert.ok(overview.roads.some(([p,q])=>p[0]===a[0]&&p[1]===a[1]&&q[0]===b[0]&&q[1]===b[1]));
}
assert.deepEqual(west[0],[-392.2,897.6]);
assert.ok(Math.abs(east[0][0]+370.4)<1e-8&&east[0][1]===897.6);
assert.match(endpointLocation(...west.at(-1)),/绝味鸭脖/);
assert.doesNotMatch(endpointLocation(...east.at(-1)),/绝味/);
assert.match(endpointLocation(-394,920),/嘉善塘/);
assert.match(endpointLocation(-423,1318),/解放东路/);
for(const q of [[-383,921],[-426,920],[-441,1205],[-380,1107],[-405,1200],[-396.55,1222],[-427,1356],[NaN,1175],[12,Infinity]])assert.ok(!ok(...q),'leak '+q);

const scene=new T.Scene(),g=makeEndpoint(scene);
assert.equal(g.parent,scene);
const groupCount=g.children.length;
g.userData.update(0,-97);
assert.equal(g.children.length,groupCount);
g.userData.update(-668,920.13);
assert.equal(g.children.length,groupCount+1);
const firstSpur=g.children.at(-1);
g.userData.update(0,-97);assert.equal(firstSpur.visible,false);
g.userData.update(-668,920.13);
assert.equal(g.children.at(-1),firstSpur);assert.equal(firstSpur.visible,true);
assert.equal(g.children.length,groupCount+1);
let draws=0,instances=0;
const signals=g.children.flatMap(c=>c.userData.signs);
assert.equal(signals.filter(s=>s==='绝味鸭脖').length,1);
assert.ok(signals.includes('康济滨河公园')&&signals.includes('解放东路'));
scene.updateMatrixWorld(true);
g.traverse(m=>{
 if(!m.isMesh)return;
 draws++;
 for(const a of [m.geometry.attributes.position.array,m.instanceMatrix?.array,m.instanceColor?.array]){
  if(a)assert.ok(a.every(Number.isFinite),'invalid '+m.name);
 }
 if(!m.isInstancedMesh)return;
 instances+=m.count;
 const matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
 // Check all rail, tree, signal and shop solids across their long dimension,
 // not merely the centre point of the path.
 for(let i=0;i<m.count;i++){
  m.getMatrixAt(i,matrix);matrix.decompose(p,q,s);
  if(p.y+s.y*.5<.39||p.y-s.y*.5>1.82)continue;
  const n=Math.ceil(s.x/.32);
  for(let j=0;j<=n;j++){
   const a=new T.Vector3(s.x*(j/n-.5),0,0).applyQuaternion(q).add(p);
   assert.ok(!ok(a.x,-a.z),'solid through path '+m.name+' #'+i+' @ '+[a.x,-a.z]);
  }
 }
});
assert.ok(draws<=14&&instances<10000);
const mesh=g.children[1].children.find(c=>!c.isInstancedMesh);
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,2);
let steps=0,checks=0;
function walk(path,checkDeck=false){
 let length=0;
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-y),n=Math.ceil(len/.08);
  length+=len;
  for(let k=0;k<=n;k++){
   const a=x+(u-x)*k/n,b=y+(v-y)*k/n;
   assert.ok(ok(a,b),'disconnected at '+[a,b]);
   if(k<n){
    assert.ok(ok(a+(u-x)/n,b),'forward clipped at '+[a,b]);
    assert.ok(ok(a,b+(v-y)/n),'reverse clipped at '+[a,b]);
   }
   if(checkDeck&&k>0&&k<n&&k%10===0&&Math.abs(b-1318.05)>5){
    ray.ray.origin.set(a,1.75,-b);
    const top=ray.intersectObject(mesh)[0]?.point.y;
    assert.ok(top>.09&&top<.19,'missing deck '+[a,b,top]);checks++;
   }
   steps++;
  }
 }
 return length;
}
const length=walk(west,true);walk(east,true);
assert.ok(length>443&&length<450);
const parkLength=paths.reduce((d,p)=>d+walk(p),0);
assert.ok(parkLength>250);
for(const [x,y,k] of [[-388.3,990,.074],[-415.3,1306.25,.112],[-417.8,1329.85,.112]]){
 const d=y===990?9:6.8,t=y+(x+416.35)*(y===990?0:k);
 walk([[x-d,t-k*d],[x+d,t+k*d]]);
}
// The player should face a real angled window within a few metres, not a pin.
const [x,y]=west.at(-1);
const view=new T.Raycaster(new T.Vector3(x,1.7,-y),new T.Vector3(-1,0,0),0,4);
const nearest=view.intersectObject(g,true)[0];
assert.ok(nearest&&nearest.distance>1.3&&nearest.distance<2.6);
g.userData.update(0,-97);assert.ok(g.children.every(c=>!c.visible));
g.userData.update(x,y);assert.ok(g.children[3].visible);
// Use a mock drawing context only for the sign-atlas geometry test. This is not
// a test of system fonts or browser rendering. At both inspection spots the
// first visible quad must resolve to the correct atlas cell, not its neighbour.
const original=globalThis.document,textPaint=[];
let labelled;
try {
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(txt){textPaint.push([txt,this.fillStyle,this.font]);}})})};
 labelled=makeEndpoint(new T.Scene());
 labelled.userData.update(-668,920.13);
} finally {
 if(original===undefined)delete globalThis.document;
 else globalThis.document=original;
}
labelled.updateMatrixWorld(true);
for(const [u,v] of [[-424.85,1332],[-412.25,1337]]){
 assert.ok(ok(u,v));
 const eye=new T.Vector3(u,1.72,-v);
 const sight=new T.Raycaster(eye,new T.Vector3(-428.44,2.96,-1338.7).sub(eye).normalize(),0,20);
 const hit=sight.intersectObject(labelled,true)[0];
 assert.match(hit.object.name,/招牌/);
 const labels=hit.object.parent.userData.signs;
 const row=Math.floor((1-hit.uv.y)*Math.ceil(labels.length/2));
 assert.equal(labels[row*2+Math.floor(hit.uv.x*2)],shop.name);
}

// A real departure from the existing west sidewalk, not a teleport or a
// second crossing through the road. The original G guide keeps its endpoint.
const {rihui}=evidence;
assert.equal(rihui.bridge.way,835962398);
assert.deepEqual(rihui.road.ways,[480247335,835962398,835962399]);
assert.match(rihui.road.classification,/service/);
assert.match(rihui.estimates,/估建/);
assert.deepEqual(spur.slice(6,8),[[-684.1,918.9],[-697.8,916.5]]);
assert.ok(ok(...rihui.bridge.xy));
assert.match(exteriorRouteLocation(...rihui.bridge.xy),/日晖桥港/);
assert.match(exteriorRouteLocation(...spur.at(-1)),/日晖桥西侧/);
assert.equal(exteriorAllowed(-390,978),false);
const bank=g.children.find(c=>c.name.includes('日晖桥'));
const bankMesh=bank.children.find(c=>!c.isInstancedMesh);
const [x0,y0]=west[1],[x1,y1]=west[2];
const turn=[x0+(x1-x0)*(spur[0][1]-y0)/(y1-y0),spur[0][1]];
assert.ok(Math.hypot(turn[0]-spur[0][0],turn[1]-spur[0][1])<1);
const join=[west[1],turn,...spur];
const detourLength=walk(spur);
assert.ok(detourLength>406&&detourLength<407);
let moves=0,sideRays=0;
function deckAt(x,y){
 ray.ray.origin.set(x,1.75,-y);
 return ray.intersectObjects([mesh,bankMesh])[0]?.point.y;
}
for(const path of [join,join.slice().reverse()]){
 let p=path[0];
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[c,d]=path[i],l=Math.hypot(c-a,d-b),n=Math.ceil(l/.073);
  for(let k=0;k<=n;k++){
   const q=a+(c-a)*k/n,r=b+(d-b)*k/n;
   p=moveExteriorRoute(...p,q-p[0],r-p[1]);moves++;
   assert.ok(Math.hypot(p[0]-q,p[1]-r)<.0005,'lost spur connection '+[q,r]);
   if(k%10)continue;
   g.userData.update(...p);assert.ok(bank.visible);
   // Probe the edges as well as the centre at every bend and on the span.
   const branch=Math.max(a,c)<=spur[0][0];
   for(const side of (branch?[-2.1,0,2.1]:[0])){
    const u=q+side*(d-b)/l,v=r-side*(c-a)/l;
    assert.ok(exteriorAllowed(u,v),'narrowed at '+[u,v]);
    const top=deckAt(u,v);
    assert.ok(top>.05&&top<.13,'missing surface '+[u,v,top]);sideRays++;
   }
  }
 }
}
// Canals must be actually open and lower than the road. Test water both
// sides of the deck plus the confluence and far bank, not a blue decal.
ray.far=4;
for(const [u,v] of [[-691,912],[-692,924],[-720,853],[-687,790]]){
 assert.ok(!exteriorAllowed(u,v));
 assert.ok(Math.abs(deckAt(u,v)+1.18)<.02,'water missing at '+[u,v]);
}
for(const [a,b] of [[-691,918],[-691,917]]){
 for(const side of [-1,1]){
  const stop=moveExteriorRoute(a,b,0,side*18);
  assert.ok(Math.abs(stop[1]-b)<4&&exteriorAllowed(...stop),'fell off bridge');
 }
}
// Ensure the four photo-informed blocks match the district's independently
// baked plan. Photos are neighbourhood evidence, not proof of a particular
// building or of a 2025 capture. Also check that the pitched roof has thickness.
assert.equal(rihui.ziwei.landuse,1353393333);
assert.equal(new Set(rihui.ziwei.photos).size,6);
assert.equal(rihui.ziwei.buildingMatch,null);
assert.equal(rihui.ziwei.capture,null);
const rows=JSON.parse(readFileSync(new URL('../docs/assets/district/-2_2.json',import.meta.url)));
for(const id of rihui.housing.north){
 const [,,,outline,fromPeriod]=rows.find(([key])=>key===id);
 assert.equal(fromPeriod,1);
 assert.equal(outline.length,4);
 const [a,b]=outline.reduce(([x,y],[u,v])=>[x+u/4,y+v/4],[0,0]);
 assert.ok(!exteriorAllowed(a,b));
 const roofs=outline.map(([u,v])=>{
  // Sample near each eave; at the centre a ridge should be higher.
  const origin=new T.Vector3(a*.07+.93*u,25,-(b*.07+.93*v));
  return new T.Raycaster(origin,new T.Vector3(0,-1,0),0,25).intersectObject(bankMesh)[0]?.point.y;
 });
 const ridge=new T.Raycaster(new T.Vector3(a,25,-b),new T.Vector3(0,-1,0),0,25).intersectObject(bankMesh)[0]?.point.y;
 assert.ok(roofs.every(h=>h>3&&ridge-h>1),'missing pitched roof '+id);
}
// Catch encroachment by the merged low vegetation, not just instanced solids.
let clearRays=0;
for(let i=1;i<spur.length;i++){
 const [a,b]=spur[i-1],[c,d]=spur[i],l=Math.hypot(c-a,d-b),n=Math.ceil(l/2);
 for(let j=0;j<=n;j++)for(const side of [-1,1]){
  const origin=new T.Vector3(a+(c-a)*j/n,.59,-(b+(d-b)*j/n));
  const normal=new T.Vector3((d-b)*side/l,0,(c-a)*side/l);
  assert.equal(new T.Raycaster(origin,normal,0,2.12).intersectObject(bank,true).length,0,'encroachment at '+[i,j,side]);
  clearRays++;
 }
}
// Both directions on the bridge and the approach from the main route have a
// readable, unobscured face in the intended atlas cell.
for(const [a,b,c,d,h,name] of [
 [-397,970,-401.87,979.04,2.13,'← 日晖桥'],
 [-668,920.13,-683.50,922.35,1.85,'日晖桥'],
 [-715,910,-698.40,913.05,1.85,'日晖桥']
]){
 assert.ok(exteriorAllowed(a,b));
 const eye=new T.Vector3(a,1.73,-b);
 const hit=new T.Raycaster(eye,new T.Vector3(c,h,-d).sub(eye).normalize(),0,22).intersectObject(labelled,true)[0];
 assert.match(hit.object.name,/日晖桥 · 招牌/);
 const labels=hit.object.parent.userData.signs;
 const row=Math.floor((1-hit.uv.y)*Math.ceil(labels.length/2));
 assert.equal(labels[row*2+Math.floor(hit.uv.x*2)],name);
}
console.log('North-bank spur: '+detourLength.toFixed(1)+'m, '+moves+' moves out and back; '+sideRays+' deck/edge rays, ' + clearRays + ' clearance rays, 4 canal rays, 4 roofs, 3 sightlines.');
console.log('D: '+length.toFixed(1)+'m per side, '+parkLength.toFixed(1)+'m greenway; '+steps+' positions, '+checks+' deck rays, '+instances+' instances in '+draws+' opaque draws. OSM outline, route and store access OK.');

// Historic-scene verification: the source records capture years and the
// geometry has an actual solid panel, see-through slot, and rounded cap.
assert.equal(evidence.bridge.name,'康济桥');
assert.equal(evidence.bridge.streetview.capture,'2019-06');
assert.equal(evidence.bridge.streetview.sameIn2025,null);
assert.match(evidence.bridge.streetview.east,/heading=85\.73/);
assert.equal(shop.streetview.capture,'2022-12');
assert.equal(shop.streetview.sameIn2025,null);
assert.match(shop.streetview.sign,/heading=311\.12/);
assert.match(evidence.park.routeEvidence,/原估建路径保留/);
assert.ok(textPaint.some(([txt,ink,font])=>txt===shop.name&&ink==='#ffda54'&&font.startsWith('900 ')));
const deckCenter=y=>-381.3+(y-897.6)*(-386.4+381.3)/(966.2-897.6);
let bridgeRays=0,cornerRays=0;
for(const side of [-1,1]){
 for(const panel of [2,6,14,22,27]){
  const y=897.6+(panel+.28)*(966.2-897.6)/30,c=deckCenter(y);
  const sample=(h)=>new T.Raycaster(new T.Vector3(c+side*10.9,h,-y),new T.Vector3(side,0,0),0,4.1)
    .intersectObject(g.children[0],true)[0];
  const solid=sample(.558);
  assert.ok(solid&&solid.distance>2.60&&solid.distance<3.09,'missing stone relief panel '+y);
  assert.equal(sample(.949),undefined,'upper stone slot occluded '+y);
  assert.ok(sample(1.147),'upper rail absent');
  const landAt=(x)=>new T.Raycaster(new T.Vector3(x,1.70,-y),new T.Vector3(0,-1,0),0,2)
   .intersectObject(g.children[1],true)[0]?.point.y;
  assert.ok(landAt(c+side*10.9)>.102,'missing bridge paving');
  assert.ok(landAt(c+side*8.08)>.121,'missing yellow curb band');
  const y2=897.6+panel*(966.2-897.6)/30,x2=deckCenter(y2)+side*13.77;
  const capAt=(dx)=>new T.Raycaster(new T.Vector3(x2+dx,1.70,-y2),new T.Vector3(0,-1,0),0,1)
   .intersectObject(g.children[0],true)[0]?.point.y;
  assert.ok(capAt(0)>1.49&&!(capAt(side*.27)>1.38),'flat pillar cap or missing geometry');
  const walked=moveExteriorRoute(c+side*10.9,y,side*7.5,0);
  assert.ok(ok(...walked)&&Math.abs(walked[0]-c)<13.52,'walk outside bridge');
  bridgeRays+=7;
 }
}
// The curved curb, shallow bollards and white-painted tree bases are
// decoration separate from the original crosswalk and collision polygon.
const turnSamples=[[-424.85,1332],[-425.44,1336.1],[-425.94,1340],[-426.43,1343.4],[-427.08,1347.5]];
for(const [a,b] of turnSamples){
 assert.ok(ok(a,b),'narrow sidewalk disconnected');
 const foot=new T.Raycaster(new T.Vector3(a,1,-b),new T.Vector3(0,-1,0),0,1.6).intersectObject(g,true)[0]?.point.y;
 assert.ok(foot>.09&&foot<.20,'unexpected obstacle on corner pavement: '+[a,b,foot]);cornerRays++;
}
// Keep the words readable at both old camera positions. A centre-only ray
// missed trunk occlusion of the first and last characters in a visual pass.
const shopLabels=labelled.children[3].children.find(o=>o.name.includes('招牌'));
const signIdx=shopLabels.parent.userData.signs.indexOf(shop.name);
const plate=shopLabels.geometry.attributes.position;
const signMin=new T.Vector3().fromBufferAttribute(plate,6*signIdx);
const signMax=new T.Vector3().fromBufferAttribute(plate,6*signIdx+2);
let letters=0;
for(const [x,y] of [[-424.85,1332],[-412.25,1337]]){
 const eye=new T.Vector3(x,1.72,-y);
 for(const t of [.125,.225,.325,.425,.525,.625,.725,.825,.925]){
  const at=signMin.clone().lerp(signMax,t);at.y=(signMax.y+signMin.y)*.5;
  const hit=new T.Raycaster(eye,at.sub(eye).normalize(),0,20).intersectObject(labelled,true)[0];
  assert.equal(hit?.object,shopLabels,'shop word span obscured at '+[x,y,t]);
  letters++;
 }
}
const tint=new T.Color();
const colours=new Set();
g.traverse(o=>{
 if(!o.isInstancedMesh)return;
 for(let i=0;i<o.count;i++){o.getColorAt(i,tint);colours.add(tint.getHex());}
});
assert.ok(colours.has(0x315f7f)&&colours.has(0x9d261d),'missing blue neighbouring fascia or deep red sign');
console.log('Historic D: '+bridgeRays+' stone panel/opening/curb/cap/constraint probes, '+cornerRays+' corner surfaces, '+letters+' clear shop lettering rays, yellow-ink and location checks. 2019 bridge and 2022 storefront not claimed as 2025 capture.');

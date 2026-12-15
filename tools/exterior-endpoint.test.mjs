import assert from 'node:assert/strict';
import * as T from 'three';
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
const original=globalThis.document;
let labelled;
try {
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 labelled=makeEndpoint(new T.Scene());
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
console.log('D: '+length.toFixed(1)+'m per side, '+parkLength.toFixed(1)+'m greenway; '+steps+' positions, '+checks+' deck rays, '+instances+' instances in '+draws+' opaque draws. OSM outline, route and store access OK.');

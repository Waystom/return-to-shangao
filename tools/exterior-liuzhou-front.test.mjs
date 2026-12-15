import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {makeLiuzhouFront,LIUZHOU_FRONT_EVIDENCE as e,LIUZHOU_FRONT_VIEWS as camera} from '../src/exterior-liuzhou-front.mjs';

const data=JSON.parse(readFileSync(new URL('../docs/assets/district/overview.json',import.meta.url)));
assert.equal(e.park.way,439866471);
assert.equal(e.park.walkway,1388707746);
assert.equal(e.house.way,1388707735);
assert.equal(e.house.mapped,'2025-05-22');
assert.match(e.limits,/未核 2025 外观/);
assert.deepEqual(e.sources.map(s=>s.date),['2022-12','2022-12','2019-06','2020-03']);
assert.equal(e.navigation,false);
assert.ok(!('route' in e)&&camera.every(c=>c.inspectionOnly));
assert.ok(e.crossing.gap.at(-1)<e.road.center[0][1]);
assert.equal(e.marker.arrangement,'right-to-left');
assert.equal(e.marker.placement,'estimated-from-view');
const inside=([x,y],p)=>p.reduce((state,[a,b],i)=>{
 const [u,v]=p[(i+1)%p.length];
 return (b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a?!state:state;
},false);
for(const p of [e.marker.xy,...e.house.outline,...e.park.arc.filter(p=>p[0]>112)])assert.ok(inside(p,data.park.boundary));
assert.ok(e.marker.xy[1]>e.crossing.gap[1]&&e.marker.xy[1]<e.house.outline[1][1]);
assert.ok(data.park.paths.every(([a,b])=>Math.min(a[0],b[0])>=252.4));
const hasPoint=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.0001;
assert.ok(data.roads.some(([p,q])=>hasPoint(p,e.road.center[0])&&hasPoint(q,e.road.center[1])));

let g,draw=[];
const prev=globalThis.document;
try{
 globalThis.document={createElement:()=>({getContext:()=>({fillText(char){draw.push(char)}})})};
 g=makeLiuzhouFront(new T.Scene());
}finally{
 if(prev===undefined)delete globalThis.document;else globalThis.document=prev;
}
assert.equal(draw.join(''),'园公洲柳');
g.updateMatrixWorld(true);
assert.deepEqual(g.userData.views,camera);
const solid=g.getObjectByName('柳洲 · 铺地与白房');
const rails=g.getObjectByName('柳洲 · 栅栏与小构件');
const paint=g.getObjectByName('柳洲 · 南侧斑马线（仅外观）');
const text=g.getObjectByName('铭石 · 柳洲公园');
const point=([x,y,h])=>new T.Vector3(x,h,-y);
const ray=(pos,direction,mesh,far=70)=>new T.Raycaster(point(pos),point(direction).normalize(),0,far).intersectObject(mesh,true);
const floor=(x,y)=>ray([x,y,8],[0,0,-1],solid)[0].point.y;
assert.ok(floor(133.4,-46.9)>4.8&&floor(133.4,-46.9)<5.34);
assert.ok(floor(141,-45.8)<0); // Don't replace the true skewed footprint with a filled bbox.
assert.ok(floor(120.5,-88)>.135&&floor(120.5,-88)<.15);
assert.ok(floor(121.2,-66.25)>1.5&&floor(121.2,-66.25)<2);
const bounds=new T.Box3().setFromObject(paint);
assert.ok(bounds.min.x>89&&bounds.max.x<109.2);
assert.ok(-bounds.min.z<e.road.center[0][1]&&-bounds.max.z>=e.crossing.gap[0]&&-bounds.min.z<=e.crossing.gap[1]);
for(const n of [-130,-121,-105,-95,-82,-72,-45]){
 assert.ok(ray([109.48,n,.803],[1,0,0],rails,1.4).length>0,'missing outer rail '+n);
}
for(let y=e.crossing.gap[0]+.12;y<e.crossing.gap[1]-.12;y+=.09){
 assert.equal(ray([109.48,y,.803],[1,0,0],rails,1.4).length,0,'blocked the crossing opening '+y);
}
for(const [i,c] of camera.entries()){
 const look=c.target.map((v,j)=>v-c.eye[j]);
 assert.ok(c.yaw>0&&c.yaw<Math.PI&&look[0]>0);
 assert.ok(ray(c.eye,[look[0],look[1],look[2]-.7],g).length>0,'empty inspection shot '+i);
}
const M=text.geometry.attributes.position;
const lookAt=new T.Vector3().fromBufferAttribute(M,0).lerp(new T.Vector3().fromBufferAttribute(M,2),.5);
for(const c of [camera[0],camera[2]]){
 const origin=point(c.eye),direction=lookAt.clone().sub(origin).normalize();
 const hits=new T.Raycaster(origin,direction,0,70).intersectObject(g,true);
 assert.equal(hits[0]?.object.name,text.name,'front stone would hide its lettering from the historic angle');
}
let draws=0,flatVertices=0,instances=0;
g.traverse(o=>{
 if(!o.isMesh)return;
 draws++;
 if(o.isInstancedMesh)instances+=o.count;else flatVertices+=o.geometry.attributes.position.count;
 for(const attr of [o.geometry.attributes.position,o.geometry.attributes.color,o.instanceMatrix,o.instanceColor]){
  if(attr)assert.ok(attr.array.every(Number.isFinite));
 }
});
assert.ok(draws<=6&&flatVertices<=1500&&instances<=920);
const parkBounds=new T.Box3().setFromObject(g);
assert.ok(parkBounds.max.x<190&&parkBounds.min.x>89);
assert.equal(makeLiuzhouFront(null,{showCrossing:false}).getObjectByName(paint.name),undefined);
console.log('Liuzhou West: park/road footprint anchors, south gap, roof + apron, 3 inspection cameras, lettering, and no movement route; '+draws+' draws / '+instances+' instances.');

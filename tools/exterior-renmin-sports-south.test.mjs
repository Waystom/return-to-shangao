import assert from 'node:assert/strict';
import * as T from 'three';
import {westRoadY as roadY} from '../src/exterior-west.mjs';
import {RENMIN_SPORTS_SOUTH as R,renminSportsSouthAllowed as extend} from '../src/exterior-renmin-sports-south.mjs';
import {exteriorAllowed as allowed,moveExteriorRoute as move,exteriorFloorHeight,exteriorRouteLocation,makeExteriorRoute} from '../src/exterior-route.mjs';
const yAt=(x,s)=>roadY(x)+s;
const range=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
const scene=new T.Scene();makeExteriorRoute(scene);scene.updateMatrixWorld(true);
const mesh=scene.getObjectByName('Renmin Avenue · Sports Center south-side shelter (2022 visual reference)');
assert(mesh);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
let floors=0,shelter=0,steps=0;
assert.equal(exteriorRouteLocation(-365.6,yAt(-365.6,-20.5)),'人民大道 · 体育中心公交站（南幅）');
assert.equal(exteriorRouteLocation(-334,yAt(-334,-20.5)),'人民大道 · 南侧步道');
for(const x of range(-386.95,-342.31,199)){
 for(const s of range(-22.36,-18.83,19)){
  const y=yAt(x,s);
  assert(extend(x,y,roadY)&&allowed(x,y)); assert.equal(exteriorFloorHeight(x,y),.11);
  ray.set(new T.Vector3(x,1.8,-y),down);
  const hit=ray.intersectObject(mesh.parent,true)[0];
  assert(hit&&Math.abs(hit.point.y-.11)<.001,[x,s,hit?.object.name]);
  assert.equal(ray.intersectObject(mesh).length,0);
  floors++;
 }
 for(const s of [-26,-24.9,-23.2,-22.6,-18.7,-17.9,-16.5,-13,-3,0,5,20.1,24])assert(!allowed(x,yAt(x,s)),[x,s]);
}
for(const s of [-22.15,-21.47,-20.6,-19.5,-18.94]){
 for(const [a,b] of [[-328,-386.95],[-386.95,-328]]){
  let p=[a,yAt(a,s)];
  for(const x of range(a,b,1800).slice(1)){
   const y=yAt(x,s);
   p=move(...p,x-p[0],y-p[1]);assert(Math.hypot(p[0]-x,p[1]-y)<1e-7);
   steps++;
  }
 }
 const [x]=move(-383,yAt(-383,s),-35,-35*.227);assert(x>=R.west&&x<-387.35);
}
for(const x of range(-410,-387.51,97))for(const s of [-22.19,-20.5,-19.1,-16,20])assert(!allowed(x,yAt(x,s)),[x,s]);
for(const x of range(-368.6,-362.6,49))for(const s of range(-18.9,-16.2,20)){
 const y=yAt(x,s);ray.set(new T.Vector3(x,3.8,-y),down);
 if(ray.intersectObject(mesh).length){assert(!allowed(x,y));shelter++;}
}
assert(shelter>150);
console.log({metres:(R.east-R.west)*Math.hypot(1,.227),floors,steps,shelter,triangles:mesh.geometry.attributes.position.count/3});

import assert from 'node:assert/strict';
import * as T from 'three';
import {roadY,exteriorPositionAllowed,exteriorLocation,makeExterior} from '../src/exterior-walk.mjs';
import {makeSouthAcademy,southShelterBlocks,southStopView,academyView} from '../src/exterior-south-academy.mjs';
const s=new T.Scene(),g=makeSouthAcademy(s);s.updateMatrixWorld(true);
assert.equal(g.children.length,3);
const beam=g.getObjectByName('斜白梁：东低西高'),roof=g.getObjectByName('灰瓦四坡屋顶');
assert.ok(roof&&beam);
const p=beam.geometry.getAttribute('position');let left=-Infinity,right=-Infinity;
for(let i=0;i<p.count;i++){
 if(p.getX(i)<-6.99)left=Math.max(left,p.getY(i));
 if(p.getX(i)>7.28)right=Math.max(right,p.getY(i));
}
assert.ok(right-left>1.7);const wall=beam.parent;
assert.ok(wall.localToWorld(new T.Vector3(6,0,0)).x<wall.localToWorld(new T.Vector3(-6,0,0)).x);
for(const point of [southStopView,academyView])assert.ok(exteriorPositionAllowed(...point));
assert.match(exteriorLocation(...southStopView),/对向高级中学站/);
assert.match(exteriorLocation(...academyView),/柳洲书院/);
const waypoints=[[1,roadY(1)+18.7],[1,roadY(1)-18.7],southStopView,academyView];
const {moveExteriorRoute}=await import('../src/exterior-route.mjs');
for(const points of [waypoints,[...waypoints].reverse()]){
 let from=points[0];
 for(const goal of points.slice(1)){
  const n=Math.ceil(Math.hypot(goal[0]-from[0],goal[1]-from[1])/.075);
  const dx=(goal[0]-from[0])/n,dy=(goal[1]-from[1])/n;
  for(let i=0;i<n;i++)from=moveExteriorRoute(...from,dx,dy);
  assert.ok(Math.hypot(from[0]-goal[0],from[1]-goal[1])<1e-5,'preserve uninterrupted two-way walking via the existing crossing');
 }
}
const physical=new T.Scene(),gate=makeExterior(physical);
gate.visible=true;physical.updateMatrixWorld(true);
const shelter=gate.getObjectByName('高级中学公交站 · 人民大道南侧');
const east=-45,west=1;let checked=0;
for(let x=east;x<=west;x+=.083){
 const y=roadY(x)-18.72;
 assert.ok(exteriorPositionAllowed(x,y)&&!southShelterBlocks(x,y));checked++;
 for(const h of [.54,1.5,2.05]){
  const ray=new T.Raycaster(new T.Vector3(x,h,-y),new T.Vector3(1,0,-.23).normalize(),0,.11);
  assert.equal(ray.intersectObject(shelter,true).length,0,'south pavement cannot overlap shelter');
 }
}
const a=Math.atan(.23),cx=-27,cy=roadY(cx)-21.38;
for(const [u,n] of [[.87,.32],[-1.76,-.49],[.87,-.49],[-2.66,-.49]]){
 const x=cx-Math.cos(a)*u-Math.sin(a)*n,y=cy-Math.sin(a)*u+Math.cos(a)*n;
 assert.ok(southShelterBlocks(x,y));assert.ok(!exteriorPositionAllowed(x,y));
}
assert.ok(!exteriorPositionAllowed(-36,roadY(-36)-28),'no new academy ground access');
console.log('Academy and south shelter: orientation, '+checked+' sidewalk points and valid fixture collisions; no new gate access.');

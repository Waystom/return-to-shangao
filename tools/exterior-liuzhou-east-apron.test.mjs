import assert from 'node:assert/strict';
import * as T from 'three';
import {exteriorAllowed,exteriorFloorHeight,exteriorRouteLocation,moveExteriorRoute} from '../src/exterior-route.mjs';
import {liuzhouSouthAllowed,liuzhouSouthFloor,makeLiuzhouSouth} from '../src/exterior-liuzhou-south.mjs';
import {EAST_APRON_AXIS as center,EAST_APRON_LENGTH as length,EAST_APRON_EVIDENCE as proof,EAST_APRON_VIEWS as views,
 liuzhouEastApronAllowed as ok,liuzhouEastApronFloor as height,moveLiuzhouEastApron as move,makeLiuzhouEastApron} from '../src/exterior-liuzhou-east-apron.mjs';

assert.equal(proof.date,'2022-12');
assert.equal(proof.mapEdited,'2025-05-22');
assert.equal(proof.photos.length,6);
assert.deepEqual(proof.nodes,[12854839371,12854839384,12854839389,12854839390]);
assert.deepEqual(proof.ways,[1388707753,1388707755]);
assert.deepEqual(center[0],[256.5,-63]);
assert.deepEqual(center.at(-1),[292.2,-62.7]);
assert.ok(length>38.85&&length<38.95);
assert.equal(height(...center[0]),.142);
assert.ok(Math.abs(liuzhouSouthFloor(...center[0])-.142)<1e-8);
for(const x of [[261.1,-54.5],[254,-52],[262,-38.3],[296.6,-57.4],[299.7,-61],[335.9,-48.6],
 [284.9,-93.1],[287.7,-19.8],proof.stop.photoGateEstimate,[NaN,-63],[265,-Infinity]])assert.ok(!ok(...x),'false access '+x);
const x0=[252.47,-63.9168];
const path=[x0,...center];
const scene=new T.Scene(),old=makeLiuzhouSouth(scene),east=makeLiuzhouEastApron(scene);
scene.updateMatrixWorld(true);
const probe = new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,5);
const cast = (x,y)=>{
 probe.ray.origin.set(x,2.49,-y);return probe.intersectObjects([old,east],true)[0];
};
let steps=0,rays=0,difference=0;
for(const p of [path,path.slice().reverse()]){
 let [x,y]=p[0];
 for(let i=1;i<p.length;i++){
  const [a,b]=p[i-1],[c,d]=p[i],n=Math.ceil(Math.hypot(c-a,d-b)/.074);
  for(let j=0;j<=n;j++){
   const u=a+(c-a)*j/n,v=b+(d-b)*j/n;
   [x,y]=move(x,y,u-x,v-y,liuzhouSouthAllowed);steps++;
   assert.ok(Math.hypot(x-u,y-v)<.0002,'blocked in prototype '+[i,j,u,v,x,y]);
   if(j%6!==0)continue;
   const s=height(x,y)??liuzhouSouthFloor(x,y);
   const h=cast(x,y)?.point.y;
   assert.ok(s!==null&&h!==undefined&&Math.abs(h-s)<.006,'missing or blocked ground '+[x,y,h,s]);
   difference=Math.max(difference,Math.abs(h-s));rays++;
  }
 }
}
for(let i=0;i<30;i++){
 const y=-63+(.084*i-1.23);
 const [nx,ny]=move(255.6,y,2.16,.49,liuzhouSouthAllowed);
 assert.ok(nx>257.65,'narrow bridge join '+[y,nx,ny]);
 assert.ok(Math.abs(cast(nx,ny).point.y-.142)<.006);
}
for(const [dx,dy] of [[20,1],[20,4.6],[20,-7],[30,30],[-4,33]]){
 const dest=move(...center.at(-1),dx,dy,liuzhouSouthAllowed);
 assert.ok(ok(...dest),'tunnel through closure '+dest);
 assert.ok((dest[0]-292.2)*23.8+(dest[1]+62.7)*5.4<1e-5);
}
const ray=(eye,target,m)=>{
 const O=new T.Vector3(eye[0],eye[2],-eye[1]),D=new T.Vector3(target[0],target[2],-target[1]).sub(O).normalize();
 return new T.Raycaster(O,D,0,65).intersectObject(m,true)[0];
};
for(const [i,{eye,target}] of views.entries()){
 assert.ok(ok(...eye.slice(0,2)));
 const ground=ray(eye,[target[0],target[1],.07],scene);
 assert.ok(ground?.point.y>.08,'view has no paving '+[i,eye,target]);
 if(i===2)assert.match(ray(eye,target,east).object.name,/栅/);
}
let draws=0,instances=0;
east.traverse(o=>{
 if(!o.isMesh)return;
 draws++;if(o.isInstancedMesh)instances+=o.count;
 for(const a of [o.geometry.attributes.position,o.instanceColor,o.instanceMatrix]){
  if(a)assert.ok(a.array.every(Number.isFinite));
 }
});
assert.ok(draws<=5&&instances<185);
console.log('Liuzhou east apron:',length.toFixed(1)+'m,',steps,'moves,',rays,'ground rays plus 30 lateral bridge-seam cases,',difference.toFixed(4)+'m max sampled floor error,',draws+' draws,',instances+' instances.');

// Explicitly exercise the assembled first-person movement interface, not just the prototype.
let stepped=0;
for(const list of [[x0,...center],[...center].reverse().concat([x0])]){
 let at=list[0];
 for(const target of list.slice(1)){
  const dx=target[0]-at[0],dy=target[1]-at[1],n=Math.ceil(Math.hypot(dx,dy)/.075);
  for(let i=0;i<n;i++){at=moveExteriorRoute(...at,dx/n,dy/n);stepped++}
  assert.ok(Math.hypot(at[0]-target[0],at[1]-target[1])<1e-5);
 }
}
assert.ok(!exteriorAllowed(...proof.stop.photoGateEstimate));
assert.ok(!exteriorAllowed(296.6,-57.4));
assert.ok(exteriorAllowed(287.1,-63.86));
assert.equal(exteriorFloorHeight(287.1,-63.86),.142);
assert.match(exteriorRouteLocation(287.1,-63.86),/桥东前场/);
console.log(stepped+' assembled route movements; no passage beyond the historical stop.');

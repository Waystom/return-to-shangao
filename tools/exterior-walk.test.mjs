import assert from 'node:assert/strict';
import * as T from 'three';
import {
 roadY,northGate,schoolStopX,exteriorPositionAllowed as ok,
 moveExterior,exteriorLocation,makeExterior
} from '../src/exterior-walk.mjs';
const at=(x,s)=>[x,roadY(x)+s];
const close=(p,q)=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6,p+' ≠ '+q);
assert.ok(ok(...northGate));
assert.match(exteriorLocation(...northGate),/北校门/);
// Use the same initial yaw and W direction as the interactive preview. Walking
// straight reaches the shelter and the exact adjoining bridge edge without a hop.
let p=northGate;
const theta=-Math.PI/2-.23,dx=Math.sin(theta)*.25,dy=Math.cos(theta)*.25;
for(let i=0;i<200;i++)p=moveExterior(...p,dx,dy);
assert.match(exteriorLocation(...p),/公交站/);
assert.ok(p[0]<schoolStopX);
for(let i=0;i<200;i++)p=moveExterior(...p,-dx,-dy);
close(p,northGate);
for(const s of [18.1,19,19.5,20,-18,-19.5,-20]){
 const a=at(1,s),b=at(-124,s);
 close(moveExterior(...a,-125,-125*.23),b);
 close(moveExterior(...b,125,125*.23),a);
}
assert.equal(ok(...at(schoolStopX,20.53)),true,'can stand under the awning');
for(const [x,s] of [[schoolStopX,21],[-41.90,21.32],[-51.67,21.14],[-36,21.65],[-32,17.53],[-23,-21.73]]){
 assert.equal(ok(...at(x,s)),false,'obstacle at '+[x,s]);
}
const blocked=moveExterior(...at(schoolStopX,19),0,4);
assert.ok(blocked[1]<roadY(schoolStopX)+20.8,'sprint cannot tunnel through the bench');
assert.equal(ok(...at(-30,0)),false,'no jaywalking away from crossing');
assert.equal(ok(...at(45,19)),false,'unfinished eastern side is closed');
// East and west rails are staggered, not a fence through the crossing.
for(const [x,s] of [[-.5,.94],[2.5,-.94],[-1.2,1.96],[3.2,-1.96]]){
 assert.equal(ok(...at(x,s)),false,'median rail or bollard at '+[x,s]);
}
assert.ok(moveExterior(...at(-.5,19),0,-39)[1]>roadY(-.5)+1);
for(const x of [.7,1,1.3]){
 p=at(x,20);
 for(let i=0;i<200;i++)p=moveExterior(...p,0,-.2);
 close(p,at(x,-20));
 assert.match(exteriorLocation(...p),/对面/);
 close(moveExterior(...p,0,40),at(x,20));
}
// Validate geometry too: the actual slabs at the west seam and zebra stripes
// beneath the crossing must agree with walking coordinates, not only with tags.
const scene=new T.Scene(),world=makeExterior(scene);
assert.equal(world.visible,false);
assert.match(world.userData.reference,/2022-12/);
world.visible=true;scene.updateMatrixWorld(true);
assert.ok(world.children.length<20,'detail must be batched, not hundreds of draw calls');
for(const mesh of world.children){
 if(!mesh.isInstancedMesh)continue;
 assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
}
function floor(x,s){
 const ray=new T.Raycaster(new T.Vector3(x,.35,-at(x,s)[1]),new T.Vector3(0,-1,0));
 return ray.intersectObject(world)[0]?.point.y;
}
for(const s of [19,-19])assert.ok(Math.abs(floor(-123.99,s)-.11)<.001);
for(const s of [-13,-8,-3,3,8,13]){
 assert.ok(Math.abs(floor(1,s)-.032)<.001,'actual zebra marking at '+s);
 assert.ok(Math.abs(floor(1.45,s)-.01)<.001,'road between markings at '+s);
}
console.log('Gate → school-side stop → bridge seam and back; crossing both ways; obstacle, physical road and batch checks passed.');

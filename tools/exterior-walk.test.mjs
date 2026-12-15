import {gunzipSync} from "node:zlib";
import {readFileSync} from "node:fs";
import {detailCampusFrontage} from "../src/exterior-walk.mjs";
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
// The walkway must join the forecourt, not end in an invisible wall or a
// gap between slabs. The bridge on the west side remains bounded by its rail.
const wallY=x=>-80.854+.146*x;
for(const x of [-88,-66,-55,-39,-21,-15,-8,0,7,16,28,33]){
 const start=at(x,19.5),goal=[x,wallY(x)-4.8];
 const dy=goal[1]-start[1];
 close(moveExterior(...start,0,dy),goal);
 close(moveExterior(...goal,0,-dy),start);
 for(const s of [22.9,23.199,23.201,26,goal[1]-roadY(x)]){
  assert.ok(floor(x,s)>.108&&floor(x,s)<.126,'forecourt seam '+[x,s]);
 }
 // Check the *rendered* walking lane and the shoulder at eye level. A
 // reinstated fence at s=23 would fail even if collisions still let us pass.
 const ray=new T.Raycaster(new T.Vector3(x,1.75,-start[1]),new T.Vector3(0,0,-1),0,dy);
 assert.equal(ray.intersectObject(world).length,0,'second wall at '+x);
 const stop=moveExterior(...start,0,35);
 assert.ok(stop[1]<wallY(x)-.5,'cannot cross the school wall at '+x);
}
assert.ok(ok(...at(0,35.3))&& !ok(...at(0,35.8)), 'clear gate axis reaches threshold only');
assert.ok(!ok(...at(-110,23.5))&& !ok(...at(-96,29)), 'bridge parapet bounds');
assert.ok(!ok(20,-88.6),'address pole');
assert.ok(!ok(-13,-86.3)&& !ok(-5.478,-85.13)&& !ok(4.472,-83.68),'guardhouse and bollards');
assert.ok(ok(...at(-47,23.2))&&!ok(...at(-47,22.12)),'can walk behind the shelter, not through the glass');
for(const s of [24.6,27,29]){
 const a=at(-92,s),b=at(30,s);
 close(moveExterior(...a,122,122*.23),b);
 close(moveExterior(...b,-122,-122*.23),a);
}
assert.match(exteriorLocation(...at(0,28)),/门前广场/);
assert.ok(Math.abs(floor(55,19)-.11)<.001&&!ok(...at(55,19)),'eastern visual continuation only');

// Replay the real exported geometry so an unrelated Blender re-export cannot
// silently turn the entrance, piers, plinth, or school sign into a railing.
const packed=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=packed.readUInt32LE(),meta=JSON.parse(packed.toString('utf8',4,4+len));
const count=meta.blocks[5][0],off=meta.blocks.slice(0,5).reduce((sum,[n])=>sum+n*40,0);
const data=new Int32Array(packed.buffer,packed.byteOffset+4+4*Math.ceil(len/4)+off,count*10);
const pos=new Float32Array(count*9),col=new Uint8Array(count*9);
for(let i=0;i<count;i++)for(let j=0;j<3;j++){
 const k=10*i+3*j,m=9*i+3*j;
 pos[m]=data[k]/1000;pos[m+1]=data[k+2]/1000;pos[m+2]=-data[k+1]/1000;
}
const before=pos.slice();
assert.equal(count,48110);
assert.equal(detailCampusFrontage(scene,pos,col,data),true);
assert.ok(pos.every(Number.isFinite));
const changed={};
for(let i=0;i<pos.length;i+=3){
 if(pos[i]===before[i]&&pos[i+1]===before[i+1]&&pos[i+2]===before[i+2])continue;
 const mat=data[Math.floor(i/9)*10+9];
 changed[mat]=(changed[mat]||0)+1;
 if(mat===36){
  assert.ok(Math.abs(pos[i+2]+wallY(pos[i]))<.027,'grille stays on the original wall');
  assert.ok(Math.abs(pos[i]-before[i])>.12,'diagonal, not a second row of vertical pickets');
 }else if(mat===32||mat===82)assert.ok(pos[i+1]<=.81,'detached bollard cap');
}
assert.deepEqual(changed,{36:452*36,33:6*36,32:12*108,82:12*216});
const unexpected=before.slice();unexpected[39264*9]=0;
const preserved=unexpected.slice();
assert.equal(detailCampusFrontage(scene,unexpected,col,data),false);
assert.deepEqual(unexpected,preserved,'unknown mesh preserved');
console.log('One wall: 452 in-place pickets; six panels; twelve posts. Forecourt, shoulder and seam rays passed.');

import {gunzipSync} from "node:zlib";
import {readFileSync} from "node:fs";
import {detailCampusFrontage,tilePaintEdges} from "../src/exterior-walk.mjs";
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
 const stripe=new T.Raycaster(new T.Vector3(1,.35,-at(1,s)[1]),new T.Vector3(0,-1,0)).intersectObject(world)[0];
 assert.equal(stripe.object.material.name,'北校门过街 · 磨耗白漆');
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
 const tri=Math.floor(i/9),mat=data[tri*10+9];
 changed[mat]=(changed[mat]||0)+1;
 if(mat===36){
  assert.ok(Math.abs(pos[i+2]+wallY(pos[i]))<.027,'grille stays on the original wall');
  assert.ok(Math.abs(pos[i]-before[i])>.12,'diagonal, not a second row of vertical pickets');
 }else if(mat===32||mat===82)assert.ok(pos[i+1]<=.81,'detached bollard cap');
 else if(mat===74){
  const anchor=9*tri;
  assert.ok(tri>=42852&&tri<42864,'only the signed buried west cap changes');
  assert.deepEqual(pos.subarray(i,i+3),before.subarray(anchor,anchor+3),'cap faces collapse to their original first vertex');
 }else if(mat===0||mat===89||mat===94){
  assert.ok(tri>=36108&&tri<36216,'only the signed pavilion bays change');
  const group=Math.floor(((tri-36108)%36)/12);
  assert.equal(mat,[0,89,94][group],'masonry, glass and fascia retain their signed face groups');
 }
}
assert.deepEqual(changed,{0:54,36:452*36,33:6*36,32:12*108,74:12*2,82:12*216,89:108,94:72});
// The school photo supports a finish correction, not changes to any shapes.
const finishes=[
 [33488,188,[93,99,102]],
 [33676,188,[15,17,16]],
 [33864,1356,[148,155,159]],
 [35220,188,[10,8,26]],
 [35408,188,[133,136,131]],
 [35596,188,[82,88,83]],
 [35784,324,[154,158,153]],
 [36600,12,[76,79,76]]
];
const editedFrontage=data.slice();editedFrontage[36600*10]++;
const noPaint=new Uint8Array(col.length).fill(129);
assert.ok(detailCampusFrontage(new T.Scene(),before.slice(),noPaint,editedFrontage));
for(const [tri,sz,rgb] of finishes){
 for(let i=tri*9;i<(tri+sz)*9;i+=3){
  assert.deepEqual([...col.subarray(i,i+3)],rgb);
  assert.deepEqual(pos.subarray(i,i+3),before.subarray(i,i+3),'finish-only vertex unchanged');
  assert.deepEqual([...noPaint.subarray(i,i+3)],[129,129,129],'skip mismatched re-export');
 }
}
const unexpected=before.slice();unexpected[39264*9]=0;
const preserved=unexpected.slice();
assert.equal(detailCampusFrontage(scene,unexpected,col,data),false);
assert.deepEqual(unexpected,preserved,'unknown mesh preserved');
// Each approach-side paving transition shares all coordinates, not just y.
const gateApron=world.getObjectByName('北校门 · 门前灰色细砾铺面');
const wings=world.getObjectByName('北校门 · 两翼步道');
const gatePts=gateApron.geometry.getAttribute('position').array,wingPts=wings.geometry.getAttribute('position').array;
assert.notEqual(gateApron.material,wings.material);
for(const [i,j] of [[0,1],[3,2],[1,4],[2,7]])
 assert.deepEqual(gatePts.slice(i*3,i*3+3),wingPts.slice(j*3,j*3+3));
for(const x of [-18.41,-18.39,23.49,23.51])
 for(const s of [23.24,24.89,26.7]){
  assert.ok(Math.abs(floor(x,s)-.11)<.014,'no lip or void at paving seam');
  assert.ok(ok(...at(x,s)),'paving colour does not alter passability');
 }
console.log('One wall: 452 in-place pickets; six panels; twelve posts. Forecourt, shoulder and seam rays passed.');

// Millimetre-thick paint on the playing surfaces used to create white
// dots through the gate wall on software rasterizers. Subdividing with the
// same endpoints must not affect opaque features or change collision input.
for(const [blockIndex,strips,n] of [
 [2,[118114,118118,118126,118130,118138,118142,118150,118154],23],
 [37,[84768,84770,84774,84778,84780,84782,84786,84790],101],
 [39,[4974,4978,4986,4990],19]
]){
 const [count]=meta.blocks[blockIndex],byteOffset=meta.blocks.slice(0,blockIndex).reduce((sum,[sz])=>sum+sz*40,0);
 const faces=new Int32Array(packed.buffer,packed.byteOffset+4+Math.ceil(len/4)*4+byteOffset,count*10);
 const p=new Float32Array(count*9),c=new Uint8Array(count*9),k=new Uint8Array(count*3);
 for(let tri=0;tri<count;tri++){
  const m=meta.mats[faces[tri*10+9]];
  for(let j=0;j<3;j++){
   const a=tri*10+j*3,b=tri*9+j*3;
   p[b]=faces[a]/1000;p[b+1]=faces[a+2]/1000;p[b+2]=-faces[a+1]/1000;
   for(let ch=0;ch<3;ch++)c[b+ch]=Math.floor(m[ch]*255);
   k[tri*3+j]=m[3];
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(p,3));
 geo.setAttribute('color',new T.BufferAttribute(c,3,true));
 geo.setAttribute('kind',new T.BufferAttribute(k,1));
 const edited=faces.slice();edited[strips.at(-1)*10+9]=109;
 assert.equal(tilePaintEdges(geo,blockIndex,edited),false,'different input mesh is not changed');
 assert.strictEqual(geo.getAttribute('position').array,p);
 assert.equal(tilePaintEdges(geo,blockIndex,faces),true);
 const q=geo.getAttribute('position').array;
 const c1=geo.getAttribute('color'),k1=geo.getAttribute('kind');
 assert.ok(c1.normalized&&!k1.normalized);
 assert.equal(q.length/9,count+strips.length*2*(n-1));
 assert.ok(q.every(Number.isFinite));
 const untouched=new Set();
 let tail=p.length;
 for(const tri of strips){
  const i=tri*9;
  for(let j=0;j<18;j++)untouched.add(i+j);
  const start=p[i+2],end=p[i+8],leftOffsets=[],rightOffsets=[];
  for(let j=2;j<18;j+=3){
   assert.ok(p[i+j]===start||p[i+j]===end,'original corners belong to either end');
   (p[i+j]===start?leftOffsets:rightOffsets).push(j);
  }
  assert.ok(Math.abs(end-start)>.1);
  for(let t=0;t<n;t++){
   const edge=t===0?i:tail,left=start+(end-start)*t/n,right=start+(end-start)*(t+1)/n;
   if(t>0)tail+=18;
   const expected=p.slice(i,i+18);
   for(const j of leftOffsets)expected[j]=left;
   for(const j of rightOffsets)expected[j]=right;
   assert.deepEqual(q.subarray(edge,edge+18),expected,'exact shared endpoints, same plane and winding');
   assert.ok(Math.abs(q[edge+2]-q[edge+8])<=6.001);
   assert.deepEqual(c1.array.subarray(edge,edge+18),c.subarray(i,i+18));
   assert.deepEqual(k1.array.subarray(edge/3,edge/3+6),k.subarray(i/3,i/3+6));
  }
 }
 for(let i=0;i<p.length;i++)if(!untouched.has(i))assert.equal(q[i],p[i]);
}
console.log('Paint edges: pavement inlays and east-side double yellow guarded and subdivided, no surface, material, winding or unrelated triangles changed.');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {commerceCenterX as cx, commercePositionAllowed as ok, commerceWaypoints as route,
 commerceLocation, commerceEvidence, commerceExitEast, commerceFloorHeight as height,
 COMMERCE_GYM_ROUTE as gymRoute, commerceSuppressLegacyTree, makeCommerce} from '../src/exterior-commerce.mjs';
import {photoModel} from '../src/district-evidence.mjs';
import {moveExteriorRoute} from '../src/exterior-route.mjs';
import district from '../docs/assets/exterior-commerce.json' with { type:'json' };

// Check source provenance including the chamfer and the C-shaped footprint.
// No incomplete courtyard or mirrored east/west counterpart should pass this.
const rows=new Map();
for(const key of ['-1_-1','-1_0','-1_1','-2_-1','-2_0','-2_1']){
 const tile=JSON.parse(readFileSync(new URL('../docs/assets/district/'+key+'.json',import.meta.url)));
 for(const line of tile)rows.set(line[0],line.slice(0,4));
}
assert.equal(district.footprints.length,74);
for(const row of district.footprints)assert.deepEqual(row,rows.get(row[0]));
const mall=rows.get(commerceEvidence.plaza.way)[3];
assert.equal(mall.length,11);
assert.ok(mall.every(([x,y])=>x<cx(y)-30));
assert.match(commerceLocation(cx(394)+10.9,394),/原农工商一带/);
assert.match(commerceLocation(cx(703)-10.9,703),/大润发/);
assert.match(commerceLocation(cx(712)-25,712),/前庭/);
assert.deepEqual(route[0],[-284.5,-150]);
assert.deepEqual(route.at(-1),[-392.2,897.6]);
assert.ok(Math.hypot(commerceExitEast[0]+370.4,commerceExitEast[1]-897.6)<1e-6);
assert.ok(!ok(-300,NaN)&&!ok(Infinity,511)&&!ok(NaN,128));
for(const y of [-132,55.5,165,352,389,674,723,883])assert.ok(!ok(cx(y),y),'carriageway '+y);
for(const y of [338,385,660,688,798])assert.ok(ok(cx(y),y),'zebra '+y);
for(const [y,s] of [[55.5,1],[98.4,-1],[453.8,1],[721.2,-1],[750.2,1]]){
 assert.equal(ok(cx(y)+s*9.14,y),false,'shelter '+y);
}
assert.ok(!ok(-402,729)); // no supermarket interiors
for(const [y,offset] of [[701,25],[731.5,20],[750,20],[775,20]]){
 assert.equal(ok(cx(y)-offset,y),false,'solid plaza island '+y);
 assert.equal(ok(cx(y)-offset+2.1,y),true,'clear plaza lane '+y);
}
assert.ok(!ok(cx(224)+29,224));
for(const [x,y] of [[cx(873)-13.2,873],[cx(878)+13.2,878]])assert.ok(ok(x,y),'park seam');

const scene=new T.Scene(),group=makeCommerce(scene);group.visible=true;group.updateMatrixWorld(true);
assert.equal(group.parent,scene);
assert.equal(group.children.length,7);
const floor=[],obstacles=[],matrix=new T.Matrix4(),bounds=new T.Box3(),ray=new T.Raycaster();
let triangles=0;
group.traverse(obj=>{
 if(!obj.isMesh)return;
 const geo=obj.geometry;
 triangles+=(geo.index||geo.attributes.position).count/3*(obj.isInstancedMesh?obj.count:1);
 geo.computeBoundingBox();assert.ok(Number.isFinite(geo.boundingBox.min.x));
 if(!obj.isInstancedMesh){floor.push(obj);return}
 for(let i=0;i<obj.count;i++){
  obj.getMatrixAt(i,matrix);matrix.premultiply(obj.matrixWorld);
  bounds.copy(geo.boundingBox).applyMatrix4(matrix);
  // Tight oriented test, not the loose world AABB of a rotated facade.
  if(bounds.min.y>1.94||bounds.max.y<.26)continue;
  const dims=new T.Vector3().setFromMatrixScale(matrix);
  const margin=new T.Vector3(.17/dims.x,0,.17/dims.z);
  obstacles.push([bounds.clone().expandByScalar(.18),matrix.clone().invert(),geo.boundingBox.clone().expandByVector(margin)]);
 }
});
assert.ok(triangles<175000);
let samples=0;
const point=new T.Vector3(),local=new T.Vector3();
function verify(x,y){
 assert.ok(ok(x,y),'blocked: '+x+','+y);
 if(++samples%7)return;
 point.set(x,1.75,-y);
 // Test both torso and shin against furniture, trees, projecting shopfronts.
 for(const [aabb,inverse,obb] of obstacles){
  if(x<aabb.min.x||x>aabb.max.x||-y<aabb.min.z||-y>aabb.max.z)continue;
  for(const z of [.47,1.18,1.75]){
   point.y=z;
   assert.ok(!obb.containsPoint(local.copy(point).applyMatrix4(inverse)),'obstacle: '+x+','+y+' at '+z);
  }
 }
 if(samples%77)return;
 point.y=2;
 ray.set(point,new T.Vector3(0,-1,0));
 const top=ray.intersectObjects(floor,false)[0]?.point.y;
 assert.ok(top>=0&&top<.19,'uncovered pavement at '+x+','+y+'; height '+top);
}
for(let i=1;i<route.length;i++){
 const [a,b]=route[i-1],[x,y]=route[i],n=Math.ceil(Math.hypot(x-a,y-b)/.055);
 for(let j=0;j<=n;j++)verify(a+(x-a)*j/n,b+(y-b)*j/n);
}
for(let y=-150;y<897.6;y+=.065)for(const d of [10.9,-10.9])verify(cx(y)+d,y);
for(let d=10.9;d<=39;d+=.045)verify(cx(710)-d,710);
// At eye level the new curved front and the taller side block must remain
// behind the public forecourt limit. Don't accept windows extending into
// the permitted approach even if the main street route itself still passes.
const frontRay=new T.Raycaster(undefined,new T.Vector3(-1,0,0),0,60);
let portalChecks=0;
for(let y=695;y<=716;y+=.1){
 frontRay.ray.origin.set(cx(y)-28,1.6,-y);
 const p=frontRay.intersectObject(group,true)[0]?.point;
 assert.ok(p&&!ok(p.x+.15,y),'walkable through mall portal at '+y);
 portalChecks++;
}
assert.match(commerceLocation(cx(713)-25,713),/2022/);
console.log('Historical retail portal: '+portalChecks+' bounding rays at eye level.');
// The north forecourt is now a walkable branch, not a thin decorative
// backdrop. Test live movement from the road to the pre-existing photo model.
const floorRay=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,.5);
let gymChecks=0,gymLength=0;
for(const path of [gymRoute,[...gymRoute].reverse()]){
 for(let k=1;k<path.length;k++){
  const [x,y]=path[k-1],[u,v]=path[k],len=Math.hypot(u-x,v-y),n=Math.ceil(len/.059);
  gymLength+=len;
  for(let j=1;j<=n;j++){
   const dx=(u-x)/n,dy=(v-y)/n,a=x+j*dx,b=y+j*dy;
   const [nx,ny]=moveExteriorRoute(a-dx,b-dy,dx,dy);
   assert.ok(Math.hypot(nx-a,ny-b)<1e-6,'forecourt link clipped at '+[a,b]);
   verify(a,b);
   if(j%5)continue;
   floorRay.ray.origin.set(a,.47,-b);
   const h=floorRay.intersectObject(group,true)[0]?.point.y;
   assert.ok(Math.abs(height(a,b)-h)<.013,'floating above missing plaza at '+[a,b,h]);
   gymChecks++;
  }
 }
}
for(const [x,y] of [[-204.24,59],[-204.24,71],[-218.24,85.7],[-191.24,85.7],[-224,90]]){
 assert.ok(!ok(x,y),'forecourt reaches building, steps, or stonework '+[x,y]);
}
assert.match(commerceLocation(...gymRoute.at(-1)),/体育馆 · 北区前场/);
for(const [x,y] of [[-201,72],[-237,80],[-221.44,85]])assert.ok(commerceSuppressLegacyTree(x,y));
for(const [x,y] of [[-201,65.85],[-237,96],[-177.1,98],[-47,-106]])assert.ok(!commerceSuppressLegacyTree(x,y));
const [gymId,,gymH,gymPlan]=rows.get(commerceEvidence.gymFront.way);
const gym=photoModel(gymId,gymPlan,gymH);
const stoneWall=gym.children.find(o=>o.geometry.parameters?.width===9.2);
const stonePier=gym.children.find(o=>o.geometry.parameters?.width===1.6);
assert.ok(stoneWall.position.x<0&&stonePier.position.x>0,
 'photo-facing right title wall must be west of left pier');
const dividers=gym.children.filter(o=>o.name==='north stair planter wall');
assert.equal(dividers.length,2);
const stairsLanding=gym.children.find(o=>o.geometry.parameters?.width===41.9);
assert.equal(stairsLanding.geometry.parameters.height,3.15);
for(const divider of dividers){
 const p=divider.geometry.attributes.position;
 assert.ok(p.getY(0)<0&&p.getY(2)<0,'stone divider anchored below apron');
 assert.ok(p.getY(4)>.35&&p.getY(4)<.5&&p.getY(6)>3.15&&p.getY(6)<3.65);
 assert.ok(p.getZ(6)>stairsLanding.position.z-stairsLanding.geometry.parameters.depth/2,
  'stone planter must reach the stair head / landing');
}
console.log('Gym forecourt: '+(gymLength/2).toFixed(1)+' m each way, '+gymChecks+' movement and grade rays.');
for(const y of [-150,47,363,688,897.6]){
 group.userData.update(cx(y),y);
 assert.ok(group.children.some(child=>!child.visible));
 assert.ok(group.getObjectByName('施家南路 / '+Math.floor((y+150)/150)).visible);
}
// Shared road/paver finishes use front faces; a reversed winding would leave
// holes in the textured variant even though the fallback is double-sided.
const materials=new Map();
const finished=makeCommerce(new T.Scene(),{finish:(kind,length)=>{
 assert.equal(length,1);
 const m=new T.MeshStandardMaterial();
 materials.set(m,kind);
 return m;
}});
const streets=[];let rampVertices=0;
const lanes=new Map([['road',0],['paving',0]]);
finished.traverse(obj=>{
 const kind=materials.get(obj.material);if(!kind)return;
 const {position,uv,normal}=obj.geometry.attributes;
 assert.equal(uv.count,position.count);
 assert.ok(uv.array.every(Number.isFinite));
 streets.push(obj);
 for(let i=0;i<normal.count;i++){
  const up=normal.getY(i);
  if(up>.999)continue;
  // Dropped kerbs may slope at most 1:14.9 in local coordinates. Roads and
  // the rest of the pavement are still required to be level and front-facing.
  assert.ok(kind==='paving'&&up>.9977,'pavement winding or excessive slope');
  rampVertices++;
 }
 lanes.set(kind,lanes.get(kind)+1);
});
assert.deepEqual([...lanes.values()],[7,7]);
// Two ends with two side flares per crossing, plus two approaches on both sides of
// both junctions. Each planar ramp is two triangles in an existing batch.
assert.equal(rampVertices,(9*2*3+2*2*2)*6);
let gradeChecks=0;
function profile(y,d,expected){
 const x=cx(y)+d;
 assert.ok(ok(x,y),'grade outside route '+[x,y]);
 ray.ray.origin.set(x,1.5,-y);
 const z=ray.intersectObjects(streets,false)[0]?.point.y;
 assert.ok(Math.abs(z-expected)<.002,'missing or misgraded strip '+[x,y,z,expected]);
 assert.ok(Math.abs(height(x,y)-z)<.002,'eye height diverges from mesh '+[x,y,z]);
 gradeChecks++;
}
for(const y of [-88,77,229,338,385,558,660,688,798]){
 for(const s of [-1,1])for(const shift of [-2.3,0,2.3]){
  for(let j=0;j<=24;j++){
   const d=7.75+j*.10;
   profile(y+shift,d*s,.003+.1*Math.max(0,Math.min(1,(d-8)/1.5)));
  }
  profile(y+shift,10.9*s,.103);
 }
 for(const s of [-1,1])for(const side of [-1,1])for(const d of [8.36,8.8,9.4]){
  for(let j=0;j<=16;j++){
   const along=.1*j;
   profile(y+side*(2.32+along),s*d,.003+.1*Math.min(1,Math.max(d-8,along)/1.5));
  }
 }
}
for(const [mid,half] of [[361.2,14.6],[674,5.7]]){
 for(const s of [-1,1])for(const side of [-1,1])for(const offset of [8.91,10.9,12.88]){
  for(let j=0;j<=22;j++){
   const u=-.35+j*.10;
   profile(mid+s*(half+u),side*offset,.010+.093*Math.max(0,Math.min(1,u/1.5)));
  }
 }
}
for(const y of [-150,897.6])for(const d of [-10.9,10.9])assert.equal(height(cx(y)+d,y),.11);
assert.equal(height(-42,-109),.11);
assert.equal(height(-392.2,901),.11);
console.log('Shijia dropped kerbs: '+gradeChecks+' rendered slope / eye-height checks.');
console.log('Shijia corridor: '+samples+' samples, '+district.footprints.length+' matching footprints, '+triangles+' triangles. Both lanes, mall approach, junctions, park seams and culling pass.');

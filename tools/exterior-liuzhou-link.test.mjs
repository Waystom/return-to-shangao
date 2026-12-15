import assert from 'node:assert/strict';
import * as T from 'three';
import {
 makeExteriorRoute,exteriorAllowed,moveExteriorRoute,exteriorFloorHeight,exteriorRouteLocation,northGate,roadY
} from '../src/exterior-route.mjs';
import {eastPublicRoute,eastPublicHandoff} from '../src/exterior-east-public.mjs';
import {SOUTH_AXIS,liuzhouSouthAllowed} from '../src/exterior-liuzhou-south.mjs';
assert.deepEqual(eastPublicHandoff,SOUTH_AXIS[0]);
const points=[northGate,[1,roadY(1)+18.7],[1,roadY(1)-19.63],...eastPublicRoute,...SOUTH_AXIS.slice(1)];
const distance=points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
let n=0;
for(const line of [points,[...points].reverse()]){
 let pos=line[0];
 for(const goal of line.slice(1)){
  const dx=goal[0]-pos[0],dy=goal[1]-pos[1],m=Math.ceil(Math.hypot(dx,dy)/.07);
  for(let i=0;i<m;i++){
   pos=moveExteriorRoute(...pos,dx/m,dy/m);
   assert.ok(exteriorAllowed(...pos));n++;
  }
  assert.ok(Math.hypot(pos[0]-goal[0],pos[1]-goal[1])<1e-5, 'cannot connect '+goal+' from '+pos);
 }
}
const scene=new T.Scene(), g=makeExteriorRoute(scene,[]);
g.visible=true;
const seen=new Set();let surfaceCount=0,previous;
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,1.15);
for(let i=3;i<points.length;i++){
 const a=points[i-1],b=points[i],m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.85);
 for(let j=0;j<=m;j++){
  const t=j/m,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
  g.userData.update(x,y);scene.updateMatrixWorld(true);
  const all=[];g.traverseVisible(o=>{if(o.isMesh)all.push(o)});
  ray.ray.origin.set(x,.62,-y);
  const z=ray.intersectObjects(all,false)[0]?.point.y;
  assert.ok(Number.isFinite(z), 'cannot find a rendered floor '+[x,y]);
  assert.ok(Math.abs(z-exteriorFloorHeight(x,y))<.139,'rendered floor must follow eye-level profile '+[x,y,z]);
  if(previous!==undefined)assert.ok(Math.abs(previous-z)<.115,'unintended discontinuity '+[previous,z,x,y]);
  previous=z;seen.add(exteriorRouteLocation(x,y));surfaceCount++;
 }
}
assert.ok([...seen].some(s=>s.includes('环东南路南横道')));
assert.ok([...seen].some(s=>s.includes('南步桥')));
assert.equal(liuzhouSouthAllowed(259,-62.75),false,'do not open the continuation east of this bridge');
assert.equal(exteriorAllowed(98,-73.6),false,'north arm remains closed');
console.log('Liuzhou link: '+distance.toFixed(1)+' m from campus front, '+n+' two-way movement steps, '+surfaceCount+' real ground-height checks.');

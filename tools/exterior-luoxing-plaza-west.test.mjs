import assert from 'node:assert/strict';
import * as T from 'three';
import * as R from '../src/exterior-route.mjs';
import {commercePositionAllowed,commerceFloorHeight} from '../src/exterior-commerce.mjs';
import {luoxingPlazaAxis as a,luoxingPlazaWestAllowed as allow} from '../src/exterior-luoxing-plaza-west.mjs';
const scene=new T.Scene(),group=R.makeExteriorRoute(scene,[],{defer:null});
group.userData.prepareAt(-384,683);scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
function top(x,y){
 ray.set(new T.Vector3(x,1.7,-y),down);
 return ray.intersectObject(group,true).find(i=>Math.abs(i.face.normal.y)>.995)?.point.y;
}
assert.match(R.exteriorRouteLocation(-421,a(-421)+8.2),/财富广场南侧步道/);
let ground=0,steps=0,controls=0;
for(let i=0;i<401;i++){
 const x=-451.985+.2*i,lo=7.78-.64*Math.min(1,Math.max(0,(-371.65-x)/1.4));
 for(const f of [.035,.13,.22,.34,.48,.55,.67,.78,.88,.955,.98]){
  const y=a(x)+lo+(8.86-lo)*f,z=top(x,y);
  assert(R.exteriorAllowed(x,y));assert(Math.abs(R.exteriorFloorHeight(x,y)-z)<.005,[x,y,z]);ground++;
 }
 for(const s of [-11,-8.65,-5.8,-4,0,4,5.7,6.3,7.12,8.9,9.4,10.1,11.5,13,15,16.1,17.8,25]){
  assert(!allow(x,a(x)+s)); controls++;
 }
}
for(let j=0;j<125;j++)for(let i=0;i<57;i++){
 const x=-372.05+i*.2,y=677+j*.192;
 if(commercePositionAllowed(x,y)){assert(R.exteriorAllowed(x,y));assert.equal(R.exteriorFloorHeight(x,y),commerceFloorHeight(x,y));}
}
for(const off of [7.94,8.04,8.15,8.23,8.34,8.46,8.57,8.67,8.75]){
 const q=[[-370.7,694.8],[-370.7,683.70],[-371.65,a(-371.65)+off],[-451.88,a(-451.88)+off]];
 assert(q.slice(0,3).every(p=>commercePositionAllowed(...p)));
 for(const P of [q,q.toReversed()]){
  let [x,y]=P[0];
  for(const [u,v] of P.slice(1)){
   const A=x,B=y,dx=u-x,dy=v-y,n=Math.ceil(Math.hypot(dx,dy)/.121);
   for(let i=0;i<n;i++){
    const h0=R.exteriorFloorHeight(x,y);
    [x,y]=R.moveExteriorRoute(x,y,dx/n,dy/n);
    assert(Math.hypot(x-A-dx*(i+1)/n,y-B-dy*(i+1)/n)<1e-7);
    const h1=R.exteriorFloorHeight(x,y);
    assert(Math.abs(h1-h0)<.0013);assert(Math.abs(top(x,y)-h1)<.026);
    steps++;
   }
  }
 }
}
for(const s of [7.18,7.35,7.56,7.81,8.05,8.32,8.65,8.83]){
 const p=R.moveExteriorRoute(-451.65,a(-451.65)+s,-4,-.38);
 assert(p[0]>=-452&&p[0]<-451.92);assert(!R.exteriorAllowed(-452.01,a(-452.01)+s));
}
assert.equal(R.exteriorRouteLength.toFixed(3),'1810.663');
console.log({ground,steps,controls,centrelineMetres:80.35*Math.hypot(1,.095)});

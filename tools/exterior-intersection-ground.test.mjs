import assert from 'node:assert/strict';
import * as T from 'three';
import {makeEndpoint} from '../src/exterior-endpoint.mjs';
import {JIEFANG_ROAD_EAST_JOIN} from '../src/exterior-jiefang.mjs';
import {exteriorAllowed,exteriorFloorHeight} from '../src/exterior-route.mjs';

// Regression for the mismatched rotated and straight asphalt caps, not a
// history/access assertion. Only inspect the top faces below zebra paint.
const {x,y,halfWidth,height}=JIEFANG_ROAD_EAST_JOIN;
const scene=new T.Scene(),group=makeEndpoint(scene);
group.userData.update(x,y);scene.updateMatrixWorld(true);
const sections=[group.getObjectByName('施家路与解放东路'),
 group.getObjectByName('解放东路西段 · 永安里与日晖桥港')];
const ground=[],m=new T.Matrix4();
for(const section of sections){
 assert.ok(section);
 for(const o of section.children){
  if(!o.isMesh)continue;
  if(!o.isInstancedMesh){ground.push(o);continue}
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);
   const a=m.elements;
   if(a[13]-Math.abs(a[5])*.5>.18||
      Math.abs(a[12]-x)>3+(Math.abs(a[0])+Math.abs(a[8]))*.5||
      Math.abs(-a[14]-y)>7+(Math.abs(a[2])+Math.abs(a[10]))*.5)continue;
   const clone=new T.Mesh(o.geometry,o.material);
   clone.matrix.copy(m);clone.matrixAutoUpdate=false;clone.updateMatrixWorld(true);ground.push(clone);
  }
 }
}
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.31);
const layers=(ax,ay)=>{ray.ray.origin.set(ax,.148,-ay);return ray.intersectObjects(ground)
 .filter(v=>Math.abs(v.point.y-height)<1e-5);};
for(const distance of [.23,.74,1.35,2.19,3.87,4.83,5.94]){
 assert(distance<halfWidth);
 for(const s of [-1,1])for(const f of [.22,.46,.77]){
  const ax=x-s*distance*.112*f,ay=y+s*distance;
  assert.equal(layers(ax,ay).length,1,'one clean deck, not zero or two: '+[ax,ay]);
 }
}
assert.ok(exteriorAllowed(-423.6,1318)&&exteriorFloorHeight(-423.6,1318)===.11);
assert.ok(!exteriorAllowed(-416.35,1318.05));
console.log('42 matched asphalt seam rays; independent existing west crossing and traffic restriction unchanged.');

import assert from 'node:assert/strict';
import * as T from 'three';
import {commerceCenterX} from '../src/exterior-commerce.mjs';
import {exteriorAllowed,exteriorFloorHeight,makeExteriorRoute} from '../src/exterior-route.mjs';
const root=new T.Group(),route=makeExteriorRoute(root,undefined,{defer:null});
const front=y=>-280.2-(y-82.8)*6/60.6;
let checked=0;
for(const [y,open] of [[158,[122,126,130]],[129,[122,126,130,134,138,142]],[86,[118,122,126,130,134]]]){
 const x=commerceCenterX(y)-11.7;
 assert.ok(exteriorAllowed(x,y));
 const eye=new T.Vector3(x,1.65+exteriorFloorHeight(x,y),-y),meshes=[];
 route.userData.prepareAt(x,y);root.updateMatrixWorld(true);
 root.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
 const cast=(ty,h)=>new T.Raycaster(eye,new T.Vector3(front(ty),h,-ty).sub(eye).normalize(),0,100).intersectObjects(meshes,false)[0]?.point;
 for(const ty of open){
  assert.equal(cast(ty,11.65),undefined,'north crown opening is actual space, not glass');
  checked++;
 }
 if(y===86)for(const ty of [97,100,103])
  assert.ok(cast(ty,11.65)?.y>11.4,'south crown volume is retained');
}
console.log(checked,'north annex aperture rays plus retained south controls; full campus foreground separately checked.');

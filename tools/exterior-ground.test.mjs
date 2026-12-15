/* Run with node tools/exterior-ground.test.mjs.
 * Check what the player actually stands over in the assembled model, not
 * just whether the separate collision predicates approve those coordinates.
 */
import assert from 'node:assert/strict';
import * as T from 'three';
import { makeExteriorRoute, exteriorRoute, exteriorAllowed } from '../src/exterior-route.mjs';

const scene=new T.Scene(), group=makeExteriorRoute(scene,[]);
group.visible=true;
scene.updateMatrixWorld(true);
const down=new T.Vector3(0,-1,0);
const ray=new T.Raycaster(undefined,down,0,1.2);
const meshes=[];
let samples=0, min=Infinity, max=-Infinity;
function grounded(x,y,label){
 assert.ok(exteriorAllowed(x,y),`${label}: collision mask rejects ${x.toFixed(3)},${y.toFixed(3)}`);
 group.userData.update(x,y);
 meshes.length=0;
 group.traverseVisible(node=>{if(node.isMesh)meshes.push(node);});
 // Below knees, so nearby canopies cannot accidentally count as ground.
 ray.ray.origin.set(x,.49,-y);
 const floor=ray.intersectObjects(meshes,false)[0]?.point.y;
 assert.ok(Number.isFinite(floor)&&floor>=-.095&&floor<=.32,
   `${label}: no plausible pavement at (${x.toFixed(3)},${y.toFixed(3)}), height=${floor}`);
 samples++;min=Math.min(min,floor);max=Math.max(max,floor);
}
for(let i=1;i<exteriorRoute.length;i++){
 const [u,v]=exteriorRoute[i-1],[x,y]=exteriorRoute[i];
 const count=Math.ceil(Math.hypot(x-u,y-v)/5);
 for(let j=0;j<=count;j++){
   const t=j/count;
   grounded(u+(x-u)*t,v+(y-v)*t,`leg ${i}`);
 }
}
// The three cross-module joints need sub-metre checks because a five-metre
// sampling grid could otherwise jump across a small but visible opening.
const joints=[
 [[-123.8,-125.974],[-124.2,-126.066]],
 [[-284.5,-150.3],[-284.5,-149.7]],
 [[-392.2,897.27],[-392.2,897.93]]
];
for(let k=0;k<joints.length;k++){
 const [[u,v],[x,y]]=joints[k];let old;
 for(let j=0;j<=12;j++){
  const t=j/12;
  grounded(u+(x-u)*t,v+(y-v)*t,`seam ${k+1}`);
  const floor=ray.intersectObjects(meshes,false)[0].point.y;
  if(old!==undefined)assert.ok(Math.abs(old-floor)<.14,`pavement step at seam ${k+1}: ${old} → ${floor}`);
  old=floor;
 }
}
console.log(`${samples} walk surface checks across active LODs and 3 seams; floor range ${min.toFixed(3)}–${max.toFixed(3)} m.`);

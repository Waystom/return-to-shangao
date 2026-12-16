import assert from 'node:assert/strict';
import * as T from 'three';
import {ENDPOINT_PARK_PATHS, makeEndpoint} from '../src/exterior-endpoint.mjs';

// Check the rendered paving at both sides of every bend, not just the
// collision line. The old raised square covered some kerbs and missed others.
const scene=new T.Scene(),root=makeEndpoint(scene);
root.userData.update(-343,901);
scene.updateMatrixWorld(true);
const park=root.getObjectByName('康济滨河公园与嘉善塘');
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.4);
let samples=0;
for(const path of ENDPOINT_PARK_PATHS)for(let i=1;i+1<path.length;i++){
 const [x,y]=path[i],[a,b]=path[i-1],[u,v]=path[i+1];
 const heading=Math.atan2(y-b,x-a),delta=Math.atan2(v-y,u-x)-heading;
 const half=Math.atan2(Math.sin(delta),Math.cos(delta))/2;
 const mid=heading+half;
 for(const side of [-1,1])for(const [d,top] of [[.2,.066],[1.50,.066],[1.54,.0545],[1.70,.0545],[1.76,-.026]]){
  const s=side*d/Math.cos(half);
  ray.ray.origin.set(x-s*Math.sin(mid),.20,-y-s*Math.cos(mid));
  const h=ray.intersectObject(park,true)[0]?.point.y;
  assert.ok(Math.abs(h-top)<1e-5,'unexpected surface at bend '+[x,y,side,d,h,top]);
  samples++;
 }
}
console.log(samples+' Kangji estimated-path bend rays: flush interior, uninterrupted pale edging and grass beyond.');

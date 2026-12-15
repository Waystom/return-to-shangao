import assert from 'node:assert/strict';
import * as T from 'three';
import {makeEndpoint,endpointPositionAllowed as ok} from '../src/exterior-endpoint.mjs';
import {LEAN_NORTH_EVIDENCE as evidence,leanNorthCoversPaint} from '../src/exterior-lean-north.mjs';
const g=makeEndpoint(new T.Scene()),road=g.children[1].children.find(o=>!o.isInstancedMesh);
g.updateMatrixWorld(true);
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,2);
const x=y=>-406.2-(y-1210)*9.9/105;
let n=0;
for(let y=1264.75;y<1302.8;y+=.07){
 ray.ray.origin.set(x(y),1.5,-y);
 assert.ok(Math.abs(ray.intersectObject(road)[0]?.point.y-.021)<1e-5);
 assert.ok(!ok(x(y),y));n++;
}
assert.ok(!leanNorthCoversPaint(1259)&&!leanNorthCoversPaint(1303));
for(const p of [[-420.08,1266],[-406.703,1297],[-421.803,1283]])assert.ok(ok(...p));
assert.deepEqual(Object.keys(evidence.faces).map(Number),[1353393270,1360853700,1360853701]);
console.log(n+' rendered single-line samples and unchanged public route clearance.');

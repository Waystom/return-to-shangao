import assert from 'node:assert/strict';
import * as T from 'three';
import {ENDPOINT_EVIDENCE,ENDPOINT_PARK_PATHS,makeEndpoint,endpointPositionAllowed} from '../src/exterior-endpoint.mjs';
import {makeExteriorRoute,moveExteriorRoute,exteriorAllowed,exteriorFloorHeight} from '../src/exterior-route.mjs';
const e=ENDPOINT_EVIDENCE.park.westEntrance;
assert.equal(e.capture,'2022-12');
assert.equal(e.parkWay,480247331);
assert.equal(e.sameIn2025,null);
assert.deepEqual(ENDPOINT_PARK_PATHS[0].at(-1),[-557,864.2]);
const scene=new T.Scene(),root=makeExteriorRoute(scene,[]);
root.visible=true;root.userData.prepareAt(-396.6,873);scene.updateMatrixWorld(true);
const mesh=[];
root.traverseVisible(m=>{if(m.isMesh)mesh.push(m)});
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.12);
let floor=0,stone=0;
for(let x=-403.34;x< -393.26;x+=.063){
 for(const d of [-1.27,-.65,0,.65,1.27]){
  assert.ok(exteriorAllowed(x,873+d));
  assert.equal(exteriorFloorHeight(x,873+d),.11);
  ray.ray.origin.set(x,.83,-873-d);
  const z=ray.intersectObjects(mesh,false)[0]?.point.y;
  assert.ok(z>=.0664&&z<=.0675,'sub-millimetre variation over old support '+[x,d,z]);
  floor++;
 }
 assert.ok(!endpointPositionAllowed(x,874.59),'stone line is outside walk');
 ray.ray.origin.set(x,.83,-874.59);
 const y=ray.intersectObjects(mesh,false)[0]?.point.y;
 assert.ok(y>.055&&y<.068,'low original stone-side datum '+[x,y]);
 stone++;
}
const connect=[[-389.6,873],[-391.1,873],[-394,873],[-403.3,873],[-406.1,873.4]];
for(const list of [connect,[...connect].reverse()]){
 let pos=list[0];
 for(let i=1;i<list.length;i++){
  const [x,y]=list[i-1],[u,v]=list[i],n=Math.ceil(Math.hypot(x-u,y-v)/.06);
  for(let j=1;j<=n;j++){
   const a=x+(u-x)*j/n,b=y+(v-y)*j/n;
   pos=moveExteriorRoute(...pos,a-pos[0],b-pos[1]);
   assert.ok(Math.hypot(pos[0]-a,pos[1]-b)<1e-7,[a,b,pos]);
  }
 }
}
console.log(floor+' old support rays, '+stone+' low edge rays, and original public approach in both directions.');

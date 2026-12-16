import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {BRICK_BRIDGE_BANKS,prepareExteriorBrickBridgeBanks} from '../src/exterior-brick-bridge-legacy.mjs';
import {LEGACY_PARK_RANGES,prepareExteriorParkLegacy} from '../src/exterior-legacy-park.mjs';
import {makeExteriorRoute,exteriorAllowed,exteriorFloorHeight,roadY} from '../src/exterior-route.mjs';

const bytes=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const size=bytes.readUInt32LE();
const meta=JSON.parse(bytes.toString('utf8',4,4+size));
const offset=4+Math.ceil(size/4)*4+meta.blocks.slice(0,37).reduce((a,b)=>a+40*b[0],0);
const count=meta.blocks[37][0];
const raw=new Int32Array(bytes.buffer,bytes.byteOffset+offset,count*10);
const pos=new Float32Array(count*9),col=new Uint8Array(count*9),kind=new Uint8Array(count*3);
for(let f=0;f<count;f++){
 const m=meta.mats[raw[10*f+9]];
 for(let v=0;v<3;v++){
  const i=9*f+3*v,j=10*f+3*v;
  pos[i]=raw[j]/1000;pos[i+1]=raw[j+2]/1000;pos[i+2]=-raw[j+1]/1000;
  col[i]=m[0]*255;col[i+1]=m[1]*255;col[i+2]=m[2]*255;kind[3*f+v]=m[3];
 }
}
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(pos,3));
geo.setAttribute('color',new T.BufferAttribute(col,3,true));
geo.setAttribute('kind',new T.BufferAttribute(kind,1));
const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
const old=new T.Mesh(geo,mat),exterior=new T.Mesh(geo,[mat]);
const original=pos.slice(),signatureRaw=raw.slice();
assert.ok(prepareExteriorParkLegacy(geo,37,raw));
const prior=geo.groups.slice();
signatureRaw[BRICK_BRIDGE_BANKS[1][0]*10]^=1;
assert.equal(prepareExteriorBrickBridgeBanks(T,geo,37,signatureRaw,roadY,mat),undefined);
assert.deepEqual(geo.groups,prior,'unverified exported box must preserve existing park exclusions');
const banks=prepareExteriorBrickBridgeBanks(T,geo,37,raw,roadY,mat);
assert.ok(banks&&!banks.visible);
assert.deepEqual(pos,original,'legacy campus render attributes must remain unmodified');
assert.equal(banks.geometry.getAttribute('position').count/3,48);
const holes=[...BRICK_BRIDGE_BANKS,...LEGACY_PARK_RANGES].map(([a,b])=>[a*3,b*3]);
assert.equal(geo.groups.length,holes.length+1);
for(let i=0;i<holes.length;i++){
 const [a,b]=holes[i];
 assert.equal(geo.groups[i].start+geo.groups[i].count,a);
 assert.equal(geo.groups[i+1].start,b);
}
const scene=new T.Scene(),road=makeExteriorRoute(scene,[]);
road.visible=true;road.userData.prepareAt(-119,roadY(-119)+19.5);scene.updateMatrixWorld(true);
const ground=[];road.traverseVisible(o=>{if(o.isMesh)ground.push(o)});
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.31);
const hits=(x,y,objects)=>{
 ray.ray.origin.set(x,.2,-y);
 return ray.intersectObjects(objects,false);
};
const over=(x,y,objects)=>hits(x,y,objects)[0]?.point.y;
const near=(a,b)=>Math.abs(a-b)<1e-5;
let stripes=0,street=0,oldBanks=0;
for(const X of [-119,-141])for(const d of [-.241,-.177,-.09,.042,.148,.237]){
 const x=X+d;
 for(const side of [-1,1])for(const lateral of [3.611,4.44,5.971,7.266,9.661,10.423,11.875,13.691,15.062,15.644]){
  const y=roadY(x)+lateral*side;
  const hit=hits(x,y,[old,...ground])[0];
  assert.ok(hit.object===old&&near(hit.point.y,.07),'old bank must reproduce road obstruction '+[x,y,hit.point.y]);
  const after=hits(x,y,[exterior,banks,...ground])[0];
  assert.ok(after&&after.point.y<.034,'continuous original asphalt revealed at '+[x,y,after?.point.y]);
  assert.ok(!exteriorAllowed(x,y),'appearance is not an added crossing');
  stripes++;
 }
 for(const s of [16.95,17.53,18.16,19.1,20.051,21.251,22.21]){
  for(const sign of [-1,1]){
   const y=roadY(x)+s*sign;
   assert.ok(exteriorAllowed(x,y)&&exteriorFloorHeight(x,y)===.11);
   const first=over(x,y,[old,...ground]),last=over(x,y,[exterior,banks,...ground]);
   assert.ok(near(first,last),'public sidewalk changed '+[x,y,first,last]);street++;
  }
 }
 // No original portion beyond the paved cut is deleted (e.g. channel far
 // north and south, where none of the new curb materials may be present).
 for(const y of [-251,-220,-206,-184,-104,-92,-81,-68,-55,-44,54,132,501]){
  const first=hits(x,y,[old]).find(h=>BRICK_BRIDGE_BANKS.some(([a,b])=>h.faceIndex>=a&&h.faceIndex<b))?.point.y;
  const last=over(x,y,[banks]);
  assert.ok(near(first,.07)&&near(last,.07),'far old bank '+[x,y,first,last]);
  oldBanks++;
 }
}
console.log(stripes+' old through-road bank strikes repaired, '+street+' matching public pavement rays, '+oldBanks+' banks preserved ray-to-ray, campus buffers/park group and mutation guards pass.');

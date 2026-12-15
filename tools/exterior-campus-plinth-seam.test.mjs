import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {trimCampusPlinthSeam} from '../src/exterior-walk.mjs';

const b=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)));
const len=b.readUInt32LE(0),meta=JSON.parse(b.subarray(4,4+len));
const read=index=>{
 const off=4+4*Math.ceil(len/4)+40*meta.blocks.slice(0,index).reduce((a,[n])=>a+n,0);
 return new Int32Array(b.buffer,b.byteOffset+off,10*meta.blocks[index][0]);
};
const brick=[...meta.mats[0].slice(0,3).map(v=>Math.floor(v*255)),meta.mats[0][3]];
const build=(raw,start=0,last=raw.length/10)=>{
 const count=last-start,xyz=new Float32Array(count*9),c=new Uint8Array(count*9),k=new Uint8Array(count*3);
 for(let j=0;j<count;j++){
  const t=(j+start)*10,m=meta.mats[raw[t+9]];
  for(let i=0;i<3;i++){
   const s=t+i*3,d=j*9+i*3;
   xyz.set([raw[s]/1000,raw[s+2]/1000,-raw[s+1]/1000],d);
   c.set(m.slice(0,3).map(q=>Math.floor(q*255)),d);
   k[j*3+i]=m[3];
  }
 }
 return new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(xyz,3))
  .setAttribute('color',new T.BufferAttribute(c,3,true)).setAttribute('kind',new T.BufferAttribute(k,1));
};
const raw=read(44),old=build(raw),fixed=build(raw),backup=raw.slice();
assert.ok(trimCampusPlinthSeam(fixed,44,raw,brick));
assert.deepEqual(raw,backup,'never modify source or collision input');
assert.equal(fixed.index,null,'no additional index or draw groups');
assert.equal(fixed.getAttribute('position').count,504);
for(const name of ['position','color','kind']){
 const a=old.getAttribute(name),c=fixed.getAttribute(name),dim=a.itemSize;
 assert.deepEqual(a.array.subarray(6*dim),c.array.subarray(36*dim),'all other baked triangles left byte-identical');
}
for(let i=0;i<30;i++)assert.ok(Math.abs(fixed.getAttribute('position').getY(i)-.081)<.0001,'existing surface height retained');
for(let i=30;i<36;i++){
 const x=fixed.getAttribute('position').getX(i),y=fixed.getAttribute('position').getY(i);
 assert.ok(x>=34.499&&x<=82.627&&y<=.02001&&y>=-.02801);
 assert.equal(fixed.getAttribute('kind').getX(i),2,'use the adjacent original brick shading');
}
const unknown=build(raw),wrong=raw.slice();wrong[2]++;
for(const [block,record] of [[37,raw],[44,wrong],[44,raw.subarray(10)]])
 assert.equal(trimCampusPlinthSeam(unknown,block,record,brick),false,'skip if a new export is not the same mesh');
assert.deepEqual(unknown.getAttribute('position').array,old.getAttribute('position').array);

const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
const mesh=g=>new T.Mesh(g,mat);
const [A,B]=[mesh(old),mesh(fixed)];
const base=[mesh(build(read(6),2,4)),mesh(build(read(37),2,4))];
const wall=x=>-80.854+.146*x;
const close=(a,b)=>assert.ok(Math.abs(a-b)<.0002,[a,b].join(' ≠ '));
const down=(objects,x,d)=>{
 const r=new T.Raycaster(new T.Vector3(x,.2,-(wall(x)+d)),new T.Vector3(0,-1,0),0,.24);
 return r.intersectObjects(objects)[0]?.point.y;
};
let sampled=0;
for(let x=24.25;x<82.55;x+=.204){
 const oldDepth=(-97.8+(x+115)*29.67/199)-wall(x);
 for(const d of [-1.5,-.62,.17]){
  close(down([A,...base],x,d),.081);close(down([B,...base],x,d),.081);
 }
 for(const d of [.225,(.22+oldDepth)*.5]){
  close(down([A,...base],x,d),.081);
  close(down([B,...base],x,d),x<=34.5?.022:-.021);
 }
 for(const d of [.52,.76])close(down([A,...base],x,d),down([B,...base],x,d));
 sampled++;
}
assert.ok(sampled>280);
for(let x=34.6;x<82.5;x+=.27){
 for(const y of [-.019,-.005,.010,.018]){
  const r=new T.Raycaster(new T.Vector3(x,y,-(wall(x)+.44)),new T.Vector3(0,0,1),0,.3);
  const hit=r.intersectObject(B)[0];
  assert.ok(hit,'a visible gap opens under the brick '+[x,y]);
  const d=-hit.point.z-wall(x);
  close(d,(77.147-(x-23.970)*(77.147-68.533)/(82.971-23.970))*(-1)-wall(x));
 }
}
console.log(sampled+' full-width samples restore supported original terrain, with no gap along the exact inner brick face and no outside geometry change.');

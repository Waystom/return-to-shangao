import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import * as T from 'three';
import {tilePaintEdges} from '../src/exterior-walk.mjs';
const b=gunzipSync(fs.readFileSync(new URL('../docs/assets/world.bin',import.meta.url))),len=b.readUInt32LE(),
 m=JSON.parse(b.toString('utf8',4,4+len)),bi=12,[count]=m.blocks[bi];
const data=new Int32Array(b.buffer,b.byteOffset+4+4*Math.ceil(len/4)+
 m.blocks.slice(0,bi).reduce((t,[k])=>t+k*40,0),count*10);
const p=new Float32Array(count*9),c=new Uint8Array(count*9),k=new Uint8Array(count*3);
for(let i=0;i<count;i++)for(let j=0;j<3;j++){
 const q=i*10+j*3,r=i*9+j*3,mix=m.mats[data[i*10+9]];
 p[r]=data[q]/1000;p[r+1]=data[q+2]/1000;p[r+2]=-data[q+1]/1000;
 c.set(mix.slice(0,3).map(ch=>Math.floor(ch*255)),r);k[i*3+j]=mix[3];
}
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
g.setAttribute('kind',new T.BufferAttribute(k,1));g.setAttribute('color',new T.BufferAttribute(c,3,true));
const rows=[52760,52784,52808,63436,63460,63484].flatMap(o=>[o,o+2,o+4,o+8]);
const touched=new Set(rows.flatMap(o=>[o,o+1])), altered=data.slice();altered[rows.at(-1)*10+9]++;
assert.equal(tilePaintEdges(g,bi,altered),false,'reject changed legacy face');
assert.equal(p,g.getAttribute('position').array);
assert.ok(tilePaintEdges(g,bi,data));
assert.equal(g.getAttribute('uv'),undefined,'legacy shader picks UVs from world coordinates');
const q=g.getAttribute('position').array,c1=g.getAttribute('color').array,k1=g.getAttribute('kind').array;
assert.equal(q.length/9-count,432);
const tri=new T.Triangle(),norm=new T.Vector3();
function shape(v,i){
 tri.a.fromArray(v,i);tri.b.fromArray(v,i+3);tri.c.fromArray(v,i+6);
 return {area:tri.getArea(),normal:tri.getNormal(norm).toArray().map(n=>Math.fround(n)+0)};
}
let tail=p.length;
for(const j of rows){
 const start=p[9*j],end=p[9*j+3],i=j*9,N=[shape(p,i),shape(p,i+9)];
 let area=0;
 for(let s=0;s<10;s++){
  const offset=s?tail:i;if(s)tail+=18;
  const x=start+(end-start)*s/10,X=start+(end-start)*(s+1)/10,expected=p.slice(i,i+18);
  for(let k=0;k<18;k+=3)expected[k]=expected[k]===start?x:X;
  assert.deepEqual(q.subarray(offset,offset+18),expected,'same plane and matching endpoints');
  assert.deepEqual(c.subarray(i,i+18),c1.subarray(offset,offset+18),'colour');
  assert.deepEqual(k.subarray(i/3,i/3+6),k1.subarray(offset/3,offset/3+6),'material class');
  for(let w=0;w<2;w++){const f=shape(q,offset+9*w);area+=f.area;assert.deepEqual(f.normal,N[w].normal,'normal and winding');}
 }
 assert.ok(Math.abs(area-N[0].area-N[1].area)<1e-9,'surface area');
}
for(let j=0;j<count;j++)if(!touched.has(j))for(let k=0;k<9;k++)assert.equal(p[j*9+k],q[j*9+k]);
console.log('24 quads: same area, winding/normal, colour and material; original endcaps, generated position UV and unrelated geometry unchanged.');

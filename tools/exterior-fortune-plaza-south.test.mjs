import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fortuneSouthEdge,fortuneSouthOwnsBay,paintFortuneSouthEnd} from '../src/exterior-fortune-plaza-south.mjs';

const tile=JSON.parse(fs.readFileSync(new URL('../docs/assets/district/-2_1.json',import.meta.url)));
const hits=[];
for(const [id,kind,h,p] of tile)
 for(let i=0;i<p.length;i++)
  if(fortuneSouthEdge(id,p[i],p[(i+1)%p.length]))hits.push([id,p[i],p[(i+1)%p.length],h]);
assert.deepEqual(hits,[[634190780,[-537,676.6],[-427.5,687.2],19]]);
const [[,[x,y],[b,c],h]]=hits, dx=b-x,dy=c-y,len=Math.hypot(dx,dy),px=len/17;
const offset=(X,Y)=>Y-(674+.095*(X+371.4));
const pieces=[];
paintFortuneSouthEnd((...a)=>pieces.push(a),len,17);
let minS=Infinity,maxS=-Infinity,minX=Infinity,maxX=-Infinity;
for(const[t,n,z,w,ht,d] of pieces)
 for(const tx of [t-w/2,t+w/2])
  for(const nx of [n-d/2,n+d/2]){
   const X=x+tx*dx/len+nx*dy/len,Y=y+tx*dy/len-nx*dx/len;
   assert(z-ht/2>=3.64&&z+ht/2<17);assert(tx>=len-3*px&&tx<len);assert(offset(X,Y)>17.5);
   minS=Math.min(minS,offset(X,Y));maxS=Math.max(maxS,offset(X,Y));minX=Math.min(minX,X);maxX=Math.max(maxX,X);
  }
assert.deepEqual(Array.from({length:17},(_,j)=>j).filter(j=>fortuneSouthOwnsBay(j,17)),[14,15,16]);
const src=fs.readFileSync(new URL('../src/exterior-commerce.mjs',import.meta.url),'utf8');
const bow=src.slice(src.indexOf('   if(chamfer){'),src.indexOf('   // Commercial podium'));
assert(bow.length>100);
assert(!bow.includes('fortuneSouth'));
assert.match(src,/plazaSouth\)paintFortuneSouthEnd\(strip,len,n\)/);
assert.match(src,/plazaSouth&&fortuneSouthOwnsBay\(j,n\)\)continue/);
console.log({oneOsmEdge:true,intactBow:true,boxes:pieces.length,maxTriangles:pieces.length*12,x:[minX,maxX],
 offsets:[minS,maxS],minimumVisualApronMargin:minS-16.25,minimumWalkMargin:minS-8.86});

import { readFileSync,writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { meshTile } from '../src/district.mjs'
const folder='docs/assets/district/'
const data=JSON.parse(readFileSync(folder+'overview.json','utf8'))
const part=[],chunks=[];
for(const [key,rows] of Object.entries(data.coarse)){
 const group=meshTile(rows,false);
 const count=group.children.reduce((t,o)=>t+o.geometry.attributes.position.count,0)
 if(!count)throw Error('Empty district tile '+key)
 part.push([key,count]);const buf=Buffer.alloc(count*12);let v=0;
 for(const o of group.children){
  const g=o.geometry,p=g.attributes.position.array,n=g.attributes.normal.array,c=o.material.color
  const colors=[c.r,c.g,c.b].map(x=>Math.round(x*255))
  for(let i=0;i<p.length;i++,v++){
   const pos=Math.round(p[i]*10);
   if(pos<-32768||pos>32767)throw Error('District coordinate exceeds pack range');
   buf.writeInt16LE(pos,2*v);
   buf.writeInt8(Math.round(n[i]*127),count*6+v);
   buf.writeUInt8(colors[i%3],count*9+v);
  }
  g.dispose();
 }
 chunks.push(buf)
}
const h=Buffer.from(JSON.stringify({v:1,parts:part})),sz=Buffer.alloc(4);
sz.writeUInt32LE(h.length);
writeFileSync(folder+'overview.bin',gzipSync(Buffer.concat([sz,h,Buffer.alloc((4-h.length%4)%4),...chunks]),{level:5}))
console.log('Baked', part.length,'coarse packs; vertices',part.reduce((a,b)=>a+b[1],0))

// Node only. Export the very same metres, faces, finishes and instances
// constructed by the browser. No second hand copy of the architecture.
import {cardTable} from '../src/grounds/placards.mjs'
import {cherryModel} from '../src/grounds/cherry.mjs'
import {fountainStill} from '../src/grounds/fountain.mjs'
import {oldNets} from '../src/grounds/netting.mjs'
import {grounds} from '../src/grounds/site.mjs'
import {replacements,keepFootprint} from '../src/grounds/replaced.mjs'
import {meet} from '../src/grounds/meet.mjs'
import {stoneSet} from '../src/grounds/stoneset.mjs'
import {gatePlants} from '../src/grounds/forecourt.mjs'
import {groveRules,wingTrees} from '../src/grounds/grove.mjs'
import {transform,sub} from '../src/grounds/form.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {dirname} from 'node:path'

const out=process.argv[2]
const inventory=process.argv[3]
const source=grounds(),seen=new Set(),areas={}
const index=inventory?JSON.parse(readFileSync(inventory)):null
stoneSet(source,true)
meet(source)
fountainStill(source)
cherryModel(source)
cardTable(source)
let objects=0,vertices=0,triangles=0,placed=0
for(const [id,all,lo,count,name,prefix=0,suffix=0] of replacements){
 assert.ok(prefix>=0&&suffix>=0&&prefix+suffix<count)
 assert.ok(id>48&&lo>=0&&count>0&&lo+count<=all)
 if(index)assert.deepEqual(index[name],[id,lo,count,!keepFootprint.has(id),''])
}
for(const p of source.parts){
 assert.ok(!seen.has(p.name)&&p.name&&p.place,'Invalid part '+p.name)
 seen.add(p.name)
 if(!p.faces.length)throw Error('Empty object '+p.name)
 const n=p.copies.length||1
 if(!areas[p.place])areas[p.place]={meshes:0,placed:0,faces:0}
 const area=areas[p.place]
 area.meshes++;area.placed+=n;area.faces+=p.faces.length
 vertices+=p.points.length;objects+=n;triangles+=p.faces.length;placed+=n*p.faces.length
 if(p.uv){
  assert.equal(p.uv.length,p.points.length)
  for(const uv of p.uv)assert.ok(uv.length===2&&uv.every(a=>Number.isFinite(a)&&a>=0&&a<=1))
 }
 for(const point of p.points){
  assert.ok(point.length===3&&point.every(Number.isFinite),p.name)
 }
 for(const [a,b,c,k] of p.faces){
  assert.ok(source.colors[k],p.name+' '+k)
  const [x,y,z]=sub(p.points[a],p.points[b]),[u,v,w]=sub(p.points[a],p.points[c])
  if(Math.hypot(x*v-y*u,y*w-z*v,z*u-x*w)<1e-11)throw Error('Degenerate face '+p.name+' '+[a,b,c])
 }
 for(const row of p.copies)assert.ok(row.every(Number.isFinite)&&row.slice(4).every(x=>x>0))
 for(const tr of (p.copies.length?p.copies:[[0,0,0]])){
  const [x,y,z]=transform(p.points[0],tr)
  assert.ok(x>-280&&x<128&&y>-180&&y<331&&z> -10&&z<100,'Outside model bounds '+p.name)
 }
}
for(const [x,y,u,v,f] of source.barriers)assert.ok([x,y,u,v,f].every(Number.isFinite)&&f>=0&&f<=4)
for(const [k,[,hex,kind]] of Object.entries(source.colors)){
 assert.ok(/^[0-9a-f]{6}$/i.test(hex)&&Number.isInteger(kind)&&kind>=0&&kind<256,k)
}
const report={areas,objects,meshes:source.parts.length,vertices,triangles,placed,barriers:source.barriers.length}
const data={...source,replacements,oldNets,groveRules,gatePlants,wingTrees,report}
const text=JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(7):v)
const hash=createHash('sha256').update(text).digest('hex')
console.log(report)
console.log('Model plan',Buffer.byteLength(text),'bytes',hash)
if(out){
 mkdirSync(dirname(out),{recursive:true})
 writeFileSync(out,text)
}

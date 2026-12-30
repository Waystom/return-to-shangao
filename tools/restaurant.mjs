// Extract actual 119 joined-table transforms without rerolling the jitter.
// Each invitation should land on the connected aisle, never in a chair.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {walkGrid} from './walk-grid.mjs'
import {trayAt} from '../shared/lunch.mjs'
const g=walkGrid(),infos=[]
for(const [name,{rows}] of Object.entries(g.meta.kits)){
 if(!name.startsWith('六人连桌 ·'))continue
 for(const a of rows){
  assert.ok(Math.abs(a[4]-1)<.001&&Math.abs(a[8])<.001)
  infos.push({x:a[3],y:a[7],u:a[11]>4?1:0,rot:Math.atan2(a[4],a[0])-Math.PI*.5})
 }
}
const px=Math.round
const q=u=>.696+u*5.3
const fit=(x,y,u)=>g.walk(x,y)&&Math.abs(g.height(x,y)-q(u))<.01
// Flood from each dining room's main aisle. Test .1m grid centres with a
// buffer inside the walls so an invitation cannot land on the far side.
function component(u){
 const X=-1000,Y=1682,w=510,h=340
 const mask=new Uint8Array(w*h)
 const reached=new Uint8Array(w*h)
 const index=(x,y)=>(px(x*10)-X)+(px(y*10)-Y)*w
 g.pos(-79,185,u)
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const x=(i+X)/10,y=(j+Y)/10
  mask[j*w+i]=+fit(x,y,u)
 }
 const todo=[index(-79,185)]
 assert.ok(mask[todo[0]])
 reached[todo[0]]=1
 for(let k=0;k<todo.length;k++){
  for(const d of [-w,-1,1,w]){
   const j=todo[k]+d
   if(!reached[j]&&mask[j]){reached[j]=1;todo.push(j)}
  }
 }
 return function test(x,y,margin=0){
  const j=index(x,y)
  return reached[j]&&(!margin||reached[j+margin]&&reached[j-margin]&&reached[j+w*margin]&&reached[j-w*margin])
 }
}
const decks=[],seen=new Set()
for(const u of [0,1]){
 const connected=component(u)
 const groups=infos.filter(t=>t.u===u)
 const rows=[]
 let furthest=0
 for(const {x,y,rot} of groups.sort((a,b)=>Math.round(-a.x/1.5)-Math.round(-b.x/1.5)||a.y-b.y)){
  let best=Infinity,exit
  for(let i=-25;i<=25;i++)for(let j=-25;j<=25;j++){
   const X=(px(x*10)+i)/10,Y=(px(y*10)+j)/10
   const dist=Math.hypot(x-X,y-Y)
   if(dist<1.1||dist>2.72||!connected(X,Y)||!fit(X,Y,u))continue
   const cost=dist+(!connected(X,Y,1)?.86:connected(X,Y,2)?-.08:.21)+Math.abs(Y-185)*.015
   if(cost<best){best=cost;exit=[X,Y,dist]}
  }
  assert.ok(exit,'unreachable table '+[x,y,u])
  const [X,Y,d]=exit
  furthest=Math.max(furthest,d)
  const key=[x,y,u].join(',')
  assert.ok(!seen.has(key));seen.add(key)
  // mm, mm, 0.1mrad and dm. Store the independent anchor in dm to
  // avoid rounding the exit to the other side of a grid cell.
  const row=[px(1000*(x+100)),px(1000*(y-168)),px(10000*rot),px((X+100)*10),px((Y-168)*10)]
  assert.ok(row[2]>-128&&row[2]<128)
  rows.push(row)
 }
 for(let i=0;i<8;i++){
  const {x,y}=trayAt(i,u)
  if(!connected(x,y)||!fit(x,y,u))console.log('Inaccessible counter',x,y,i,u)
 }
 console.log('Level',u+1,'tables',rows.length,'furthest aisle',furthest.toFixed(3))
 const b=Buffer.alloc(9*rows.length)
 rows.forEach(([x,y,r,X,Y],i)=>{
  b.writeUInt16LE(x,9*i);b.writeUInt16LE(y,9*i+2);b.writeInt8(r,9*i+4)
  b.writeUInt16LE(X,9*i+5);b.writeUInt16LE(Y,9*i+7)
 })
 decks.push(b.toString('base64'))
}
const file='shared/restaurant-map.mjs'
const data='// Generated from the Blender furniture by node tools/restaurant.mjs --write\nexport const floors='+JSON.stringify(decks,null,1)+'\n'
if(process.argv.includes('--write'))writeFileSync(file,data)
else assert.equal(readFileSync(file,'utf8'),data)
console.log('Table transforms verified',seen.size,'seats',seen.size*6)

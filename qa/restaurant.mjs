import assert from 'node:assert/strict'
import {walkGrid} from '../tools/walk-grid.mjs'
import {trayAt,counterAt,choices,order} from '../shared/lunch.mjs'
import {tables,diningSeats,atTable,nearbyTables,tableForProp,floorZ,available} from '../shared/restaurant.mjs'

const g=walkGrid()
assert.equal(tables.length,266)
assert.equal(diningSeats.size,tables.length*6)
const transforms=Object.entries(g.meta.kits).filter(([k])=>k.startsWith('六人连桌 ·')).flatMap(([,v])=>v.rows)
let max=0,occupied=0
for(const t of tables){
 const r=transforms.find(a=>Math.abs(a[3]-t.x)<.001&&Math.abs(a[7]-t.y)<.001&&Math.abs(a[11]-t.z)<.03)
 assert.ok(r,t.id)
 const {x,y,u}=t.point
 g.pos(x,y,u)
 assert.ok(g.walk(x,y)&&atTable(t.point,t))
 assert.equal(nearbyTables(t.point)[0].t,t)
 const ids=Array(6).fill(null)
 for(const f of t.seats){
  ids[f.index]='a'
  if(f.index<3)assert.equal(available(t,ids,t.point,'a').index,3)
  const i=f.index
  const x=(i%3-1)*.567,y=(i<3?-1:1)*.636
  const delta=Math.hypot(f.x-x*r[0]-y*r[1]-r[3],f.y-x*r[4]-y*r[5]-r[7])
  max=Math.max(max,delta)
  assert.ok(delta<.001,t.id)
  assert.equal(f,diningSeats.get(f.id))
  const plate=f.plate
  assert.ok(Math.abs(plate.z-(r[11]+.786))<.0001)
  assert.ok(Math.abs(plate.x-f.x-.441*Math.sin(f.yaw))<1.e-10)
  assert.ok(Math.abs(plate.y-f.y-.441*Math.cos(f.yaw))<1.e-10)
  assert.equal(tableForProp(plate.x,plate.y,plate.z),t)
 }
 assert.equal(available(t,ids,t.point),undefined)
}
for(const [id,{rows}] of Object.entries(g.meta.kits)){
 if(!/^(餐桌 ·|食堂 · 托盘与餐具)/.test(id))continue
 for(const r of rows){
  if(r[3]<-102||r[3]>-49||r[7]<168||r[7]>202)continue
  const t=tableForProp(r[3],r[7],r[11])
  if(!t)console.log('Off-table prop',id,r[3],r[7],r[11])
  else occupied++
 }
}
for(const u of [0,1])for(let i=0;i<8;i++){
 const p={...trayAt(i,u),z:floorZ(u),zone:'campus'}
 g.pos(p.x,p.y,p.u)
 assert.ok(g.walk(p.x,p.y))
 assert.equal(counterAt(p),i)
 if(i!==7)assert.ok(order(...choices[i])>=0)
}
console.log({tables:tables.length,seats:diningSeats.size,worstOffsetMm:max*1000,occupied,counters:16})

import assert from 'node:assert/strict'
import {T} from '../src/vendor/district117.mjs'
import {courts} from '../shared/courts.mjs'
import {simulate,rounds} from '../shared/shot.mjs'
import {rimLens,rimMoment} from '../src/live/rim-lens.mjs'
import {grounds} from '../src/grounds/site.mjs'
import {transform} from '../src/grounds/form.mjs'

const parts=grounds().parts,wall=parts.find(p=>p.name.includes('象牙板与浅绿斜撑'))
const {abs,min,max,hypot,round}=Math
const cam=new T.PerspectiveCamera(58,1,.05,300)
const v=new T.Vector3()
let sampled=0,rims=0,dx=0,dy=0,cord=0,near=5,bath='',worst=''
for(const c of courts){
 if(c.u&&c.dy){
  const copy=wall.copies.find(([x,y])=>hypot(x-c.x,y-c.y)<.44)
  assert.ok(copy)
  assert.ok(abs(copy[1]+c.dy*c.boardOffset-c.y)<.0001)
  const rim=new Set()
  for(const [a,b,d,k] of wall.faces){
   if(k==='rimOxide')for(const j of [a,b,d])if(wall.points[j][1]<-.2285)rim.add(j)
  }
  for(const j of rim){
   const [x,y,z]=transform(wall.points[j],copy)
   const diff=hypot(hypot(x-c.x,y-c.y)-c.radius,z-c.z)
   assert.ok(abs(diff-c.tube)<.0002)
   cord++
  }
  rims++
 }
 for(const [i,r] of rounds.entries())for(const k of [r.target,r.target-.013,r.target+.024,i===0?.906:r.target+.001]){
  const shot=simulate(c,i,k)
  if(!shot.made)continue
  const moment=rimMoment(c,{i,shot})
  for(const aspect of [16/9,.82,1,390/844,.396,2.54])for(const lens of [2,3]){
   cam.aspect=aspect
   for(let t=0;t<=round((moment+.098)*120);t++){
    const q=shot.path[t]
    rimLens(cam,c,q,{lens,moment,elapsed:t/120})
    cam.updateMatrixWorld(true)
    v.set(q.x,q.z,-q.y)
    near=min(near,v.distanceTo(cam.position))
    v.project(cam)
    assert.ok(Number.isFinite(v.x+v.y+v.z)&&v.z<1&&v.z>0)
    if(abs(v.x)>dx)worst=[i,k,aspect,lens,t-round(moment*120)]
    if(abs(v.y)>dy)bath=[i,k,aspect,lens,t-round(moment*120)]
    dx=max(dx,abs(v.x));dy=max(dy,abs(v.y))
    sampled++
   }
  }
 }
}
console.log({sampled,rims,cord,near,dx,dy,worst,bath})
assert.ok(rims===4&&cord>2400)
assert.ok(near>.6&&dx<.78&&dy<.72)

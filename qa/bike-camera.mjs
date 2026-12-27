import assert from 'node:assert/strict'
import {trailing} from '../src/live/bike-camera.mjs'
import {axis,length} from '../shared/bike.mjs'
import {exteriorAllowed as ok} from '../src/vendor/district117.mjs'

let tested=0,errors=[]
for(const lane of [0,.5,1])for(const d of [1,-1])for(const r of (lane===.5?[3.72,3.95,5.18,5.48]:[3.72,3.95,4.39,4.61])){
 for(let s=0;s<=length;s+=.075){
  const a=axis(s-.92*d,lane<.5?0:1,d)
  const p=trailing(s,lane,d,r,a.yaw)
  const u=Math.sin(p.angle),v=Math.cos(p.angle)
  for(const factor of [.38,.69,1]){
   if(!ok(p.x-u*r*factor,p.y-v*r*factor))errors.push([s.toFixed(2),d,lane,r,factor])
   tested++
  }
 }
}
console.log('camera samples',tested,'outside pavement',errors.length,JSON.stringify(errors.slice(0,4)),JSON.stringify(errors.slice(-3)))
assert.equal(errors.length,0)

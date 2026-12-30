import {strict as assert} from 'node:assert'
import {campusPlan,sub} from '../src/grounds/form.mjs'
import {paintSchool} from '../src/grounds/materials.mjs'
import {blank,plated,foodColours,trayPart} from '../src/grounds/lunchware.mjs'
import {order,lunchSize,recipe,recipeNames,isLunch,setTray,steelTray} from '../shared/lunch.mjs'
const c=campusPlan()
paintSchool(c);foodColours(c)
for(const n of [null,Infinity,NaN,1.1,-1,256,'7'])assert.ok(!isLunch(n))
for(const simple of [false,true]){
 let low=Infinity,high=0,h=-99
 const seen=new Set()
 for(let i=0;i<2*lunchSize;i++){
  const a=recipe(i)
  assert.equal(setTray(order(...a),steelTray(i)),i)
  const obj=plated(blank(),i,simple)
  seen.add((steelTray(i)?'钢':'白')+recipeNames(i).join('/'))
  low=Math.min(low,obj.faces.length)
  high=Math.max(high,obj.faces.length)
  const names=recipeNames(i).join(' · ')
  for(const [x,y,z] of obj.points){
   assert.ok(Math.abs(x)<.232&&Math.abs(y)<.162&&z>=0&&z<.24,names+' '+[x,y,z])
   h=Math.max(h,z)
  }
  for(const [a,b,d,key] of obj.faces){
   assert.ok(c.colors[key],key)
   const [x,y,z]=sub(obj.points[a],obj.points[b]),[u,v,w]=sub(obj.points[a],obj.points[d])
   assert.ok(Math.hypot(x*v-y*u,y*w-z*v,z*u-x*w)>=1e-11,names+' '+[a,b,d,key])
  }
  assert.deepEqual(plated(blank(),i,simple,7).faces,trayPart(blank(),-1,steelTray(i),simple).faces)
 }
 assert.equal(seen.size,2*lunchSize)
 console.log({simple,low,high,h,unique:seen.size})
}

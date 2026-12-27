import {stationView} from './station-view.mjs'
import {distance} from './session.mjs'

// Find a view perpendicular to the group, preferring open directions. Apply
// the pose only to this render, without sending movement for anyone.
export function portrait(cam,local,s,rooms,poses=null,can=null,check=null){
 if(poses)return stationView(cam,local,s,rooms,poses,can,check)
 const near=Array.from(s.players.values()).filter(p=>p.id!==s.id&&!s.blocked(p.id)&&
  p.pose.zone===local.zone&&Math.abs(p.pose.z-local.z)<.9&&distance(local,p.pose)<4.05&&distance(local,p.pose)>.46)
  .sort((a,b)=>distance(local,a.pose)-distance(local,b.pose)).slice(0,5)
 const party=[{id:s.id,pose:local},...near],all=party.map(p=>p.pose)
 const center=k=>all.reduce((n,p)=>n+p[k],0)/all.length
 const mx=center('x'),my=center('y'),mz=center('z')
 const aim=mz+(local.action==='sit'?.81:1.06)
 const {sin,cos,atan2,hypot,PI}=Math
 const blocking=local.zone==='campus'&&rooms?.boom
 let best
 for(let k=0;k<48;k++){
  const a=local.yaw+Math.PI+k*PI/24,dx=sin(a),dy=cos(a)
  const coords=all.map(p=>({across:(p.x-mx)*dy-(p.y-my)*dx,toward:(p.x-mx)*dx+(p.y-my)*dy}))
  const halfWidth=Math.max(...coords.map(c=>Math.abs(c.across)+.59))
  const front=Math.max(...coords.map(c=>c.toward))
  const dist=Math.max(2.79,halfWidth*2.15/cam.aspect)+front
  const x=mx+dx*dist,y=my+dy*dist,z=mz+1.66
  if(blocking&&all.some(p=>{
   const h=p.z+(p.action==='sit'?1.14:1.42),d=hypot(x-p.x,y-p.y,z-h)
   return blocking(p.x,p.y,h,(x-p.x)/d,(y-p.y)/d,(z-h)/d,d+.12)<d+.11
  }))continue
  const spread=coords.map(c=>c.across/(dist-c.toward)).sort((a,b)=>a-b)
  let score=.26*Math.cos(a-PI-local.yaw)-front*.25-dist*.04
  for(let j=1;j<spread.length;j++)score+=Math.min(1.02,(spread[j]-spread[j-1])*dist)*1.35
  if(!best||score>best.score){
   const rot=cam.rotation.clone().set(atan2(aim-z,dist),-a-PI,0,'YXZ')
   best={score,pos:cam.position.clone().set(x,z,-y),rot,freeze:true,fov:49,party:new Set(party.map(p=>p.id))}
  }
 }
 return best
}

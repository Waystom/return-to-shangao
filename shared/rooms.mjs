import {classrooms,roomAt,byId} from './fixtures.mjs'

export const rooms=new Map(classrooms.map(r=>[r.id,r]))
export const roomOf=p=>{
 if(!p||p.zone!=='campus')return ''
 const id=roomAt(p.x,p.y,p.u)
 return id&&Math.abs(p.z-rooms.get(id).z)<1.56?id:''
}
export function pairOf(seat){
 if(seat?.kind!=='seat')return null
 return byId.get(seat.room+':s'+((seat.row-1)*8+seat.col+(seat.col%2?1:-1)))
}
export function deskExit(f){
 return {x:f.exitX,y:f.exitY,z:f.z,u:f.u,zone:'campus',yaw:Math.atan2(f.x-f.exitX,f.y-f.exitY),pitch:-.28}
}
// A clear central aisle, with the board in front. Avoid stacking arrivals.
export function roomStart(id,others=[]){
 const r=rooms.get(id)
 if(!r)return null
 const mid=(r.south+r.north)/2,step=r.k===3?2.134:2.028
 for(const dx of [3.36,4.5,5.5,6.5,2.36,7.5,8.42]){
  for(const dy of [0,-step,step]){
   const x=r.east-dx,y=mid+dy
   if(!others.some(p=>Math.abs(p.z-r.z)<1.5&&Math.hypot(p.x-x,p.y-y)<.65))
    return {x,y,z:r.z,u:r.u,zone:'campus',yaw:Math.atan2(dx,-dy),pitch:.024}
  }
 }
 return deskExit(byId.get(id+':s44'))
}
export const CHALK={
 w:1000,h:600,colors:['#fffbdf','#ffda77','#ffa594','#8be6e0','#c5ec9b','#cfb8ff'],
 sizes:[3,7,14],words:[35,52,80],maxText:16
}

// Six orange chairs per table, mapped to the actual installed transforms.
// The same code positions the server seat, the avatar and the dishes.
import {floors} from './restaurant-map.mjs'
import {canteenContains} from './lunch.mjs'
const {cos,sin,hypot,PI,atan2}=Math
export const tables=[],byTable=new Map(),diningSeats=new Map()
export const floorZ=u=>.696+u*5.3
export const inDiningRoom=p=>p?.zone==='campus'&&canteenContains(p)&&Math.abs(p.z-floorZ(p.u))<.91
// Carry the tray through the stairs. Only an integer floor permits a new transaction.
export const insideRestaurant=p=>p?.zone==='campus'&&p.x>=-100&&p.x< -48.52&&p.y>168.37&&p.y<202.32&&
 p.u>=0&&p.u<=1&&p.z>=.28&&p.z<7.67
for(const [u,data] of floors.entries()){
 const bytes=atob(data),n=i=>bytes.charCodeAt(i),q=i=>n(i)+n(i+1)*256
 for(let j=0;j<bytes.length;j+=9){
  const x=q(j)/1000-100,y=q(j+2)/1000+168,z=floorZ(u)
  const a=PI*.5+(n(j+4)>127?n(j+4)-256:n(j+4))*.0001
  const row=j/9+1,num=String(row).padStart(3,'0'),id=(u+1)+'-'+num
  const exitX=q(j+5)/10-100,exitY=q(j+7)/10+168
  const point={x:exitX,y:exitY,z,u,zone:'campus',yaw:atan2(x-exitX,y-exitY),pitch:-.39}
  const label=(u?'二楼':'一楼')+' '+num+' 桌'
  const table={id,x,y,z,u,a,point,num,label,seats:[]}
  byTable.set(id,table);tables.push(table)
  for(let i=0;i<6;i++){
   const side=i<3?1:-1,slot=(i%3-1)*.567
   const yaw=(side===1?0:PI)-a
   const X=x+cos(a)*slot,Y=y+sin(a)*slot
   const seat={id:'meal:'+id+':'+i,table:id,index:i,kind:'dining',
    label,zone:'campus',action:'sit',exitX,exitY,
    x:X+sin(a)*side*.636,y:Y-cos(a)*side*.636,z,u,yaw,pitch:-.185,
    plate:{x:X+sin(a)*side*.195,y:Y-cos(a)*side*.195,z:z+.788+(u?.02:0),yaw}}
   table.seats.push(seat)
   diningSeats.set(seat.id,seat)
  }
 }
}
export const tableFor=id=>byTable.get(diningSeats.get(id)?.table)
export const atTable=(p,t)=>!!t&&inDiningRoom(p)&&t.u===p.u&&hypot(p.x-t.x,p.y-t.y)<=2.48
export function nearbyTables(p,r=2.48){
 if(!inDiningRoom(p))return []
 const near=[]
 for(const t of tables){
  if(t.u!==p.u||Math.abs(t.x-p.x)>r||Math.abs(t.y-p.y)>r)continue
  const dx=t.x-p.x,dy=t.y-p.y,d=hypot(dx,dy)
  if(d>r)continue
  const score=d*.63+1.51*(1-(dx*sin(p.yaw)+dy*cos(p.yaw))/Math.max(.001,d))
  near.push({t,d,score})
 }
 return near.sort((a,b)=>a.score-b.score)
}
export function occupants(meals,t){
 const seats=Array(6).fill(null)
 for(const [id,meal] of meals){
  const f=diningSeats.get(meal.seat)
  if(f?.table===t.id)seats[f.index]=id
 }
 return seats
}
export function available(t,ids,p,friend=''){
 const delta=id=>hypot(p.x-id.x,p.y-id.y)
 // Prefer the chair opposite a friend, then a neighbour, then the closest.
 const target=ids.indexOf(friend)
 const fav=target>=0?target:ids.findIndex(Boolean)
 const rank=seat=>delta(seat)+(fav>=0&&Math.abs(seat.index-fav)===3?-4:0)
 return t.seats.filter((_,i)=>!ids[i]).sort((a,b)=>rank(a)-rank(b))[0]
}
export function tableForProp(x,y,h){
 if(x< -98||x> -50||y<167.8||y>203)return null
 return tables.find(t=>Math.abs(t.x-x)<.66&&Math.abs(t.y-y)<.91&&Math.abs(t.z+.79-h)<.19)||null
}

// A dinner story is matched by its saved seat, not by a client-defined name.
// The physical check prevents a note on another floor, across the aisle, or
// in a different part of campus from appearing in the table's reading list.
export function dinnerSeat(pose){
 if(!pose?.moment?.seated||!inDiningRoom(pose))return null
 const seat=diningSeats.get(pose.moment.tableSeat)
 if(!seat||seat.u!==pose.u||hypot(pose.x-seat.x,pose.y-seat.y,pose.z-seat.z)>.028)return null
 return seat
}
export const dinnerPlace=t=>'食堂 · '+t.label

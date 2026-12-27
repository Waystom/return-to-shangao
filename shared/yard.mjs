// Game coordinates are east/north in metres. Use exactly the same 10 cm
// collision raster in the browser and on the independent server.
import {fields} from './playfields.mjs'
import {groundByID} from './playgrounds.mjs'
const {min,max,abs,round,hypot,sin,cos,PI}=Math
const cache=new Map()
export const schoolDate=now=>Math.floor((now+28800000)/86400000)
export const heading=(a,b)=>Math.atan2(b.x-a.x,b.y-a.y)
export const separation=(a,b)=>hypot(b.x-a.x,b.y-a.y)
export const angleDelta=a=>Math.atan2(sin(a),cos(a))
export const huntSpeed=(solo,seeker,low)=> (solo?5.3:seeker?5.15:4.25)*(low?.54:1)
export const hintInterval=14000,echoDuration=10300,finalStretch=14000
export const huntCapacity=16,teamCapacity=6
export function yard(id){
 const g=groundByID.get(id)
 if(!g)return null
 if(cache.has(id))return cache.get(id)
 const {x:x0,y:y0,w,h,field}=fields[id]
 const tiles=new Uint8Array(w*h)
 let n=0
 for(const b of atob(field)){
  const v=b.charCodeAt(0),count=1+(v>>2),delta=v&3
  for(let i=0;i<count;i++,n++)tiles[n]=(tiles[n-w]||0)^delta
 }
 if(n!==tiles.length)throw Error('场地碰撞数据不完整')
 function index(x,y){
  const a=round(x*10)-x0,b=round(y*10)-y0
  return a>=0&&a<w&&b>=0&&b<h?b*w+a:-1
 }
 const at=i=>({x:(x0+i%w)/10,y:(y0+Math.floor(i/w))/10})
 const walk=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&!!(tiles[index(x,y)]&1)
 function line(p,q,mask){
  const dx=q.x-p.x,dy=q.y-p.y,steps=Math.ceil(max(abs(dx),abs(dy))*20)||1
  for(let i=0;i<=steps;i++){
   const tile=tiles[index(p.x+dx*i/steps,p.y+dy*i/steps)]
   if(mask===1?!(tile&1):tile&2)return false
  }
  return true
 }
 const sees=(p,q)=>line(p,q,2)
 const straight=(p,q)=>line(p,q,1)
 const reaches=(p,q,span=2.45)=>{
  const d=separation(p,q)
  if(d>span||d>.69&&abs(angleDelta(heading(p,q)-p.yaw))>1.32)return false
  return sees(p,q)
 }
 function clear(x,y,r){
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
   if(i*i+j*j>r*r)continue
   if(!walk(x+i/10,y+j/10))return false
  }
  return true
 }
 function nearby(px,py,used=[],gap=0,radius=8,margin=2){
  let best=radius**2,p
  const cx=round(px*10),cy=round(py*10)
  for(let j=cy-radius*10;j<=cy+radius*10;j++)for(let i=cx-radius*10;i<=cx+radius*10;i++){
   const x=i/10,y=j/10,d=(px-x)**2+(py-y)**2
   if(d>=best||!walk(x,y)||used.some(q=>(q.x-x)**2+(q.y-y)**2<gap**2)||!clear(x,y,margin))continue
   best=d;p={x,y}
  }
  if(!p)throw Error('没有可用的落脚点 '+g.id)
  return p
 }
 const [x,y,yaw]=g.start,spawns=[]
 for(let i=0;i<huntCapacity;i++){
  const pos=nearby(x,y,spawns,.86,7,1)
  spawns.push({...pos,yaw,pitch:-.04,z:g.z,u:g.u,zone:'campus',action:'idle',place:g.name+' · '+g.zone})
 }
 // Matched pairs for each area. Each day uses a different member of each
 // pair so the trail explores all five sections. No secrets in these data.
 const goals={
  shelf:[[37,-46,32,-33],[42,-34,39,-42],[54,-45,46,-45],[55,-33,50,-35],[67,-38,65,-43]],
  wing:[[-97,61,-94,56],[-84,59,-88,52],[-74,61,-76,52],[-65,57,-62,61],[-60,49,-58,54]],
  meal:[[-95,171,-88,173],[-95,196,-87,192],[-79,179,-77,193],[-58,172,-53,178],[-54,194,-64,190]]
 }[id].map(t=>[nearby(t[0],t[1],[],0,6,2),nearby(t[2],t[3],[],0,6,2)])
 function planes(day,team=false){
  const pick=(day^(day>>1))
  const list=goals.map((pair,i)=>pair[pick>>i&1])
  if(team)for(let k=0;k<3;k++){
   const i=(day+2*k)%5
   list.push(goals[i][1-(pick>>i&1)])
  }
  return list
 }
 const result={g,x0,y0,w,h,tiles,at,index,walk,sees,straight,reaches,spawns,planes}
 cache.set(id,result)
 return result
}
export function angleSector(angle){
 return (round(angle*4/PI)%8+8)%8
}

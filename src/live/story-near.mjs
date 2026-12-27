import {roomOf} from '../../shared/rooms.mjs'

// Close stories share one marker and one entry in the interaction list.
// Index by position once per change. Never look through a floor or between
// the street and campus versions of the same patch of pavement.
const scale=12,cell=x=>Math.floor(x/scale)
const hash=(zone,x,y)=>zone+':'+x+':'+y
const radius=10.5
export function makeStoryIndex(list){
 const cells=new Map()
 for(const a of list){
  const pose=a?.pose
  if(!pose||![pose.x,pose.y,pose.z].every(Number.isFinite))continue
  const id=hash(pose.zone,cell(pose.x),cell(pose.y))
  if(!cells.has(id))cells.set(id,[])
  cells.get(id).push({id:a.id,owner:a.owner,title:a.title,at:a.at,pose,room:roomOf(pose)})
 }
 return cells
}
export function storiesAt(index,p,blocked,ray=null){
 const rows=[],clusters=[]
 const forwardX=Math.sin(p.yaw),forwardY=Math.cos(p.yaw)
 const room=roomOf(p)
 for(let i=cell(p.x)-1;i<=cell(p.x)+1;i++){
  for(let j=cell(p.y)-1;j<=cell(p.y)+1;j++){
   const group=index.get(hash(p.zone,i,j))
   if(!group)continue
   for(const a of group){
    const q=a.pose
    if(Math.abs(q.z-p.z)>=1.66||room&&a.room&&room!==a.room)continue
    const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy,q.z-p.z)
    if(d>radius||blocked(a.owner))continue
    const front=(forwardX*dx+forwardY*dy)/Math.max(.15,d)
    rows.push({a,d,score:d*.38+(1-front)*1.66})
   }
  }
 }
 rows.sort((a,b)=>a.d-b.d||b.a.at-a.a.at||a.a.id.localeCompare(b.a.id))
 for(const {a,d,score} of rows){
  const q=a.pose
  const g=clusters.find(o=>o.room===a.room&&Math.abs(o.pose.z-q.z)<.93&&
     (o.pose.x-q.x)**2+(o.pose.y-q.y)**2<=1.72**2)
  if(g)g.entries.push(a)
  else clusters.push({id:a.id,pose:q,d,score,room:a.room,entries:[a]})
 }
 clusters.sort((a,b)=>a.score-b.score)
 if(ray&&p.zone==='campus'){
  const h=p.z+(p.action==='sit'||p.action==='crouch'?1.21:1.6)
  // At most one wall test per cluster, not per article or per drawn frame.
  for(const g of clusters.slice(0,24)){
   const dx=g.pose.x-p.x,dy=g.pose.y-p.y,dz=g.pose.z+1.22-h
   const d=Math.hypot(dx,dy,dz)
   if(d>.6&&ray(p.x,p.y,h,dx/d,dy/d,dz/d,d)<d-.12)g.obstructed=true
  }
 }
 return clusters.filter(g=>!g.obstructed).slice(0,16)
}
export function storyVicinity(s,api){
 let index,source
 s.storyPins=[]
 const blocked=id=>s.blocked(id)
 function update(p){
  if(!index||source!==s.stories){
   source=s.stories;index=makeStoryIndex(source.values())
  }
  const list=storiesAt(index,p,blocked,api.rooms()?.boom)
  s.storyPins=list
  return list.filter(g=>g.d<4.4)
 }
 function change(m){
  if(['story','delete','account','welcome','ended'].includes(m.t)){
   s.storyPins=[];index=null
  }
 }
 return {update,change}
}

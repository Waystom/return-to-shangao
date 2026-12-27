// Route to the closest *walkable* target. Explore cardinal cells and only
// remove a corner when the swept segment is clear in the actual game grid.
const work=new WeakMap()
export function nearestPlane(field,p,items){
 const {tiles,w,index,at}=field
 const begin=index(p.x,p.y)
 if(!(tiles[begin]&1)||!items.length)return null
 let scratch=work.get(field)
 if(!scratch){
  scratch={parent:new Int32Array(tiles.length),queue:new Int32Array(tiles.length),goal:new Uint8Array(tiles.length)}
  work.set(field,scratch)
 }
 const {queue,parent,goal}=scratch
 parent.fill(-1);goal.fill(0)
 for(let i=0;i<items.length;i++){
  const q=items[i]
  if(q&&field.walk(q.x,q.y))goal[index(q.x,q.y)]=i+1
 }
 let count=1,dest=-1
 queue[0]=begin;parent[begin]=begin
 for(let i=0;i<count;i++){
  const j=queue[i]
  if(goal[j]){dest=j;break}
  for(let d=0;d<4;d++){
   const k=d===0?j-1:d===1?j+1:d===2?j-w:j+w
   if(parent[k]!==-1||!(tiles[k]&1)||d<2&&Math.abs(k%w-j%w)>1)continue
   queue[count++]=k;parent[k]=j
  }
 }
 if(dest<0)return null
 const path=[],item=items[goal[dest]-1]
 for(let atIndex=dest;atIndex!==begin;atIndex=parent[atIndex])path.push(at(atIndex))
 const way=[{x:p.x,y:p.y}]
 let prev=way[0]
 for(let i=path.length-1;i>=0;){
  let j=Math.max(0,i-75)
  while(j<i&&!field.straight(prev,path[j]))j++
  way.push(prev=path[j]);i=j-1
 }
 if(way.length===1)way.push({x:item.x,y:item.y})
 return {item,way,steps:path.length}
}

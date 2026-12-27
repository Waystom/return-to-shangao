// A sender describes their own last position about 10 times a second. Two
// samples either side of a corner may have a blocked straight segment. Only
// allow a detour if we can actually walk it inside the remaining budget.
import {separation} from '../shared/yard.mjs'
const searches=new WeakMap()
export function routeDistance(field,p,q,limit){
 const d=separation(p,q)
 if(!Number.isFinite(d)||!Number.isFinite(limit)||d>limit||!field.walk(q.x,q.y)||!field.walk(p.x,p.y))return Infinity
 if(field.straight(p,q))return d
 const {tiles,w,index}=field
 let scratch=searches.get(field)
 if(!scratch){
  scratch={seen:new Uint32Array(tiles.length),mark:0,queue:new Int32Array(tiles.length)}
  searches.set(field,scratch)
 }
 const {seen,queue}=scratch
 if(++scratch.mark>0xffffffff){seen.fill(0);scratch.mark=1}
 const mark=scratch.mark,src=index(p.x,p.y),goal=index(q.x,q.y)
 let i=0,end=1
 seen[src]=mark;queue[0]=src
 // Cardinal-grid detours never shortcut diagonally across opposite walls.
 const cap=Math.ceil(limit*10*Math.SQRT2)
 for(let depth=1;depth<=cap&&i<end;depth++){
  const stop=end
  for(;i<stop;i++){
   const a=queue[i]
   for(const b of [a-w,a+w,a-1,a+1]){
    if(!(tiles[b]&1)||seen[b]===mark||Math.abs(b%w-a%w)>1)continue
    if(b===goal)return Math.max(d,depth*.1/Math.SQRT2)
    seen[b]=mark;queue[end++]=b
   }
  }
 }
 return Infinity
}

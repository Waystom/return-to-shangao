// Build a short, physically walkable trail in the game grid for deterministic
// tests. This file is not shipped in the browser.
export function pathTo(field,start,target){
 const {w,h,tiles,index,at}=field
 const a=index(start.x,start.y),b=index(target.x,target.y)
 if(!(tiles[a]&1)||!(tiles[b]&1))throw Error('Invalid waypoint '+[a,b])
 const prev=new Int32Array(w*h).fill(-1),q=[a]
 prev[a]=a
 for(let i=0;i<q.length&&prev[b]===-1;i++){
  const n=q[i]
  for(const k of [n-1,n+1,n-w,n+w]){
   if(!(tiles[k]&1)||prev[k]!==-1||Math.abs(n%w-k%w)>1)continue
   prev[k]=n;q.push(k)
  }
 }
 if(prev[b]===-1)throw Error('Disconnected goal')
 const steps=[]
 for(let n=b;n!==a;n=prev[n])steps.unshift(at(n))
 return steps
}
export function turnPoints(f,start,end,step=4){
 const points=pathTo(f,start,end),trail=[]
 let p=start
 for(let i=0;i<points.length;){
  let j=Math.min(points.length-1,i+step-1)
  while(j>i&&!f.straight(p,points[j]))j--
  p=points[j];trail.push(p);i=j+1
 }
 return trail
}

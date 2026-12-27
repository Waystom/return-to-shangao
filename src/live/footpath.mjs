// Only exists in the tab that pressed Follow. Keep the most recent few
// metres of the existing live pose stream. Never correct an avatar by
// teleporting them onto a different level, across a wall, or into a seat.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function footpath(){
 let tail=[],jam=0,last=null
 function step(me,other,dt){
  if(!other||me.zone!==other.zone||other.action==='sit'||me.action==='sit')return {stop:'等两个人都站好再跟走'}
  if(Math.abs(me.u-other.u)>1.1||gap(me,other)>12||last&&(gap(last,me)>1.78||last.zone!==me.zone))
   return {stop:'走散了，可以点同伴头像再会合'}
  const end=tail.at(-1)
  if(end&&(gap(end,other)>3.1||Math.abs(other.u-end.u)>.61))return {stop:'同学换了地方，跟走已停'}
  if(!end||gap(end,other)>.075)tail.push({x:other.x,y:other.y,u:other.u})
  while(tail.length>1&&gap(me,tail[0])<.158)tail.shift()
  let len=gap(me,tail[0])
  for(let j=1;j<tail.length;j++)len+=gap(tail[j-1],tail[j])
  if(len>17||tail.length>175)return {stop:'隔得有点远，点头像去同伴身边'}
  if(Math.abs(tail[0].u-me.u)>.66)return {stop:'楼层不同，在楼梯口等一下吧'}
  const speed=Math.min(6.71,Math.max(0,(len-1.08)*3.15))
  if(speed<.16){last=null;jam=0;return {}}
  if(last&&gap(last,me)<.0026)jam+=dt
  else jam=0
  if(jam>.586)return {stop:'前面有遮挡，跟走已停'}
  last=me
  const d=gap(me,tail[0])||1
  const portion=Math.min(1,speed*dt/d)
  return {x:(tail[0].x-me.x)*portion,y:(tail[0].y-me.y)*portion}
 }
 return {step}
}

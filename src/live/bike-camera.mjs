import {onRoad,axis,bounded,deltaAngle,length} from '../../shared/bike.mjs'

// The follow camera trails the road, not the current tangent. On the sharper
// bends the tangent runs through a planter or a bollard on the opposite lane.
function middle(s,seat){
 const a=onRoad(s,0),b=onRoad(s,1)
 return {x:a.x+(b.x-a.x)*seat,y:a.y+(b.y-a.y)*seat}
}
export function trailing(s,seat,d,r,heading){
 const p=middle(s,seat),behind=s-r*d
 const fit=middle(behind,seat)
 const delta=bounded(behind,0,length)-behind
 if(delta){
  const a=axis(behind+delta,seat<.5?0:1,1).yaw
  fit.x-=delta*Math.sin(a)
  fit.y-=delta*Math.cos(a)
 }
 const road=Math.atan2(p.x-fit.x,p.y-fit.y)
 // Ease small changes in the street tangent, but never let the boom
 // swing freely through a sharp corner.
 return {x:p.x,y:p.y,angle:road+bounded(deltaAngle(heading,road)*.076,-.014,.014)}
}

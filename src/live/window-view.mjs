// Camera marks are inside the walkable landing, before the stone sill.
// Each one keeps the student's floor, weather and time of day. Only the
// photograph and an optional story contain the lens, never the walk itself.
const riverEnd=[
 [-30.68,[[-.376,-2.04,-.066,137],[-.264,-1.959,-.233,189],[-.252,-1.963,-.387,172],
   [-.222,-2.002,-.446,167],[.354,-1.422,-.127,171]]],
 [10.3655,[[-.325,-1.99,-.081,146],[-.274,-1.967,-.206,191],[-.205,-1.837,-.407,185],
   [-.191,-1.812,-.117,162],[.273,-1.552,-.105,172]]],
 [49.384,[[.13,-1.15,-.068,153],[.117,-1.162,-.221,179],[.146,-1.129,-.445,195],
   [.133,-1.172,-.566,174],[.128,-1.022,-.359,179]]]
]
export function windowView(p,portrait=false){
 if(p.zone!=='campus'||p.action==='sit'||p.action==='jump'||!Number.isInteger(p.u)||p.u<0||p.u>4||
    p.x< -108.04||p.x> -104.876)return
 for(const [i,[center,floors]] of riverEnd.entries()){
  if(Math.abs(p.y-center)>(i===2?1.061:1.397))continue
  const [dy,yaw,pitch,zoom]=floors[p.u],x=-107.932,y=center+dy
  const d=Math.hypot(p.x-x,p.y-y)
  return {
   t:'window',id:'river-'+i+'-'+p.u,d,score:1.319+d*.281,label:'靠窗取景',
   x,y,yaw,pitch,lens:{yaw,pitch,zoom:portrait?Math.round(zoom*1.109):zoom,frame:portrait?1:0}
  }
 }
}
// From the shaded bank two steps south of the apron. The actual bridge and
// the orange workboat stay in one frame and the player never crosses a fence.
export function bankView(p,portrait=false){
 if(p.zone!=='campus'||p.u!==0||p.action==='sit'||p.action==='jump'||p.x< -121.08||p.x> -118.71||
    p.y<49.113||p.y>52.614)return
 const x=-120.385,y=51.189,yaw=portrait?-.724:-.663,pitch=portrait?-.217:-.208
 return {t:'window',id:'river-bank',x,y,yaw,pitch,d:Math.hypot(p.x-x,p.y-y),
  label:'取景 · 蒙子桥',score:2.03,lens:{yaw,pitch,zoom:portrait?128:100,frame:portrait?1:0}}
}
export function galleryView(p,portrait=false){
 if(p.zone!=='campus'||p.u!==0||p.action==='sit'||p.action==='jump'||p.x< -50.074||p.x> -46.86||
    p.y< -21.719||p.y> -18.446)return
 const x=-48.42,y=-20.7,yaw=portrait?-.891:-.488,pitch=portrait?.028:.038
 return {t:'window',id:'gallery',x,y,yaw,pitch,d:Math.hypot(p.x-x,p.y-y),
  label:'取景 · 校史长廊',score:2.21,lens:{yaw,pitch,zoom:portrait?105:127,frame:portrait?1:0}}
}
export function takeView(p,portrait=false){
 return windowView(p,portrait)||bankView(p,portrait)||galleryView(p,portrait)
}

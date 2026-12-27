import {filmSizes,asLens} from '../../shared/moment.mjs'

// The viewport and exported frame share a rectilinear camera, independent of
// device pixel ratio. Zoom applies to focal length, not to degrees of FOV.
export const formats=['16∶9','4∶5','1∶1']
export const frameAspect=i=>filmSizes[i][0]/filmSizes[i][1]
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function pointLens(p,frame=0,zoom=100){
 return asLens({frame,zoom,yaw:angle(p.yaw),pitch:Math.max(-1.46,Math.min(1.46,p.pitch))})
}
export function fovFor(lens,aspect=frameAspect(lens.frame)){
 const target=frameAspect(lens.frame)
 const vertical=Math.tan(Math.PI*54/360)/Math.min(1,target)*100/lens.zoom
 // In reading mode we allow some extra room on the short axis. A single
 // tap switches to the exact matte for either landscape or portrait stories.
 const scale=Math.min(1.25,Math.sqrt(Math.max(1,target/aspect)))
 return 360/Math.PI*Math.atan(vertical*scale)
}
export function inscribe(a,b,lens){
 const aspect=frameAspect(lens.frame)
 const w=Math.min(a,b*aspect)
 return [w,w/aspect]
}
export function matchFooting(p,other){
 return p&&other&&p.zone===other.zone&&Math.hypot(p.x-other.x,p.y-other.y,p.z-other.z)<.4&&
  (p.action==='sit')===(other.action==='sit'||!!other.moment?.seated)
}
export function lensCaption(lens){
 return formats[lens.frame]+'　'+(lens.zoom/100)+'×'
}
export const streetCredit='<a class="photoCredit" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">地图轮廓 © OpenStreetMap contributors · ODbL 1.0</a>'

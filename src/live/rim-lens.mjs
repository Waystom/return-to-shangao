// Two close lenses sit on the free side of the rim, above the
// shooter's shoulders. All coordinates follow the goal's local axes.
// The ball stays on its simulated path even during a backwards seek.
import {arc,rounds} from '../../shared/shot.mjs'
const {min,max,sqrt}=Math
const blend=x=>max(0,min(1,x))
const smooth=x=>blend(x)**2*(3-2*blend(x))
const lerp=(a,b,v)=>a+(b-a)*v
export function rimMoment(c,g){
 // A miss still has a ball-height crossing near the basket.
 const s=g.shot
 if(s?.made)return s.made
 const a=arc(c,g.i,s?.k??rounds[g.i].target)
 return (a.vz+sqrt(max(0,a.vz*a.vz+19.62*(a.z-c.z))))/9.81
}
export function rimLens(cam,c,q,clip){
 const t=clip.elapsed-clip.moment
 const lens=clip.lens===0?t<-.298?1:2:clip.lens
 if(lens===1)return
 const phone=cam.aspect<.81
 const top=lens===3
 const a=top?-.168:phone?1.71:1.41
 const b=top?phone?-1.41:-1.084:phone?2.361:1.643
 const h=top?1.882:-.396
 cam.position.set(c.x+c.dx*a+c.dy*b,c.z+h,-c.y-c.dy*a+c.dx*b)
 // Track the rise. Dampen the pan at contact, then hold on the net
 // until the ball drops out. The upper camera looks past the iron tube.
 const slow=smooth((t+.296)/.298)
 const dist2=(c.x-q.x)**2+(c.y-q.y)**2+(c.z-q.z)**2
 const follow=lerp(1,.31,slow)*(1-smooth((t-.092)/.236))
 const r=max(.033,sqrt(dist2))
 const miss=lerp(1,min(1,2.5/r),slow)
 const weight=follow*miss
 const z=lerp(c.z-(top?.044:.121),q.z,weight)
 cam.lookAt(lerp(c.x,q.x,weight),z,-lerp(c.y,q.y,weight))
 cam.fov=lerp(phone?69:54,top?phone?54:42:phone?56:36,slow)
 cam.updateProjectionMatrix()
}

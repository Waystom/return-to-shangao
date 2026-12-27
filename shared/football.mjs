// East pitch. Blender X north/south goal frames are centred at 32.420.
// The centres of the two posts are 7.320 m apart. Grass height and lines
// are from block 434. Actual frames in 125/126 are not duplicated in play.
export const grass=.125,radius=.11,cx=32.42,cy=141.17,goalY=51.5,halfWidth=33.18
export const halfGoal=3.66,bar=2.464,tube=.056,penalty=goalY-11
export const kickTime=920,playersMax=16
const {min,max,sqrt,sin,cos,hypot,abs,atan2}=Math
const cap=(v,lo,hi)=>max(lo,min(hi,v))
export const north=dir=>dir===1?'北门':'南门'
export const ground=(x=cx,y=cy-penalty)=>({x,y,h:radius,vx:0,vy:0,vh:0,side:0})
export const sideOf=p=>p.y>=cy?1:-1
export const activeBall=b=>b.h>radius+.0001||b.vh!==0||b.vx!==0||b.vy!==0
export const range=(p,b)=>hypot(p.x-b.x,p.y-b.y)
export const bearing=(p,b)=>atan2(b.x-p.x,b.y-p.y)
export const angleDiff=(a,b)=>atan2(sin(a-b),cos(a-b))
export const speed=b=>hypot(b.vx,b.vy,b.vh)
export const playingArea=(p,d=2.8)=>p&&p.zone==='campus'&&p.u===0&&abs(p.x-cx)<=halfWidth+d&&abs(p.y-cy)<=goalY+d&&abs(p.z-grass)<1.26
export const watching=p=>p&&p.zone==='campus'&&p.z<24&&p.x>=-32&&p.x<=94&&p.y>=52&&p.y<=233
export const closeEnough=(p,b)=>range(p,b)<=2.22&&b.h<=1.2
export function startSpot(dir=-1){
 return {x:cx,y:cy+(penalty-1.35)*dir,yaw:dir===1?0:Math.PI,pitch:-.234,z:grass,u:0,zone:'campus',action:'idle',place:'田径场 · 点球点'}
}
export function target(dir,round=0){
 const sign=round%2===0?1:-1
 return {x:cx+sign*[2.48,2.27,1.82,2.5,1.67][round%5],y:cy+dir*goalY,h:[.86,1.22,1.48,1.08,.72][round%5],r:.87}
}
// The net strands are thinner than the campus camera acceleration grid.
// Clip the full shoulder-offset path against the goal volume, on both sides.
export function netBetween(p,x,y){
 const d=sideOf(p),depth=(p.y-cy)*d-goalY
 if(Math.abs(p.x-cx)>halfGoal+6||Math.abs(depth)>8)return false
 let lo=0,hi=1
 for(const [start,delta,extent] of [[p.x-cx,x-p.x,halfGoal+.31],[depth-.94,(y-p.y)*d,1.13]]){
  if(Math.abs(delta)<.00001){if(Math.abs(start)>extent)return false;continue}
  let a=(-extent-start)/delta,b=(extent-start)/delta
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
  if(hi<lo)return false
 }
 return true
}
export function backLine(dir){
 return {x:cx,y:cy+dir*(goalY-1.46),yaw:dir>0?Math.PI:0}
}
export const goalArea=p=>Math.abs(p.x-cx)<halfGoal+.7&&Math.abs(Math.abs(p.y-cy)-goalY)<3.25&&Math.abs(p.y-cy)<goalY
// Only players on the field have a body here. A keeper has the extra reach
// of outstretched arms. A miss is final once the ball passes the body.
export function intercept(b,p){
 const x=p.x-b.x,y=p.y-b.y
 if(x*x+y*y>.89||b.vx*x+b.vy*y<=0)return ''
 const keep=goalArea(p)
 if(b.h>(keep?2.14:1.69))return ''
 const reach=keep&&b.h>.58?.93:keep?.66:b.h>1.39?.29:.4
 return x*x+y*y<=reach*reach?(keep?'save':'catch'):''
}
export const powerAt=ms=>cap(ms/kickTime,0,1)
export function aim(yaw,pitch,power){
 const v=8.25+power*18.55
 const slope=cap(.045+.346*power**1.85+cap((pitch+.234)*.29,-.132,.27),0,.59)
 const forward=cos(slope)*v
 return {vx:sin(yaw)*forward,vy:cos(yaw)*forward,vh:sin(slope)*v,side:0}
}
export function receiver(p,b,team){
 let best=null,error=.32
 for(const q of team){
  const d=range(q,b)
  if(d<2.5||d>31)continue
  const a=bearing(b,q)
  const cost=abs(angleDiff(p.yaw,a))+.00178*d
  if(cost<error){error=cost;best={a,d,q}}
 }
 return best
}
export function shortPass(p,b,team){
 const best=receiver(p,b,team)
 // Match rolling friction. A short, unassisted nudge can be chased easily.
 const yaw=best?.a??p.yaw,v=best?sqrt(2*1.76*best.d+6.25):4.3
 return {vx:v*sin(yaw),vy:v*cos(yaw),vh:0,side:0}
}

// Sphere against capsules: a ground post and a horizontal bar. Resolve a
// collision on the near face before testing whether the whole ball crossed.
function deflect(b,dx,dy,dh){
 const d=hypot(dx,dy,dh),r=radius+tube
 if(d>=r||d<1e-8)return false
 const u=dx/d,v=dy/d,w=dh/d
 const inward=b.vx*u+b.vy*v+b.vh*w
 b.x+=u*(r-d+.00002);b.y+=v*(r-d+.00002);b.h+=w*(r-d+.00002)
 if(inward>=0)return false
 b.vx-=1.67*inward*u;b.vy-=1.67*inward*v;b.vh-=1.67*inward*w
 return true
}
// The server, live client and aim preview all use this integrator. Use
// ≤ 1/160 s so the fastest shot cannot tunnel through a post or the bar.
export function travel(b,dt,net=0,guard=null){
 let event=null,post=false,hop=0
 if(dt<=0||!activeBall(b))return {event,post,hop}
 const count=Math.ceil(dt*160),t=dt/count
 for(let i=0;i<count;i++){
  let v=hypot(b.vx,b.vy)
  const high=b.h>radius+.00001||b.vh!==0
  let res=high?1/(1+.0145*speed(b)*t):v>0?max(0,1-1.76*t/v):0
  if(net)res*=Math.exp(-6.4*t)
  const side=b.side*t,old=b.vx
  b.vx=(b.vx+b.vy*side)*res
  b.vy=(b.vy-old*side)*res
  b.side*=Math.exp(-(high?.97:4.1)*t)
  if(high)b.vh=b.vh*res-9.81*t
  b.x+=b.vx*t;b.y+=b.vy*t;b.h+=b.vh*t
  if(b.h<=radius){
   b.h=radius
   if(high){
    if(b.vh< -1.08){
     hop=max(hop,-b.vh);b.vh*=-.51;b.vx*=.82;b.vy*=.82
    }else{b.vh=0;b.vx*=.92;b.vy*=.92}
   }
  }
  if(net){
   // Catch the ball in the trapezoidal net, clear of the back stanchions.
   const depth=cap(1.8-.407*b.h,.64,1.72)
   if((b.y-cy)*net>goalY+depth){b.y=cy+net*(goalY+depth);b.vy=-b.vy*.12}
   if((b.y-cy)*net<goalY+radius){b.y=cy+net*(goalY+radius);b.vy=0}
   if(abs(b.x-cx)>halfGoal-.22){b.x=cx+Math.sign(b.x-cx)*(halfGoal-.22);b.vx*=-.14}
   if(b.h>bar-.2){b.h=bar-.2;b.vh=-abs(b.vh)*.17}
   if(hypot(b.vx,b.vy)<.014)b.vx=b.vy=0
   continue
  }
  const dir=sideOf(b),line=cy+dir*goalY
  if(abs(b.y-line)<radius+tube+.02&&abs(b.x-cx)<halfGoal+radius+tube+.1){
   if(deflect(b,b.x-cx-(b.x<cx?-halfGoal:halfGoal),b.y-line,max(0,b.h-bar)))post=true
   if(deflect(b,b.x-cap(b.x,cx-halfGoal,cx+halfGoal),b.y-line,b.h-bar))post=true
  }
  if(guard&&v>.6&&guard(b)){
   b.h=radius;b.vx=b.vy=b.vh=b.side=0
   return {event:null,post,hop}
  }
  if(abs(b.y-cy)>goalY+radius||abs(b.x-cx)>halfWidth+radius){
   const goal=abs(b.x-cx)<=halfGoal-tube-radius&&b.h<=bar-tube-radius
   event={kind:goal?'goal':'out',dir,x:b.x,y:b.y,h:b.h}
   if(goal)net=dir
   else{b.vx=b.vy=b.vh=0;break}
  }
 }
 return {event,post,hop}
}
export function predict(b,impulse,seconds=1.56){
 const c={...b,...impulse},points=[{...c}]
 for(let i=0;i<Math.ceil(seconds*20);i++){
  const {event,post}=travel(c,.05)
  points.push({...c})
  if(event||post||!activeBall(c))break
 }
 return points
}

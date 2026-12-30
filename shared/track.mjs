// Authored against modeler/track.py. The measuring line of lane 1 is
// 0.30 m outside the 36.5 m kerb. The first straight has a 100 m extension.
const {PI,sin,cos,min,max,exp,abs,hypot}=Math
export const centreX=32.42,centreY=141.17,radius=36.8,inner=36.5,laneWidth=1.22
export const turn=PI*radius,straight=200-turn
export const bottom=centreY-straight/2,top=centreY+straight/2
export const tape=.121,ground=.097
export const publicKey=m=>m===100?'sprint':'relay'
export const limit=m=>m===100?8:4
export const raceName=m=>m===100?'百米短跑':'一圈接力'
export const validMode=m=>m===100||m===400
export const lobbyTime=210000,pauseTime=16000,resultsTime=87000
export const codeOK=id=>typeof id==='string'&&/^[a-f0-9]{16}$/.test(id)
export const clamp=(v,a=0,b=1)=>max(a,min(v,b))
export const ease=v=>{v=clamp(v);return v*v*(3-2*v)}
export function venue(p){
 if(p?.zone!=='campus'||p.u!==0||p.z<-.1||p.z>.94)return false
 const r=hypot(p.x-centreX,max(0,p.y-top,bottom-p.y))
 return r>=35.7&&r<47.926||p.y>=bottom-11&&p.y<=bottom+102.715&&p.x<-3.25&&p.x>=-16.79
}
export const distanceToStart=p=>hypot(p.x+8.96,p.y-bottom-100)
export function here(p){return distanceToStart(p)<32?100:400}
export function point(x,y,yaw,z=ground){
 return {x,y,yaw,z,pitch:-.092,u:0,zone:'campus',place:'田径场 · 西直道',action:'idle'}
}
export function entrance(mode){
 return point(-15.346,bottom+(mode===400?3.402:101.567),mode===400?1.94:2.076)
}
// Lane is zero-based. Increasing offset moves away from the infield.
// Never lerp a curve through the grass; use the central angle for the
// measured distance, even for a relay recipient in the next half-lane.
export function course(mode,d,lane=0,offset=0){
 if(mode===100)return point(centreX-inner-(lane+.5)*laneWidth-offset,bottom+100-d,PI)
 const r=radius+offset
 if(d<0)return point(centreX-r,bottom-d,PI)
 if(d<turn){
  const a=d/radius
  return point(centreX-r*cos(a),bottom-r*sin(a),PI-a)
 }
 if(d<200)return point(centreX+r,bottom+d-turn,0)
 if(d<200+turn){
  const a=(d-200)/radius
  return point(centreX+r*cos(a),top+r*sin(a),-a)
 }
 if(d<=400)return point(centreX-r,top-(d-200-turn),-PI)
 return course(400,d-400,0,offset)
}
// Position a sideline object relative to the runner's own right hand.
export function offset(p,x,front=0){
 return {...p,x:p.x+cos(p.yaw)*x+sin(p.yaw)*front,y:p.y-sin(p.yaw)*x+cos(p.yaw)*front}
}
export const division=(mode,count)=>mode===100?Array(count).fill(100):
 [[400],[200,200],[100,100,200],[100,100,100,100]][count-1]?.slice()
export const targets=[24,61]
export const breezeWidth=10
export const breeze=d=>{
 const p=d%100
 return p>=24&&p<34||p>=61&&p<71
}
export const ms=v=>v==null?'—':(v/1000).toFixed(2)+' 秒'
export const bands=['#e66f3f','#30b0ac','#658cd8','#bd5893','#e29a2b','#779d52','#916ad0','#c64938']

// The only commands which can change an effort are a change of pressure,
// a lean/pass and the next student's catch. Authoritative time is server
// monotonic time, never a distance or timestamp supplied by a browser.
export const quantum=10
export function runner(lane,from,length){
 return {lane,from,length,d:0,stride:0,v:0,fuel:100,push:false,winded:false,
  released:0,first:null,early:false,extra:0,wind:0,hand:null,glide:0,
  catchAt:null,catchDistance:null,started:null,finish:null,marks:[],stretch:null,exchange:0,bonus:0,cut:false}
}
export function heat(mode,n){
 const relay=mode===400
 let cursor=0
 const rows=division(mode,n).map((length,i)=>{
  const r=runner(i,cursor,length)
  if(relay)cursor+=length
  if(!i||!relay)r.started=0
  return r
 })
 return {mode,time:0,rows,end:null}
}
export const takesBaton=(h,i)=>h.mode===400&&i>0
export const passesBaton=(h,i)=>h.mode===400&&i<h.rows.length-1
export function running(h){
 if(!h)return -1
 return h.rows.findIndex(r=>r.started!=null&&r.finish==null&&!r.cut)
}
export function incoming(h,lane){
 const a=h.rows[lane-1]
 return takesBaton(h,lane)&&a?.started!=null&&!a.cut&&a.finish==null?a.length-a.d:Infinity
}
export function power(h,i,value,t=h.time){
 const r=h.rows[i]
 if(!r||r.cut||r.finish!=null||!!value===r.push)return false
 if(r.started==null&&value&&incoming(h,i)>18)return false
 r.push=!!value
 r.released=0
 if(value){
  if(r.started==null){r.catchAt=t;r.catchDistance=incoming(h,i)}
  else if(r.first==null){
   r.first=t
   if(t<-100){r.early=true;r.extra=713}
  }
 }
 return true
}
export function gesture(h,i){
 const r=h.rows[i]
 if(!r||r.cut||r.finish!=null||r.started==null||r.hand!=null)return false
 const remaining=r.length-r.d
 if(remaining>(passesBaton(h,i)?17:8))return false
 r.hand=h.time
 r.stretch=remaining
 return true
}
export const strideLength=v=>2.603+.166*clamp(v,0,10)
export function speed(s,dt=.01){
 if(s.push)s.released=0
 else s.released+=dt
 // Entering a marked strip at pace rewards a moment of coasting.
 // Exhaustion demands a real pause; rapid key repeats cannot refuel.
 const free=!s.push&&s.released>.21
 const flow=free&&breeze(s.d)
 if(s.push&&!s.winded)s.fuel=max(0,s.fuel-12.82*dt)
 // Longer legs have no fresh handoff at 100 m. A good release in
 // both marked zones must suffice, even on the third and fourth lap segment.
 const recharge=s.length===400?44:s.length===200?37:26
 if(free)s.fuel=min(100,s.fuel+(flow?recharge:8.1)*dt)
 if(s.fuel<.001)s.winded=true
 if(s.fuel>=19)s.winded=false
 if(flow)s.wind+=dt
 const go=s.push&&!s.winded
 const extra=s.bonus>0?1.16:0
 s.bonus=max(0,s.bonus-dt)
 const target=(go?9.03:s.winded?3.9:flow?7.55:5.48)+extra
 const rate=go?1.93:s.winded?1.74:flow?1.04:1.21
 s.v+=(target-s.v)*(1-exp(-rate*dt))
 s.d+=s.v*dt;s.stride+=s.v*dt/strideLength(s.v)
}
// A timely dip reaches the tape up to 23 cm before the pelvis. It is a
// physical crossing, not a tie-break decided by the order of the packets.
export const lean=s=>s.hand==null?0:
 ease((s.stretch-(s.length-s.d))/.77)*(1-ease((s.stretch-(s.length-s.d)-1.51)/1.53))
function exchange(h,row,when){
 const next=h.rows[row.lane+1]
 const giving=row.stretch!=null&&row.stretch>=1.3&&row.stretch<=11.4
 const catching=next.push&&next.catchAt!=null&&(when-next.catchAt<=1450||next.catchDistance!=null&&next.catchDistance<=11.4)
 const stars=(giving?1:0)+(catching?1:0)
 next.received=row.exchange=stars
 if(next.lane===h.rows.length-1)next.exchange=stars
 next.first=catching?next.catchAt:null
 next.started=when;next.v=[1.28,4.01,6.67][stars]
 next.bonus=[0,.23,1.54][stars]
}
function advanceOne(h,s){
 if(s.cut||s.finish!=null||s.started==null||s.started+s.extra>h.time)return
 const pass=passesBaton(h,s.lane)
 const before=s.d+(pass?0:.233*lean(s))
 const beforeD=s.d
 speed(s)
 const after=s.d+(pass?0:.233*lean(s))
 while(s.d>=(s.marks.length+1)*25&&s.marks.length<s.length/25){
  const delta=((s.marks.length+1)*25-beforeD)/max(s.d-beforeD,.0001)
  s.marks.push(h.time+Math.round(quantum*clamp(delta)))
 }
 if(after<s.length)return
 s.finish=h.time+Math.round(quantum*clamp((s.length-before)/max(after-before,.0001)))
 s.d=min(s.d,s.length);s.glide=pass?0:lean(s)
 s.marks[s.length/25-1]=s.finish
 s.push=false
 if(pass)exchange(h,s,s.finish)
}
// Both prediction and server integrate at exactly 100 Hz, independent of
// render rate, tab visibility, input cadence and WebSocket clock phase.
export function advance(h,t){
 t=Math.floor(Math.min(t,124000)/quantum)*quantum
 while(h.time<t&&h.end==null){
  for(let i=h.rows.length-1;i>=0;i--)advanceOne(h,h.rows[i])
  h.time+=quantum
  if(h.rows.every(s=>s.finish!=null||s.cut))h.end=h.time
 }
 return h
}
export function ranking(h){
 return h.rows.filter(s=>s.finish!=null&&!s.cut).sort((a,b)=>a.finish-b.finish)
}
export function runningTime(h){
 if(!h||h.end==null)return null
 return h.mode===400?h.rows.at(-1).finish:ranking(h)[0]?.finish??null
}


export function postSteps(s,t){
 if(s.finish==null)return 0
 const time=Math.max(0,t-s.finish)*.001
 return Math.min(7.34,s.v*.863*(1-exp(-time*1.76)))
}
export function position(h,i,t=h.time){
 const r=h.rows[i],relay=h.mode===400
 const pass=passesBaton(h,i),receive=takesBaton(h,i)
 const away=incoming(h,i),left=r.length-r.d
 const age=(t-(r.started??0))*.001,after=(t-(r.finish??0))*.001
 const stop=r.finish!=null,wait=r.started==null
 // At a transfer the outgoing runner keeps to the inside, with the right
 // hand facing the next student's left. The exchange is on a straight or
 // on the tangent through a turn, never at a discontinuous map coordinate.
 const reach=pass?ease((13-left)/7)*(stop?1-ease(after/.72):1):0
 const arrive=receive?ease((12-away)/7):0
 const runIn=wait?Math.pow(clamp(1-away/10),1.74):0
 const runnerRight=relay?receive?(wait?.727:.727*(1-ease(age/1.95))):0:0
 const onWay=stop?postSteps(r,t):0
 const far=wait?-4.43*(1-runIn):r.d+onWay
 const d=r.from+far,dir=relay&&i%2?-1:1
 const gap=relay&&pass?ease((12-left)/6):0
 const side=relay?runnerRight-.021*gap:0
 const p=course(h.mode,d,relay?0:i,side)
 p.z=tape
 p.place=stop?'田径场 · 已冲线':raceName(h.mode)+(relay?' · 第 '+(i+1)+' 棒':' · 第 '+(i+1)+' 道')
 const velocity=wait?7.77*Math.pow(runIn,.57):stop?Math.max(0,r.v*(1-ease(after/1.45))):r.v
 p.action=velocity>3.28?'run':velocity>.52?'walk':'idle'
 const stepCycle=wait?far/3.7:r.stride+onWay/strideLength(r.v)
 const pose={d,velocity,lane:i,stepCycle,age,after,hold:relay&&i>0&&r.started==null,runIn,relay,waiting:wait,done:stop,drive:!wait&&r.push&&!r.winded,
  set:!wait&&!stop&&t<0,launch:!wait&&!stop?1-ease((r.d-.094)/4.11):0,lean:pass?0:stop?r.glide*(1-ease(after/.62)):lean(r),
  leanIn:wait?arrive:receive?1-ease(age/.49):0,
  reach,baton:relay&&!wait&&(!stop||!pass),exchange:r.exchange,
  leftHand:receive&&(wait||age<1.297),switchHand:receive&&!wait?ease((age-.93)/.734):0,
  balance:dir}
 if(stop&&after>1.62)pose.idle=(after-1.62)
 p.run=pose
 return p
}
export function safeLocation(h,i){
 const r=h.rows[i]
 const pose=course(h.mode,r.from+r.d+(r.finish!=null?postSteps(r,h.time+2640):0),h.mode===400?0:i)
 pose.place='田径场 · '+raceName(h.mode)
 return pose
}

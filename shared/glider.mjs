// West grandstand, towards the centre of the pitch. +X east, +Y north,
// +Z up. All flight times are in seconds relative to release, aim in degrees.
// This is a small, deterministic point-mass glider, not a powered aircraft.
const {cos,sin,hypot,PI,min,max,abs,sqrt}=Math
export const radians=PI/180
export const X=-22.586,Y=144.4,deck=4.67
export const styles=['横线纸','方格纸','信笺']
export const folds=['宽翼','尖翼']
export const hz=120
export const limit=(v,lo=0,hi=1)=>min(hi,max(lo,v))
export const blend=(a,b,k)=>a+(b-a)*limit(k)
export const smooth=(v,a,b)=>{const d=limit((v-a)/(b-a));return d*d*(3-2*d)}
export const maxTurn=22,lowTilt=-7,highTilt=17
export const baseAim={fold:0,style:0,angle:0,tilt:5,power:54}
export function parseAim(p){
 const ok=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
 if(!p||!ok(p.fold,0,1)||!ok(p.style,0,styles.length-1)||!ok(p.angle,-maxTurn,maxTurn)||
  !ok(p.tilt,lowTilt,highTilt)||!ok(p.power,0,100))return
 return {fold:p.fold,style:p.style,angle:p.angle,tilt:p.tilt,power:p.power}
}
export const launchSite=()=>({zone:'campus',u:0,x:X,y:Y,yaw:PI/2,pitch:-.134,z:deck,action:'idle',place:'西看台 · 纸飞机'})
export const atDeck=p=>p?.zone==='campus'&&p.u===0&&p.z>4.14&&p.z<5.38&&p.x> -28.418&&p.x< -21.7&&abs(p.y-Y)<14.47
export const circuits=[
 // label, downrange, crossrange, wind east/north, gust phase, hoop Y/Z
 ['送到草坪上',44,0,.14,0,0,0,5.1],
 ['南边的白线',37,-5,-.36,.617,1.3,-2.76,4.22],
 ['中圈的来信',53,1,.62,-.592,2.1,.86,6.09],
 ['刮风了',41,5,-.09,-.924,4.55,2.53,5.07],
 ['晚自习前',38,-7,-.65,.73,.58,-3.13,4.25],
 ['最远的座位',54,-2,.92,.36,2.93,-1.31,6.1]
]
export function task(i){
 const [name,x,y,east,north,phase,side,z]=circuits[i%circuits.length]
 return {name,x:x+X,y:y+Y,east,north,phase,ring:i%6?3.5:4.5,hoop:{x:X+16,y:Y+side,z,r:i%6?1.211:1.581}}
}
export const air=(w,t)=>({
 east:w.east+.181*sin(t*1.76+w.phase)*sin(t*.72),
 north:w.north+.291*sin(t*1.17+w.phase)*sin(t*.916),
 up:.106*sin(t*2.21+w.phase)*sin(t*1.283)
})
function seedOf(p,release){
 const yaw=p.angle*radians,pitch=p.tilt*radians
 const x=X+.537*cos(yaw)-.182*sin(yaw),y=Y-.537*sin(yaw)-.182*cos(yaw)
 // A high lob leaves less forward speed than a shoulder-height flick.
 const push=1-.223*smooth(p.tilt,7,22)-.107*smooth(-p.tilt,.6,9)
 return {x,y,z:deck+release,v:(p.fold?6.58:5.99)+p.power*.054*push,yaw,pitch,roll:0}
}
export const terrain=(x,y)=>x>-.89?.125:x< -12.79?.093:.097
// Lift and drag are relative to the air mass. Bank changes the direction
// of lift. A pitch disturbance decays near trim, while a steep climb bleeds
// energy as the nose pitches up. Both folds use an unpowered polar.
function step(q,w,fold){
 const dt=1/hz,g=9.81
 const {v,pitch,yaw,roll}=q
 const trim=fold?7.26:6.036
 const limitStall=limit((trim*.809-v)/(trim*.316))
 const nose=smooth(pitch,.15,.71)
 const lift=g*(v/trim)**2*(1-.64*limitStall-.421*nose)
 const drag=(fold?.0337:.0527)*v*v+.45*limitStall+.651*nose+1.82*nose*nose
 const sway=-.015*w.north+.019*sin(q.x*.262)+.0041*fold
 const wobble=sin(q.x*.997)*limitStall
 q.roll+=dt*(3.049*(sway-roll)+.118*wobble)
 q.pitch+=dt*((lift*cos(roll)-g*cos(pitch))/v-(pitch+.101)*.83)
 q.yaw+=dt*lift*sin(roll)/(v*max(.27,cos(pitch)))
 q.v=max(1.8,v-dt*(drag+g*sin(pitch)))
 const v1=(v+q.v)*.5,a=(pitch+q.pitch)*.5,b=(yaw+q.yaw)*.5
 q.x+=dt*(v1*cos(a)*cos(b)+w.east)
 q.y+=dt*(-v1*cos(a)*sin(b)+w.north)
 q.z+=dt*(v1*sin(a)+w.up)
}
export function launch(p,weather,release=1.534){
 const state=seedOf(p,release),points=[{...state}]
 let high=state.z,t=0
 while(t<16){
  step(state,air(weather,t),p.fold);t=points.length/hz
  high=max(high,state.z)
  points.push({...state})
  if(state.z<=terrain(state.x,state.y)+.033)break
 }
 const stop=points.at(-1)
 let k=points.length-1
 while(k>1&&points[k].z<1.416)k--
 const fall=(points[k].z-1.416)/max(.0001,points[k].z-points[k+1].z)
 const grabAt=(k+limit(fall))/hz
 const dist=hypot(stop.x-X,stop.y-Y)
 const miss=hypot(stop.x-weather.x,stop.y-weather.y)
 const flight={p,weather,points,stop,grabAt,t,high,dist,miss}
 flight.goal=sample(flight,grabAt)
 const ring=weather.hoop
 const j=points.findIndex(q=>q.x>=ring.x)
 const enterAt=(j-1+limit((ring.x-points[j-1].x)/(points[j].x-points[j-1].x)))/hz
 const enter=sample(flight,enterAt)
 flight.enterAt=enterAt
 flight.gap=hypot(enter.y-ring.y,enter.z-ring.z)
 flight.hit=flight.gap<=ring.r
 flight.landed=flight.miss<=weather.ring
 return flight
}
export function sample(f,t){
 const i=limit(t*hz,0,f.points.length-1),j=Math.floor(i),a=f.points[j],b=f.points[min(j+1,f.points.length-1)]
 const n=i-j
 return {x:blend(a.x,b.x,n),y:blend(a.y,b.y,n),z:blend(a.z,b.z,n),yaw:blend(a.yaw,b.yaw,n),
  pitch:blend(a.pitch,b.pitch,n),roll:blend(a.roll,b.roll,n),v:blend(a.v,b.v,n)}
}

export const windup=.831,handOpen=.751,late=.21,sideReach=1.18
export const station=12
export const seatLimit=29,speed=6.26
export const safePoint=(q,place='田径场 · 纸飞机')=>({x:q.x,y:q.y,z:terrain(q.x,q.y),u:0,place,zone:'campus',yaw:-PI/2,pitch:-.064,action:'idle'})
// The partner automatically moves upfield towards the interception line.
// They are responsible for their own left/right footwork and the timing of
// their reach. Every change is applied in order, at a server-checked time.
export function sideAt(commands,t){
 const u=commands.length
 let pos=0
 for(let i=0;i<u&&commands[i].t<t;i++){
  const a=commands[i],n=commands[i+1],dt=(n?min(n.t,t):t)-a.t
  const cap=max(0,dt)*speed
  pos+=limit(a.to-pos,-cap,cap)
 }
 return pos
}
export function receiverAt(f,commands,t){
 if(!f)return {x:station,y:Y,z:.125}
 const a=f.grabAt,dx=f.goal.x+.437-station
 // A trapezoidal speed profile gives the feet time to stop before the reach.
 const u=limit(t/(a-.173)),z=.144
 const run=u<z?u*u/(2*z):u>1-z?1-z-(1-u)**2/(2*z):u-z*.5
 const x=station+dx*run/(1-z),y=Y+sideAt(commands,min(a,t))
 return {x,y,z:terrain(x,y)}
}
export function catchPoint(f,commands,press){
 const p=receiverAt(f,commands,f.grabAt)
 const distance=abs(p.y-f.goal.y),d=press==null?-99:press-f.grabAt
 if(distance>sideReach)return 'wide'
 return press==null?'miss':d< -handOpen?'early':d>late?'late':'caught'
}
export function summarize(f,outcome=''){
 const pass=f.hit,goal=f.landed
 const points=(pass?40:0)+(goal?40:0)+(f.miss<1?20:f.miss<2.41?10:0)
 return {pass,goal,points,outcome,dist:Math.round(f.dist*10),miss:Math.round(f.miss*100),
   air:Math.round(f.t*100),best:Math.round(f.high*10)}
}
export function powerFor(seconds){
 const turn=(seconds%2.682)/1.341
 return Math.round(100*(1-abs(1-turn)))
}
export const statusFor=result=>result.outcome==='caught'?'接到了！':result.pass&&result.goal?'穿环，落进靶心！':result.goal?'飞到圈里了':result.pass?'穿环了！':'再试一次'
export const catchTip=outcome=>({wide:'再向飞机靠近一点',miss:'亮绿灯时伸手',early:'这次伸手早了点',late:'下次早一点伸手',caught:'两个人接力成功'})[outcome]||''
export const validTicket=k=>typeof k==='string'&&/^[0-9a-f]{16}$/.test(k)
export const inviteFor=h=>{
 const v=new URLSearchParams(h.replace(/^#/,'')).get('fly')
 return v==='1'?{code:''}:validTicket(v)?{code:v}:null
}

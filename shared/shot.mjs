// Campus coordinates are east/north/elevation, all distances in metres.
// Use the exact same fixed steps on the server and in the browser.
import {courts} from './courts.mjs'
export const byCourt=new Map(courts.map(c=>[c.id,c]))
export const rounds=[
 {name:'篮下',target:.48,width:.091,cycle:1340,points:2},
 {name:'侧翼',target:.63,width:.071,cycle:1220,points:2},
 {name:'三分线',target:.765,width:.059,cycle:1120,points:3}
]
export const radius=.12
export function power(ms,i){
 return 1-Math.abs(Math.max(0,ms)/rounds[i].cycle%2-1)
}
export const yawTo=(p,c)=>Math.atan2(c.x-p.x,c.y-p.y)
export function hand(p,a,q){
 return {x:p.x+q.x*Math.cos(a)-q.z*Math.sin(a),y:p.y-q.x*Math.sin(a)-q.z*Math.cos(a),z:p.z+q.y}
}
export const releasePoint={x:.095,y:2.01,z:-.32}
export function arc(c,i,k){
 const p=c.spots[i],a=yawTo(p,c)
 const q=hand(p,a,releasePoint)
 const d=Math.hypot(q.x-c.x,q.y-c.y)
 const off=(k-rounds[i].target)/rounds[i].width
 const t=[1.035,1.117,1.24][i]
 const h=Math.max(.28,1+(off*([.066,.05,.033][i]+[.014,.012,.007][i]*Math.abs(off)))/d)
 const dt=t*Math.max(.64,Math.min(1.11,1+.021*off))
 return {...q,vx:(c.x-q.x)*h/dt,vy:(c.y-q.y)*h/dt,vz:(c.z-q.z)/dt+4.905*dt,time:dt}
}
export function simulate(c,i,k,keep=true){
 let {x,y,z,vx,vy,vz}=arc(c,i,k)
 const dt=1/240, events=[], path=[]
 let made=0,board=false,rim=false,fallen=false
 function hit(nx,ny,nz,depth,bounce,kind,t){
  x+=nx*depth;y+=ny*depth;z+=nz*depth
  const speed=vx*nx+vy*ny+vz*nz
  if(speed>=0)return
  const impulse=(1+bounce)*speed
  vx=(vx-impulse*nx)*.98;vy=(vy-impulse*ny)*.98;vz-=impulse*nz
  if(-speed>.38&&keep&&(!events.length||t-events.at(-1).t>.03))events.push({kind,t,speed:-speed})
 }
 for(let tick=0;tick<720;tick++){
  if(keep&&tick%2===0)path.push({x,y,z})
  const t=(tick+1)*dt,old=z
  x+=vx*dt;y+=vy*dt;z+=(vz-4.905*dt)*dt;vz-=9.81*dt
  const face=(x-c.x)*c.dx+(y-c.y)*c.dy+c.boardOffset
  const edge=Math.abs((x-c.x)*c.dy-(y-c.y)*c.dx)
  if(face<radius&&face>0&&edge<.915+radius*.3&&z>c.z-.19&&z<c.z+.95&&vx*c.dx+vy*c.dy<0){
   board=true;hit(c.dx,c.dy,0,radius-face,.72,'board',t)
  }
  const rx=x-c.x,ry=y-c.y,r=Math.hypot(rx,ry)
  const dx=rx*(1-c.radius/(r||1)),dy=ry*(1-c.radius/(r||1)),dz=z-c.z
  const distance=Math.hypot(dx,dy,dz),depth=radius+c.tube-distance
  if(depth>0&&distance>.000001){
   rim=true;hit(dx/distance,dy/distance,dz/distance,depth,.63,'rim',t)
  }
  if(!made&&!fallen&&old>=c.z&&z<c.z&&vz<0&&Math.hypot(x-c.x,y-c.y)<c.radius-radius-c.tube+.002){
   made=t
   if(keep)events.push({kind:'net',t,speed:4})
  }
  if(made&&z<c.z-.035&&z>c.z-.51){
   // Only after the ball has scored. Slack at the mouth, then the
   // converging cords absorb horizontal speed and pull the ball down
   // through the narrow lower loops, even from the three-point line.
   const pull=Math.min(1,(c.z-z-.035)/.154)
   const slip=1-.397*pull
   vx=(vx+(c.x-x)*.633*pull)*slip
   vy=(vy+(c.y-y)*.633*pull)*slip
   vz*=1-.018*pull
  }
  if(z<c.floor+radius&&vz<0){
   fallen=true;hit(0,0,1,c.floor+radius-z,.67,'floor',t)
   vx*=.85;vy*=.85
  }
 }
 const label=made?rim?'颠进了':board?'打板命中':'空心入网':rim?'弹框而出':k<rounds[i].target?'力道小了':'用力过猛'
 return {points:made?rounds[i].points:0,made,rim,board,label,path,events}
}

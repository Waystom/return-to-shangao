// Seat coordinates are the centres of the 119 folding armchairs. Their
// 20 rows × 4 blocks × 10 chairs are a reconstruction, not a capacity claim.
const {abs,hypot,round,atan2,PI}=Math
const blocks=[-11.73,-3.86,3.86,11.73]
const paths=[179.966,188.261,196,203.739,212.034]
const digit=n=>String(n).padStart(2,'0')
export const hallEntry={x:-177.355,y:196,z:2.56,u:0,zone:'campus',yaw:-PI/2,pitch:-.024,action:'idle',place:'体艺馆 · 报告厅'}
export const audience=new Map(),playhouse=[]
export function inHall(p){
 return p?.zone==='campus'&&p.u===0&&p.x> -215.68&&p.x< -169.61&&abs(p.y-196)<17.74&&p.z>=-.02&&p.z<4.017
}
export function seatNo(row,number){
 return 'st:'+digit(row)+'-'+digit(number)
}
export function hallSeat(n){
 return typeof n==='string'?audience.get('st:'+n):null
}
const mm=x=>round(x*1000)/1000
for(let r=0;r<20;r++){
 const row=r+1
 const level=mm(.16+row*.12)
 const x=mm(-198.55+1.1*r)
 for(const [block,w] of blocks.entries())for(let j=0;j<10;j++){
  const number=block*10+j+1
  const y=mm(196+w+(j-4.5)*.622)
  const id=seatNo(row,number),name=digit(row)+' 排 '+digit(number)+' 座'
  const left=j<5
  const exitY=paths[block+(left?0:1)]
  const exit={...hallEntry,z:level,x,y:exitY,yaw:left?-.092:-PI+.092,pitch:-.218}
  const seat={id,kind:'hall',zone:'campus',u:0,row,number,block,label:name,
   x:mm(x-.096),y,z:level,action:'sit',yaw:-PI/2,pitch:.024,
   exitX:x,exitY,exit,link:id.slice(3),anchor:x,eyeToScreen:atan2(-210.01-(x-.096),196-y)}
  seat.pitch=atan2(3.92-level-1.29,hypot(x+210.01,196-y))-.026
  audience.set(id,seat);playhouse.push(seat)
 }
}
export function boxSeat(x,y){
 const r=round((x+198.55)/1.1)
 if(r<0||r>=20)return
 for(let b=0;b<4;b++){
  const j=round((y-196-blocks[b])/.622+4.5)
  if(j<0||j>=10)continue
  const s=playhouse[r*40+b*10+j]
  if(abs(x-s.anchor)<.307&&abs(y-s.y)<.26)return s
 }
}
export function seatDistance(p,s){
 return inHall(p)?hypot(p.x-s.x,p.y-s.y,p.z-s.z):Infinity
}
// From an invitation, pick a chair alongside the inviter. Never suggest
// an occupied seat. Walk-up selection favours a nearby place in front.
export function pickSeat(unavailable,p,invite){
 let best=null,low=Infinity
 for(const seat of playhouse){
  if(unavailable.has(seat.id))continue
  let d
  if(invite){
   d=abs(seat.number-invite.number)+abs(seat.row-invite.row)*4.35
   if(seat.block!==invite.block)d+=2.06
  }else if(p&&inHall(p)&&p.x< -177.2){
   const dx=seat.x-p.x,dy=seat.y-p.y
   d=seatDistance(p,seat)-.268*(dx*Math.sin(p.yaw)+dy*Math.cos(p.yaw))+.031*abs(seat.y-196)
  }else d=.603*abs(8-seat.row)+abs(196.3-seat.y)+.103*abs(seat.row-10)
  if(d<low){best=seat;low=d}
 }
 return best
}

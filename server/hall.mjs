import {randomInt} from 'node:crypto'
import {inHall,audience,seatDistance} from '../shared/auditorium.mjs'
import {skyBoard,catchLight,status,styleOk,laneOk,validCue,constellation,grade,cues,duration} from '../shared/starlight.mjs'
import {requireThat as check} from './validate.mjs'
import {away,readyForBreak} from './breaks.mjs'

const seated=p=>audience.get(p?.seat)
const canSee=(p,q)=>p&&q&&!p.blocked.has(q.id)&&!q.blocked.has(p.id)
const watchable=p=>p&&!away(p)&&!p.runner&&!p.cycle&&inHall(p.pose)
const vacant=()=>({mine:0,perfect:0,added:0,misses:0,hits:Array(cues).fill(0),locked:-1})
const mine=p=>p?{mine:p.mine,perfect:p.perfect,added:p.added,misses:p.misses,hits:p.hits,locked:p.locked}:null

// There is one shared stage, not one room per invitation. Seat changes and
// disconnects release ownership immediately. Pulse updates are coalesced at
// the campus tick and sent only to the audience actually in the hall.
export class Hall{
 constructor(school,now=()=>Date.now()){
  this.school=school
  this.now=now
  this.seats=new Map()
  this.listeners=new Set()
  this.serial=0
  this.dirty=false
  this.round=null
  this.events=[]
 }
 view(p){
  const seats=[]
  for(const [seat,q] of this.seats)seats.push([seat,canSee(p,q)?q.id:''])
  return {seats,round:this.show(p)}
 }
 show(p){
  const r=this.round
  if(!r)return null
  return {id:r.id,elapsed:this.now()-r.at,seed:r.seed,style:r.style,
   actors:Array.from(r.players).filter(q=>canSee(p,q)).map(q=>q.id),
   ready:r.attendance??r.players.size,joined:r.players.has(p),finished:r.finished,score:status(r.board),
   caught:r.board.caught,you:mine(r.scores.get(p.id))}
 }
 send(p,op,data){
  if(this.school.people.get(p.id)===p)p.channel.send({t:'hall',op,...data})
 }
 watch(p,force=false){
  if(watchable(p)){
   if(!this.listeners.has(p)||force){
    this.listeners.add(p)
    this.send(p,'watch',this.view(p))
   }
  }else if(this.listeners.delete(p))this.send(p,'out')
 }
 forget(p){this.listeners.delete(p)}
 privacy(a,b){
  for(const p of [a,b])if(p&&this.listeners.has(p))this.watch(p,true)
 }
 announce(p,seat,old){
  for(const q of this.listeners){
   const id=canSee(q,p)?p.id:''
   this.send(q,seat?'seat':'rise',{id,seat:seat?.id||'',old:old?.id||''})
  }
 }
 chair(p,id){
  const s=audience.get(id)
  check(s&&seatDistance(p.pose,s)<4.15,'请先走到这排的过道')
  check(!this.seats.has(id),'已有同学入座，换一把椅子吧')
  readyForBreak(this.school,p)
  check(!['jump','sit'].includes(p.pose.action),'请站稳后入座')
  this.school.gestures.leave(p)
  this.watch(p)
  this.seats.set(s.id,p)
  p.seat=s.id
  p.sittingFrom=this.now()
  p.pose={...p.pose,x:s.x,y:s.y,z:s.z,yaw:s.yaw,pitch:s.pitch,action:'sit'}
  this.school.changed.add(p)
  this.announce(p,s)
 }
 release(p,seat){
  if(this.seats.get(seat.id)!==p)return
  this.seats.delete(seat.id)
  this.announce(p,null,seat)
  this.drop(p)
 }
 status(op='cue'){
  this.dirty=false
  for(const p of this.listeners)this.send(p,op,{round:this.show(p)})
 }
 drop(p){
  const r=this.round
  if(!r||r.finished||!r.players.delete(p))return
  if(!r.players.size){
   this.events.length=0
   this.round=null
   this.status()
  }else this.dirty=true
 }

 start(p,style){
  check(styleOk(style),'请选一个舞台颜色')
  check(!this.round||this.round.finished&&this.now()>=this.round.at+duration+2400,'舞台已经点亮，加入正在进行的这一场吧')
  const seed=randomInt(0x7fffffff)
  const r={id:++this.serial,seed,style,at:this.now(),sky:constellation(seed),
   scores:new Map(),players:new Set(),board:skyBoard(),finished:false}
  this.round=r
  this.events.length=0
  this.join(p,r.id)
  this.status()
 }
 join(p,id){
  const r=this.round
  check(r&&id===r.id&&!r.finished&&this.now()-r.at<duration-940,'这一场已结束，可以等下一场')
  if(r.players.has(p))return
  check(r.scores.size<112||r.scores.has(p.id),'下场再来吧')
  r.players.add(p)
  if(!r.scores.has(p.id))r.scores.set(p.id,vacant())
  // Joining and leaving are authoritative immediately. Coalesce roster
  // snapshots at the 100 ms simulation tick when many seats fill at once.
  this.dirty=true
 }
 hit(p,m){
  const r=this.round
  // Delayed key presses may arrive after the curtain or during a new show.
  if(!r||r.id!==m.round||r.finished||!r.players.has(p))return
  check(laneOk(m.lane)&&validCue(m.cue),'请按舞台上的方向举灯')
  const q=r.sky[m.cue],offset=this.now()-r.at,mark=grade(q,offset)
  const card=r.scores.get(p.id),bit=1<<m.lane
  if(card.locked===q.i||(card.hits[q.i]&bit))return
  if(!mark){
   this.send(p,'miss',{round:r.id,cue:q.i,early:offset<q.t})
   return
  }
  if((bit&q.mask)===0){
   card.misses++
   card.locked=q.i
   this.send(p,'wrong',{round:r.id,cue:q.i,you:mine(card)})
   return
  }
  const earned=catchLight(r.board,q,m.lane,p.id,mark)
  card.hits[q.i]|=bit
  card.added+=earned
  card.mine++
  if(mark===2)card.perfect++
  this.send(p,'got',{round:r.id,cue:q.i,lane:m.lane,mark,earned,you:mine(card)})
  this.events.push([p,q.i,m.lane,mark])
 }
 flush(){
  const r=this.round
  if(!r||!this.events.length)return
  const score=status(r.board),events=this.events.splice(0)
  const hits=events.map(([p,q,lane,mark])=>[p.id,q,lane,mark])
  for(const viewer of this.listeners){
   const restricted=events.some(([p])=>!canSee(viewer,p))
   const lights=restricted?hits.filter((_,i)=>canSee(viewer,events[i][0])):hits
   this.send(viewer,'pulse',{round:r.id,elapsed:this.now()-r.at,caught:r.board.caught,score,lights})
  }
 }
 tick(){
  const r=this.round
  if(!r)return
  if(this.dirty)this.status()
  this.flush()
  const elapsed=this.now()-r.at
  if(!r.finished&&elapsed>=duration){
   r.finished=true;r.attendance=r.players.size
   this.status('finish')
   r.players.clear()
  }else if(r.finished&&elapsed>duration+40000){
   this.round=null
   this.status()
  }
 }
 handle(p,m){
  check(watchable(p),'请先到体艺馆报告厅')
  this.watch(p)
  if(m.op==='chair')return this.chair(p,m.id)
  if(m.op==='watch')return this.watch(p,true)
  const seat=seated(p)
  check(seat&&this.seats.get(p.seat)===p,'请先选座')
  if(m.op==='rise'){
   check(m.id===p.seat,'座位已经改变')
   return this.school.release(p)
  }
  if(m.op==='start')return this.start(p,m.style)
  if(m.op==='join')return this.join(p,m.round)
  if(m.op==='out'){
   if(m.round===this.round?.id)this.drop(p)
   return
  }
  if(m.op==='catch')return this.hit(p,m)
  check(false,'没有这个礼堂操作')
 }
}

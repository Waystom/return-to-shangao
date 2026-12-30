import {enterSlot,playSlot} from './play-invite.mjs'
import {gathering} from './meet-places.mjs'
import {away} from './breaks.mjs'
import {randomUUID} from 'node:crypto'
import {requireThat} from './validate.mjs'
import {roomOf,pairOf} from '../shared/rooms.mjs'
import {byId} from '../shared/fixtures.mjs'
import {limiter} from './http.mjs'

// Direct, temporary invitations. Only the two endpoints receive any event.
// Never relay arbitrary text, poses, URLs, or the host's private court key.
const mutual=(p,q)=>p&&q&&p!==q&&!p.runner&&!p.cycle&&!q.runner&&!q.cycle&&!away(p)&&!away(q)&&!p.blocked.has(q.id)&&!q.blocked.has(p.id)
const available=entry=>mutual(entry.host,entry.peer)&&!entry.peer.quietCalls
const ttl=120000
export class Rendezvous{
 constructor(school,now=Date.now){
  this.school=school;this.now=now;this.live=new Map()
  this.pairs=limiter(1,20000);this.incoming=limiter(8,45000);this.outgoing=limiter(6,35000)
 }
 destination(p,kind){
  if(kind==='meet'||kind==='stroll'&&this.school.strolls.available(p))return {kind}
  if(kind==='court'){
   const g=this.school.hoops.active(p.id)
   if(!g||g.kind!=='open'||g.ids[0]!==p.id||g.until<=this.now())return
   return {kind,court:g.id,serial:g.serial}
  }
  const room=roomOf(p.pose)
  if(!room)return
  if(kind==='room'||kind==='board')return {kind,room}
  if(kind==='photo'&&p.photo?.id===room&&p.photo.line.has(p))return {kind,room}
  if(kind==='pair'){
   const seat=pairOf(byId.get(p.seat))
   if(seat&&seat.room===room&&!this.school.states.has(seat.id))return {kind,room,seat:seat.id}
  }
 }
 valid(e){
  if(e.until<=this.now())return false
  if(e.slot){
   const fresh=playSlot(e.host,e.peer,this.now())
   if(!fresh||fresh.code!==e.slot.code||fresh.game!==e.slot.game||fresh.round!==e.slot.round)return false
  }else if(!available(e))return false
  if(this.school.people.get(e.host.id)!==e.host||this.school.people.get(e.peer.id)!==e.peer)return false
  if(e.slot)return true
  if(e.dest.kind==='stroll'&&!this.school.strolls.valid(e.host,e.peer))return false
  if(e.dest.kind==='gather')return !!gathering(e.host,e.dest.game,e.dest.place)
  const next=this.destination(e.host,e.dest.kind)
  return next&&next.room===e.dest.room&&next.seat===e.dest.seat&&next.serial===e.dest.serial&&next.court===e.dest.court
 }
 clear(e){
  if(!this.live.delete(e.id))return
  for(const p of [e.host,e.peer])if(this.school.people.get(p.id)===p)p.channel.send({t:'call',op:'clear',id:e.id})
 }
 leave(p){
  for(const e of this.live.values())if(e.host===p||e.peer===p)this.clear(e)
 }
 tick(){
  for(const e of this.live.values())if(!this.valid(e))this.clear(e)
 }
 visit(p,m){
  const e=this.live.get(m.id)
  requireThat(e&&e.slot?.t===m.t&&e.peer===p,'这条活动邀请已失效')
  if(!this.valid(e)){
   this.clear(e)
   requireThat(false,'同学已离开或活动有变化')
  }
  // Joining goes through the normal game-specific checks, including seat,
  // photo, capacity and rate limits. It clears both ends of the invitation.
  enterSlot(this.school,e.slot,p)
  this.clear(e)
  this.tick()
 }
 handle(p,m){
  const school=this.school
  if(m.op==='mode'){
   requireThat(typeof m.quiet==='boolean')
   p.quietCalls=m.quiet
   if(p.quietCalls)for(const e of this.live.values())if(e.peer===p)this.clear(e)
   p.channel.send({t:'call',op:'mode',quiet:p.quietCalls})
   return
  }
  if(m.op==='offer'){
   const q=school.people.get(m.to)
   const play=m.kind==='play'
   const slot=play&&playSlot(p,q,this.now())
   requireThat(play?slot:mutual(p,q)&&!q.quietCalls,'这位同学暂时无法接收邀请')
   const dest=play?{kind:'play',game:slot.game}:m.kind==='gather'?gathering(p,m.game,m.place):this.destination(p,m.kind)
   requireThat(dest,'位置或活动有变化，请重新邀请')
   if(m.kind==='stroll')requireThat(school.strolls.valid(p,q),'同学暂时无法结伴')
   if(m.kind==='photo'){
    for(const other of p.photo.line.keys())requireThat(mutual(other,q),'这位同学暂时无法接收邀请')
   }
   this.tick()
   let length=0,out=0
   for(const e of this.live.values()){
    if(e.peer===q)length++
    if(e.host===p)out++
    requireThat(e.host!==p||e.peer!==q,'已向这位同学发出邀请')
   }
   requireThat(length<5&&out<6,'待处理的邀请有点多，请等一下')
   requireThat(this.pairs(p.id+'/'+q.id)&&this.outgoing(p.id)&&this.incoming(q.id),'稍等片刻再邀请吧')
   const id=randomUUID(),until=this.now()+ttl
   const e={id,host:p,peer:q,dest,until,slot}
   this.live.set(id,e)
   const message={t:'call',op:'offer',id,...dest,ttl}
   p.channel.send({...message,to:q.id})
   q.channel.send({...message,from:p.id})
   return
  }
  const e=this.live.get(m.id)
  requireThat(e&&(e.host===p||e.peer===p),'这条邀请已结束')
  if(m.op==='clear')return this.clear(e)
  requireThat(!e.slot&&p===e.peer&&m.op==='accept','只能回应发给自己的邀请')
  if(!this.valid(e)){this.clear(e);return}
  const {host,dest}=e
  if(dest.kind==='stroll')school.strolls.pair(host,p)
  if(dest.kind==='court'){
   requireThat(!school.hoops.active(p.id),'请先结束现在这局球')
   school.hoops.admit(host,p,dest.serial)
  }
  p.channel.send({t:'call',op:'accepted',id:e.id,from:host.id,...dest})
  host.channel.send({t:'call',op:'accepted',id:e.id,to:p.id,...dest})
  this.clear(e)
  if(dest.kind==='stroll')this.tick()
 }
}

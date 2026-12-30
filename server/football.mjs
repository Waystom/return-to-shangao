import {readyForBreak,away} from './breaks.mjs'
import {requireThat as check} from './validate.mjs'
import {activeBall,closeEnough,aim,shortPass,intercept,ground,playersMax,playingArea,powerAt,
 watching,cx,cy,goalY,halfWidth,penalty,target,travel,range,speed,radius,sideOf} from '../shared/football.mjs'

const clamp=(v,c,r)=>Math.min(c+r,Math.max(c-r,v))
// One real ball on the east field. No lobby, scores, charges or spectators
// survive the last person walking off. Watching never implies participation.
export class Football {
 constructor(school){
  this.school=school
  this.players=new Set()
  this.seen=new Set()
  this.teams=new WeakMap()
  this.reset()
 }
 reset(){
  this.ball=ground()
  this.last=Date.now();this.next=this.last
  this.net=this.lock=this.round=0
  this.score=[0,0];this.streak=0;this.aims=0
  this.change()
 }
 change(who=null){
  for(const p of this.players)p.charge=null
  this.touch=who&&{id:who.id,x:this.ball.x,y:this.ball.y}
 }
 leave(p,silent=false){
  p.charge=null
  this.teams.delete(p)
  if(silent)this.seen.delete(p)
  if(!this.players.delete(p))return
  if(!silent)p.channel.send({t:'pitch',op:'left'})
  if(!this.players.size)this.reset()
  this.emit()
 }
 eligible(p){
  return !away(p)&&!p.runner&&!p.cycle&&!p.seat&&!p.snapshot&&!p.photo?.line.has(p)&&playingArea(p.pose)
 }
 emit(hit=null){
  if(!this.players.size){
   for(const p of this.seen)if(this.school.people.get(p.id)===p)p.channel.send({t:'pitch',op:'empty'})
   this.seen.clear();return
  }
  const b=this.ball
  const info={t:'pitch',op:'state',b,score:this.score,round:this.round,net:this.net,
   lock:Math.max(0,this.lock-Date.now()),n:this.players.size,streak:this.streak,aims:this.aims}
  for(const p of this.school.people.values()){
   if(!watching(p.pose)||away(p)||p.runner||p.cycle){
    if(this.seen.delete(p))p.channel.send({t:'pitch',op:'empty'})
    continue
   }
   this.seen.add(p)
   const who=hit?.who&&this.school.people.get(hit.who)
   const mute=hit?.who&&(!who||who.blocked.has(p.id)||p.blocked.has(who.id))
   const active=this.players.has(p)
   // The position stream already reaches this area. Send only membership
   // changes, never a spectator's name or an additional coordinate stream.
   let change
   if(active){
    const roster=[]
    for(const other of this.players)if(other!==p&&!other.blocked.has(p.id)&&!p.blocked.has(other.id))roster.push(other.id)
    const key=roster.join(',')
    if(this.teams.get(p)!==key){change=roster;this.teams.set(p,key)}
   }
   p.channel.send({...info,active,...(change?{roster:change}:{}),...(hit?{hit:mute?{...hit,who:''}:hit}:{})})
  }
 }
 step(now){
  let dt=Math.min(.25,Math.max(0,now-this.last)/1000)
  this.last=now
  if(this.lock&&now>=this.lock){
   const b=this.ball
   this.ball=this.players.size===1?ground(cx,cy+sideOf(b)*penalty):this.net?ground(cx,cy):
    ground(clamp(b.x,cx,halfWidth-1.6),clamp(b.y,cy,goalY-3))
   this.lock=this.net=0;this.change();this.emit({kind:'restart'});return true
  }
  if(dt===0||!activeBall(this.ball)||this.lock&&!this.net)return false
  const kicker=this.school.people.get(this.touch?.id)
  const defenders=this.players.size>1&&this.touch?[...this.players].filter(q=>
   q.id!==this.touch.id&&(!kicker||!kicker.blocked.has(q.id)&&!q.blocked.has(kicker.id))&&
   this.eligible(q)&&range(this.ball,q.pose)<speed(this.ball)*dt+1):[]
  let catchBy=null
  const guard=ball=>{
   for(const q of defenders){
    const kind=intercept(ball,q.pose)
    if(kind){
     catchBy={kind,who:q.id}
     return true
    }
   }
   return false
  }
  const {event,post}=travel(this.ball,dt,this.net,defenders.length?guard:null)
  if(catchBy){
   this.change();this.emit(catchBy);return true
  }
  if(event){
   const {kind,dir,x,y,h}=event
   this.lock=now+(kind==='goal'?2450:1680)
   const mark=target(dir,this.round)
   const bull=this.players.size===1&&kind==='goal'&&Math.hypot(x-mark.x,h-mark.h)<mark.r
   const d=this.touch?range(this.touch,kind==='goal'?{x,y:cy+dir*goalY}:event):0
   const who=this.touch?.id
   if(kind==='goal'){
    this.net=dir;this.score[dir===1?1:0]++
    this.streak++
    if(bull)this.aims++
   }else this.streak=0
   this.round++
   this.change()
   this.emit({kind,dir,bull,d,who,h});return true
  }
  if(post){this.emit({kind:'post'});return true}
  return false
 }
 tick(){
  if(!this.players.size)return
  for(const p of this.players)if(!this.eligible(p))this.leave(p)
  if(!this.players.size)return
  const now=Date.now(),moving=activeBall(this.ball)
  if(this.step(now))return
  if(moving||now>=this.next){
   this.next=now+1100
   this.emit()
  }
 }
 handle(p,{op}){
  if(op==='leave')return this.leave(p)
  if(op==='join'){
   readyForBreak(this.school,p)
   check(this.eligible(p),'走到田径场草坪上再踢球')
   check(this.players.has(p)||this.players.size<playersMax,'草坪上已经有 16 个人啦，可以在边上看球')
   if(!this.players.size)this.reset()
   if(!this.players.has(p))this.players.add(p)
   this.emit();return
  }
  check(this.players.has(p)&&this.eligible(p),'请先到草坪加入踢球')
  const now=Date.now()
  this.step(now)
  if(op==='serve'){
   check(this.players.size===1,'同学也在场上，一起追球吧')
   check(!this.lock,'等这球结束再摆球')
   const dir=sideOf(p.pose)
   this.ball=ground(cx,cy+dir*penalty)
   this.change();this.emit({kind:'restart'});return
  }
  check(!this.lock,'等球放好就能开球')
  const b=this.ball
  check(closeEnough(p.pose,b),'先跑到球边，等球落下来')
  check(now>=(p.cool||0),'稍等一下再踢')
  if(op==='prepare'){p.charge=now;return}
  check(op==='shoot'||op==='pass','没有这项踢球操作')
  const shot=op==='shoot'
  if(shot)check(p.charge&&now-p.charge<5500,'这脚没赶上，再试一次')
  const trap=!shot&&(speed(b)>3.1||b.h>radius+.1)
  const team=[...this.players].filter(r=>r!==p&&this.eligible(r)&&!r.blocked.has(p.id)&&!p.blocked.has(r.id))
  const impulse=shot?aim(p.pose.yaw,p.pose.pitch,powerAt(now-p.charge)):trap?ground(b.x,b.y):
   shortPass(p.pose,b,team.map(r=>r.pose))
  this.change(p)
  p.cool=now+180
  Object.assign(b,impulse)
  this.emit({kind:shot?'shoot':trap?'stop':'pass',who:p.id,speed:speed(b)})
 }
}

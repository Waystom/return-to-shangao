import {randomBytes} from 'node:crypto'
import {requireThat as check} from './validate.mjs'
import {away} from './breaks.mjs'
import {limiter} from './http.mjs'
import {asLens,validMoment} from '../shared/moment.mjs'
import {closeWalk,signals,walkKey,walkValidMs} from '../shared/stroll.mjs'
import {cameraHash} from '../shared/camera-place.mjs'

// Pair membership is separate from the existing public pose stream. Only
// a deliberate invitation discloses a code. Neither path history nor a
// friend's camera view is written to disk. A tab closing ends the pairing.
const tell=(p,op,data={})=>p.channel.send({t:'stroll',op,...data})
const muted=(p,q)=>p.blocked.has(q.id)||q.blocked.has(p.id)
export class Strolls{
 constructor(school){
  this.school=school
  this.pairs=new Set()
  this.offers=new Map()
  this.codes=limiter(6,60000)
  this.pings=limiter(5,9000)
 }
 ready(p){
  if(!p||this.school.people.get(p.id)!==p||away(p)||p.runner||p.cycle||this.school.pitch.players.has(p))return false
  const g=this.school.hoops.active(p.id)
  return !g||g.kind==='done'
 }
 available(p){return this.ready(p)&&!p.companion}
 valid(p,q){return p!==q&&this.available(p)&&this.available(q)&&!muted(p,q)}
 revoke(p,notify=true){
  const key=p.strollKey
  if(!key)return
  this.offers.delete(key)
  p.strollKey=null
  if(notify&&this.school.people.get(p.id)===p)tell(p,'cancel')
 }
 leave(p){
  this.revoke(p,false)
  const pair=p.companion
  if(!pair)return
  this.pairs.delete(pair)
  for(const user of pair.users){
   user.companion=null
   if(this.school.people.get(user.id)===user)tell(user,'end')
  }
 }
 pair(a,b){
  check(this.valid(a,b),'同学暂时不能结伴，试试重新邀请')
  const pair={users:[a,b],follower:null}
  this.pairs.add(pair)
  for(const p of pair.users){
   this.revoke(p,false)
   p.companion=pair
   tell(p,'paired',{who:p===a?b.id:a.id})
  }
 }
 setFollower(pair,p){
  pair.follower=p
  for(const q of pair.users)tell(q,'follow',{who:p?.id||''})
 }
 tick(){
  const now=Date.now()
  for(const {host,until} of this.offers.values())if(until<now||!this.available(host))this.revoke(host)
  for(const pair of this.pairs){
   const [p,q]=pair.users
   if(!this.ready(p)||!this.ready(q)||muted(p,q)){this.leave(p);continue}
   if(pair.follower&&(p.seat||q.seat||p.snapshot||q.snapshot||p.pose.zone!==q.pose.zone||
      Math.abs(p.pose.u-q.pose.u)>1.12||Math.hypot(p.pose.x-q.pose.x,p.pose.y-q.pose.y)>14))this.setFollower(pair,null)
  }
 }
 handle(p,m){
  if(m.op==='cancel')return this.revoke(p)
  if(m.op==='leave')return this.leave(p)
  this.tick()
  if(m.op==='invite'){
   check(this.available(p),'结束当前活动后就可以邀请同学')
   check(this.codes(p.id),'生成链接有点频繁，稍后再试')
   this.revoke(p,false)
   const code=randomBytes(10).toString('hex')
   this.offers.set(code,{host:p,until:Date.now()+walkValidMs})
   p.strollKey=code
   return tell(p,'key',{code,ttl:walkValidMs})
  }
  if(m.op==='join'){
   const host=walkKey(m.code)&&this.offers.get(m.code)?.host
   check(host&&this.valid(host,p),'这张邀请已用过或暂时无法加入')
   this.pair(host,p)
   this.school.calls.tick()
   return
  }
  const pair=p.companion
  check(pair,'你们还没有结伴，先发一张邀请吧')
  const q=pair.users.find(x=>x!==p)
  if(m.op==='stop'){if(pair.follower)this.setFollower(pair,null);return}
  if(m.op==='follow'){
   check(!pair.follower,'已经有一人在跟走，先停下再换人')
   check(!p.seat&&!q.seat&&!p.snapshot&&!q.snapshot&&closeWalk(p.pose,q.pose),
    '先走到同伴身边，在同一层再跟走')
   return this.setFollower(pair,p)
  }
  if(m.op==='signal'){
   check(Number.isInteger(m.index)&&signals[m.index],'请选择一句招呼')
   check(this.pings(p.id),'等同学回应再打招呼吧')
   return tell(q,'signal',{index:m.index})
  }
  check(m.op==='look','不支持的散步操作')
  check(validMoment(m)&&m.time>=0&&m.sky!=='live'&&p.pose.action!=='jump','站稳再指给同学看')
  const {time,sky}=m
  const {yaw,pitch}=p.pose
  const lens=asLens({yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch,frame:0,zoom:100})
  const hash=cameraHash({...p.pose,moment:{time,sky,lens,seated:p.pose.action==='sit'}})
  check(hash,'这里暂时不能取景')
  check(this.pings(p.id),'等同学回应再分享吧')
  tell(q,'look',{hash});tell(p,'sent')
 }
}

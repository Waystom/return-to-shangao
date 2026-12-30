import {isCard} from '../shared/placards.mjs'
import {away} from './breaks.mjs'
import {randomUUID} from 'node:crypto'
import {canStand,closeForFive,knownMotion,motions,still} from '../shared/gestures.mjs'
import {identifier,requireFlag,requireThat} from './validate.mjs'
const muted=(p,q)=>p!==q&&(p.blocked.has(q.id)||q.blocked.has(p.id))
const message=(p,op,m={})=>p.channel.send({t:'gesture',op,...m})
const point=({id,pose:{x,y,z,yaw,u}})=>({id,x,y,z,yaw,u})
const pairOf=(a,b)=>closeForFive(a.pose,b.pose)&&!muted(a,b)
// A person can have one outstanding offer. Only its recipient may accept;
// a decline, block, busy state, move, disconnect or expiry releases both.
export class Gestures{
 constructor(school,now=Date.now){
  this.school=school;this.now=now;this.playing=new Set()
 }
 free(p){
  const playing=p&&this.school.hoops.active(p.id)
  return p&&this.school.people.get(p.id)===p&&!away(p)&&!p.runner&&!p.cycle&&!p.seat&&!p.held&&canStand(p.pose)&&
   !p.snapshot&&!p.photo?.line.has(p)&&(!playing||playing.kind==='done')
 }
 clear(g,note=''){
  if(!g||!this.playing.delete(g))return
  for(const p of g.people)if(p.gesture===g)p.gesture=null
  if(!g.active||note)for(const p of g.watching||g.people){
   if(this.school.people.get(p.id)===p)message(p,'clear',{code:g.code,...(g.people.includes(p)?{note}:{})})
  }
 }
 play(g,kind,style){
  const now=this.now()
  g.active=true;g.kind=kind
  g.until=now+170+motions[kind].span*1000
  g.origins=g.people.map(point)
  g.watching=new Set()
  const signal={t:'gesture',op:'play',kind,code:g.code,actors:g.origins,wait:170}
  if(kind==='placard')signal.style=style
  const main=g.people[0].pose
  for(const p of this.school.people.values()){
   const q=p.pose
   if(away(p)||q.zone!==main.zone||Math.abs(q.z-main.z)>6.5||Math.hypot(q.x-main.x,q.y-main.y)>26||
     g.people.some(a=>muted(p,a)))continue
   g.watching.add(p)
   p.channel.send(signal)
  }
 }
 begin(people){
  const g={code:randomUUID(),people,until:this.now()+12000,origins:people.map(point)}
  for(const p of people)p.gesture=g
  this.playing.add(g)
  return g
 }
 event(p,m){
  const {op}=m
  if(op==='quiet'){
   p.noFive=requireFlag(m.on)
   if(p.noFive&&p.gesture&&!p.gesture.active)this.clear(p.gesture,'邀约已结束')
   return
  }
  const now=this.now()
  let g=p.gesture
  if(g&&now>=g.until){this.clear(g);g=null}
  if(op==='cancel'||op==='yes'){
   requireThat(g&&g.code===m.code,'这次邀约已结束')
   if(op==='cancel')return this.clear(g,g.active?'动作已结束':'邀约已结束')
   requireThat(!g.active&&g.people[1]===p,'请等同学回应')
   if(!g.people.every(q=>this.free(q))||!pairOf(...g.people)||p.noFive)return this.clear(g,'请站近一点再击掌')
   return this.play(g,'five')
  }
  requireThat(!g,'正在做动作，稍等一下')
  requireThat(this.free(p),'请在校内空手站好，结束其他活动后再试')
  if(op==='solo'){
   requireThat(knownMotion(m.kind)&&m.kind!=='five','请选择一个动作')
   if(m.kind==='placard')requireThat(isCard(m.style),'换一张手牌试试')
   return this.play(this.begin([p]),m.kind,m.style)
  }
  requireThat(op==='offer','无效的动作')
  const q=this.school.people.get(identifier(m.id))
  requireThat(p!==q&&this.free(q)&&!q.gesture&&!q.noFive&&pairOf(p,q),'请走到可以击掌的同学旁边')
  requireThat(!(p.offerAfter>now||q.receiveAfter>now),'请稍后再邀请')
  p.offerAfter=now+11000;q.receiveAfter=now+9500
  g=this.begin([p,q])
  message(p,'waiting',{id:q.id,code:g.code})
  message(q,'ask',{id:p.id,code:g.code})
 }
 tick(){
  const t=this.now()
  for(const g of this.playing){
   if(g.until<=t){this.clear(g,g.active?'':'邀请已过期');continue}
   if(!g.people.every((p,i)=>this.free(p)&&still(p.pose,g.origins[i]))||
     g.people.length===2&&!pairOf(...g.people))this.clear(g,'已离开原处')
  }
 }
 leave(p){
  if(p.gesture)this.clear(p.gesture,'动作已结束')
  for(const g of this.playing)g.watching?.delete(p)
 }
 privacy(p,id){
  if(p.gesture?.people.some(b=>b.id===id))this.clear(p.gesture,'动作已结束')
  for(const g of this.playing){
   if(!g.active)continue
   for(const viewer of [p,this.school.people.get(id)]){
    if(g.watching.has(viewer)&&g.people.some(a=>muted(viewer,a))){
     g.watching.delete(viewer);message(viewer,'clear',{code:g.code})
    }
   }
  }
 }
}

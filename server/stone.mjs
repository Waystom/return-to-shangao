import {chairs,stools,atTable,table,legal,outcome,turn,turnTime,undoCount,
 seatTime,rematchTime,askTime,graceTime} from '../shared/stone.mjs'
import {away,readyForBreak} from './breaks.mjs'
import {requireThat as check} from './validate.mjs'

const sees=(p,q)=>p&&q&&!p.blocked.has(q.id)&&!q.blocked.has(p.id)
const nearby=p=>p&&!away(p)&&p.pose.zone==='campus'&&
 Math.abs(p.pose.x-table.x)<26&&Math.abs(p.pose.y-table.y)<26
const remaining=(t,now)=>Math.max(0,t-now)
const player=i=>i===0||i===2
const result=(winner,reason)=>({winner,reason,line:[]})

// One physical game on the east bank. We broadcast *changes* in a small
// neighbourhood, not clocks or mouse positions. Anyone can watch here.
// A move is an intent for one specific revision of one specific round.
export class Stone{
 constructor(school,now=Date.now){
  this.school=school
  this.now=now
  this.listeners=new Set()
  this.slots=[null,null,null,null]
  this.round=null
  this.serial=0
  this.next=0
 }
 seat(p){return this.slots.findIndex(o=>o?.id===p.id)}
 send(p,m){
  if(this.school.people.get(p.id)===p)p.channel.send({t:'stone',...m})
 }
 view(p){
  const now=this.now(),r=this.round
  const spots=this.slots.map(o=>{
   if(!o)return null
   const own=p.id===o.id,hidden=!own&&(!sees(p,o.p)||o.away)
   return {id:hidden?'':o.id,away:o.away,left:remaining(o.until,now)}
  })
  const mine=this.seat(p)
  const round=r?{id:r.id,rev:r.rev,black:r.black,moves:r.moves.slice(),end:r.end,
   left:remaining(r.until,r.pause??now),paused:r.pause!=null,spent:r.spent,
   offer:r.offer?{by:r.offer.by,take:r.offer.take,left:remaining(r.offer.until,now)}:null,
   ready:r.ready}:null
  return {spots,mine,round}
 }
 update(p,op='state',why=''){
  this.send(p,{op,why,...this.view(p)})
 }
 publish(why,ack){
  for(const p of this.listeners)this.update(p,p===ack?'sat':'state',why)
 }
 watch(p,force=false){
  if(nearby(p)){
   if(!this.listeners.has(p)||force){
    this.listeners.add(p);this.update(p,'watch')
   }
  }else if(this.listeners.delete(p))this.send(p,{op:'out'})
 }
 privacy(a,b){
  if(player(this.seat(a))&&b&&player(this.seat(b))&&!sees(a,b)){
   if(a.seat&&stools.has(a.seat))this.school.release(a)
   else this.remove(this.seat(a),'rise')
  }
  for(const p of [a,b])if(p&&this.listeners.has(p))this.update(p)
 }
 start(black){
  this.round={id:++this.serial,rev:0,black,moves:[],end:null,until:this.now()+turnTime,
   pause:null,spent:0,offer:null,ready:0}
  this.next=2-black
 }
 finish(end){
  const r=this.round
  r.end=end;r.offer=null;r.pause=null;r.ready=0
  r.until=this.now()+rematchTime
  r.rev++
  for(const i of [0,2]){
   const o=this.slots[i]
   if(o?.away)this.slots[i]=null
   else if(o)o.until=r.until
  }
 }
 sit(p,id){
  const f=stools.get(id)
  check(f&&atTable(p.pose),'走到蒙子桥东边的石桌旁再坐下')
  check(!['sit','jump'].includes(p.pose.action),'先站稳再坐下')
  readyForBreak(this.school,p)
  const i=f.i,prior=this.seat(p),old=this.slots[i]
  check(prior===-1||prior===i&&old?.away,'请先回到保留的座位')
  check(!old||prior===i,'这张石凳有人了')
  if(player(i)&&this.slots[2-i])check(sees(p,this.slots[2-i].p),'这张桌子暂时无法加入')
  this.school.gestures.leave(p)
  this.watch(p)
  const now=this.now()
  this.slots[i]={id:p.id,p,until:now+seatTime,away:false}
  p.seat=id;p.sittingFrom=now
  p.pose={...p.pose,x:f.x,y:f.y,z:f.z,u:f.u,action:'sit',yaw:f.yaw,pitch:f.pitch}
  this.school.changed.add(p)
  if(player(i)&&this.slots[2-i]&&!this.slots[2-i].away){
   const r=this.round
   if(r&&r.pause!=null){
    r.until+=now-r.pause;r.pause=null
   }else if(!r||r.end)this.start(r?this.next:2-i)
  }
  this.publish(old?'back':'sit',p)
 }
 // Disconnects reserve a player stool only while a game is in progress.
 // No channels, inventory, profile or login tokens are retained here.
 forget(p,disconnect=false){
  this.listeners.delete(p)
  const f=stools.get(p.seat),r=this.round
  if(!disconnect||!f||!player(f.i)||!r||r.end)return
  const i=f.i,o=this.slots[i]
  if(!o||o.p!==p)return
  const now=this.now()
  this.slots[i]={id:p.id,away:true,until:now+graceTime,p:{id:p.id,blocked:new Set(p.blocked.keys())}}
  r.pause??=now
  r.offer=null
  this.publish('pause')
 }
 release(p,f){
  if(this.slots[f.i]?.p!==p)return
  this.remove(f.i,'rise')
 }
 remove(i,why){
  if(i<0||!this.slots[i])return
  this.slots[i]=null
  const r=this.round
  if(r&&player(i)){
   if(!r.end)this.finish(result(r.black===i?1:0,why))
   r.ready=0
   if(!this.slots[2-i])this.round=null
  }
  this.publish(why)
 }
 tick(){
  const now=this.now(),r=this.round
  if(r&&!r.end&&r.offer&&r.offer.until<=now){r.offer=null;this.publish('decline')}
  if(r&&!r.end&&r.pause==null&&r.until<=now){
   this.finish(result(1-turn(r.moves),'clock'))
   this.publish('clock')
  }
  for(let i=0;i<4;i++){
   const o=this.slots[i]
   if(!o)continue
   if(!player(i)&&this.round&&!this.round.end)o.until=now+seatTime
   if(!o.away&&player(i)&&this.round&&!this.round.end)continue
   if(o.until<=now){
    if(o.away)this.remove(i,'lost')
    else this.school.release(o.p)
   }
  }
 }
 handle(p,m){
  this.tick()
  check(nearby(p),'请先到蒙子桥东岸')
  if(m.op==='watch')return this.watch(p,true)
  if(m.op==='sit')return this.sit(p,m.id)
  const f=stools.get(p.seat)
  check(f&&this.slots[f.i]?.p===p&&atTable(p.pose),'请先在石桌边坐下')
  if(m.op==='rise'){
   check(f.id===m.id,'座位已经变了')
   return this.school.release(p)
  }
  check(player(f.i),'观棋时不能落子')
  const r=this.round
  check(r&&r.id===m.game&&m.rev===r.rev,'棋局已经有变化，请看最新的棋盘')
  check(r.pause==null,'对面正在重连，请稍候')
  const color=f.i===r.black?0:1,bit=1<<color
  if(m.op==='again'){
   check(r.end&&this.slots.every((o,i)=>!player(i)||o&&!o.away),'等另一位同学入座吧')
   if(r.ready&bit)return
   r.ready|=bit
   if(r.ready===3)this.start(this.next)
   this.publish('again')
   return
  }
  check(!r.end,'这局已经结束')
  const now=this.now()
  switch(m.op){
   case 'put':{
    check(turn(r.moves)===color,'等对方落子')
    check(legal(m.cell)&&!r.moves.includes(m.cell),'请选一处空的交叉点')
    r.moves.push(m.cell);r.offer=null;r.rev++;r.until=now+turnTime
    const end=outcome(r.moves)
    if(end)this.finish(end)
    this.publish('put')
    break
   }
   case 'undo':{
    const take=undoCount(r.moves,color)
    check(r.moves.length>=take&&!r.offer,'现在无法悔棋')
    check(!(r.spent&bit),'每人每局只能提出一次悔棋')
    r.spent|=bit
    r.offer={by:color,take,until:now+askTime}
    this.publish('undo')
    break
   }
   case 'accept':
   case 'decline':{
    check(r.offer&&r.offer.by!==color,'没有要答复的悔棋请求')
    if(m.op==='accept'){
     r.moves.splice(-r.offer.take);r.rev++;r.until=now+turnTime
    }
    r.offer=null
    this.publish(m.op)
    break
   }
   case 'resign':
    this.finish(result(1-color,'resign'))
    this.publish('resign')
    break
   default:check(false,'没有这个棋桌操作')
  }
 }
}

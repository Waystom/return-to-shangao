import {roomOf,rooms} from '../shared/rooms.mjs'
import {venues,gestures,photoMax,shutterDelay} from '../shared/graduation.mjs'
import {requireThat} from './validate.mjs'

const ok=(p,q)=>p===q||(!p.blocked.has(q.id)&&!q.blocked.has(p.id))
const valid=(x,options)=>Number.isInteger(x)&&x>=0&&x<options.length
const host=r=>r.line.keys().next().value
const permitted=(r,p)=>{
 for(const q of r.line.keys())if(!ok(p,q))return false
 return true
}
const wait=15*60000
// A waiting room is scoped to one classroom on one floor. Watch and join are
// different actions. Consent lasts for exactly one shutter release, including
// for the host. No snapshot is ever rebroadcast or retained.
export class Graduation{
 constructor(clock=Date.now){
  this.rooms=new Map()
  this.clock=clock
 }
 state(r,p){
  if(!permitted(r,p))return {t:'photo',op:'state',room:r.id,unavailable:true}
  const members=Array.from(r.line,([q,pose])=>[q.id,pose])
  return {t:'photo',op:'state',room:r.id,members,where:r.where,until:r.until,now:this.clock()}
 }
 sync(r){
  for(const p of r.watching)p.channel.send(this.state(r,p))
 }
 move(p){
  if(p.photo&&roomOf(p.pose)!==p.photo.id)this.leave(p)
 }
 leave(p){
  const r=p.photo
  if(!r)return
  p.photo=null;r.watching.delete(p)
  if(!r.watching.size){this.rooms.delete(r.id);return}
  this.withdraw(r,p)
 }
 withdraw(r,p){
  if(!r.line.delete(p))return
  // The roster changed. Stop the countdown so nobody takes an accidental solo shot.
  r.until=0
  if(!r.line.size)r.where=0
  this.sync(r)
 }
 privacy(p,q){
  const r=p.photo
  if(!r||q?.photo!==r)return
  if(r.line.has(p)&&r.line.has(q)&&!ok(p,q))this.withdraw(r,p)
  else this.sync(r)
 }
 handle(p,m){
  if(m.op==='close'){this.leave(p);return}
  const {room,op}=m
  requireThat(rooms.has(room)&&roomOf(p.pose)===room,'请先进入同一间教室')
  if(op==='watch'){
   if(p.photo&&p.photo.id!==room)this.leave(p)
   let r=this.rooms.get(room)
   if(!r){
    r={id:room,watching:new Set(),line:new Map(),where:0,until:0,last:this.clock()}
    this.rooms.set(room,r)
   }
   p.photo=r;r.watching.add(p)
   p.channel.send(this.state(r,p))
   return
  }
  const r=p.photo
  requireThat(r&&r.id===room,'请重新打开毕业合影')
  if(op==='out'){
   this.withdraw(r,p)
   // A stale "out" also returns a state so the client can recover.
   p.channel.send(this.state(r,p))
   return
  }
  requireThat(permitted(r,p),'这组合影暂时不能加入')
  if(op==='cancel'){
   requireThat(r.until&&host(r)===p,'只有发起人可以暂停倒数')
   r.until=0
  }else{
   requireThat(!r.until,'正在倒数，稍等下一张')
   if(op==='join'){
    requireThat(r.line.size<photoMax&&!r.line.has(p),'这一组已经站好')
    requireThat(valid(m.pose,gestures),'请选择动作')
    r.line.set(p,m.pose)
   }else if(op==='pose'){
    requireThat(r.line.has(p)&&valid(m.pose,gestures),'请选择动作')
    r.line.set(p,m.pose)
   }else if(op==='scene'){
    requireThat(host(r)===p&&valid(m.where,venues),'请发起人选择场景')
    r.where=m.where
   }else{
    requireThat(op==='snap'&&host(r)===p,'请发起人按快门')
    r.until=this.clock()+shutterDelay
   }
  }
  r.last=this.clock()
  this.sync(r)
 }
 tick(){
  const now=this.clock()
  for(const r of this.rooms.values()){
   if(!r.line.size)continue
   if(now-r.last>wait){r.until=0;r.line.clear();r.where=0;this.sync(r);continue}
   if(!r.until||now<r.until)continue
   for(const p of r.line.keys())this.move(p)
   if(!r.until||!r.line.size)continue
   const students=Array.from(r.line,([p,pose])=>({look:p.look,pose}))
   const shot={t:'photo',op:'shot',room:r.id,at:now,where:r.where,students}
   for(const p of r.line.keys())if(permitted(r,p))p.channel.send(shot)
   r.line.clear();r.until=0;r.where=0
   this.sync(r)
  }
 }
}

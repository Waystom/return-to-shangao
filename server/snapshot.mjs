import {gestures} from '../shared/graduation.mjs'
import {atStation} from '../shared/snapshot.mjs'
import {requireThat} from './validate.mjs'

// Deliberate one-shot participation, independent of quiz and route codes.
// A shot uses only existing 3D avatars. No file, caption or draft is sent.
const consent=90000
const standing=p=>!p.seat&&!['sit','jump','crouch'].includes(p.pose.action)
const together=(p,q)=>p===q||(
 !p.blocked.has(q.id)&&!q.blocked.has(p.id)&&Math.abs(p.pose.z-q.pose.z)<.79&&
 Math.hypot(p.pose.x-q.pose.x,p.pose.y-q.pose.y)>.57)
const pose=({id,pose:{x,y,z,yaw}},gesture)=>({id,x,y,z,yaw,gesture})
export class Snapshots{
 constructor(now=Date.now){
  this.now=now;this.groups=new Map();this.rev=0
 }
 notify(g){
  if(!g.members.size){this.groups.delete(g.n);return}
  g.rev=++this.rev
  const ids=Array.from(g.members.keys(),p=>p.id)
  for(const [p,{until}] of g.members)
   p.channel.send({t:'snap',op:'line',n:g.n,ids,rev:g.rev,ms:Math.max(0,until-this.now())})
 }
 leave(p,msg){
  const g=p.snapshot
  if(!g)return
  p.snapshot=null
  g.members.delete(p)
  if(msg)p.channel.send({t:'snap',op:'left',n:g.n,message:msg})
  this.notify(g)
 }
 privacy(p,q){
  if(p.snapshot&&p.snapshot===q?.snapshot&&!together(p,q))this.leave(p,'入镜名单已变更，请重新加入。')
 }
 move(p){
  const g=p.snapshot
  if(!g)return
  if(!atStation(g.n,p.pose)||!standing(p)||[...g.members.keys()].some(q=>!together(p,q))){
   this.leave(p,'站位有变化，请在附近空处重新入镜。')
  }
 }
 tick(){
  const now=this.now()
  for(const g of this.groups.values())for(const [p,{until}]of g.members)
   if(now>=until)this.leave(p,'这次等待已结束，可以重新入镜。')
 }
 handle(p,m){
  if(m.op==='out'){this.leave(p);return}
  this.tick()
  const n=m.n
  requireThat(atStation(n,p.pose)&&standing(p),'请先回到这一站附近，站稳后再加入。')
  if(m.op==='join'){
   const gesture=m.gesture===undefined?0:m.gesture
   requireThat(Number.isInteger(gesture)&&gesture>=0&&gesture<gestures.length,'请选择已有的拍照动作。')
   if(p.snapshot?.n===n)return
   requireThat(!p.snapshot,'请先离开上一张合影。')
   const group=this.groups.get(n)||{n,members:new Map()}
   requireThat(group.members.size<8,'此处已有 8 位同学，稍等下一张。')
   for(const q of group.members.keys())requireThat(together(p,q),'请换个空位，或稍后再试。')
   p.snapshot=group
   group.members.set(p,{until:this.now()+consent,gesture})
   this.groups.set(n,group)
   this.notify(group);return
  }
  const g=p.snapshot
  requireThat(m.op==='shoot'&&g&&n===g.n,'请先点「我也入镜」。')
  requireThat(m.rev===g.rev,'入镜名单有变化，请重新确认。')
  const members=[...g.members.keys()]
  requireThat(members.length>1,'再等一位同学，或改用自拍。')
  requireThat(members.every(q=>atStation(n,q.pose)&&standing(q)&&members.every(r=>together(q,r))),'站位已发生变化，请稍后再拍。')
  const shot={t:'snap',op:'take',n,party:members.map(q=>pose(q,g.members.get(q).gesture))}
  this.groups.delete(n)
  for(const q of members){q.snapshot=null;q.channel.send(shot)}
  g.members.clear()
 }
}

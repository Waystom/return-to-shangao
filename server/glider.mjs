import {randomBytes} from 'node:crypto'
import {limiter} from './http.mjs'
import {requireThat as check} from './validate.mjs'
import {readyForBreak} from './breaks.mjs'
import {circuits,launch,parseAim,task,windup,safePoint,launchSite,limit,late,summarize,
 validTicket,seatLimit,catchPoint} from '../shared/glider.mjs'

const token=()=>randomBytes(8).toString('hex')
const post=(p,op,data)=>p?.channel.send({t:'fly',op,...data})
const idle=6*60*1000,grace=27000
const pairable=(g,p)=>g&&g.members.length===1&&g.members[0].p&&!g.members[0].p.blocked.has(p.id)&&!p.blocked.has(g.members[0].id)
// The server simulates every throw once. Neither landing coordinates nor
// scores are accepted from a client. The only continuous player input on
// the wire is a time-ordered list of reception targets in centimetres.
export class PaperField{
 constructor(school,now=()=>performance.now()){
  this.school=school;this.now=now
  this.rooms=new Set();this.byCode=new Map();this.reserve=new Map()
  this.serial=0
  this.enter=limiter(12,30*1000);this.motion=limiter(70,5000)
 }
 directory(p){
  const now=this.now()
  return [...this.rooms].filter(g=>g.open&&g.phase==='aim'&&g.until>now&&pairable(g,p))
   .map(g=>({g,size:1,style:'fly'}))
 }
 code(g,on){
  if(g.code)this.byCode.delete(g.code)
  g.code=on?token():''
  if(on)this.byCode.set(g.code,g)
 }
 reset(g,course){
  g.turn++;g.course=course;g.phase='aim';g.controls=[];g.press=null;g.caught=null
  g.until=this.now()+idle;g.zero=0;g.f=null;g.pair=false;g.paused=null;g.last=-1
 }
 create(open=false){
  const g={id:++this.serial,members:[],turn:0,open,code:'',streak:0,total:0}
  this.reset(g,0);this.code(g,true);this.rooms.add(g)
  return g
 }
 attach(p,g,a=null){
  if(!a){a={id:p.id,lag:0,g};g.members.push(a)}
  a.p=p;a.away=false;a.blocks=p.blocked;p.gliding=a
  this.reserve.delete(p.id)
  const s=this.school
  s.pitch.leave(p,true);s.strolls.leave(p)
  p.pose=launchSite();p.safe=p.pose;p.unsaved=true
  s.changed.add(p);s.rest(p,true)
  a.probe=token();a.ping=this.now()
  post(p,'probe',{n:a.probe})
 }
 onEnter(p){
  const a=this.reserve.get(p.id)
  if(a?.until>this.now())post(p,'resume',{game:a.g.id})
 }
 elapsed(g,now=this.now()){return g.f?((g.paused??now)-g.zero)/1000:0}
 cast(g,op,data){
  for(const a of g.members)post(a.p,op,{game:g.id,turn:g.turn,...data})
 }
 publish(g){
  const now=this.now(),group=g.members.map(a=>({id:a.id,name:a.p?.name||'',away:!a.p}))
  const elapsed=this.elapsed(g,now)
  const left=Math.max(0,(g.paused!=null?Math.min(...g.members.filter(a=>!a.p).map(a=>a.until)):g.until)-now)
  const msg={game:g.id,turn:g.turn,course:g.course,phase:g.phase,elapsed,group,open:g.open,code:g.code,
   pair:g.pair,left,paused:g.paused!=null,streak:g.streak,total:g.total,
   ...(g.f?{p:g.f.p,controls:g.controls,press:g.press,caught:g.caught}:{}),
   ...(g.phase==='end'?{result:summarize(g.f,g.caught)}:{})}
  for(const [me,a] of g.members.entries())post(a.p,'state',{...msg,me,lag:a.lag})
 }
 begin(p,m){
  check(this.enter(p.id),'请稍后再回到看台')
  readyForBreak(this.school,p)
  const old=this.reserve.get(p.id),now=this.now()
  if(m.op==='resume'){
   check(old&&old.g.id===m.game&&old.until>now,'这架纸飞机已经收好了')
   const g=old.g
   check(g.members.every(a=>a===old||!a.blocks.has(p.id)&&!p.blocked.has(a.id)),'本次接力已结束')
   this.attach(p,g,old)
   if(g.members.every(a=>a.p)){
    const dt=now-g.paused
    g.until+=dt;g.zero+=dt;g.paused=null
   }
   return this.publish(g)
  }
  if(old)this.remove(old)
  let g
  if(m.op==='join')g=validTicket(m.code)&&this.byCode.get(m.code)
  else if(m.op==='match'){
   check(typeof m.host==='boolean')
   g=this.directory(p)[0]?.g
   if(!g&&m.host)g=this.create(true)
  }else{
   check(m.op==='practice')
   g=this.create()
  }
  check(g&&g.until>now&&(!g.members.length||pairable(g,p)),'同学已经离开或有人接了。你可以先自己试飞。')
  // A throw already in the air stays single-player until the next turn.
  if(g.members.length){
   g.open=false;this.code(g,false)
   if(g.phase==='aim')g.until=now+idle
  }
  this.attach(p,g)
  this.publish(g)
 }
 step(g,now){
  if(!this.rooms.has(g))return
  if(g.paused!=null){
   for(const a of [...g.members])if(!a.p&&a.until<=now)this.remove(a)
   return
  }
  if(g.until<=now)return this.destroy(g,'这次试飞已收好')
  if(g.phase!=='flight')return
  const t=this.elapsed(g,now),f=g.f
  if(g.pair&&g.caught==null&&t>=f.grabAt+late+.236){
   g.caught=catchPoint(f,g.controls,g.press)
   this.cast(g,'catch',{outcome:g.caught})
  }
  const caught=g.caught==='caught'
  if(t>=(caught?f.grabAt+.887:f.t+.477)){
   if(g.pair){
    g.streak=caught?g.streak+1:0
    if(caught)g.total++
   }
   g.phase='end';g.until=now+idle;this.publish(g)
  }
 }
 tick(){const t=this.now();for(const g of this.rooms)this.step(g,t)}
 detach(a,message='',land=false){
  if(this.reserve.get(a.id)===a)this.reserve.delete(a.id)
  const {g,p}=a
  if(!p)return
  p.gliding=null;a.p=null
  if(this.school.people.get(p.id)!==p)return
  const pose=land&&g.f?safePoint(g.f.stop):launchSite()
  p.pose=p.safe=pose;p.unsaved=true
  this.school.changed.add(p)
  post(p,'out',{game:g.id,pose,message,land})
  this.school.rest(p,false)
 }
 destroy(g,message){
  this.code(g,false);this.rooms.delete(g)
  for(const a of g.members)this.detach(a,message)
  g.members=[]
 }
 remove(a,land=false){
  const {g}=a
  this.detach(a,'',land)
  g.members=g.members.filter(v=>v!==a)
  if(!g.members.length||!g.members[0].p)return this.destroy(g,'同学已离开')
  // End the pair, retire the invitation and give the remaining visitor
  // their own practice throw. Never leave them controlling an absent peer.
  g.open=false;this.code(g,true)
  g.streak=g.total=0
  this.reset(g,g.course)
  this.publish(g);this.cast(g,'note',{message:'同学已离开，换你来试飞。'})
 }
 disconnect(p,hold=true){
  const a=p.gliding
  if(!a)return
  const {g}=a
  if(!hold||a.disconnected)return this.remove(a)
  const now=this.now()
  g.paused??=now
  a.blocks=new Map(p.blocked);a.disconnected=true;a.until=now+grace
  p.gliding=null;a.p=null;this.reserve.set(p.id,a)
  this.publish(g)
 }
 privacy(p,id){
  const a=p.gliding||this.reserve.get(p.id)
  if(a?.g.members.some(v=>v.id===id))this.destroy(a.g,'本次接力已结束')
 }
 handle(p,m){
  if(m.op==='echo'){
   const a=p.gliding
   if(a&&a.probe&&a.probe===m.n){
    a.lag=limit((this.now()-a.ping)/2,0,209);a.probe=''
   }
   return
  }
  if(!p.gliding)return this.begin(p,m)
  const a=p.gliding,g=a.g,now=this.now()
  this.step(g,now)
  if(!p.gliding)return
  check(g.id===m.game,'这架纸飞机已经收好了')
  if(m.op==='leave')return this.remove(a,!!m.land&&m.turn===g.turn&&g.phase==='end')
  check(g.paused==null,'请等同学重新连接')
  if(m.turn!==g.turn)return
  if(m.op==='list'){
   check(g.phase==='aim'&&g.members.length===1&&typeof m.open==='boolean')
   g.open=m.open;g.until=now+idle
   return this.publish(g)
  }
  if(m.op==='swap'){
   check(g.phase==='aim'&&g.members.length===2&&a===g.members[0])
   g.members.reverse()
   this.reset(g,g.course)
   return this.publish(g)
  }
  if(m.op==='next'){
   check(g.phase==='end'&&typeof m.retry==='boolean')
   if(g.members.length===2)g.members.reverse()
   this.reset(g,(g.course+(m.retry?0:1))%circuits.length)
   return this.publish(g)
  }
  if(m.op==='throw'){
   const data=parseAim(m.p)
   check(data&&g.phase==='aim'&&g.members[0]===a&&!g.open,'还没轮到你出手')
   g.f=launch(data,task(g.course))
   g.pair=g.members.length===2
   g.zero=now+windup*1000;g.phase='flight';g.until=now+idle
   return this.publish(g)
  }
  check(g.members[1]===a&&g.pair&&this.motion(p.id),'请等纸飞机飞过来')
  if(g.phase!=='flight'||g.caught!=null)return
  const receive=this.elapsed(g,now),f=g.f
  const stamp=limit(Number.isFinite(m.time)?m.time:receive,receive-limit(.064+a.lag*.002,.12,.43),receive+.045)
  if(m.op==='move'){
   check(Number.isInteger(m.to)&&Math.abs(m.to)<=seatLimit*100&&Number.isInteger(m.seq)&&m.seq>=1)
   if(m.seq<=g.last||g.controls.length>=82||stamp>f.grabAt)return
   const t=limit(stamp,g.controls.at(-1)?.t||0,f.grabAt)
   const v={t,to:m.to/100,seq:m.seq}
   g.last=m.seq;g.controls.push(v)
   return this.cast(g,'edge',{edge:v})
  }
  check(m.op==='reach')
  if(g.press!=null||stamp<f.grabAt-1.88)return
  g.press=stamp
  this.cast(g,'reach',{press:g.press})
 }
}

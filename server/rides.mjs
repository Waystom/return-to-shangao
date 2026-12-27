import {randomBytes} from 'node:crypto'
import {limiter} from './http.mjs'
import {requireThat,safePose,near} from './validate.mjs'
import {readyForBreak,inheritBlocks,away} from './breaks.mjs'
import {codeOK,advance,bellGap,length,stops,reserve,gears,roadPose} from '../shared/bike.mjs'

const token=()=>randomBytes(8).toString('hex')
const send=(p,op,data={})=>p?.channel.send({t:'ride',op,...data})
const muted=(p,q)=>p.blocked.has(q.id)||q.blocked.has(p.id)
const rounded=n=>Math.round(n*1000)/1000

// A pair shares one server odometer. No client can put another student on
// a bike or pick their coordinates. The ordinary movement stream still
// shows passing cyclists, never invitation links or reconnect credentials.
export class Rides {
 constructor(school,now=Date.now){
  this.school=school;this.now=now
  this.trips=new Set();this.invitations=new Map();this.tickets=new Map()
  this.starts=limiter(8,30000);this.calls=limiter(29,5000)
 }
 update(g){
  for(const m of g.people){
   if(!m.p)continue
   const p=m.p
   p.pose=roadPose(g.s,m.lane,g.d,g.v)
   p.safe=safePose(p.pose);p.unsaved=true
   this.school.changed.add(p)
  }
 }
 announce(g){
  const {s,d,v,gear,lead,code,meters}=g
  const info={code,s:rounded(s),d,v:rounded(v),gear,lead,meters:rounded(meters),
   people:g.people.map(m=>({lane:m.lane,id:m.profile.id,name:m.profile.name,away:!m.p}))}
  for(const m of g.people)send(m.p,'state',{...info,me:m.lane,start:rounded(m.start)})
  g.next=g.time+(g.v||g.gear!=='stop'?550:8000)
 }
 advance(g,now){
  if(g.time>=now)return
  const moving=g.v||g.gear!=='stop'
  if(moving){
   advance(g,Math.min(1,(now-g.time)*.001))
   this.update(g)
  }
  g.time=now
  if(now>=g.next||moving&&!g.v)this.announce(g)
 }
 attach(g,p,seat){
  const m=seat||{g,start:g.meters,lane:g.people.length?1-g.people[0].lane:0}
  this.invitations.delete(g.code)
  if(!seat)g.people.push(m)
  else this.tickets.delete(m.key)
  m.key=randomBytes(18).toString('hex')
  m.until=0;m.p=m.profile=p;p.cycle=m
  this.tickets.set(m.key,m)
  if(g.people.length===1)this.invitations.set(g.code,g)
  this.school.gestures.leave(p);this.school.calls.leave(p)
  this.school.snap.leave(p);this.school.board.leave(p);this.school.photo.leave(p)
  this.update(g)
  this.school.rest(p,false)
  send(p,'joined',{key:m.key})
  this.announce(g)
 }
 begin(p,a){
  readyForBreak(this.school,p)
  requireThat(this.starts(p.id),'骑行请求较多，请稍候')
  const now=this.now()
  if(a.op==='resume'){
   const m=this.tickets.get(a.key)
   requireThat(m&&!m.p&&m.until>now&&(p.guest?m.profile.guest:m.profile.id===p.id),'骑行重连时间已过，已就近停车')
   inheritBlocks(this.school,p,m)
   requireThat(!m.g.people.some(q=>q!==m&&(q.profile.id===p.id||muted(p,q.profile))),'这次同行已结束')
   this.advance(m.g,now)
   return this.attach(m.g,p,m)
  }
  if(a.op==='join'){
   const g=codeOK(a.code)&&this.invitations.get(a.code)
   const lead=g&&g.people.length===1&&g.people[0].p
   requireThat(lead&&lead!==p&&!muted(p,lead),'同学已离开，或车队已有两个人了')
   this.advance(g,now)
   // A shared link is good for this pairing only.
   this.invitations.delete(g.code);g.code=''
   return this.attach(g,p)
  }
  const stop=stops.find(v=>v[0]===a.from)
  const s=stop?stop[2]:a.from==='along'&&Number.isFinite(a.s)?a.s:NaN
  requireThat(s>=0&&s<=length&&(a.d===1||a.d===-1),'请先选好出发点')
  requireThat(this.trips.size<128,'稍等一下再出发')
  const d=s===0?1:s===length?-1:a.d
  const g={code:token(),s,d,v:0,gear:'stop',meters:0,people:[],lead:0,time:now,next:now}
  this.trips.add(g)
  this.attach(g,p)
 }
 remove(m,reason=''){
  const {g,p}=m
  this.tickets.delete(m.key);this.invitations.delete(g.code)
  if(p){
   p.cycle=null;p.pose=p.safe
   this.school.changed.add(p)
   this.school.rest(p,false)
   send(p,'left',{pose:p.pose,reason,meters:rounded(g.meters-m.start)})
  }
  g.people=g.people.filter(q=>q!==m)
  if(!g.people.length){this.trips.delete(g);return}
  g.lead=g.people[0].lane;g.code=token()
  g.gear='stop';g.v=0
  if(g.people[0].p)this.invitations.set(g.code,g)
  this.update(g);this.announce(g)
 }
 disconnect(p){
  const m=p.cycle
  if(!m)return
  const now=this.now(),{g}=m
  this.invitations.delete(g.code)
  m.p=null;p.cycle=null;m.until=now+reserve
  g.gear='stop';g.v=0;g.time=now
  this.update(g);this.announce(g)
 }
 privacy(p,id){
  const m=p.cycle
  if(m?.g.people.some(q=>q.profile.id===id))this.remove(m,'已结束这次同行')
 }
 tick(){
  const now=this.now()
  for(const g of this.trips){
   for(const m of g.people)if(!m.p&&m.until<=now)this.remove(m)
   if(g.people.length)this.advance(g,now)
  }
 }
 handle(p,a){
  const op=a.op
  if(op==='leave'){
   if(p.cycle)this.remove(p.cycle)
   else if(this.calls(p.id))send(p,'left',{pose:p.pose,meters:0})
   return
  }
  requireThat(this.calls(p.id),'操作太快，请等一下')
  if(['start','join','resume'].includes(op))return this.begin(p,a)
  const m=p.cycle
  requireThat(m,'请先上车')
  const {g}=m,now=this.now()
  this.advance(g,now)
  if(op==='ring'){
   if((p.bellAt||0)>now)return
   p.bellAt=now+bellGap
   this.school.broadcast({t:'ride',op:'bell',id:p.id},q=>!away(q)&&q.pose.zone==='street'&&near(q.pose,p.pose,31)&&!muted(p,q))
   return
  }
  if(op==='reset'){
   requireThat(g.people.length===1,'同学已经来了')
   this.invitations.delete(g.code);g.code=token()
   this.invitations.set(g.code,g);return this.announce(g)
  }
  requireThat(!g.people.some(q=>!q.p),'等同学重连，或先下车')
  requireThat(m.lane===g.lead||op==='pace'&&a.gear==='stop','请领骑的同学操作')
  if(op==='pace'){
   requireThat(typeof a.gear==='string'&&Object.hasOwn(gears,a.gear),'请选择骑行速度')
   if(a.gear!=='stop')requireThat(g.d===1?g.s<length:g.s>0,'已经到站，可以掉头骑回去')
   g.gear=a.gear
  }else if(op==='pass'){
   requireThat(g.people.length===2,'等同学到了再换人')
   g.lead=1-g.lead;g.gear='stop'
  }else if(op==='turn'){
   requireThat(!g.v&&g.gear==='stop','先停稳再掉头')
   g.d=-g.d;this.update(g)
  }else requireThat(false,'无法执行这个骑行动作')
  this.announce(g)
 }
}

import {gameOption} from '../shared/pickup-games.mjs'
import {choosePickup} from './pickup-games.mjs'
import {readyForBreak,inheritBlocks} from './breaks.mjs'
import {randomBytes,randomInt} from 'node:crypto'
import {requireThat} from './validate.mjs'
import {limiter} from './http.mjs'
import {yard,huntSpeed,huntCapacity,teamCapacity,schoolDate,heading,separation,angleSector,hintInterval,echoDuration,finalStretch} from '../shared/yard.mjs'
import {nearestPlane} from '../shared/plane-path.mjs'
import {routeDistance} from './hunt-path.mjs'

const HALL=480000,RECAP=180000,GRACE=20000
const limit=g=>g.team?teamCapacity:huntCapacity
const live=r=>r.phase==='hide'||r.phase==='seek'||r.phase==='planes'
const muted=(a,b)=>a.blocked.has(b.id)||b.blocked.has(a.id)
const send=(m,op,data={})=>m.p?.channel.send({t:'hunt',op,...data})
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const fine=n=>Math.round(n*1000)/1000
const pickLeader=room=>room.group.find(x=>x.p)?.n??-1
const short=()=>randomBytes(8).toString('hex')
const member=(g,p)=>({
 g,n:Array.from({length:huntCapacity},(_,i)=>i).find(i=>!g.group.some(m=>m.n===i)),
 profile:p,p,key:randomBytes(18).toString('hex'),away:0,ready:false
})

// The hunt borrows geometry, not public positions. Every member keeps their
// original school pose. Never pass a game coordinate through the public fan-out.
export class Hunts{
 constructor(campus,clock=Date.now){
  this.school=campus
  this.now=clock
  this.rooms=new Map()
  this.throttle=limiter(10,4000)
  this.creations=limiter(6,35000)
  this.steps=limiter(26,1000)
 }
 available(p,g){
  return !g.group.some(m=>muted(p,m.profile))
 }
 directory(p){
  return [...this.rooms.values()].filter(g=>g.phase==='lobby'&&g.open&&g.group.length<limit(g)&&
   g.until>this.now()&&g.group.some(m=>m.p)&&this.available(p,g))
   .map(g=>({code:g.code,arena:g.id,size:g.group.length,...(g.team?{team:true}:{})}))
 }
 join(p,g,m=member(g,p)){
  requireThat(this.available(p,g),'这一局暂时无法加入')
  const isNew=!g.group.includes(m)
  if(isNew){
   requireThat(g.group.length<limit(g),'这局已经满员了')
   g.group.push(m)
  }
  m.p=p;m.profile=p;m.away=0
  if(!g.group.some(b=>b.n===g.host&&b.p))g.host=m.n
  p.hunt=m
  this.school.rest(p,true)
  send(m,'joined',{code:g.code,key:m.key})
  if(!isNew&&live(g))this.correct(m)
  if(g.solo&&isNew)this.start(g)
  else this.announce(g)
 }
 create(p,arena,solo,open,team=false){
  readyForBreak(this.school,p)
  const field=yard(arena)
  requireThat(field,'请选择活动场地')
  requireThat(this.creations(p.id)&&this.rooms.size<128,'开局较多，请稍后再试')
  const g={code:short(),id:arena,field,solo,team,open:!solo&&open===true,phase:'lobby',host:0,group:[],round:0,
   until:this.now()+HALL,first:null}
  this.rooms.set(g.code,g)
  this.join(p,g)
 }
 resume(p,code,key){
  readyForBreak(this.school,p)
  const g=this.rooms.get(code),m=g?.group.find(q=>q.key===key&&!q.p)
  requireThat(m&&m.away>this.now()&&(p.guest?m.profile.guest:m.profile.id===p.id),'这一局的重连时间已过')
  inheritBlocks(this.school,p,m)
  this.join(p,g,m)
 }
 announce(g){
  const now=this.now()
  // No bearer key, old position, trace, footsteps, item target or private
  // identity fields belong to a shared roster or to a shareable invitation.
  const state={now,code:g.code,arena:g.id,phase:g.phase,solo:g.solo,team:g.team,host:g.host,open:g.open,
   round:g.round,until:g.until,started:g.started,reason:g.reason,first:g.first,day:g.day,
   group:g.group.map(m=>({n:m.n,id:m.profile.id,name:m.profile.name,away:!m.p,ready:m.ready,
    seeker:m.seeker,tagged:m.tagged,by:m.by,score:m.score})),
   ...(g.solo||g.team?{planes:g.planes,bonus:g.bonus,total:g.total,latest:g.found?.at(-1)}:{}),
   ...(g.phase==='end'?{elapsed:g.elapsed,found:g.found}:{}),
  }
  for(const m of g.group)send(m,'state',{...state,me:m.n,wait:Math.max(0,(m.next||0)-now),
   callIn:g.team?Math.max(0,(m.callNext||0)-now):0,
   ghost:Math.max(0,(m.lure?.until||0)-now),...(live(g)?{own:m.pos}:{})})
 }
 start(g){
  const now=this.now(),field=g.field
  requireThat(!live(g)&&g.group.every(m=>m.p),'请等同学重新连上')
  requireThat(g.solo||g.group.length>=2,'至少两人才能开始')
  const prev=g.group.findIndex(m=>m.n===g.first)
  const collecting=g.solo||g.team
  g.first=collecting?null:g.group[prev<0?randomInt(g.group.length):(prev+1)%g.group.length].n
  g.phase=collecting?'planes':'hide'
  g.started=now+(collecting?0:field.g.hide*1000)
  g.until=collecting?now+120000:g.started
  g.day=schoolDate(now)
  g.found=[];g.round++;g.bonus=0;g.reason='';g.elapsed=0
  if(collecting){
   g.planes=field.planes(g.day,g.team);g.total=g.planes.length
  }
  for(const m of g.group){
   Object.assign(m,{pos:{...field.spawns[m.n]},seeker:m.n===g.first,ready:false,score:0,tagged:null,
    by:null,budget:1.25,check:now,next:0,callNext:0,nextCatch:0,lure:null,lastPing:0,near:'',report:0})
  }
  this.announce(g)
 }
 finish(g,reason){
  if(!live(g))return
  const now=this.now()
  g.elapsed=Math.max(0,Math.min(now,g.until)-g.started)
  g.phase='end';g.until=now+RECAP;g.reason=reason
  for(const m of g.group){m.ready=false;m.lure=null;m.next=0}
  this.announce(g)
 }
 correct(m){
  send(m,'reset',{round:m.g.round,pos:m.pos})
  m.reset=this.now()
 }
 walk(p,a){
  const m=p.hunt
  if(!m||!live(m.g)||m.g.round!==a.round||!this.steps(p.id))return
  const {g}=m
  if(m.seeker&&g.phase==='hide')return
  const now=this.now()
  if(now>=g.until){this.advance(g,now);return}
  const {x,y,yaw,pitch,low}=a
  if(![x,y,yaw,pitch].every(Number.isFinite)||Math.abs(pitch)>1.61||Math.abs(yaw)>1e5||typeof low!=='boolean'){
   if(!(m.reset&&now-m.reset<300))this.correct(m)
   return
  }
  const speed=huntSpeed(g.phase==='planes',m.seeker,false)
  // Keep the collision cell identical to the browser even at a half-grid boundary.
  const q={x,y}
  const elapsed=Math.max(0,now-m.check)*.001
  const credit=Math.min(speed*.56,m.budget+elapsed*speed*1.045)
  const d=routeDistance(g.field,m.pos,q,Math.min(credit,separation(m.pos,q)*1.32+.46))
  if(d>credit){
   if(!m.reset||now-m.reset>155)this.correct(m)
   return
  }
  m.budget=credit-d;m.check=now
  Object.assign(m.pos,q,{yaw:fine(wrap(yaw)),pitch:fine(pitch),action:low?'crouch':d>.012?d/Math.max(elapsed,.015)>3.45?'run':'walk':'idle'})
  if(d>.012)m.moved=now
 }

 frame(g,now){
  for(const m of g.group){
   if(!m.p||m.p.channel.busy?.())continue
   if(m.seeker&&g.phase==='hide')continue
   // This is a second, local view, separate from the old per-campus
   // position stream. Until a sight line opens, transmit no coordinates.
   const near=[]
   for(const b of g.group){
    if(b===m)continue
    const r=b.pos
    if(!g.field.sees(m.pos,r))continue
    if(m.seeker&&!b.seeker&&separation(m.pos,r)>4){
     const angle=heading(m.pos,r)-m.pos.yaw
     if(Math.cos(angle)<-.13)continue
    }
    near.push([b.n,fine(r.x),fine(r.y),r.yaw,r.pitch,r.action==='crouch'?3:now-b.moved<190?r.action==='run'?2:1:0])
   }
   const value=JSON.stringify(near)
   if(m.near===value&&now-m.report<2800)continue
   m.near=value;m.report=now
   send(m,'frame',{round:g.round,near})
  }
 }
 notify(g,data){for(const q of g.group)send(q,'bell',data)}
 catch(m){
  const {g}=m,now=this.now()
  if(m.nextCatch>now)return
  m.nextCatch=now+360
  if(g.phase==='planes'){
   const i=g.planes.findIndex(p=>p&&g.field.reaches(m.pos,p,2))
   if(i<0)return send(m,'miss',{text:'走到纸飞机旁，面向它再试试'})
   g.planes[i]=null;m.score++
   g.found.push({by:m.n,ms:now-g.started})
   if(g.found.length===g.total)return this.finish(g,'planes')
   this.announce(g)
   return
  }
  if(g.phase!=='seek'||!m.seeker)return
  const target=g.group.filter(b=>!b.seeker&&g.field.reaches(m.pos,b.pos))
   .sort((a,b)=>separation(m.pos,a.pos)-separation(m.pos,b.pos))[0]
  if(!target)return send(m,'miss',{text:'再靠近一点，面向同学按「找到」'})
  target.seeker=true;target.by=m.n;target.lure=null;target.tagged=now-g.started
  target.next=now+2700;target.nextCatch=now+800
  m.score++
  g.found.push({by:m.n,who:target.n,ms:target.tagged})
  this.notify(g,{event:'tag',by:m.n,who:target.n})
  if(g.group.every(b=>b.seeker))return this.finish(g,'caught')
  this.announce(g)
 }
 clue(m,last=false){
  const {g}=m,now=this.now()
  if(g.phase!=='seek'&&g.phase!=='planes')return
  const end=g.until-now<=finalStretch
  if(!last&&m.next>now)return send(m,'wait',{ms:m.next-now})
  if(g.phase==='planes'){
   const item=nearestPlane(g.field,m.pos,g.planes)?.item
   if(!item)return
   if(!g.team)g.bonus+=5000
   m.next=now+(g.team?20000:7000)
   return send(m,'clue',{item,bonus:g.bonus,ms:m.next-now})
  }
  if(!m.seeker){
   if(end)return send(m,'miss',{text:'最后 14 秒，脚步声藏不住了'})
   m.lure={x:m.pos.x,y:m.pos.y,until:now+echoDuration}
   m.next=now+hintInterval
   return send(m,'clue',{echo:echoDuration,ms:hintInterval})
  }
  const q=g.group.filter(b=>!b.seeker)
   .map(b=>!end&&b.lure?.until>now?b.lure:b.pos)
   .sort((a,b)=>separation(m.pos,a)-separation(m.pos,b))[0]
  if(!q)return
  const d=separation(m.pos,q)
  if(!last)m.next=now+hintInterval
  m.lastPing=now
  send(m,'clue',{sector:angleSector(heading(m.pos,q)),band:d<7?0:d<16?1:2,final:end,ms:Math.max(0,m.next-now)})
 }
 handle(p,a){
  const op=a.op
  if(op==='walk')return this.walk(p,a)
  if(op==='leave')return this.depart(p.hunt,'离开活动')
  requireThat(this.throttle(p.id),'操作太快了，稍等一下')
  if(op==='list'){
   p.channel.send({t:'hunt',op:'directory',entries:this.directory(p)})
   return
  }
  if(op==='match'){
   readyForBreak(this.school,p)
   const option=gameOption(a.game)
   requireThat(option?.sport==='hunt'&&typeof a.host==='boolean','请选择一场公开局')
   const row=choosePickup(this.directory(p),option.id)
   if(row){
    const g=this.rooms.get(row.code)
    requireThat(!g.group.some(m=>m.profile.id===p.id),'你已经加入过这局')
    return this.join(p,g)
   }
   requireThat(a.host,'暂时没有可加入的公开局，可以自己开局再公开等人。')
   return this.create(p,option.arena,false,true,option.team)
  }
  if(op==='create'||op==='planes'||op==='team')return this.create(p,a.arena,op==='planes',a.open,op==='team')
  if(op==='resume')return this.resume(p,a.code,a.key)
  if(op==='join'){
   readyForBreak(this.school,p)
   const g=this.rooms.get(a.code)
   requireThat(g&&!g.solo&&g.phase==='lobby'&&g.until>this.now(),'这局已经开始或结束，请再约一局')
   requireThat((a.team===undefined||a.team===g.team)&&(a.arena===undefined||a.arena===g.id),'邀请指向另一局，请核对链接')
   requireThat(!g.group.some(m=>m.profile.id===p.id),'你已经加入过这局')
   return this.join(p,g)
  }
  const m=p.hunt
  requireThat(m,'已离开活动')
  const {g}=m
  this.advance(g,this.now())
  if(!p.hunt)return
  if(op==='public'){
   requireThat(g.phase==='lobby'&&g.host===m.n&&typeof a.open==='boolean')
   g.open=a.open
   return this.announce(g)
  }
  if(op==='begin'){
   requireThat(m.n===g.host&&g.phase==='lobby','请等发起人开始')
   return this.start(g)
  }
  if(op==='ready'||op==='again'){
   requireThat(g.phase==='end'&&a.round===g.round,'这局尚未结束')
   if(g.solo)return this.start(g)
   if(g.group.length===1){
    g.phase='lobby';g.until=this.now()+HALL;g.reason='';m.ready=false
    return this.announce(g)
   }
   m.ready=op==='again'
   if(g.group.every(q=>q.ready&&q.p))return this.start(g)
   return this.announce(g)
  }
  if(!live(g)||g.round!==a.round)return
  if(op==='ping'&&g.team){
   const now=this.now()
   if(m.callNext>now)return send(m,'waitPing',{ms:m.callNext-now})
   m.callNext=now+8000
   // Teammates only, one stationary call-out. Neither a user-supplied
   // coordinate nor a continuous feed, and unavailable in hide-and-seek.
   return this.notify(g,{event:'rally',who:m.n,x:fine(m.pos.x),y:fine(m.pos.y),ms:8000})
  }
  if(op==='catch')return this.catch(m)
  if(op==='hint')return this.clue(m)
  requireThat(false,'未知的课间操作')
 }
 advance(g,now){
  if(!this.rooms.has(g.code))return
  if(now>=g.until){
   if(g.phase==='hide'){
    g.phase='seek';g.until=g.started+g.field.g.seek*1000
    for(const m of g.group)if(m.seeker){m.budget=.86;m.check=now}
    this.announce(g)
   }
   if(now>=g.until&&live(g))return this.finish(g,'time')
   if(!live(g)){
    for(const b of [...g.group])this.depart(b,'本局已结束')
    return
   }
  }
  for(const b of [...g.group])if(!b.p&&now>=b.away)this.depart(b,'断线超时')
 }
 tick(){
  const now=this.now()
  for(const g of this.rooms.values()){
   this.advance(g,now)
   if(!live(g)||g.solo)continue
   this.frame(g,now)
   if(g.phase==='seek'&&g.until-now<=finalStretch){
    for(const m of g.group)if(m.seeker&&now-m.lastPing>=5800)this.clue(m,true)
   }
  }
 }
 leave(p){
  const m=p.hunt
  if(!m)return
  // A short disconnection keeps a still, catchable avatar in the arena.
  // Only this tab's private key may reclaim that seat.
  p.hunt=null;m.p=null;m.away=this.now()+GRACE
  if(m.g.host===m.n)m.g.host=pickLeader(m.g)
  this.announce(m.g)
 }
 depart(m,note){
  if(!m)return
  const {g,p}=m
  const i=g.group.indexOf(m)
  if(i<0)return
  g.group.splice(i,1)
  if(p){
   p.hunt=null;send(m,'left',{note})
   this.school.rest(p,false)
  }
  if(!g.group.length){this.rooms.delete(g.code);return}
  if(g.host===m.n)g.host=pickLeader(g)
  if(live(g)&&!g.team){
   if(g.group.length<2)return this.finish(g,'left')
   if(g.group.every(q=>q.seeker))return this.finish(g,'left')
   if(!g.group.some(q=>q.seeker)){
    const leader=g.group.find(q=>q.p)||g.group[0]
    leader.seeker=true;leader.lure=null;leader.next=0;leader.near=''
    g.first=leader.n
    this.notify(g,{event:'switch',who:leader.n})
   }
  }
  if(g.phase==='end'&&g.group.length>1&&g.group.every(q=>q.ready&&q.p))return this.start(g)
  this.announce(g)
 }
 privacy(p,id){
  const m=p.hunt
  if(m?.g.group.some(q=>q.profile.id===id))this.depart(m,'你已退出本局')
 }
}

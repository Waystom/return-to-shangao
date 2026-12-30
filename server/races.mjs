import {randomBytes} from 'node:crypto'
import {limiter} from './http.mjs'
import {requireThat as check,safePose} from './validate.mjs'
import {readyForBreak} from './breaks.mjs'
import {validMode,codeOK,limit,publicKey,lobbyTime,pauseTime,resultsTime,
 heat,advance,gesture,power,position,safeLocation} from '../shared/track.mjs'

const token=()=>randomBytes(8).toString('hex')
const send=(p,op,data={})=>p?.channel.send({t:'race',op,...data})
const allowed=(p,g)=>g.group.every(a=>a.id!==p.id&&!p.blocked.has(a.id)&&!a.blocks.has(p.id))
const left=(g,now)=>Math.max(0,g.until-now)
const bufferMs=160

// Individual heats can overlap. Only human participants in the same heat
// have a precise common clock. Passers-by see ordinary campus positions.
// The public directory is opt-in and only advertises sport and seat count.
export class Races{
 constructor(school,now=()=>performance.now(),wait=()=>3350+Math.floor(Math.random()*978)){
  this.school=school;this.now=now;this.wait=wait
  this.heats=new Set();this.codes=new Map();this.reserve=new Map()
  this.serial=0
  this.entries=limiter(16,30000)
  this.controls=limiter(48,5000)
 }
 directory(p){
  const now=this.now(),rows=[]
  for(const g of this.heats){
   if(g.open&&g.phase==='lobby'&&g.until>now&&g.group.length<limit(g.mode)&&allowed(p,g))
    rows.push({g,size:g.group.length,style:publicKey(g.mode)})
  }
  return rows
 }
 create(mode,open){
  const g={id:++this.serial,mode,phase:'lobby',open,code:token(),group:[],
   until:this.now()+lobbyTime,zero:0,pause:null,queue:[],next:0,h:null}
  this.heats.add(g);this.codes.set(g.code,g)
  return g
 }
 unlink(g){
  this.codes.delete(g.code);g.code=''
 }
 probe(a){
  if(!a.p)return
  a.challenge=token();a.ask=this.now()
  send(a.p,'probe',{n:a.challenge})
 }
 onEnter(p){
  const a=this.reserve.get(p.id)
  if(a&&a.until>this.now())send(p,'resume',{game:a.g.id,mode:a.g.mode})
 }
 identify(g,p,old){
  const a=old||{id:p.id,g,index:g.group.length,rate:0,seq:0,once:false,delay:0,
   result:0,again:false,retired:false}
  if(!old)g.group.push(a)
  this.reserve.delete(p.id)
  p.runner=a;a.p=p;a.blocks=p.blocked
  this.school.pitch.leave(p,true)
  this.school.strolls.leave(p)
  this.school.gestures.leave(p)
  this.school.calls.leave(p)
  this.school.snap.leave(p);this.school.board.leave(p);this.school.photo.leave(p)
  this.sync(a)
  this.school.restaurant.move(p)
  this.school.rest(p,false)
  this.probe(a)
  return a
 }
 begin(p,m){
  check(this.entries(p.id),'稍等一下再来操场')
  readyForBreak(this.school,p)
  const now=this.now()
  const old=this.reserve.get(p.id)
  if(old)this.step(old.g,now)
  if(m.op==='resume'){
   const a=this.reserve.get(p.id),g=a?.g
   check(a&&!a.p&&g.id===m.game&&g.pause!=null&&a.until>now,'本轮的保留位置已释放')
   check(g.group.every(b=>b===a||!p.blocked.has(b.id)&&!b.blocks.has(p.id)),'这场比赛已结束')
   this.identify(g,p,a);this.resume(g,now)
   return this.publish(g)
  }
  check(!this.reserve.has(p.id),'比赛还有保留位置，请先回到跑道')
  let g
  if(m.op==='join'){
   g=codeOK(m.code)&&this.codes.get(m.code)
  }else{
   check(validMode(m.mode),'选择百米或一圈接力')
   if(m.op==='match'){
    check(typeof m.host==='boolean')
    g=this.directory(p).filter(row=>row.g.mode===m.mode).sort((a,b)=>b.size-a.size)[0]?.g
    if(!g&&m.host)g=this.create(m.mode,true)
   }else{
    check(m.op==='practice'||m.op==='create')
    g=this.create(m.mode,false)
   }
  }
  check(g&&g.phase==='lobby'&&now<g.until&&allowed(p,g),'这场比赛已经开跑或散场了')
  check(g.group.length<limit(g.mode),'跑道已经排满了')
  this.identify(g,p)
  if(m.op==='practice')this.start(g)
  else this.publish(g)
 }
 start(g){
  this.unlink(g)
  const now=this.now()
  g.phase='run';g.id=++this.serial;g.open=false;g.pause=null
  g.zero=now+this.wait();g.h=heat(g.mode,g.group.length)
  g.queue=[];g.until=g.zero+133000;g.next=now+925;g.full=g.zero+210
  for(const [i,a] of g.group.entries()){
   a.once=a.again=false
   a.seq=0;a.rate=0;a.index=i;a.lastAt=-9000
   this.sync(a);this.probe(a)
  }
  this.publish(g)
 }
 sync(a,finish=false){
  const g=a.g,p=a.p
  if(!p)return
  const h=g.h||heat(g.mode,g.group.length)
  const {run,...pose}=position(h,a.index,finish?h.time+3100:h.time)
  const carry=run.baton
  const changed=p.runnerBaton!==carry
  p.runnerBaton=carry
  p.pose=pose
  p.safe=safePose(pose);p.unsaved=true
  this.school.changed.add(p)
  if(changed&&g.h&&g.phase==='run')this.school.rest(p,false)
 }
 elapsed(g){
  if(g.phase==='lobby')return -5000
  return Math.round((g.pause??this.now())-g.zero)
 }
 publish(g){
  const now=this.now()
  const group=g.group.map(a=>a.retired?{id:'',retired:true}:
   {id:a.id,name:a.p?.name||'',away:!a.p,again:a.again})
  const common={game:g.id,phase:g.phase,mode:g.mode,group,open:g.open,code:g.code,
   elapsed:this.elapsed(g),h:g.h,until:left(g,now),paused:g.pause!=null,
   left:g.pause==null?0:Math.max(0,Math.round(Math.min(...g.group.filter(a=>!a.p&&!a.retired).map(a=>a.until))-now))}
  for(const a of g.group)send(a.p,'state',{...common,me:a.index,lag:a.delay,seq:a.seq})
 }
 snapshot(g){
  // Reliable input edges already give everyone the same simulation.
  // Discipline clocks frequently, ship a full correction at the first
  // active update and periodically thereafter, always in-order over WSS.
  const m={game:g.id,elapsed:this.elapsed(g)}
  if(this.now()>=g.full){g.full=this.now()+6780;m.h=g.h}
  for(const a of g.group)send(a.p,m.h?'sync':'clock',{...m,lag:a.delay,seq:a.seq})
 }
 detach(a,message=''){
  const {p,g}=a
  if(!p)return
  const pose=g.h&&g.h.rows[a.index].started!=null?safeLocation(g.h,a.index):p.safe
  p.pose=safePose(pose);p.safe=p.pose;p.unsaved=true
  p.runner=null;delete p.runnerBaton
  this.school.pending=true
  this.school.changed.add(p)
  if(this.school.people.get(p.id)===p){
   send(p,'out',{pose:p.pose,message})
   this.school.rest(p,false)
  }
  a.p=null
 }
 destroy(g,message=''){
  this.unlink(g);this.heats.delete(g)
  for(const a of g.group){
   if(this.reserve.get(a.id)===a)this.reserve.delete(a.id)
   this.detach(a,message)
  }
  g.queue=[]
 }
 resume(g,now){
  if(g.pause==null||g.group.some(a=>!a.p&&!a.retired))return
  const elapsed=now-g.pause
  g.zero+=elapsed;g.until+=elapsed;g.pause=null
 }
 retire(a,message=''){
  const {g}=a
  if(a.retired||!this.heats.has(g))return
  if(g.phase==='run'&&g.mode===400)return this.destroy(g,message||'有队友离开，接力已结束')
  this.reserve.delete(a.id)
  this.detach(a,message)
  a.retired=true
  if(!g.group.some(x=>!x.retired))return this.destroy(g)
  if(g.phase==='lobby'){
   g.group.splice(a.index,1)
   for(const [i,x] of g.group.entries()){x.index=i;this.sync(x)}
  }else if(g.phase==='run'){
   g.h.rows[a.index].cut=true
   g.queue=g.queue.filter(q=>q.a!==a)
   this.resume(g,this.now())
  }
  this.publish(g)
 }
 disconnect(p,hold=true){
  const a=p.runner
  if(!a)return
  const {g}=a,now=this.now()
  this.step(g,now)
  if(a.p!==p)return
  if(!hold||g.phase!=='run'||a.once||g.mode===100&&g.h.rows[a.index].finish!=null)return this.retire(a)
  // Do not manufacture a runner for a vacant lane. Freeze a heat once
  // per athlete, including its clock and the position of the baton.
  g.pause??=now
  a.until=now+pauseTime;a.once=true
  a.p=null;p.runner=null;delete p.runnerBaton
  a.blocks=new Map(p.blocked)
  this.reserve.set(p.id,a)
  g.queue=[]
  for(const row of g.h.rows)row.push=false
  this.publish(g)
 }
 privacy(p,id){
  const a=p.runner||this.reserve.get(p.id)
  if(a?.g.group.some(b=>!b.retired&&b.id===id))this.retire(a,'已离开这场比赛')
 }
 input(a,m){
  const g=a.g
  if(g.id!==m.game||g.phase!=='run'||g.pause!=null)return
  const value=m.op==='finish'?2:m.down
  check(value===2&&m.op==='finish'||typeof value==='boolean','请使用发力键或交接键')
  check(Number.isSafeInteger(m.seq)&&m.seq>=0&&m.seq<1e6)
  if(m.seq<=a.rate)return
  a.rate=m.seq
  const elapsed=this.elapsed(g)
  // Use only the arrival time and the server's own round-trip samples.
  // A small fixed simulation buffer preserves event order across lanes.
  const at=a.lastAt=Math.max(a.lastAt,elapsed-a.delay,elapsed-bufferMs,g.h.time>0?g.h.time:-6000)
  g.queue.push({a,value,at,seq:m.seq})
 }
 apply(g,q){
  const h=g.h,i=q.a.index
  advance(h,q.at)
  if(h.end!=null)return
  const yes=q.value===2?gesture(h,i):power(h,i,q.value,q.at)
  q.a.seq=q.seq
  const packet={game:g.id,tick:q.at,who:i,value:q.value,seq:q.seq,ok:yes}
  if(yes)for(const a of g.group)send(a.p,'press',packet)
  else send(q.a.p,'press',packet)
 }
 step(g,now){
  if(!this.heats.has(g))return
  if(g.pause!=null){
   for(const a of g.group)if(!a.retired&&!a.p&&a.until<=now)this.retire(a,'有队友未能重连，接力已结束')
   return
  }
  if(now>=g.until)return this.destroy(g,g.phase==='lobby'?'等候时间到了，重新发起即可':'')
  if(g.phase!=='run')return
  const elapsed=now-g.zero-bufferMs
  if(g.queue.length){
   g.queue.sort((a,b)=>a.at-b.at)
   while(g.queue.length&&g.queue[0].at<=elapsed)this.apply(g,g.queue.shift())
  }
  advance(g.h,elapsed)
  const done=g.h.end!=null
  if(done){g.phase='done';g.until=now+resultsTime;g.queue=[]}
  for(const a of g.group)this.sync(a,done)
  if(done)this.publish(g)
  else if(now>=g.next){
   this.snapshot(g);g.next=now+1410
  }
 }
 tick(){
  const now=this.now()
  for(const g of this.heats)this.step(g,now)
 }
 handle(p,m){
  if(['resume','match','join','practice','create'].includes(m.op))return this.begin(p,m)
  const a=p.runner
  if(!a&&['leave','echo','hold','finish'].includes(m.op))return
  check(a,'请先到起跑线')
  const g=a.g,now=this.now()
  if(m.op==='echo'){
   if(m.n===a.challenge&&a.challenge){
    const dt=Math.min(bufferMs-2,Math.floor(Math.max(0,now-a.ask)*.5))
    a.challenge=''
    a.delay=a.seen?Math.min(a.delay,dt):dt
    a.seen=true
   }
   return
  }
  if(m.op==='hold'||m.op==='finish'){
   check(this.controls(p.id),'不用连按，按住就能发力')
   return this.input(a,m)
  }
  this.step(g,now)
  if(a.p!==p)return
  check(m.game===g.id,'比赛已经变化')
  if(m.op==='leave')return this.retire(a)
  if(m.op==='list'){
   check(g.phase==='lobby'&&a.index===0&&typeof m.open==='boolean','只有发起人可以调整公开状态')
   g.open=m.open
   return this.publish(g)
  }
  if(m.op==='gun'){
   check(g.phase==='lobby'&&a.index===0,'等发起人开跑')
   return this.start(g)
  }
  if(m.op==='again'){
   check(g.phase==='done','请等大家都跑完')
   a.again=true
   const active=g.group.filter(b=>b.p)
   if(active.every(b=>b.again)){
    g.group=active
    return this.start(g)
   }
   return this.publish(g)
  }
  check(false,'没有这个跑道操作')
 }
}

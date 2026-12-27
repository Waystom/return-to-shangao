import {gameOption} from '../shared/pickup-games.mjs'
import {choosePickup} from './pickup-games.mjs'
import {readyForBreak,inheritBlocks} from './breaks.mjs'
import {randomBytes,randomInt} from 'node:crypto'
import {requireThat} from './validate.mjs'
import {limiter} from './http.mjs'
import {styles,trainingBalls,service,responds,returnShot,targetHit,judge,validSpot} from '../shared/shuttle.mjs'

const HALL=480000,RECAP=180000,GRACE=20000
const muted=(a,b)=>a.blocked.has(b.id)||b.blocked.has(a.id)
const send=(m,op,data={})=>m?.p?.channel.send({t:'bird',op,...data})
const solo=g=>g.style==='solo'
const open=g=>g.phase==='lobby'&&g.group.length===1&&!!g.group[0].p
function goal(i){return {lane:i%3-1,depth:Math.floor(i/3)}}
function shuffled(){
 const a=Array.from({length:9},(_,i)=>goal(i))
 for(let i=8;i>0;i--){const k=randomInt(i+1);[a[i],a[k]]=[a[k],a[i]]}
 return a
}
function delay(f,ms){if(f){f.at+=ms;f.hitAt+=ms}}

// Only a lane, stroke type and sequence number cross from a client to the
// referee. All times, trajectories and score sheets originate on the server.
export class ShuttleGames{
 constructor(campus,clock=Date.now){
  this.school=campus;this.now=clock;this.rooms=new Map()
  this.throttle=limiter(12,4000);this.presses=limiter(5,1300)
  this.createLimit=limiter(6,30000);this.syncLimit=limiter(6,7000)
 }
 directory(p){
  return [...this.rooms.values()].filter(g=>open(g)&&g.open&&g.until>this.now()&&!muted(p,g.group[0].profile))
   .map(g=>({code:g.code,style:g.style}))
 }
 join(p,g,m){
  if(!m){
   m={p,profile:p,n:g.group.length?1-g.host:0,g,key:randomBytes(18).toString('hex'),ready:false}
   g.group.push(m)
  }
  m.p=p;m.profile=p;m.away=0;p.bird=m
  this.school.rest(p,true)
  send(m,'joined',{code:g.code,key:m.key})
  if(solo(g)&&g.phase==='lobby')return this.start(g)
  if(g.freeze&&g.group.every(q=>q.p)){
   // Freeze both ends of a rally. An unpausing countdown gives the returning
   // player the same remaining time as the partner, even during a swing.
   g.resumeAt=this.now()+1700
   const shift=g.resumeAt-g.freeze
   for(const v of [g.flight,g.next])delay(v,shift)
   g.until+=shift;g.freeze=0
   if(g.result)g.result.at+=shift
  }
  this.announce(g)
 }
 create(p,a){
  readyForBreak(this.school,p)
  requireThat(styles.includes(a.style),'请选择一种球局')
  requireThat(this.createLimit(p.id)&&this.rooms.size<128,'开局较多，请稍后再试')
  const g={code:randomBytes(8).toString('hex'),style:a.style,open:a.style!=='solo'&&a.open===true,
   phase:'lobby',host:0,group:[],round:0,until:this.now()+HALL,first:randomInt(2)}
  this.rooms.set(g.code,g)
  this.join(p,g)
 }
 resume(p,a){
  readyForBreak(this.school,p)
  const g=this.rooms.get(a.code),m=g?.group.find(q=>q.key===a.key&&!q.p)
  requireThat(m&&m.away>this.now()&&(p.guest?m.profile.guest:m.profile.id===p.id),'球局重连时间已过')
  inheritBlocks(this.school,p,m)
  requireThat(!g.group.some(q=>q!==m&&muted(p,q.profile)),'无法加入本局')
  this.join(p,g,m)
 }
 announce(g){
  const {code,style,phase,host,open,round,until,freeze,resumeAt,flight,next,score,total,chain,best,spots,
   lives,turn,goal,reason,clean,returns,result}=g
  const state={code,style,phase,host,open,round,until,freeze,resumeAt,flight,next,score,total,chain,best,spots,
   lives,turn,goal,reason,clean,returns,result,now:this.now(),...(phase==='end'?{chart:g.chart}:{}),
   group:g.group.map(m=>({id:m.profile.id,name:m.profile.name,n:m.n,away:!m.p,ready:m.ready}))}
  for(const m of g.group)send(m,'state',{...state,me:m.n})
 }
 start(g){
  requireThat(g.group.length===(solo(g)?1:2)&&g.group.every(m=>m.p),'还要等一位同学到场')
  const now=this.now()
  g.round++;if(g.round>1)g.first=1-g.first
  Object.assign(g,{phase:'play',reason:'',result:null,freeze:0,resumeAt:0,turn:0,total:0,chain:0,best:0,
   score:[0,0],chart:[Array(9).fill(0),Array(9).fill(0)],returns:[0,0],clean:[0,0],spots:0,lives:3,deck:shuffled(),goal:null,flight:null,
   until:now+3150+(g.style==='rally'?100000:180000)})
  for(const m of g.group)m.ready=false
  this.serve(g,now+3150)
 }
 serve(g,at){
  if(g.style!=='duel')g.goal=g.deck.pop()||goal(randomInt(9))
  const from=solo(g)?1:(g.turn+g.first)%2
  g.flight=service((g.flight?.n||0)+1,from,at,solo(g)?randomInt(3)-1:0,solo(g))
  g.next=null;g.turn++
  this.announce(g)
 }
 finish(g,reason){
  g.phase='end';g.until=this.now()+RECAP;g.reason=reason;g.freeze=g.resumeAt=0
  for(const m of g.group)m.ready=false
  this.announce(g)
 }
 strike(m,a,now){
  const {g}=m,v=g.flight
  if(g.phase!=='play'||g.round!==a.round||!this.presses(m.p.id))return
  if(g.freeze||g.resumeAt>now||g.next||!responds(g.style,v)||v.from===m.n||v.n!==a.n)return
  requireThat(validSpot(a.lane,a.depth),'请点选场内落点')
  const grade=judge(v.hitAt-now)
  if(grade==='early'||grade==='late')return send(m,'timing',{grade,n:v.n,round:g.round})
  g.next=returnShot(v,a.lane,a.depth,grade,g.style==='duel')
  this.announce(g)
 }
 contact(g){
  const v=g.flight=g.next
  g.next=null
  if(v.kind!=='out'){
   const match=targetHit(g.goal,v),crisp=v.grade==='clean'
   g.chart[v.from][v.grade==='edge'?4:v.depth*3+v.lane+1]++
   g.returns[v.from]++;if(crisp)g.clean[v.from]++
   g.chain++;g.best=Math.max(g.best,g.chain)
   if(match)g.spots++
   if(solo(g))g.total+=10+(crisp?10:0)+(match?30:0)
   if(g.style==='rally'){
    g.total+=1+(crisp?1:0)+(match?3:0)
    if(match)g.goal=g.deck.pop()||goal(randomInt(9))
   }
  }
  this.announce(g)
 }
 ground(g,now){
  const v=g.flight,out=v.kind==='out',won=out?1-v.from:v.from
  const hit=solo(g)&&v.from===0
  g.result={at:now,kind:out?'out':hit?targetHit(g.goal,v)?'spot':'back':'floor',won,chain:g.chain}
  if(!hit)g.chain=0
  if(solo(g)){
   if(g.turn>=trainingBalls)return this.finish(g,'training')
  }else if(g.style==='rally'){
   if(--g.lives===0)return this.finish(g,'lives')
  }else{
   const a=++g.score[won]
   if(a===7||a>=5&&a-g.score[1-won]>=2)return this.finish(g,'won')
  }
  this.serve(g,now+(solo(g)?1200:1870))
 }
 advance(g,now){
  if(!this.rooms.has(g.code))return
  const gone=g.group.find(q=>!q.p&&q.away<=now)
  if(gone)return this.depart(gone,'断线超时')
  if(g.freeze||g.resumeAt>now)return
  if(now>=g.until)return g.phase==='play'?this.finish(g,'time'):this.close(g,'球局已结束')
  if(g.phase!=='play')return
  if(g.next&&g.next.at<=now)this.contact(g)
  if(now>=g.flight.at+g.flight.ms)this.ground(g,now)
 }
 handle(p,a){
  const {op}=a
  if(op==='leave')return this.depart(p.bird,'已回到校园')
  if(op==='sync'){
   if(p.bird&&this.syncLimit(p.id)&&Number.isSafeInteger(a.seq))send(p.bird,'sync',{seq:a.seq,now:this.now()})
   return
  }
  if(op!=='hit')requireThat(this.throttle(p.id),'操作太快了，请稍等')
  if(op==='list')return p.channel.send({t:'bird',op:'directory',entries:this.directory(p)})
  if(op==='match'){
   readyForBreak(this.school,p)
   const option=gameOption(a.game)
   requireThat(option?.sport==='bird'&&typeof a.host==='boolean','请选择一场双人公开局')
   const row=choosePickup(this.directory(p),option.id)
   if(row)return this.join(p,this.rooms.get(row.code))
   requireThat(a.host,'暂时没有可加入的公开局，可以自己开局再公开找球友。')
   return this.create(p,{style:option.style,open:true})
  }
  if(op==='create')return this.create(p,a)
  if(op==='resume')return this.resume(p,a)
  if(op==='join'){
   readyForBreak(this.school,p)
   const g=this.rooms.get(a.code)
   requireThat(g&&open(g)&&!solo(g)&&g.until>this.now()&&g.style===a.style&&
    g.group[0].profile.id!==p.id&&!muted(p,g.group[0].profile),'这局已经开始、满员或结束了')
   return this.join(p,g)
  }
  const m=p.bird,now=this.now()
  if(!m&&op==='hit')return
  requireThat(m,'已经离开球场')
  const {g}=m
  this.advance(g,now)
  if(!p.bird)return
  if(op==='hit')return this.strike(m,a,now)
  if(op==='public'){
   requireThat(g.phase==='lobby'&&m.n===g.host&&typeof a.open==='boolean')
   g.open=a.open;return this.announce(g)
  }
  if(op==='begin'){
   requireThat(g.phase==='lobby'&&m.n===g.host,'请等发起人开球')
   return this.start(g)
  }
  if(op==='again'||op==='ready'){
   requireThat(g.phase==='end'&&a.round===g.round&&(solo(g)||g.group.length===2),'同学已离开，请新开一局')
   m.ready=op==='again'
   if(g.group.every(q=>q.p&&q.ready))return this.start(g)
   return this.announce(g)
  }
  requireThat(false,'未知的球场操作')
 }
 tick(){const now=this.now();for(const g of this.rooms.values())this.advance(g,now)}
 leave(p){
  const m=p.bird
  if(!m)return
  const g=m.g
  p.bird=null;m.p=null;m.away=this.now()+GRACE
  if(g.phase==='play'&&!g.freeze)g.freeze=Math.max(this.now(),g.resumeAt)
  this.announce(g)
 }
 close(g,note){
  this.rooms.delete(g.code)
  for(const m of g.group)if(m.p){
   m.p.bird=null;send(m,'left',{note});this.school.rest(m.p,false)
  }
 }
 depart(m,note){
  if(!m)return
  const g=m.g
  g.group=g.group.filter(q=>q!==m)
  if(m.p){m.p.bird=null;send(m,'left',{note});this.school.rest(m.p,false)}
  if(!g.group.length)return this.rooms.delete(g.code)
  if(g.phase==='lobby'){g.host=g.group[0].n;return this.announce(g)}
  if(g.phase==='play')return this.finish(g,'left')
  this.announce(g)
 }
 privacy(p,id){
  if(p.bird?.g.group.some(q=>q.profile.id===id))this.close(p.bird.g,'你已退出本局')
 }
}

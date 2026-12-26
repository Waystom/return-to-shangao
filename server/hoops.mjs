import {randomBytes,timingSafeEqual} from 'node:crypto'
import {byCourt,simulate,power} from '../shared/shot.mjs'
import {requireThat} from './validate.mjs'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const list=(n,f)=>Array.from({length:n},f)
const opposing=(a,b)=>a.blocked.has(b.id)||b.blocked.has(a.id)
const inviteTTL=8*60*1000
const shotEnd=shot=>shot.at+Math.max(2350,Math.ceil(shot.made*1000)+620)

export class Hoops{
 // Only public fields belong in the objects shared by snapshot() and emit().
 #keys=new WeakMap()
 #accepted=new WeakMap()
 admit(host,peer,serial){
  const g=this.active(host.id)
  requireThat(g?.kind==='open'&&g.serial===serial&&g.ids[0]===host.id&&!opposing(host,peer)&&this.now()<g.until,'邀请已结束')
  this.#accepted.set(peer,{g,serial,until:this.now()+10000})
 }
 #acceptedHere(peer,g){
  const entry=this.#accepted.get(peer)
  return entry?.g===g&&entry.serial===g.serial&&this.now()<entry.until
 }
 constructor(campus,clock=Date.now){
  this.campus=campus;this.now=clock
  this.live=new Map();this.serial=0
 }
 snapshot(){return Array.from(this.live.values())}
 active(id){return this.snapshot().find(g=>g.ids.includes(id))}
 emit(g,clear=false){
  if(clear){this.#keys.delete(g);this.live.delete(g.id)}
  this.campus.broadcast({t:'hoop',id:g.id,game:clear?null:g,now:this.now()})
 }
 leave(p){
  const g=this.active(p.id)
  if(!g)return
  if(g.ids.length===1)return this.emit(g,true)
  const j=g.ids.indexOf(p.id)
  g.ids.splice(j,1);g.scores.splice(j,1);g.results.splice(j,1)
  g.reason=g.kind==='done'?'finished':'left';g.kind='done';g.until=this.now()+28000
  g.shot=null;g.charge=0;g.votes=[]
  this.emit(g)
 }
 reset(g,kind,host=null){
  this.#keys.delete(g)
  delete g.private
  Object.assign(g,{kind,serial:++this.serial,turn:0,i:0,seq:0,charge:0,shot:null,
   results:list(g.ids.length,()=>[]),scores:g.ids.map(()=>0),votes:[],reason:'',
   until:this.now()+(host?inviteTTL:kind==='duel'?25000:120000)})
  if(host){
   g.private=true
   this.#keys.set(g,randomBytes(24).toString('base64url'))
  }
  this.live.set(g.id,g);this.emit(g)
  if(host)host.channel.send({t:'courtkey',id:g.id,serial:g.serial,key:this.#keys.get(g)})
 }
 #validKey(g,key){
  const expected=this.#keys.get(g)
  return !!expected&&typeof key==='string'&&key.length===expected.length&&/^[a-zA-Z0-9_-]+$/.test(key)&&
   timingSafeEqual(Buffer.from(key),Buffer.from(expected))
 }
 blocked(g){
  if(g.ids.length!==2)return false
  const [a,b]=g.ids.map(id=>this.campus.people.get(id))
  return !a||!b||opposing(a,b)
 }
 handle(p,m){
  const now=this.now(),c=byCourt.get(m.id)
  requireThat(c,'请选择场地')
  const g=this.live.get(c.id),mine=this.active(p.id)
  if(m.op==='leave'){
   if(mine===g&&g){
    requireThat(m.serial==null||m.serial===g.serial,'这场球已经结束')
    this.leave(p)
   }
   return
  }
  if(['solo','open','join','invite'].includes(m.op)){
   const convert=m.op==='invite'&&g?.kind==='solo'&&mine===g
   requireThat(!mine||convert,'请先结束当前球局')
   requireThat(!p.seat&&p.pose.zone==='campus'&&c.u===p.pose.u&&dist(p.pose,c)<12,'请先到篮筐旁')
   if(m.op==='join'){
    requireThat(g?.kind==='open'&&g.serial===m.serial&&now<g.until,'这一局已经有人加入或已结束')
    if(g.private)requireThat(this.#validKey(g,m.key)||(!m.key&&this.#acceptedHere(p,g)),'请使用发起人分享的专属约球链接')
    else requireThat(!m.key,'这条专属约球链接已失效')
    const rival=this.campus.people.get(g.ids[0])
    requireThat(rival&&!opposing(p,rival),'无法加入这一局')
    this.#accepted.delete(p)
    g.ids.push(p.id)
    this.reset(g,'duel')
   }else{
    requireThat(!g||convert,'这个篮架正在使用，请换一个')
    requireThat(convert?m.serial===g.serial&&now<g.until:m.serial==null,'这场球已经结束')
    const target=g||{id:c.id,ids:[p.id]}
    if(m.op==='invite')this.reset(target,'open',p)
    else this.reset(target,m.op)
   }
   return
  }
  requireThat(g&&mine===g&&m.serial===g.serial,'这场球已经结束')
  requireThat(!this.blocked(g),'无法继续这一局')
  if(g.kind==='open')requireThat(now<g.until,'约球已过期')
  if(m.op==='challenge'||m.op==='practice'){
   // Withdrawing an invitation also cancels any pending warm-up shot.
   requireThat(g.ids.length===1&&(!g.shot||g.private&&m.op==='practice'),'请在本球结束后切换模式')
   this.reset(g,m.op==='challenge'?'open':'solo')
   return
  }
  if(m.op==='again'){
   requireThat(g.kind==='done'&&g.ids.length===2,'本场尚未结束')
   if(g.votes.includes(p.id))return
   g.votes.push(p.id)
   if(g.votes.length===2){g.ids.reverse();this.reset(g,'duel')}
   else this.emit(g)
   return
  }
  requireThat((g.private||['solo','duel'].includes(g.kind))&&!g.shot&&g.seq===m.seq&&g.ids[g.turn]===p.id,'还没轮到你出手')
  requireThat(now<g.until,'出手时间已到')
  requireThat(p.pose.zone==='campus'&&c.u===p.pose.u&&!p.seat&&dist(p.pose,c.spots[g.i])<.48,'请回到投篮点')
  if(m.op==='charge'){
   requireThat(!g.charge,'已经开始蓄力')
   g.charge=now;this.emit(g);return
  }
  requireThat(g.charge,'请先按住投篮')
  if(m.op==='cancel'){g.charge=0;this.emit(g);return}
  requireThat(m.op==='shoot','没有这个动作')
  // A small tolerance for jitter. Neither score, ball coordinates nor strength are client-authoritative.
  const elapsed=now-g.charge
  const ms=Number.isFinite(m.ms)?Math.max(0,Math.min(elapsed+115,Math.max(elapsed-115,m.ms))):elapsed
  const strength=power(ms,g.i),r=simulate(c,g.i,strength,false)
  g.shot={at:now+140+Math.max(0,320-elapsed),k:strength,points:r.points,label:r.label,made:r.made}
  // For a private warm-up the deadline belongs to the invitation, not the ball.
  if(!g.private)g.until=shotEnd(g.shot)
  this.emit(g)
 }
 settle(g){
  const points=g.shot?.points||0
  g.scores[g.turn]+=points;g.results[g.turn].push(g.shot?points:-1)
  g.shot=null;g.charge=0;g.seq++
  if(g.kind==='solo'||g.private){
   g.i=(g.i+1)%3
   if(g.results[0].length>12)g.results[0].shift()
   if(!g.private)g.until=this.now()+120000
  }else if(g.seq>=6&&g.seq%2===0&&(g.scores[0]!==g.scores[1]||g.seq>=10)){
   g.kind='done';g.until=this.now()+40000
  }else{
   g.turn=1-g.turn
   g.i=Math.min(2,Math.floor(g.seq/2));g.until=this.now()+25000
  }
  this.emit(g)
 }
 tick(){
  const now=this.now()
  for(const g of this.live.values()){
   if(this.blocked(g)||(g.private&&now>=g.until)){
    this.emit(g,true);continue
   }
   if(g.private&&g.shot&&now>=shotEnd(g.shot)){
    this.settle(g);continue
   }
   if(g.charge&&!g.shot&&now-g.charge>6500&&now<g.until){
    g.charge=0;this.emit(g)
   }
   if(now<g.until)continue
   if(g.shot||g.kind==='duel')this.settle(g)
   else this.emit(g,true)
  }
 }
}

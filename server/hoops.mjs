import {byCourt,simulate,rounds,power} from '../shared/shot.mjs'
import {requireThat} from './validate.mjs'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const list=(n,f)=>Array.from({length:n},f)
const opposing=(a,b)=>a.blocked.has(b.id)||b.blocked.has(a.id)
export class Hoops{
 constructor(campus,clock=Date.now){
  this.campus=campus;this.now=clock
  this.live=new Map();this.serial=0
 }
 snapshot(){return Array.from(this.live.values())}
 active(id){return this.snapshot().find(g=>g.ids.includes(id))}
 emit(g,clear=false){
  if(clear)this.live.delete(g.id)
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
 reset(g,kind){
  Object.assign(g,{kind,serial:++this.serial,turn:0,i:0,seq:0,charge:0,shot:null,
   results:list(g.ids.length,()=>[]),scores:g.ids.map(()=>0),votes:[],reason:'',
   until:this.now()+(kind==='duel'?25000:120000)})
  this.live.set(g.id,g);this.emit(g)
 }
 handle(p,m){
  const now=this.now(),c=byCourt.get(m.id)
  requireThat(c,'请选择场地')
  let g=this.live.get(c.id)
  const mine=this.active(p.id)
  if(m.op==='leave'){
   if(mine===g&&g)this.leave(p)
   return
  }
  if(['solo','open','join'].includes(m.op)){
   requireThat(!mine,'请先结束当前球局')
   requireThat(!p.seat&&p.pose.zone==='campus'&&c.u===p.pose.u&&dist(p.pose,c)<12,'请先到篮筐旁')
   if(m.op==='join'){
    requireThat(g?.kind==='open'&&g.serial===m.serial,'这一局已经有人加入或已结束')
    const rival=this.campus.people.get(g.ids[0])
    requireThat(rival&&!opposing(p,rival),'无法加入这一局')
    g.ids.push(p.id)
    this.reset(g,'duel')
   }else{
    requireThat(!g,'这个篮架正在使用，请换一个')
    this.reset({id:c.id,ids:[p.id]},m.op)
   }
   return
  }
  requireThat(g&&mine===g&&m.serial===g.serial,'这场球已经结束')
  if(m.op==='challenge'||m.op==='practice'){
   requireThat(g.ids.length===1&&!g.shot,'请在本球结束后切换模式')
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
  requireThat(['solo','duel'].includes(g.kind)&&!g.shot&&g.seq===m.seq&&g.ids[g.turn]===p.id,'还没轮到你出手')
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
  g.until=g.shot.at+Math.max(2350,Math.ceil(r.made*1000)+620)
  this.emit(g)
 }
 settle(g){
  const points=g.shot?.points||0
  g.scores[g.turn]+=points;g.results[g.turn].push(g.shot?points:-1)
  g.shot=null;g.charge=0;g.seq++
  if(g.kind==='solo'){
   g.i=(g.i+1)%3
   if(g.results[0].length>12)g.results[0].shift()
   g.until=this.now()+120000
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
   if(g.charge&&!g.shot&&now-g.charge>6500&&now<g.until){
    g.charge=0;this.emit(g)
   }
   if(now<g.until)continue
   if(g.shot||g.kind==='duel')this.settle(g)
   else this.emit(g,true)
  }
 }
}

import {CHALK,rooms,roomOf} from '../shared/rooms.mjs'
import {requireThat,text} from './validate.mjs'
import {choices,correct} from './sketch-words.mjs'
import {limiter} from './http.mjs'

const inRange=(n,limit)=>Number.isInteger(n)&&n>=0&&n<=limit
const maxPoints=9600,maxLines=170
const emptyFor=5*60*1000
const visible=(p,id)=>p.id===id||!p.blocked.has(id)
const pairOK=(a,b)=>a&&b&&visible(a,b.id)&&visible(b,a.id)
const durations={lobby:8*60000,pick:14000,draw:65000,reveal:6500,done:45000}
const allow=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max

// A room has a shared free board and, for a round only, a separate game board.
// No board content goes to SQLite, the global welcome message or an invitation.
export class Blackboard{
 constructor(school,clock=Date.now){
  this.school=school
  this.clock=clock
  this.live=new Map()
  this.count=0
  this.guesses=limiter(4,4000)
  this.actions=limiter(16,5000)
  this.reloads=limiter(5,10000)
 }
 sheet(){return {v:++this.count,lines:[],points:0,muted:new Map()}}
 readable(sheet,p,id){
  const muted=this.school.people.get(id)?.blocked||sheet.muted.get(id)
  return visible(p,id)&&!muted?.has(p.id)
 }
 prune(sheet){
  const owners=new Set(sheet.lines.map(a=>a.owner))
  for(const key of sheet.muted.keys())if(!owners.has(key))sheet.muted.delete(key)
 }
 active(r){return r.game?.sheet||r.free}
 location(p){return roomOf(p.pose)}
 users(r){return [...r.inside].filter(p=>this.school.people.get(p.id)===p)}
 // Only announce active games, with no answers, strokes, chat or identifiers.
 list(p){
  const games=[]
  for(const r of this.live.values()){
   const g=r.game
   if(g&&g.phase!=='done'&&this.canWatch(g,p))games.push([r.id,g.phase,g.players.length])
  }
  p.channel.send({t:'chalk',op:'list',games})
 }
 emit(r,message,owner){
  const data=JSON.stringify({t:'chalk',room:r.id,...message})
  for(const p of r.inside){
   if(owner&&!this.readable(this.active(r),p,owner)||r.game&&!this.canWatch(r.game,p))continue
   p.channel.raw(data)
  }
 }
 canWatch(g,p){return g.players.every(id=>pairOK(p,this.school.people.get(id)))}
 view(g,p){
  if(!g)return null
  if(!this.canWatch(g,p))return {phase:'hidden'}
  const {turn,phase,until,players,scores,no,solved,reason}=g
  const artist=players[turn]
  const data={phase,no,until,players,scores,turn,artist,solved,reason}
  if(phase==='pick'&&artist===p.id)data.choices=g.options.map(i=>i.word)
  if(phase==='draw'||phase==='reveal'||phase==='done'){
   if(g.answer){
    data.hint=g.answer.hint
    data.length=Array.from(g.answer.word).length
    if(phase!=='draw'||artist===p.id)data.answer=g.answer.word
    else if(this.clock()>=until-25000)data.initial=Array.from(g.answer.word)[0]
   }
   data.feed=g.feed.filter(({id})=>visible(p,id))
  }
  return data
 }
 send(r,p,full){
  const b=this.active(r)
  const game=this.view(r.game,p)
  const packet={t:'chalk',op:full?'sync':'state',room:r.id,v:b.v,game,now:this.clock()}
  if(full)packet.lines=game?.phase==='hidden'?[]:b.lines.filter(a=>this.readable(b,p,a.owner))
  p.channel.send(packet)
 }
 update(r,full=false){for(const p of r.inside)this.send(r,p,full)}
 watch(p,id){
  requireThat(this.reloads(p.id),'换教室太快了，请稍等')
  requireThat(rooms.has(id)&&this.location(p)===id,'请先回到这间教室')
  if(p.classKey&&p.classKey!==id)this.leave(p)
  let r=this.live.get(id)
  if(!r){
   r={id,inside:new Set(),free:this.sheet(),game:null,last:0}
   this.live.set(id,r)
  }
  p.classKey=id
  r.last=this.clock()
  r.inside.add(p)
  this.send(r,p,true)
 }
 move(p){
  if(p.classKey&&this.location(p)!==p.classKey)this.leave(p)
 }
 leave(p){
  const r=this.live.get(p.classKey)
  p.classKey=''
  if(!r)return
  r.inside.delete(p)
  if(!r.inside.size)r.last=this.clock()
  this.withdraw(r,p)
 }
 privacy(p,other){
  const r=this.live.get(p.classKey)
  for(const sheet of this.live.values()){
   if(!sheet.free.muted.has(p.id))continue
   sheet.free.muted.set(p.id,p.blocked)
   if(other&&sheet!==r&&sheet.inside.has(other))this.send(sheet,other,true)
  }
  if(!r)return
  if(r.game&&other&&r.game.players.includes(p.id)&&r.game.players.includes(other.id)&&!pairOK(p,other)){
   this.withdraw(r,p)
  }
  this.send(r,p,true)
  if(other&&r.inside.has(other))this.send(r,other,true)
 }
 withdraw(r,p){
  const g=r.game
  if(!g)return
  const idx=g.players.indexOf(p.id)
  if(idx<0)return
  if(g.phase==='lobby'){
   g.players.splice(idx,1)
   g.scores.splice(idx,1)
   if(!g.players.length)r.game=null
  }else if(g.phase==='done'&&g.players.length>1){
   g.players.splice(idx,1)
   g.scores.splice(idx,1)
   if(g.turn>idx)g.turn--
   if(g.turn>=g.players.length)g.turn=0
   g.feed=g.feed.filter(f=>f.id!==p.id)
  }else if(g.players.length>2){
   const active=idx===g.turn
   g.players.splice(idx,1);g.scores.splice(idx,1)
   if(idx<g.turn)g.turn--
   g.feed=g.feed.filter(f=>f.id!==p.id)
   if(active){
    g.turn--
    this.advance(r)
    return
   }
  }else{
   r.game=null
   if(g.phase!=='done')this.emit(r,{op:'tip',text:'参加人数不足，已回到自由黑板'})
  }
  this.update(r,true)
 }
 // Every line starts with its first packet. Only its owner can extend or remove it.
 ink(r,p,m){
  const {game:g}=r,b=this.active(r)
  requireThat(!g||g.phase==='draw'&&g.players[g.turn]===p.id&&this.clock()<g.until,'现在不能在这块黑板上写字')
  requireThat(m.v===b.v,'黑板已经换页')
  if(m.op==='undo'||m.op==='erase'){
   const all=m.op==='erase'
   const ids=[]
   for(let i=b.lines.length-1;i>=0;i--){
    const a=b.lines[i]
    if(a.owner!==p.id)continue
    ids.push(a.id);b.points-=a.xy.length/2
    b.lines.splice(i,1)
    if(!all)break
   }
   if(ids.length){this.prune(b);this.emit(r,{op:'remove',v:b.v,ids},p.id)}
   return
  }
  const {xy,c,size,n}=m
  const stamp=m.op==='label'
  requireThat(Array.isArray(xy)&&xy.length>=2&&xy.length<=96&&xy.length%2===0&&
   xy.every((v,i)=>inRange(v,i%2?CHALK.h:CHALK.w)),'笔迹超出黑板')
  requireThat(inRange(c,CHALK.colors.length-1)&&inRange(size,2)&&allow(n,1,2147483647),'请选择粉笔')
  if(stamp)requireThat(!g&&xy.length===2,'猜词时请用画笔')
  const total=xy.length/2
  let a
  if(m.more===true&&!stamp){
   a=b.lines.findLast(a=>a.owner===p.id)
   requireThat(a&&a.n===n&&!a.label&&a.c===c&&a.size===size&&a.xy.length+xy.length<=3000,'这一笔已经结束')
   a.xy.push(...xy)
  }else{
   a={id:++this.count,owner:p.id,n,c,size,xy:xy.slice()}
   if(stamp)a.label=text(m.label,CHALK.maxText,'板书')
   b.muted.set(p.id,p.blocked)
   b.lines.push(a)
  }
  b.points+=total
  const ids=[]
  while(b.lines.length>maxLines||b.points>maxPoints){
   const i=b.lines[0]===a?1:0,old=b.lines.splice(i,1)[0]
   ids.push(old.id);b.points-=old.xy.length/2
  }
  if(ids.length){this.prune(b);this.emit(r,{op:'remove',v:b.v,ids})}
  this.emit(r,m.more===true&&!stamp?{op:'more',v:b.v,id:a.id,xy}:{op:'ink',v:b.v,line:a},p.id)
 }
 phase(g,name){g.phase=name;g.no=++this.count;g.until=this.clock()+durations[name]}
 lobby(r,p){
  const g={players:[p.id],scores:[0],turn:0,solved:'',reason:'',feed:[],used:new Set(),sheet:this.sheet()}
  this.phase(g,'lobby');r.game=g
  this.update(r,true)
 }
 pick(r){
  const g=r.game
  this.phase(g,'pick')
  g.options=choices(g.used)
  g.answer=null;g.reason='';g.solved='';g.feed=[];g.sheet=this.sheet()
  this.update(r,true)
 }
 draw(r,k){
  const g=r.game
  g.answer=g.options[k]
  g.used.add(g.answer.word)
  this.phase(g,'draw')
  g.clue=false
  this.update(r)
 }
 reveal(r,reason,winner=''){
  const g=r.game
  this.phase(g,'reveal')
  g.reason=reason;g.solved=winner
  if(winner){g.scores[g.turn]+=2;g.scores[g.players.indexOf(winner)]+=3}
  this.update(r)
 }
 advance(r){
  const g=r.game
  if(g.turn+1<g.players.length){g.turn++;this.pick(r);return}
  this.phase(g,'done')
  g.turn=Math.max(0,g.players.length-1)
  this.update(r)
 }
 handle(p,m){
  const {op,room}=m
  if(op!=='line')requireThat(this.actions(p.id),'操作太快了，稍后再试')
  if(op==='list')return this.list(p)
  if(op==='watch')return this.watch(p,room)
  if(op==='unwatch'){if(room===p.classKey)this.leave(p);return}
  const r=this.live.get(room)
  requireThat(r&&r.inside.has(p)&&this.location(p)===room,'请先进入这间教室')
  if(op==='line'||op==='label'||op==='undo'||op==='erase')return this.ink(r,p,m)
  const g=r.game
  if(op==='new'){
   requireThat(!g,'这间教室已经有一场猜画了')
   return this.lobby(r,p)
  }
  requireThat(g&&this.canWatch(g,p),'这一局已结束或无法参加')
  const idx=g.players.indexOf(p.id),isArtist=idx===g.turn
  requireThat(g.no===m.no,'回合已变化，请稍后重试')
  if(op==='quit'){this.withdraw(r,p);return}
  if(op==='close'){
   requireThat(g.phase==='done'&&idx>=0||g.phase==='lobby'&&idx===0,'等本局结束后再收起')
   r.game=null;this.update(r,true);return
  }
  requireThat(this.clock()<g.until,'这一回合已结束')
  if(op==='join'){
   requireThat(g.phase==='lobby'&&idx<0&&g.players.length<8,'这局已经开始或已满员')
   g.players.push(p.id);g.scores.push(0)
   this.update(r);return
  }
  if(op==='play'){
   requireThat(idx===0&&g.phase==='lobby'&&g.players.length>=2,'至少两人加入后，由发起人开局')
   this.pick(r);return
  }
  if(op==='pick'){
   requireThat(g.phase==='pick'&&isArtist&&inRange(m.k,2),'请选择当前的词')
   this.draw(r,m.k);return
  }
  requireThat(g.phase==='draw'&&idx>=0,'还没有轮到你')
  if(op==='pass'){
   requireThat(isArtist,'只有画画的同学可以跳过')
   this.reveal(r,'skip');return
  }
  requireThat(!isArtist&&op==='guess','请让其他同学猜')
  requireThat(this.guesses(p.id),'猜得太快啦，稍等一下')
  const guess=text(m.text,18,'答案')
  if(correct(guess,g.answer.word)){this.reveal(r,'hit',p.id);return}
  g.feed.push({id:p.id,text:guess})
  if(g.feed.length>6)g.feed.shift()
  this.update(r)
 }
 tick(){
  const t=this.clock()
  for(const [id,r] of this.live){
   const g=r.game
   if(!r.inside.size&&t-r.last>=emptyFor){this.live.delete(id);continue}
   if(!g)continue
   if(g.phase==='draw'&&!g.clue&&g.until-t<=25000){g.clue=true;this.update(r)}
   if(t<g.until)continue
   if(g.phase==='pick')this.draw(r,0)
   else if(g.phase==='draw')this.reveal(r,'timeout')
   else if(g.phase==='reveal')this.advance(r)
   else {r.game=null;this.update(r,true)}
  }
 }
}

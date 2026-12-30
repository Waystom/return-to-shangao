import {requireThat as check,identifier} from './validate.mjs'
import {readyForBreak} from './breaks.mjs'
import {diningSeats,tableFor,atTable,insideRestaurant,inDiningRoom} from '../shared/restaurant.mjs'
import {isLunch,counterAt} from '../shared/lunch.mjs'
import {validQuestion,validOption,tableWait,showFor} from '../shared/table-talk.mjs'

const visible=(a,b)=>!!(a&&b&&!a.blocked.has(b.id)&&!b.blocked.has(a.id))
const blank=()=>({dish:-1,bites:0})
const seatOf=p=>diningSeats.get(p?.seat)
const atSame=(p,q)=>!!(seatOf(p)&&seatOf(p).table===seatOf(q)?.table&&visible(p,q))

export class Restaurant{
 constructor(school,now=Date.now){
  this.school=school
  this.now=now
  this.reserved=new Map()
  this.rounds=new Map()
  this.returning=new Map()
  this.serial=0
 }
 state(p){
  return {id:p.id,seat:seatOf(p)?.id||'',...(p.lunch||blank())}
 }
 greeting(p){
  const list=[]
  const back=this.returning.get(p.id)
  this.returning.delete(p.id)
  if(back&&back.until>this.now()&&insideRestaurant(p.pose)){
   p.lunch=back.lunch
  }
  for(const who of this.school.people.values()){
   if((who.lunch||seatOf(who))&&visible(p,who))list.push(this.state(who))
  }
  return list.length?{meals:list}:{}
 }
 publish(p,op,extra={}){
  if(this.school.people.get(p.id)!==p)return
  this.school.broadcast({t:'lunch',op,...this.state(p),...extra},q=>visible(p,q))
 }
 leave(p){
  // Never hold an empty seat while the player is offline. A brief socket
  // reconnect with the same identity can recover its tray in the aisle.
  if(p.lunch&&insideRestaurant(p.safe)){
   if(this.returning.size>=128)this.returning.delete(this.returning.keys().next().value)
   this.returning.set(p.id,{until:this.now()+25000,lunch:p.lunch})
  }
  delete p.lunch
 }
 participants(table){
  return table.seats.map(s=>this.reserved.get(s.id)).filter(Boolean)
 }
 tick(){
  const now=this.now()
  for(const [id,r] of this.rounds)if(now>=r.until){
   if(!r.done&&r.answers.size){this.open(r);continue}
   this.end(r)
  }
  for(const [id,obj] of this.returning)if(obj.until<=now)this.returning.delete(id)
  for(const p of this.school.people.values())if(p.lunch)this.move(p)
 }
 move(p){
  if(!p.lunch)return
  if(!insideRestaurant(p.pose)||p.cycle||p.bird||p.hunt){
   delete p.lunch
   this.publish(p,'clear')
  }
 }
 // Called after the campus has relinquished the sit pose.
 release(p,seat){
  if(this.reserved.get(seat.id)!==p)return
  this.reserved.delete(seat.id)
  delete p.oldDiningSeat
  this.publish(p,'rise')
  const r=this.rounds.get(seat.table)
  if(!r)return
  if(r.host===p)return this.end(r)
  r.answers.delete(p)
  this.refresh(r)
 }
 privacy(p,other){
  if(!other)return
  for(const [from,to] of [[p,other],[other,p]]){
   if(from.lunch||seatOf(from)){
    const next=visible(from,to)?this.state(from):{id:from.id,seat:'',...blank()}
    to.channel.send({t:'lunch',op:'sync',...next})
   }
  }
  const table=tableFor(p.seat)
  const r=table&&this.rounds.get(table.id)
  if(!r||table!==tableFor(other.seat))return
  if(!visible(p,other)){
   if(r.host===p||r.host===other){
    const peer=r.host===p?other:p
    r.answers.delete(peer)
    this.tell(peer,null)
   }
  }
  this.refresh(r)
 }
 seat(p,id){
  const s=diningSeats.get(identifier(id)),t=s&&tableFor(s.id)
  check(t&&atTable(p.pose,t),'请走到这张餐桌旁再入座')
  check(!this.reserved.has(s.id),'这个座位刚有人坐下了，再选一个吧')
  const old=seatOf(p)
  if(old){
   // Same table, same person, same round. Never publish a transient
   // empty table or let a lost race remove the previous seat.
   check(old.table===s.table&&this.reserved.get(old.id)===p,'请先从原来的餐桌起身')
   this.reserved.delete(old.id)
   p.oldDiningSeat=old
  }else{
   readyForBreak(this.school,p)
   check(!['jump','sit'].includes(p.pose.action),'请先站稳')
   this.school.gestures.leave(p)
  }
  this.reserved.set(s.id,p)
  p.sittingFrom=this.now()
  p.seat=s.id
  p.pose={...p.pose,x:s.x,y:s.y,z:s.z,yaw:s.yaw,pitch:s.pitch,u:s.u,action:'sit'}
  this.school.changed.add(p)
  this.publish(p,'seat',{changed:!!old})
  this.refresh(this.rounds.get(s.table))
 }
 tell(q,r){
  const send=data=>q.channel.send({t:'tableTalk',...data})
  if(!r||!atSame(q,r.host))return send({round:null})
  const ids=[]
  const guesses=[]
  for(const [peer,a] of r.answers){
   if(!atSame(q,peer))continue
   ids.push(peer.id)
   if(r.done)guesses.push([peer.id,a])
  }
  // Before reveal even the raw frames contain no other participant's
  // vote. Players at other tables never receive the prompt.
  send({round:{id:r.id,table:r.table.id,host:r.host.id,q:r.q,ids,
   left:Math.max(0,r.until-this.now()),mine:r.host===q?r.correct:r.answers.get(q)??-1,
   ...(r.done?{answer:r.correct,guesses}:{})}})
 }
 update(r){
  for(const player of this.participants(r.table))this.tell(player,r)
 }
 open(r){
  r.done=true
  r.until=this.now()+showFor
  this.update(r)
 }
 end(r){
  this.rounds.delete(r.table.id)
  for(const player of this.participants(r.table))this.tell(player,null)
 }
 refresh(r){
  if(!r)return
  if(!r.done&&r.answers.size&&this.participants(r.table).every(
   p=>p===r.host||!visible(p,r.host)||r.answers.has(p)
  ))return this.open(r)
  this.update(r)
 }

 talk(p,m,table){
  const now=this.now()
  let r=this.rounds.get(table.id)
  if(r&&r.until<=now){
   if(!r.done&&r.answers.size){this.open(r);return}
   this.end(r);r=null
  }
  if(m.op==='ask'){
   check(!r||r.done,'桌上已有一道题')
   check(validQuestion(m.q)&&validOption(m.choice),'请选择题目和自己的答案')
   r={table,id:++this.serial,host:p,q:m.q,correct:m.choice,answers:new Map(),until:now+tableWait,done:false}
   this.rounds.set(table.id,r)
   this.update(r)
   return
  }
  check(r&&r.id===m.round&&atSame(p,r.host),'本题已结束，换一道试试')
  if(m.op==='guess'){
   check(!r.done&&p!==r.host&&!r.answers.has(p),'本题你已选过了')
   check(validOption(m.choice),'请选择一个答案')
   r.answers.set(p,m.choice)
   this.refresh(r)
   return
  }
  check(r.host===p,'请等出题的同学揭晓')
  if(m.op==='reveal'){
   check(r.answers.size&&!r.done,'等同桌猜一猜吧')
   this.open(r)
  }else if(m.op==='cancel'){
   this.end(r)
  }else check(false,'不支持这项操作')
 }
 handle(p,m){
  const op=m.op
  if(op==='seat')return this.seat(p,m.id)
  const seat=seatOf(p)
  if(op==='rise'){
   if(seat){
    check(seat.id===m.id,'座位已经变了')
    this.school.release(p)
   }
   return
  }
  if(op==='clear'){
   if(!p.lunch)return
   delete p.lunch
   this.publish(p,op)
   return
  }
  check(inDiningRoom(p.pose),'请进入餐厅再操作')
  if(op==='take'){
   const window=counterAt(p.pose)
   check(window>=0&&window<7&&!p.seat&&p.pose.action!=='jump','请在打饭窗口前站稳')
   check(isLunch(m.dish),'请重新配一份餐')
   this.school.gestures.leave(p)
   p.lunch={dish:m.dish,bites:0}
   this.publish(p,op,{window})
   return
  }
  if(op==='return'){
   check(p.lunch&&counterAt(p.pose)===7&&!p.seat,'请到 08 号餐具回收口')
   delete p.lunch
   this.publish(p,op)
   return
  }
  check(seat,'请在餐桌边坐下')
  if(op==='bite'){
   check(p.lunch&&validOption(m.slot)&&p.lunch.dish===m.dish,'盘子里还有别的菜')
   const bit=1<<m.slot
   check(!(p.lunch.bites&bit),'这一份已经吃完了')
   p.lunch.bites|=bit
   this.publish(p,op,{slot:m.slot})
   return
  }
  if(op==='same'){
   const friend=this.school.people.get(identifier(m.id))
   check(friend&&friend!==p&&atSame(p,friend)&&friend.lunch,'等同桌端上餐盘再试吧')
   check(!p.lunch||p.lunch.bites===7,'先吃完这一盘吧')
   p.lunch={dish:friend.lunch.dish,bites:0}
   this.publish(p,op)
   return
  }
  if(['ask','guess','reveal','cancel'].includes(op))return this.talk(p,m,tableFor(seat.id))
  check(false,'不支持这项操作')
 }
}

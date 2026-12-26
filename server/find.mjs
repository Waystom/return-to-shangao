import {randomBytes} from 'node:crypto'
import {requireThat} from './validate.mjs'
import {limiter} from './http.mjs'
import {isRoute,tripCode} from '../shared/itinerary.mjs'
import {rooms} from '../shared/rooms.mjs'
import {evaluatePick,validPick} from '../shared/listen.mjs'
import {isRoom,findDeck,evaluatePin,sumPoints,inChart,jerseys,limit} from '../shared/find.mjs'

// Independent, ephemeral tables. Each link is a shared set of five photos or sounds.
// A visitor sees the others' scores but receives only their own markers.
const keep=2*3600000
export class FindTables{
 constructor(capacity,clock=Date.now){
  this.tables=new Map()
  this.count=0;this.capacity=capacity;this.clock=clock
  this.admit=limiter(Math.max(90,capacity*2),60000)
 }
 join(m,send,addr){
  const trip=tripCode(m.code)
  requireThat(m.op==='join'&&(trip?isRoute(m.stops):isRoom(m.code)&&m.stops===undefined),'这份同学局邀请无效')
  requireThat(this.count<this.capacity,'同学局人数已满，可以先单人玩')
  requireThat(this.admit(addr),'加入太频繁，请稍后再试')
  const code=m.code,now=this.clock()
  let table=this.tables.get(code)
  if(!table||now-table.last>=(trip?120000:keep)&&!table.sitting){
   if(table)this.tables.delete(code)
   requireThat(this.tables.size<256,'现在开局的人很多，可以先单人玩')
   table={...(trip?{stops:[...m.stops]}:{deck:findDeck(code)}),seats:new Map(),last:now,sitting:0}
   this.tables.set(code,table)
  }
  if(trip)requireThat(table.stops.join('.')===m.stops.join('.'),'路线有变化，请同学重新发邀请')
  let seat=null
  if(m.key!==undefined){
   requireThat(typeof m.key==='string'&&/^[\w-]{24}$/.test(m.key),'请重新加入')
   for(const p of table.seats.values())if(p.key===m.key){seat=p;break}
   requireThat(!seat?.send,'你正在另一页玩这一局，请先关闭那一页')
  }
  if(!seat){
   let index=0
   while(table.seats.has(index))index++
   requireThat(index<jerseys.length,'这局已满 8 人，请另开一局')
   seat={index,...(trip?{at:0,marks:0,paired:0}:{}),key:randomBytes(18).toString('base64url'),rows:[],hint:false,send:null,seen:now}
   table.seats.set(index,seat)
  }
  seat.send=send;table.last=now;table.sitting++;this.count++
  if(trip&&Number.isInteger(m.at)&&m.at>=0&&m.at<table.stops.length)seat.at=m.at
  const session={table,seat,send,code,pace:trip?limiter(18,4000):limiter(12,5000)}
  this.sync(session,'welcome')
  return session
 }
 sync({table,seat,code},op){
  if(table.stops){
   // Publish only occupied colour slots, the chosen photo and stamps.
   const here=[...table.seats.values()].filter(p=>p.send)
   const people=here.map(p=>({i:p.index,at:p.at,marks:p.marks}))
   for(const p of here){
    const bit=1<<p.at
    if((p.marks&bit)&&here.some(q=>q!==p&&q.at===p.at&&(q.marks&bit)))p.paired|=bit
    const welcome=p===seat&&op==='welcome'
    p.send({t:'find',op:welcome?'welcome':'peers',code,people,paired:p.paired,...(welcome?{me:p.index,key:p.key}:{})})
   }
   return
  }
  const people=[...table.seats.values()].map(p=>({i:p.index,n:p.rows.length,score:sumPoints(p.rows),online:!!p.send}))
  for(const p of table.seats.values())if(p.send){
   const direct=p===seat&&op
   const gather=table.gather&&p.rows.length===limit?{gather:table.gather}:{}
   p.send({t:'find',op:direct||'peers',code,people,...gather,...(direct?{me:p.index,rows:p.rows,hint:p.hint,...(op==='welcome'?{key:p.key}:{})}:{})})
  }
 }
 leave(session,depart=false){
  const {table,seat,send}=session
  if(send!==seat.send)return
  seat.send=null;seat.seen=table.last=this.clock()
  table.sitting--;this.count--
  if(depart&&table.stops)table.seats.delete(seat.index)
  this.sync(session)
 }
 handle(session,m){
  const {seat,table}=session
  requireThat(m.t==='find'&&session.send===seat.send&&session.pace('pin'),'请稍后再试')
  if(table.stops){
   const {op,at}=m
   requireThat((op==='page'||op==='stamp'||op==='remember')&&Number.isInteger(at)&&at>=0&&at<table.stops.length,'无法识别这一站')
   // Replaying an offline stamp does not move the visitor past other players.
   if(op!=='remember')seat.at=at
   if(op!=='page')seat.marks|=1<<at
   table.last=this.clock()
   this.sync(session);return
  }
  const n=seat.rows.length
  if(m.op==='ping'){this.sync(session,'state');return}
  if(m.op==='gather'){
   requireThat(n===limit&&m.round===limit&&rooms.has(m.room),'答完五题再选择集合教室')
   // First confirmed classroom wins, including simultaneous choices. No account,
   // automatic world join or player position is linked to a quiz table.
   table.gather??={room:m.room,i:seat.index}
   table.last=this.clock()
   this.sync(session,'gather');return
  }
  requireThat(m.round===n&&n<limit,'题目已经变化，请重新确认')
  if(m.op==='hint'){
   requireThat(!seat.hint,'已经用过提示')
   seat.hint=true
  }else if(table.deck[n].sound){
   requireThat(m.op==='pick'&&validPick(m.pick),'请先选择一个地点')
   seat.rows.push(evaluatePick(table.deck[n],m.pick,seat.hint))
   seat.hint=false
  }else{
   requireThat(m.op==='pin'&&inChart(m.x,m.y),'请在地图上点一个位置')
   seat.rows.push(evaluatePin(table.deck[n],m.x,m.y,seat.hint))
   seat.hint=false
  }
  table.last=this.clock()
  this.sync(session,m.op)
 }
 tick(){
  const now=this.clock()
  for(const [code,table] of this.tables){
   if(!table.sitting&&now-table.last>=(table.stops?120000:keep)){this.tables.delete(code);continue}
   for(const [i,seat]of table.seats){
    if(!seat.send&&!seat.rows.length&&now-seat.seen>120000)table.seats.delete(i)
   }
  }
 }
}

import {randomBytes} from 'node:crypto'

// Tab-only guest continuity. Keep secrets separate from players, channels,
// profile spreads, the DB and activity invitations. One key per connection.
function snapshot(p){
 const {id,name,look,day,balance,bag,held,blocked}=p
 return {id,name,look,day,balance,bag:{...bag},held,blocked:new Map(blocked),
  pose:{...p.safe},guest:true,expires:Infinity,token:''}
}
export class GuestPasses {
 constructor(now=Date.now){
  this.now=now
  this.live=new WeakMap()
  this.waiting=new Map()
 }
 issue(p){
  if(!p.guest)return
  const key=randomBytes(24).toString('base64url')
  this.live.set(p,key)
  return key
 }
 forget(p){this.live.delete(p)}
 drop(p){
  const key=this.live.get(p)
  if(!key)return
  this.live.delete(p)
  if(this.waiting.size>=128)this.waiting.delete(this.waiting.keys().next().value)
  this.waiting.set(key,{until:this.now()+25000,student:snapshot(p)})
 }
 expire(){
  const now=this.now()
  for(const [k,e] of this.waiting)if(e.until<=now)this.waiting.delete(k)
 }
 retained(key){
  return typeof key==='string'&&key.length===32&&(this.waiting.get(key)?.until??0)>this.now()
 }
 active(key,people){
  if(typeof key!=='string'||key.length!==32)return
  for(const person of people.values())if(this.live.get(person)===key)return person
 }
 // Only called synchronously after ordinary guest validation and capacity checks.
 claim(key,people){
  if(typeof key!=='string'||key.length!==32)return
  const entry=this.waiting.get(key)
  if(entry){
   this.waiting.delete(key)
   if(entry.until>this.now())return entry.student
   return
  }
  const p=this.active(key,people)
  if(p){
   this.live.delete(p)
   return snapshot(p)
  }
 }
}

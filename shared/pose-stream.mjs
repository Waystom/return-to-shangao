// Opt-in, server -> browser movement only. All other messages stay JSON.
// Every packet contains absolute position, angles, zone, action and floor.
// The ordered WebSocket is the only lifetime of a slot or a place cache.
// Never use a slot as an account, a permission or a persistent identifier.
export const poseVersion=1
const actions=['idle','walk','run','jump','crouch','wave','sit']
const utf8=new TextEncoder(),text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const milli=n=>Math.round(n*1000)
function check(ok){if(!ok)throw Error('无效的位置消息')}
const validSlot=s=>Number.isInteger(s)&&s>=0&&s<=127

// Wire accuracy is identical to the legacy JSON packet, including unrounded
// stair levels. Encode each moving player at most once per simulation tick.
export function poseRecord(slot,p){
 const action=actions.indexOf(p.action)
 check(validSlot(slot)&&action>=0)
 const level=Number.isInteger(p.u)&&p.u>=0&&p.u<7?p.u:7
 const data=new Uint8Array(level===7?28:20),view=new DataView(data.buffer)
 data[0]=slot;data[1]=action+(p.zone==='street'?8:0)+(level<<5)
 view.setInt32(2,milli(p.x),true);view.setInt32(6,milli(p.y),true)
 view.setInt32(10,milli(p.z),true);view.setInt32(14,milli(p.yaw),true)
 view.setInt16(18,milli(p.pitch),true)
 if(level===7)view.setFloat64(20,p.u,true)
 let extended
 const place=p.place||''
 return addLabel=>{
  if(!addLabel)return data
  if(!extended){
   const tag=utf8.encode(place)
   check(tag.length<=192)
   extended=new Uint8Array(data.length+tag.length+1)
   extended.set(data);extended[1]|=16;extended[data.length]=tag.length
   extended.set(tag,data.length+1)
  }
  return extended
 }
}
export function poseBatch(records){
 check(records.length>0&&records.length<=128)
 const out=new Uint8Array(4+records.reduce((n,r)=>n+r.length,0))
 out.set([83,71,poseVersion,records.length])
 let pos=4
 for(const r of records){out.set(r,pos);pos+=r.length}
 return out
}
export class PoseStream{
 constructor(){
  this.slots=[]
 }
 event(m){
  if(m.t==='welcome'){
   this.slots=[]
   if(m.poseStream?.version!==poseVersion)return
   for(const [slot,id] of m.poseStream.slots)this.set(slot,id)
  }else if(m.t==='player'&&m.slot!=null)this.set(m.slot,m.player.id)
  else if(m.t==='leave'){
   const j=this.slots.findIndex(item=>item?.id===m.id)
   if(j!==-1)this.slots[j]=null
  }
 }
 set(slot,id){
  check(validSlot(slot)&&typeof id==='string'&&id.length>0)
  if(this.slots[slot]?.id!==id)this.slots[slot]={id}
 }
 read(buffer){
  const a=ArrayBuffer.isView(buffer)?new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength):new Uint8Array(buffer)
  const v=new DataView(a.buffer,a.byteOffset,a.byteLength)
  check(a[0]===83&&a[1]===71&&a[2]===poseVersion&&a[3]&&a[3]<=128)
  const poses=[]
  let i=4
  for(let j=0;j<a[3];j++){
   check(i+20<=a.length)
   const entry=this.slots[a[i]],f=a[i+1],level=f>>5
   check(entry&&actions[f&7])
   const x=v.getInt32(i+2,true)/1000,y=v.getInt32(i+6,true)/1000,z=v.getInt32(i+10,true)/1000
   const yaw=v.getInt32(i+14,true)/1000,pitch=v.getInt16(i+18,true)/1000
   i+=20
   let u=level
   if(level===7){u=v.getFloat64(i,true);i+=8;check(Number.isFinite(u))}
   if(f&16){
    const n=a[i++]
    check(n<=192&&i+n<=a.length)
    entry.place=text.decode(a.subarray(i,i+n));i+=n
   }
   check(entry.place!==undefined)
   poses.push({id:entry.id,x,y,z,u,yaw,pitch,zone:(f&8)?'street':'campus',action:actions[f&7],place:entry.place})
  }
  check(i===a.length)
  return {t:'poses',poses}
 }
}

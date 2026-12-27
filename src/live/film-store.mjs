// A roll belongs to THIS browser. Keep the thumbnail apart from the JPEG so a
// phone need only decode one full frame. No eviction, uploads or ID guessing.
import {asLens,validMoment} from '../../shared/moment.mjs'
export const rollLimit=36
const name='sg-north-campus-film'
const metadata='frames',originals='jpeg'
let opening
function connect(){
 if(opening)return opening
 opening=new Promise((ok,no)=>{
  const request=indexedDB.open(name,1)
  let stopped=false
  request.onupgradeneeded=()=>{
   const db=request.result
   const meta=db.createObjectStore(metadata,{keyPath:['owner','id']})
   meta.createIndex('byStudent','owner')
   db.createObjectStore(originals)
  }
  request.onerror=()=>no(request.error)
  request.onblocked=()=>{stopped=true;no(Error('blocked'))}
  request.onsuccess=()=>{
   const db=request.result
   if(stopped){db.close();return}
   db.onversionchange=()=>{opening=null;db.close()}
   db.onclose=()=>{opening=null}
   ok(db)
  }
 })
 opening.catch(()=>{opening=null})
 return opening
}
export const rollOwner=s=>s.guest?'visitor':s.id
export function validFrame(p){
 return !!p&&['campus','street'].includes(p.zone)&&typeof p.place==='string'&&p.place.length<=96&&
  [p.x,p.y,p.z,p.yaw,p.pitch,p.u].every(Number.isFinite)&&
  validMoment(p.moment)&&!!asLens(p.moment.lens)
}
function jpeg(blob){return blob instanceof Blob&&blob.type==='image/jpeg'&&blob.size>0}
async function transaction(write,work){
 const db=await connect()
 return new Promise((ok,no)=>{
  const t=db.transaction([metadata,originals],write?'readwrite':'readonly')
  let answer
  t.oncomplete=()=>ok(answer)
  t.onabort=()=>no(t.error||Error('aborted'))
  work(t.objectStore(metadata),t.objectStore(originals),a=>{answer=a})
 })
}
export function listFilm(owner){
 return transaction(false,(meta,_,save)=>{
  const request=meta.index('byStudent').getAll(owner)
  request.onsuccess=()=>save(request.result.filter(r=>r.owner===owner&&jpeg(r.thumb)&&validFrame(r.pose)&&Number.isFinite(r.date)).sort((a,b)=>b.date-a.date))
 })
}
export function openFilm(owner,id){
 return transaction(false,(_,bin,save)=>{
  const request=bin.get([owner,id])
  request.onsuccess=()=>save(jpeg(request.result)?request.result:null)
 })
}
export function saveFilm(owner,{id,date,pose,thumb,blob}){
 if(!owner||!id||!validFrame(pose)||!jpeg(blob)||!jpeg(thumb))throw Error('invalid')
 // Count and insert share the transaction, even across two active tabs.
 return transaction(true,(meta,bin,save)=>{
  const count=meta.index('byStudent').count(owner)
  count.onsuccess=()=>{
   if(count.result>=rollLimit)return save(false)
   meta.add({owner,id,date,pose,thumb});bin.add(blob,[owner,id]);save(true)
  }
 })
}
export function removeFilm(owner,id){
 return transaction(true,(meta,bin,done)=>{
  meta.delete([owner,id]);bin.delete([owner,id]);done(true)
 })
}
export function nextFrame(){
 const parts=crypto.getRandomValues(new Uint32Array(3))
 return Array.from(parts,n=>n.toString(36)).join('-')
}

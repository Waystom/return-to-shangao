import {queueKey} from '../shared/pickup-games.mjs'
const publicViewer={blocked:new Map(),id:Symbol('visitor')}

// The public HTTP response must never contain the private invitation code,
// host name, roster, remaining reconnect window or closed game history.
export function pickupBoard(school,player=publicViewer){
 const slots=new Map()
 for(const room of [...school.hunts.directory(player),...school.shuttles.directory(player),...(school.races?.directory(player)||[]),...(school.air?.directory(player)||[])]){
  const id=queueKey(room)
  const line=slots.get(id)||{id,count:0,largest:0}
  line.largest=Math.max(room.size||1,line.largest)
  line.count++;slots.set(id,line)
 }
 return [...slots.values()]
}
export function choosePickup(directory,key){
 let best
 // Prefer the most populated lobby. Stable iteration gives the oldest
 // request priority when several rooms are waiting with the same size.
 for(const row of directory)if(queueKey(row)===key&&(!best||row.size>best.size))best=row
 return best
}

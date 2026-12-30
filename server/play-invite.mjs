import {gameOption,queueKey} from '../shared/pickup-games.mjs'
import {publicKey,limit} from '../shared/track.mjs'
import {away} from './breaks.mjs'

// A call conveys a game name, never a reusable link. Re-evaluate the slot
// against the *same* invitation before admission. Link resets invalidate it.
export function playSlot(host,peer,now){
 if(!host||!peer||host===peer||away(peer)||peer.runner||peer.cycle||peer.quietCalls||
    peer.blocked.has(host.id)||host.blocked.has(peer.id))return
 if(host.runner){
  const a=host.runner,g=a.g
  if(a.p===host&&g.phase==='lobby'&&g.code&&g.group.length<limit(g.mode)&&
   g.group.every(m=>m.id!==peer.id&&!m.blocks.has(peer.id)&&!peer.blocked.has(m.id)))
   return {game:publicKey(g.mode),t:'race',code:g.code,round:g.id}
  return
 }
 if(host.gliding){
  const a=host.gliding,g=a.g
  if(g.members.length===1&&a.p===host&&g.code&&g.paused==null)
   return {game:'fly',t:'fly',code:g.code,round:g.id}
  return
 }
 if(host.cycle){
  const g=host.cycle.g
  if(g.people.length===1&&g.code&&g.people[0].p===host)
   return {game:'bike',t:'ride',code:g.code}
  return
 }
 const slot=host.hunt||host.bird,g=slot?.g
 if(!g||g.solo||g.phase!=='lobby'||g.until<=now||slot.p!==host)return
 const game=host.bird?g.style:queueKey({team:g.team,arena:g.id}),option=gameOption(game)
 if(!option||g.group.length>=option.max||
   g.group.some(({profile})=>profile.id===peer.id||profile.blocked.has(peer.id)||peer.blocked.has(profile.id)))return
 return {game,t:option.sport,code:g.code,round:g.round}
}

export function enterSlot(school,slot,p){
 const option=gameOption(slot.game),msg={op:'join',code:slot.code}
 if(slot.t==='race')return school.races.handle(p,msg)
 if(slot.t==='fly')return school.air.handle(p,msg)
 if(slot.t==='ride')return school.rides.handle(p,msg)
 if(slot.t==='bird')return school.shuttles.handle(p,{...msg,style:option.style})
 return school.hunts.handle(p,{...msg,arena:option.arena,team:option.team})
}

import {gameOption} from '../../shared/pickup-games.mjs'
import {cycleTrip} from './cycle.mjs'
import {hideAndSeek} from './hunt.mjs'
import {playBadminton} from './shuttle.mjs'

// Share the entry point, motion lock and one return position per activity.
// Only the live game may render, capture input or own the public pose lock.
export function breaks(api,s,ui,motion,enter){
 const hunt=hideAndSeek(api,s,ui,motion,enter)
 const bird=playBadminton(api,s,ui,motion,enter)
 const bike=cycleTrip(api,s,ui,motion,enter)
 const selected=()=>bike.inGame||bike.showing||bike.pending?bike:bird.inGame||bird.showing||bird.pending?bird:hunt
 return {
  setup(scene){hunt.setup(scene);bird.setup(scene)},
  get inGame(){return hunt.inGame||bird.inGame||bike.inGame},
  get active(){return hunt.active||bird.active||bike.inGame},
  get pending(){return hunt.pending||bird.pending||bike.pending},
  get speed(){return bird.inGame||bike.inGame?0:hunt.speed},
  get showing(){return hunt.showing||bird.showing||bike.showing},
  get view(){return selected().view},
  permits:(x,y)=>!bike.inGame&&!bird.inGame&&hunt.permits(x,y),
  match:(v,host)=>(v.sport==='bird'?bird:hunt).match(v,host),
  visit(game,id){
   const v=gameOption(game)
   const target=game==='bike'?bike:v?.sport==='bird'?bird:v?.sport==='hunt'?hunt:null
   if(target)target.visit(id)
  },
  nearbyRide:()=>bike.nearby(),
  offer:()=>bike.offer()||bird.offer()||hunt.offer(),arrived:()=>bike.arrived()||bird.arrived()||hunt.arrived(),
  event:msg=>bike.event(msg)||bird.event(msg)||hunt.event(msg),
  keyboard:e=>selected().keyboard(e),
  tick:(p,frameStamp)=>selected().tick(p,frameStamp),
  leave:()=>selected().leave(),discard:()=>selected().discard(),
  camera:cam=>bike.inGame?bike.camera(cam):bird.active&&bird.camera(cam),
  ...(__LOCAL_TEST__?{bird,bike}:null)
 }
}

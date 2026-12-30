import {badge,guestText,placeNames} from './nametags.mjs'
import {glowMist} from './student-glow.mjs'
import {lunchArt,eating} from './lunch-art.mjs'
import {T} from '../vendor/district117.mjs'
import {clearLights,lightBicycle} from '../lane-light.mjs'
import {traceWalk,clearPrints} from './footprints.mjs'
import {placeStories} from './story-marker.mjs'
import {castPeople,noPeople} from './student-shadow.mjs'
import {envelopeMarker} from './envelope.mjs'
import {createStudent} from './student.mjs'
import {goods,distance} from './session.mjs'

const TAU=2*Math.PI, lerp=(a,b,k)=>a+(b-a)*k
function texture(c){
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
function label(text,type='player'){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 const size=type==='chat'?40:38
 const list=Array.from(text.replace(/[\u0000-\u001f]/g,' '))
 if(list.length>17)text=list.slice(0,16).join('')+'…'
 const font='bold '+size+'px "Noto Sans CJK SC",sans-serif'
 g.font=font;c.width=Math.ceil(g.measureText(text).width)+60;c.height=78
 g.font=font
 g.beginPath();g.roundRect(2,2,c.width-4,c.height-4,20)
 g.fillStyle=type==='chat'?'#fff9eaff':type==='story'?'#ffe8aeed':'#072f30e6';g.fill()
 g.strokeStyle='#ffffff87';g.lineWidth=2;g.stroke()
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=type==='player'?'#fff8ea':'#0a3935';g.fillText(text,c.width/2,39)
 const o=new T.Sprite(new T.SpriteMaterial({map:texture(c),transparent:true,depthWrite:false,toneMapped:false}))
 o.layers.set(12);o.userData.ratio=c.width/78;o.renderOrder=5
 return o
}
function placeLabel(o,x,y,z,d,boost=1){
 const h=Math.max(.13,Math.min(1.18,.047*d))*boost
 o.scale.set(h*o.userData.ratio,h,1)
 o.position.set(x,z,-y)
 return h
}
function clear(o){
 if(!o)return
 o.removeFromParent()
 o.traverse(b=>{if(!b.isSprite)b.geometry?.dispose();b.material?.map?.dispose();b.material?.dispose()})
}
function stamp(){
 const c=document.createElement('canvas');c.width=c.height=80
 const g=c.getContext('2d'),r=g.createRadialGradient(40,40,0,40,40,40)
 r.addColorStop(0,'rgba(18,21,24,.73)');r.addColorStop(.46,'rgba(20,23,23,.48)');r.addColorStop(1,'rgba(10,25,27,0)')
 g.fillStyle=r;g.fillRect(0,0,80,80)
 return texture(c)
}
const shadow=stamp()
function shade(){
 const o=new T.Mesh(new T.PlaneGeometry(1.04,.88),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 o.rotation.x=-Math.PI/2;return o
}
function parcel(key){
 const group=new T.Group()
 function add(geo,c,y,metalness=0){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.46,metalness}))
  m.position.y=y;group.add(m);return m
 }
 const cyl=(r,h,c,y,r2=r)=>add(new T.CylinderGeometry(r,r2,h,18),c,y)
 if(key==='book'){
  add(new T.BoxGeometry(.162,.02,.224),0xf9edca,.014)
  for(const y of [.002,.026])add(new T.BoxGeometry(.166,.004,.226),0x31745e,y)
  add(new T.BoxGeometry(.1,.001,.042),0xffe4ab,.0287).position.z=-.042
 }else if(key==='bread'){
  add(new T.SphereGeometry(.074,18,12),0xd49443,.046).scale.set(1,.65,1.26)
  for(let i=-1;i<2;i++)add(new T.SphereGeometry(.036,12,8),0xffd588,.088).scale.set(1,.13,.28),group.children.at(-1).position.z=.032*i
 }else{
  const water=key==='water'
  cyl(.04,.167,water?0xb4d5ee:0xd79932,.0835)
  cyl(.041,.076,water?0x3b81bb:0x3e844a,.089)
  cyl(.019,.036,water?0xe9f6fc:0xe8b862,.185,.04)
  cyl(.022,.023,water?0x2756ac:0xe85926,.214)
  cyl(.0416,.008,0xffffd9,.065)
 }
 return group
}
export function createActors(scene,cam,s,worldmat){
 let supper=null
 // UI badges and the first-person prop belong to the main camera only.
 cam.layers.enable(12)
 const root=new T.Group();scene.add(root)
 const mail=envelopeMarker(root)
 const active=new Map(),clues=new Map(),packs=new Map(),chats=new Map()
 const bodies=new T.Scene();root.add(bodies)
 const shadowPass=castPeople(bodies,active)
 let glowAir
 let heldModel,holding='',time=0,shown=true
 function subtitle(id,text){chats.set(id,{text,until:performance.now()+5200})}
 function reset(k){
  const a=active.get(k);if(!a)return
  a.doll.group.removeFromParent();a.doll.dispose();clear(a.tag);clear(a.say)
  a.shade.removeFromParent();a.shade.geometry.dispose();a.shade.material.dispose()
  active.delete(k)
 }
 function hide(){
  clearLights();clearPrints();root.visible=false;shown=false;scene.userData.waterBodies=''
  if(heldModel)heldModel.visible=false
  supper?.begin()
  glowAir?.clear()
 }
 function step(dt,here,third,hidden,labels,portrait,shooters){
  if(hidden){hide();return false}
  clearLights();root.visible=true;shown=true;time+=dt
  if(s.runActors||s.huntActors||s.rideActors||shooters?.clipActor||portrait)clearPrints()
  else traceWalk(here,dt)
  const now=performance.now()
  const serve=s.meals?.size&&!s.huntActors&&!s.rideActors&&!portrait?.samples&&!portrait?.desks&&!shooters?.clipActor&&worldmat
  if(serve&&!supper)supper=lunchArt(root,cam,worldmat)
  supper?.begin()
  glowAir?.clear()
  const rank=p=>s.runActors?.has(p.id)||s.rideActors?.has(p.id)?-2:shooters?.has(p.id)||portrait?.party.has(p.id)?-1:distance(p.pose,here)*(active.get(p.id)?.cached===false ? .86 : 1)
  // A replay only renders the shooter, even when their socket has since closed.
  const lens=!s.runActors&&!s.rideActors&&!s.huntActors&&!portrait&&!shooters?.clipActor&&s.signs?.lens
  const moves=!s.runActors&&!s.rideActors&&!s.huntActors&&!portrait&&!shooters?.clipActor?s.signs?.poses:null
  const candidates=lens?[...lens.members].filter(id=>id!==s.id&&!s.blocked(id)).map(id=>s.players.get(id)).filter(Boolean):s.huntActors?[...s.huntActors]:portrait?.desks||portrait?.samples?[...portrait.party].map(id=>s.players.get(id)).filter(p=>p&&p.id!==s.id&&!s.blocked(p.id)):shooters?.clipActor?[shooters.clipActor]:Array.from(s.players.values()).filter(a=>!a.away&&!s.blocked(a.id)&&a.id!==s.id&&
    (s.runActors?.has(a.id)||(!s.runActors||!a.racing)&&(s.rideActors?.has(a.id)||distance(a.pose,here)<65))).sort((a,b)=>rank(a)-rank(b)).slice(0,25)
  const narrow=window.innerWidth<800
  let built=0,closeCount=0
  if(s.me&&!s.huntActors&&!shooters?.clipActor)candidates.unshift(s.me)
  const needed=new Set(candidates.map(p=>p.id))
  // Briefly retain the last few rigs at the visibility boundary.
  for(const [id,o] of active)if(!needed.has(id)){
   if(active.size>33||(!s.players.has(id)&&!s.huntActors)||now-o.seen>1700){reset(id);continue}
   o.cached=true;o.doll.group.visible=o.shade.visible=false
   if(o.tag)o.tag.visible=false
   if(o.say)o.say.visible=false
  }
  const labelsAt=[]
  let moving=false,mirror=''
  for(const p of candidates){
   const id=p.id,own=id===s.id,seat=portrait?.desks?.get(id)
   const sample=portrait?.samples?.get(id)
   const target=p.pose?.wing||p.pose?.racket?p.pose:s.runActors?.get(id)||s.rideActors?.get(id)||sample||(seat?{...seat,action:'sit',pitch:0}:own?here:p.pose),d=distance(here,target)
   let o=active.get(id)
   const important=!!target.wing||!!target.run||!!target.bike||!!target.racket||own||lens||shooters?.has(id)||portrait?.party.has(id)
   if(!o&&!important&&built>0)continue
   const buddy=!own&&s.account.friends.some(f=>f.status==='friend'&&f.id===id)
   const kind=buddy?'friend':p.guest?'guest':'player'
   const text=own?'':guestText(p,candidates)
   const onTrack=!!(target.run||p.racing)&&!!p.look?.bag
   if(!o||o.look!==p.look||o.onTrack!==onTrack){
    if(o)reset(id)
    const doll=createStudent(onTrack?{...p.look,bag:0}:p.look||{},!important,true),tag=own?null:badge(text,kind),foot=shade()
    bodies.add(doll.group);root.add(foot);if(tag)root.add(tag)
    // A participant entering from first-person view can get a rig here
    // for the first time. Never seed the movement cache from a photo.
    const initial=sample?(own?here:p.pose):target
    o={doll,tag,look:p.look,onTrack,state:{...initial},shade:foot}
    active.set(id,o);built++
   }
   if(!own&&o.tag&&(o.tag.userData.tag!==kind||o.tag.userData.text!==text)){
    clear(o.tag)
    o.tag=badge(text,kind)
    root.add(o.tag)
   }
   o.seen=now;o.cached=false
   const range3d=Math.hypot(cam.position.x-target.x,cam.position.z+target.y,cam.position.y-target.z)
   const limit=important?18:closeCount<(narrow?4:8)?(narrow?5:8.2):.01
   if(range3d<limit){
    if(!important)closeCount++
    if(!o.doll.detailed&&(important||!built)){o.doll.detail();built++}
   }
   o.doll.quality(limit)
   const pose=moves?.get(id)
   const y=pose?{...target,...pose}:target.wing||target.racket||portrait?.samples?{...target}:o.state
   const oldX=y.x,oldY=y.y
   const go=target.wing||target.run||target.bike||target.racket||own||seat||portrait?.samples||distance(y,target)>3.35||target.action==='sit'?'snap':'ease'
   if(pose){Object.assign(o.state,target)}
   else if(go==='snap')Object.assign(y,target)
   else{
    const k=1-Math.exp(-dt*18)
    for(const j of ['x','y','z','pitch'])y[j]=lerp(y[j],target[j],k)
    const a=target.yaw-y.yaw
    y.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*k
    y.action=(now-(p.received||0)>520&&['run','walk','jump'].includes(target.action))?'idle':target.action
   }
   if(!target.bike){
    if(p.cycling&&!own&&!pose&&!portrait?.samples&&y===o.state){
     // For passing riders there is no access to the pair's odometer. The
     // public position stream is enough for wheel and crank motion.
     const meters=go==='ease'?Math.hypot(oldX-y.x,oldY-y.y):0
     const last=y.bike?.speed||0,v=dt?Math.min(7.2,meters/dt):0
     y.bike={distance:(y.bike?.distance||0)+meters,speed:last+(v-last)*(1-Math.exp(-9*dt)),grade:0,lean:0,steer:0}
    }else if(y.bike)delete y.bike
   }
   if(y.bike&&d<27)lightBicycle(y)
   const shooting=shooters?.get(id)
   const visible=!shooting?.hidden&&(!!target.wing||!!target.racket||(own?third:!!target.run||d>.46||!!shooting||!!lens))
   const g=o.doll.group
   const chair=y.action==='sit'&&!portrait&&!s.huntActors&&s.hallSeats?.has(id)
   const stone=y.action==='sit'&&!portrait&&!shooting&&!s.huntActors&&s.stoneAt?.get(id)
   const glow=chair&&!shooting&&s.hallWands?.get(id)
   g.position.set(y.x,y.z+(chair?.086:0),-y.y);g.rotation.y=stone?-stone.yaw:-y.yaw
   if(portrait?.party.has(p.id)&&y.action!=='sit')g.rotation.y=-Math.atan2(portrait.pos.x-y.x,-portrait.pos.z-y.y)
   if(shooting&&!shooting.hidden){g.position.set(shooting.x,shooting.z,-shooting.y);g.rotation.y=-shooting.yaw}
   const run=target.run||(p.racing&&!s.runActors&&!portrait?{velocity:y.action==='run'?7.6:0,lane:0,waiting:false,baton:p.racing===2}:null)
   const firstArms=own&&!third&&(!!target.run||(!!stone||!!glow||!!serve&&!!s.meals.get(id)?.seat)&&y.action==='sit')&&!portrait
   if(own)o.doll.firstHands(firstArms)
   g.visible=visible||firstArms
   if(visible)mirror+='.'+g.id
   o.shade.visible=visible&&y.action!=='jump'
   o.shade.position.set(g.position.x,g.position.y+.026,g.position.z)
   o.casts=visible||own&&!shooting?.hidden&&!portrait&&!s.huntActors
   if(o.casts){
    let deskPose=null
    if(portrait?.samples){
     // Look into this camera, keep eyes open and suppress transitional steps only in the picture.
     const r=Math.hypot(portrait.pos.x-y.x,portrait.pos.z+y.y)
     deskPose={yaw:0,pitch:Math.atan2(portrait.pos.y-y.z-o.doll.height+.1,r)-.064}
    }else if(seat){
     const dx=portrait.pos.x-y.x,dy=-portrait.pos.z-y.y
     deskPose=dx>0?{yaw:y.yaw-Math.atan2(dx,dy),pitch:Math.atan2(portrait.pos.y-y.z-o.doll.height+.49,Math.hypot(dx,dy))}:{yaw:0,pitch:0}
    }
    const food=serve&&!shooting&&!y.bike&&!target.racket? s.meals.get(id):null
    const plate=food?{...food,eating:eating(food,now)}:null
    o.doll.animate({...y,wing:target.wing,run,stone,glow,portrait:!!portrait?.party?.has(id),meal:plate,kick:s.kickActors?.get(id),save:s.saveActors?.get(id),t:sample?.frameTime??time,deskPose,action:shooting?'idle':y.action,hoop:shooting?.hoop,held:sample?.prop??(p.held||'')},dt)
    if(glow&&visible&&d<26){glowAir??=glowMist(root);glowAir.add(o.doll.rods,glow.style)}
    if(plate)supper.serve(o.doll,plate,own&&!third,d,time,y.action==='run'||y.action==='walk'?1:0)
    moving=true
   }
   // A reconnect can change a guest id one frame before the private roster.
   // That old local rig was created without a floating name.
   if(own||!o.tag)continue
   let bubble=chats.get(id)
   if(bubble?.until<now){chats.delete(id);bubble=null}
   if(o.caption!==bubble?.text){
    clear(o.say);o.say=null;o.caption=bubble?.text
    if(bubble){o.say=badge(bubble.text,'chat');root.add(o.say)}
   }
   const letter=s.mailbox?.inbox.some(m=>!m.opened&&m.pose.zone===here.zone&&distance(m.pose,y)<.77&&distance(m.pose,here)<13)
   const atOurTable=serve&&s.meals.get(id)?.seat&&s.meals.get(s.id)?.seat&&
     s.meals.get(id).seat.slice(0,-1)===s.meals.get(s.id).seat.slice(0,-1)
   const open=!stone&&!glow&&!letter&&!lens&&visible&&labels&&!shooting&&!pose
   const tag=open&&!atOurTable&&d<(buddy||o.say?30:21)
   const say=!!o.say&&open&&d<31
   const z=y.z+o.doll.height+(y.action==='crouch'?-.39:y.action==='sit'?-.32:0)
   if(visible&&labels)labelsAt.push({o,x:y.x,y:y.y,z,tag,say,buddy,priority:bubble?(bubble.until-now)*.00012:0})
   else{o.tag.visible=false;if(o.say)o.say.visible=false}
  }
  placeNames(cam,labelsAt)
  supper?.end()
  let held=s.runActors||s.stoneAt?.has(s.id)||s.hallWands?.has(s.id)||s.huntActors||s.rideActors||s.meals?.has(s.id)?'':s.me?.held||''
  if(held!==holding){
   clear(heldModel);heldModel=null;holding=held
   if(held){heldModel=parcel(held);heldModel.traverse(v=>v.layers.set(12));cam.add(heldModel)}
  }
  if(heldModel){
   heldModel.visible=!third&&shown
   const w=Math.tan(cam.fov*Math.PI/360)*.49
   heldModel.scale.setScalar(w*3)
   heldModel.position.set(w*Math.min(.77,cam.aspect*.6),-w*.99+.004*Math.sin(time*2.1),-.495)
   heldModel.rotation.set(.12,-.49,.18)
  }
  const retain=(map,ids)=>{for(const [key,o] of map)if(!ids.has(key)){clear(o);map.delete(key)}}
  mail(labels&&!lens&&!s.huntActors&&!portrait&&!shooters?.clipActor&&s.ready?s.mailbox?.inbox:null,here,cam,time,active,third)
  const items=new Set()
  placeStories(root,clues,!lens&&labels&&!s.huntActors?s.storyPins:null,cam,here,clear,third)
  if(!lens&&!s.huntActors)for(const a of s.drops.values()){
   const d=distance(a.pose,here);if(d>28||items.size>36)continue
   items.add(a.id)
   let o=packs.get(a.id)
   if(!o){
    o=parcel(a.item);o.position.set(a.pose.x,a.pose.z+.03,-a.pose.y)
    root.add(o);packs.set(a.id,o)
    const tag=label(goods[a.item][0],'story');o.userData.tag=tag;o.add(tag)
   }
   const tag=o.userData.tag
   tag.visible=labels&&d<6&&d>.45
   placeLabel(tag,0,0,.41,d,.89)
  }
  scene.userData.waterBodies=mirror
  retain(packs,items)
  glowAir?.end()
  return moving
 }
 return {step,hide,subtitle,shadow(...args){if(shown)shadowPass.paint(...args);else noPeople()},stats:shadowPass.stats}
}

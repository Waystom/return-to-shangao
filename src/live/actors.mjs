import {T} from '../vendor/district117.mjs'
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
 o.userData.ratio=c.width/78;o.renderOrder=5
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
export function createActors(scene,cam,s){
 const root=new T.Group();scene.add(root)
 const active=new Map(),clues=new Map(),packs=new Map(),chats=new Map()
 let heldModel,holding='',time=0,shown=true
 function subtitle(id,text){chats.set(id,{text,until:performance.now()+5200})}
 function reset(k){
  const a=active.get(k);if(!a)return
  a.doll.group.removeFromParent();a.doll.dispose();clear(a.tag);clear(a.say)
  a.shade.removeFromParent();a.shade.geometry.dispose();a.shade.material.dispose()
  active.delete(k)
 }
 function hide(){
  root.visible=false;shown=false
  if(heldModel)heldModel.visible=false
 }
 function step(dt,here,third,hidden,labels,portrait,shooters){
  if(hidden){hide();return false}
  root.visible=true;shown=true;time+=dt
  const now=performance.now()
  const rank=p=>shooters?.has(p.id)||portrait?.party.has(p.id)?-1:distance(p.pose,here)*(active.get(p.id)?.cached===false ? .86 : 1)
  // A replay only renders the shooter, even when their socket has since closed.
  const candidates=portrait?.desks||portrait?.samples?[...portrait.party].map(id=>s.players.get(id)).filter(p=>p&&p.id!==s.id&&!s.blocked(p.id)):shooters?.clipActor?[shooters.clipActor]:Array.from(s.players.values()).filter(a=>!s.blocked(a.id)&&a.id!==s.id&&
    distance(a.pose,here)<65).sort((a,b)=>rank(a)-rank(b)).slice(0,25)
  const narrow=window.innerWidth<800
  let built=0,closeCount=0
  if(s.me&&!shooters?.clipActor)candidates.unshift(s.me)
  const needed=new Set(candidates.map(p=>p.id))
  // Briefly retain the last few rigs at the visibility boundary.
  for(const [id,o] of active)if(!needed.has(id)){
   if(active.size>33||!s.players.has(id)||now-o.seen>1700){reset(id);continue}
   o.cached=true;o.doll.group.visible=o.shade.visible=false
   if(o.tag)o.tag.visible=false
   if(o.say)o.say.visible=false
  }
  let moving=false
  for(const p of candidates){
   const id=p.id,own=id===s.id,seat=portrait?.desks?.get(id)
   const sample=portrait?.samples?.get(id)
   const target=sample||(seat?{...seat,action:'sit',pitch:0}:own?here:p.pose),d=distance(here,target)
   let o=active.get(id)
   if(own&&!third&&!o)continue
   const important=own||shooters?.has(id)||portrait?.party.has(id)
   if(!o&&!important&&built>0)continue
   if(!o||o.look!==p.look){
    if(o)reset(id)
    const doll=createStudent(p.look||{},!important),tag=own?null:label(p.name),foot=shade()
    root.add(doll.group,foot);if(tag)root.add(tag)
    // A participant entering from first-person view can get a rig here
    // for the first time. Never seed the movement cache from a photo.
    const initial=sample?(own?here:p.pose):target
    o={doll,tag,look:p.look,state:{...initial},shade:foot}
    active.set(id,o);built++
   }
   o.seen=now;o.cached=false
   const range3d=Math.hypot(cam.position.x-target.x,cam.position.z+target.y,cam.position.y-target.z)
   const limit=important?18:closeCount<(narrow?4:8)?(narrow?5:8.2):.01
   if(range3d<limit){
    if(!important)closeCount++
    if(!o.doll.detailed&&(important||!built)){o.doll.detail();built++}
   }
   o.doll.quality(limit)
   const y=portrait?.samples?{...target}:o.state
   const go=own||seat||portrait?.samples||distance(y,target)>3.35||target.action==='sit'?'snap':'ease'
   if(go==='snap')Object.assign(y,target)
   else{
    const k=1-Math.exp(-dt*18)
    for(const j of ['x','y','z','pitch'])y[j]=lerp(y[j],target[j],k)
    const a=target.yaw-y.yaw
    y.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*k
    y.action=(now-(p.received||0)>520&&['run','walk','jump'].includes(target.action))?'idle':target.action
   }
   const shooting=shooters?.get(id)
   const visible=!shooting?.hidden&&(own?third:d>.46||!!shooting)
   const g=o.doll.group
   g.position.set(y.x,y.z,-y.y);g.rotation.y=-y.yaw
   if(portrait?.party.has(p.id)&&y.action!=='sit')g.rotation.y=-Math.atan2(portrait.pos.x-y.x,-portrait.pos.z-y.y)
   if(shooting&&!shooting.hidden){g.position.set(shooting.x,shooting.z,-shooting.y);g.rotation.y=-shooting.yaw}
   g.visible=visible
   o.shade.visible=visible&&y.action!=='jump'
   o.shade.position.set(g.position.x,g.position.y+.026,g.position.z)
   if(visible){
    let deskPose=null
    if(portrait?.samples){
     // Look into this camera, keep eyes open and suppress transitional steps only in the picture.
     const r=Math.hypot(portrait.pos.x-y.x,portrait.pos.z+y.y)
     deskPose={yaw:0,pitch:Math.atan2(portrait.pos.y-y.z-o.doll.height+.1,r)-.064}
    }else if(seat){
     const dx=portrait.pos.x-y.x,dy=-portrait.pos.z-y.y
     deskPose=dx>0?{yaw:y.yaw-Math.atan2(dx,dy),pitch:Math.atan2(portrait.pos.y-y.z-o.doll.height+.49,Math.hypot(dx,dy))}:{yaw:0,pitch:0}
    }
    o.doll.animate({...y,t:sample?.frameTime??time,deskPose,action:shooting?'idle':y.action,hoop:shooting?.hoop,held:sample?.prop??(p.held||'')},dt)
    moving=true
   }
   if(own)continue
   let bubble=chats.get(id)
   if(bubble?.until<now){chats.delete(id);bubble=null}
   if(o.caption!==bubble?.text){
    clear(o.say);o.say=null;o.caption=bubble?.text
    if(bubble){o.say=label(bubble.text,'chat');root.add(o.say)}
   }
   o.tag.visible=visible&&labels&&d<30&&!shooting
   const head=y.z+o.doll.height+(y.action==='crouch'?-.39:y.action==='sit'?-.32:0)
   const range=cam.position.distanceTo(g.position)
   const h=placeLabel(o.tag,y.x,y.y,head+.16+range*.016,range,.95)
   if(o.say){
    o.say.visible=o.tag.visible
    placeLabel(o.say,y.x,y.y,head+.16+range*.016+h*1.22,range,1.08)
   }
  }
  let held=s.me?.held||''
  if(held!==holding){
   clear(heldModel);heldModel=null;holding=held
   if(held){heldModel=parcel(held);cam.add(heldModel)}
  }
  if(heldModel){
   heldModel.visible=!third&&shown
   const w=Math.tan(cam.fov*Math.PI/360)*.49
   heldModel.scale.setScalar(w*3)
   heldModel.position.set(w*Math.min(.77,cam.aspect*.6),-w*.99+.004*Math.sin(time*2.1),-.495)
   heldModel.rotation.set(.12,-.49,.18)
  }
  const retain=(map,ids)=>{for(const [key,o] of map)if(!ids.has(key)){clear(o);map.delete(key)}}
  const marks=new Set(),items=new Set()
  if(labels)for(const a of s.stories.values()){
   if(marks.size>=6)break
   if(s.blocked(a.owner))continue
   const d=distance(here,a.pose)
   if(d>9||Math.abs(here.z-a.pose.z)>1.81||d<.48)continue
   const key=a.id
   marks.add(key)
   let o=clues.get(key)
   if(!o){o=label('✦  '+a.title,'story');clues.set(key,o);root.add(o)}
   placeLabel(o,a.pose.x,a.pose.y,a.pose.z+1.016,d,.98)
  }
  for(const a of s.drops.values()){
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
  retain(packs,items);retain(clues,marks)
  return moving
 }
 return {step,hide,subtitle}
}

import {paperPose} from './student-glider.mjs'
import {trackPose,batonMesh} from './student-run.mjs'
import {stonePose} from './student-stone.mjs'
import {makeGlow,glowPose} from './student-glow.mjs'
import {carryLunch} from './student-lunch.mjs'
import {studentFabric} from './student-shadow.mjs'
import {bicycle,pedal} from './student-bike.mjs'
import {makeCard,raiseCard} from './student-card.mjs'
import {perform} from './student-signs.mjs'
import {playStroke,badmintonRacket} from './student-shuttle.mjs'
import {shoot} from './student-hoop.mjs'
export {palmBall} from './student-hoop.mjs'
import {T} from '../vendor/district117.mjs'
import {builder,PI,TAU,sin,cos,clamp,smooth} from './student-mesh.mjs'
import {parseLook} from './student-look.mjs'
import {portrait} from './student-face.mjs'
import {hairstyle} from './student-hair.mjs'
import {dimensions,wardrobe} from './student-body.mjs'
export {options,parseLook} from './student-look.mjs'

function armature(width){
 const bones=[],rest=[]
 function joint(name,parent,x,y,z=0){
  const bone=new T.Bone()
  const p=new T.Vector3(x,y,z)
  bone.name=name;bone.position.copy(p)
  if(parent!=null){bone.position.sub(rest[parent]);bones[parent].add(bone)}
  rest.push(p)
  bones.push(bone)
  return bones.length-1
 }
 const root=joint('腰',null,0,865)
 const chest=joint('胸',root,0,1005)
 const head=joint('头',chest,0,1517)
 const ax=188*width,lx=85*width
 const lids=joint('眼睑',head,0,1572,-84)
 const hair=joint('发梢',head,0,1611,92)
 const sides=[-1,1].map(s=>{
  const l=s<0?'左':'右'
  const arm=joint(l+'上臂',chest,s*ax,1340)
  const fore=joint(l+'前臂',arm,s*ax,1065)
  const hand=joint(l+'手',fore,s*ax,812)
  const fingers=joint(l+'指尖',hand,s*ax,703,-4)
  const thigh=joint(l+'大腿',root,s*lx,865)
  const shin=joint(l+'小腿',thigh,s*lx,465)
  const foot=joint(l+'脚',shin,s*lx,80)
  return {s,ax,lx,arm,fore,hand,fingers,thigh,shin,foot}
 })
 const smile=joint('微笑',head,0,1512,-88)
 bones[0].updateMatrixWorld(true)
 return {root,chest,head,hair,lids,sides,bones,smile}
}
function carry(item){
 const g=builder(),{loft,sweep,ell}=g
 if(item==='tea'||item==='water'){
  const tea=item==='tea',cap=tea?0xf3d68d:0x2b79c8,liquid=tea?0xc47e39:0xb8dcee
  loft(liquid,[[-94,24,24],[-89,31,31],[-80,32,32],[56,31,31],[76,17,17],[85,15,15]],14)
  loft(0xf0f3ed,[[-42,33,33],[26,33,33]],14)
  loft(cap,[[-34,33.4,33.4],[-29,33.4,33.4]],14)
  loft(cap,[[82,19,19],[96,19,19],[98,1,1]],14)
  ell(tea?0x44845e:cap,28,3,-18,6,12,10,8,5,.4)
 }else if(item==='bread'){
  ell(0xd89643,0,0,0,38,79,31)
  for(const j of [-1,0,1])ell(0xffcc80,25,31*j,-21,8,6,17,10,5,.21)
  loft(0xedd8aa,[[-85,24,27],[-72,34,34],[-17,43,42]],10)
 }else if(item==='book'){
  const pages=0xe6dcbf
  loft(pages,[[-98,11,69],[-96,11,69],[93,11,69],[94,10,68]].map(row=>[...row,0,0,.12]),14)
  for(let s of [-1,1])loft(0x347567,[[-99,2,72,0,12*s,.1],[98,2,72,0,12*s,.1]],10)
  sweep(0x264754,[[0,-98,71,12,4],[0,98,71,12,4]],8)
  for(let i of [0,11,22])sweep(pages,[[15.2,49-i,-38,2.7],[15.2,49-i,39-i,2.7]],5)
 }else return null
 return g.finish()
}
function buildSkin(look,joints,low){
 const b=builder(low)
 wardrobe(b,look,joints)
 b.shiftY=1470
 b.joint=joints.head
 portrait(b,look,joints.lids,joints.smile)
 hairstyle(b,look,joints.hair)
 return b.finish()
}
// Players can share a uniform preset. Pool immutable geometry only while in
// active use. Each student keeps an independent skeleton and animation clock.
const skins=new Map()
function acquire(look,joints){
 const key=Object.values(look).join('.')
 const slot=skins.get(key)||{key,count:0,models:[null,buildSkin(look,joints,true)]}
 if(slot.count++===0)skins.set(key,slot)
 return slot
}
function release(slot){
 if(--slot.count!==0)return
 for(const geometry of slot.models)geometry?.dispose()
 skins.delete(slot.key)
}
// A single character model occupies one draw call, plus a hand-held prop.
export function createStudent(input={},light=false,live=false){
 const look=parseLook(input)
 const {width,depth,height}=dimensions(look)
 const scale=height/1700
 const group=new T.Group(),rig=new T.Group()
 group.name='同学'
 group.add(rig)
 const joints=armature(width)
 const {bones,root,chest,head,lids,hair,sides,smile}=joints
 rig.add(bones[root])
 const skeleton=new T.Skeleton(bones)
 const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide})
 fabric.onBeforeCompile=live?studentFabric:shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.137,.109,.092);')
 }
 const lod=new T.LOD()
 const skin=acquire(look,joints)
 // Reuse the seated avatar's actual arms (and the same skeleton) when
 // looking down at the tray. Keep the whole body for the light pass.
 let hands=null,handsOnly=false
 function firstHands(on){
  if(!!on===handsOnly)return
  handsOnly=!!on
  if(on&&!hands){
   detail()
   const source=skin.models[0],indices=source.getIndex(),bones=source.getAttribute('skinIndex')
   const ids=new Set(sides.flatMap(s=>[s.fore,s.hand,s.fingers,s.arm]))
   const kept=[]
   for(let i=0;i<indices.count;i+=3){
    const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2)
    if(ids.has(bones.getX(a))||ids.has(bones.getX(b))||ids.has(bones.getX(c)))kept.push(a,b,c)
   }
   const arms=new T.BufferGeometry()
   const map=new Map(kept.map(v=>[v,0]))
   let count=0
   for(const v of map.keys())map.set(v,count++)
   arms.setIndex(kept.map(v=>map.get(v)))
   for(const [k,buffer] of Object.entries(source.attributes)){
    const n=buffer.itemSize,original=buffer.array,array=new original.constructor(n*count)
    for(const [v,j] of map)for(let i=0;i<n;i++)array[j*n+i]=original[v*n+i]
    arms.setAttribute(k,new T.BufferAttribute(array,n,buffer.normalized))
   }
   hands=new T.SkinnedMesh(arms,fabric)
   hands.name='低头 · 手臂'
   hands.bind(skeleton,new T.Matrix4())
   hands.frustumCulled=false
   hands.layers.set(12)
   rig.add(hands)
  }
  lod.visible=!on
  if(hands)hands.visible=!!on
 }
 let detailed=false
 function addSkin(geometry,low){
  const body=new T.SkinnedMesh(geometry,fabric)
  body.bind(skeleton,new T.Matrix4())
  body.boundingSphere=new T.Sphere(new T.Vector3(0,808,0),1170)
  body.receiveShadow=true
  lod.addLevel(body,low?8.2:0,.085)
 }
 function detail(){
  if(!detailed){
   skin.models[0]??=buildSkin(look,joints,false)
   addSkin(skin.models[0],false);detailed=true
  }
 }
 function cast(high){
  lod.visible=!handsOnly||high!=null
  if(hands)hands.visible=handsOnly&&high==null
  lod.autoUpdate=high==null
  if(high!=null)for(let i=0;i<lod.levels.length;i++)lod.levels[i].object.visible=i===(high&&detailed?0:lod.levels.length-1)
 }
 function quality(distance){
  if(detailed)lod.levels[1].distance=distance
 }
 if(!light)detail()
 addSkin(skin.models[1],true)
 rig.add(lod)
 rig.scale.setScalar(scale)
 const blinkInterval=3.64+.12*look.hair+.087*look.shape
 const grip=new T.Group()
 bones[sides[1].hand].add(grip)
 grip.position.set(-44,-97,-4)
 grip.rotation.x=-PI/2
 let card=null,baton=null,sticks=null,item=null,holding='',racket=null,bike=null
 const blend={sit:0,walk:0,run:0,jump:0,wave:0,crouch:0,holding:0}
 let start=true,t=0,phase=0,disposed=false
 function animate(state={},dt=1/60){
  if(disposed)return
  const {action='idle',pitch=0,hoop}=state
  if(sticks)for(const stick of sticks)stick.visible=false
  if(baton)baton.visible=false
  if(card)card.visible=false
  const held=hoop||state.wing||state.run||state.racket||state.bike||state.stone||state.meal||state.glow?'':state.held||''
  if(held!==holding){
   if(item){item.geometry.dispose();grip.remove(item);item=null}
   const geom=held&&carry(held)
   if(geom){item=new T.Mesh(geom,fabric);grip.add(item)}
   holding=held
  }
  dt=clamp(dt,0,.16)
  t=Number.isFinite(state.t)?state.t:t+dt
  const f=start||state.deskPose?1:1-Math.exp(-17*dt)
  for(const k in blend){
   let on=k==='holding'?!!item:k===action
   blend[k]+=((on?1:0)-blend[k])*f
  }
  const {walk,run,sit,jump,wave,crouch}=blend
  if(start)phase=t*TAU*(run?1.56:1.102)
  else phase+=dt*TAU*(1.1+run*.515)
  start=false
  const drive=walk+run
  const stride=sin(phase)
  const idle=1-clamp(drive+sit+jump+crouch)
  const idleSwing=sin(t*2.64),breath=cos(t*2.21)
  const torsoLean=.022+.08*walk+.213*run+.123*jump+.412*crouch+.078*sit+.014*idleSwing*idle
  const sitY=.442/scale+89*depth+25
  const hipY=860+idle*2.6*idleSwing-(10+22*stride*stride)*walk-(26+35*stride*stride)*run-303*crouch+(sitY-860)*sit
  bones[root].position.set(15*stride*drive+idle*4*breath,hipY,-19*crouch)
  bones[root].rotation.y=stride*drive*.092
  bones[chest].rotation.set(-torsoLean,-stride*drive*.296,.026*stride*drive+.006*idle*breath,'YXZ')
  bones[head].rotation.set(torsoLean+clamp(pitch,-.89,.89)*.65+.02*idle*breath-.135*sit,.16*stride*drive+.043*idle*sin(t*1.32),.043*idle*idleSwing,'XYZ')
  // A single bone closes both almond-shaped eyelids; matching crease at the lid line.
  if(state.deskPose){
   bones[head].rotation.y=clamp(state.deskPose.yaw,-.64,.64)
   bones[head].rotation.x+=clamp(state.deskPose.pitch,-.1,.39)+.064
  }
  const blink=(t+.48*look.trim+.076*look.tint)%blinkInterval
  const gs=state.gesture
  const laugh=gs?smooth(gs.t,.12,.68)*(1-smooth(gs.t,gs.span-.8,gs.span-.16))*(gs.kind==='stretch'?.27:gs.kind==='applause'?.74:.972):0
  const happy=Math.max(laugh,wave*.81,state.deskPose ? .864:0,state.portrait ? .93:0)
  const eyesClosed=state.deskPose||state.gesture||state.portrait?0:.962*smooth(blink,2.04,2.111)*(1-smooth(blink,2.113,2.21))
  bones[lids].scale.y=(1-eyesClosed)*(1-.109*happy)
  bones[lids].position.y=55+.586*happy
  bones[smile].position.set(.423*happy,-5+3.337*happy,-88-.26*happy)
  bones[smile].scale.set(1+.158*happy,1,1-.018*happy)
  bones[hair].rotation.set(.023*breath+.092*walk+.23*run+.07*drive*cos(phase*2),0,.108*stride*drive+.025*breath)
  for(let j=0;j<2;j++){
   const {s,arm,fore,hand,fingers,thigh,shin,foot}=sides[j]
   bones[arm].position.y=335
   if(bike){bones[thigh].rotation.set(0,0,0);bones[shin].rotation.set(0,0,0);bones[hand].rotation.set(0,0,0)}
   const zstep=stride*s,h=sin(phase+PI*.5)*s
   const lift=Math.max(0,h)
   const z=-(walk*223+run*339)*zstep-(255-770*(height-1.7))*sit+39*crouch+jump*(81+75*s)
   const up=Math.max(0,hipY-80-lift*(64*walk+run*(197-86*zstep))-(s>0?142:87)*jump)
   const l=clamp(Math.hypot(z,up),140,784.95)
   const a=Math.atan2(-z,up)+Math.acos(clamp((400**2+l*l-385**2)/(2*400*l),-1,1))
   const b=-Math.acos(clamp((l*l-400**2-385**2)/(2*400*385),-1,1))
   bones[thigh].rotation.set(a,0,s*(.031+.076*sit+.079*crouch),'XYZ')
   bones[shin].rotation.x=b
   bones[foot].rotation.set(-a-b-lift*(.27*walk+.48*run)-.26*jump,s*-.068,0,'XYZ')
   let swing=-zstep*(.395*walk+.799*run)-.098-.27*run+.21*crouch+.32*sit+.26*jump+.035*idle*breath
   let bend=.189+.361*walk+.945*run+.566*jump+.52*crouch+(1.852-.724*(height-1.7))*sit
   let out=.109+.063*run+.079*jump+sit*.017
   const carryArm=s>0?blend.holding:0,hi=(s<0?blend.holding:1-blend.holding)*wave
   swing+=(.217+.11*sit-swing)*carryArm+(.728-swing)*hi
   bend+=(1.43+.55*sit-bend)*carryArm+(1.76-bend)*hi
   out+=(.921-out)*hi+.074*carryArm
   bones[arm].rotation.set(swing,0,s*out,'ZXY')
   bones[fore].rotation.set(bend,s*(.16*carryArm+.13*sit),.16*s*hi,'YXZ')
   bones[hand].rotation.set(-.08*(1-carryArm)+.153*hi-(.882+.051*s+.34*(height-1.7))*sit*(1-carryArm),-s*(hi*1.16+.102-.93*sit*(1-carryArm)),s*(-out*.46+hi*(.31+.216*sin(t*13.6))))
   if(state.kick!=null&&!bike&&!state.racket&&!state.deskPose){
    const phase=state.kick
    const pull=Math.sin(PI*clamp(phase/.29)),extend=Math.sin(PI*clamp((phase-.16)/.84))
    const reach=s>0?1:-1
    if(s>0){
     bones[thigh].rotation.x+=1.04*extend-.21*pull
     bones[shin].rotation.x-=.82*pull+.167*extend
     bones[foot].rotation.x+=.46*pull-.61*extend
    }
    swing+=reach*(.26*pull-.48*extend)
    out+=.392*extend+.181*pull
    bones[arm].rotation.set(swing,0,s*out,'ZXY')
   }
   if(state.save!=null&&!bike&&!state.racket&&!state.gesture){
    const reach=sin(PI*clamp(state.save))**.64
    bones[arm].rotation.set(swing+.27*reach,0,s*(out+1.38*reach),'ZXY')
    bones[fore].rotation.set(bend+.29*reach,-s*.26*reach,s*.095*reach,'YXZ')
    bones[thigh].rotation.z+=s*.087*reach
   }
   bones[fingers].rotation.z=s*(.102*idle-.884*carryArm-.731*run*(1-carryArm)+.193*hi)
  }
  if(state.racket){
   if(!racket){racket=new T.Mesh(badmintonRacket(),fabric);racket.name='羽毛球拍';rig.add(racket)}
   playStroke(joints,state.racket,scale,racket)
  }else if(racket){racket.geometry.dispose();racket.removeFromParent();racket=null}
  if(state.bike){
   if(!bike)bike=bicycle(rig,fabric,look)
   pedal(joints,rig,bike,state.bike,scale)
   return
  }else if(bike){bike.release();bike=null}
  if(state.meal&&!hoop&&!state.racket&&!state.deskPose&&!state.gesture){
   rig.userData.tray=carryLunch(joints,state.meal,scale,t,phase,drive,crouch,sit)
  }else rig.userData.tray=null
  if(state.wing){paperPose(joints,state.wing,scale,pitch);return}
  if(state.run&&!state.deskPose){
   if(state.run.baton&&!baton)baton=batonMesh(rig,fabric)
   trackPose(joints,baton,state.run,scale,t)
   return
  }
  if(state.stone&&!hoop&&!state.deskPose&&!state.gesture)stonePose(joints,state.stone,scale,t)
  if(state.glow&&!hoop&&!state.meal&&!state.deskPose){
   sticks??=makeGlow(joints)
   glowPose(joints,sticks,state.glow,t)
  }else if(hoop)shoot(joints,hoop,scale)
  else if(state.gesture&&!state.deskPose&&!item){
   if(state.gesture.kind==='placard')raiseCard(joints,state.gesture,card??=makeCard(joints,fabric))
   else perform(joints,state.gesture,scale)
  }
 }
 function dispose(){
  if(disposed)return
  disposed=true
  group.removeFromParent()
  hands?.geometry.dispose()
  release(skin)
  if(item)item.geometry.dispose()
  bike?.release()
  racket?.geometry.dispose()
  fabric.dispose()
  skeleton.dispose()
 }
 return {group,look,animate,dispose,detail,quality,cast,firstHands,get rods(){return sticks},get tray(){return rig.userData.tray},get detailed(){return detailed},height:height+(look.hair===7?.049:look.hair===8?.014:0)}
}

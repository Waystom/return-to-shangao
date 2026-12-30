// Short-lived practice markers. The notebook on the rail remains visible
// on ordinary walks, while the target rings appear only to participants.
import {T} from '../vendor/district117.mjs'
import {X,Y,deck,launch,terrain,smooth,sample,limit,blend} from '../../shared/glider.mjs'
import {campusPlan} from '../grounds/form.mjs'
import {stationery,gliderPart} from '../grounds/origami.mjs'
import {makePiece,colorsFor} from '../grounds/realize.mjs'

const {sin,cos,hypot,PI,min,max}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,z,-y)
const set=(o,p)=>o.position.set(p.x,p.z,-p.y)
const position=p=>V(p.x,p.y,p.z)
const line=(c,g,color,alpha=1,lit=false)=>{
 const m=new T.Mesh(g,lit?new T.MeshStandardMaterial({color,roughness:.61,side:T.DoubleSide}):
  new T.MeshBasicMaterial({color,opacity:alpha,transparent:alpha<1,depthWrite:alpha>=1,side:T.DoubleSide,toneMapped:false}))
 c.add(m)
 return m
}
function marks(root){
 const hoop=new T.Group(),circle=new T.Group()
 root.add(hoop,circle)
 hoop.rotation.y=-PI/2
 const rim=line(hoop,new T.TorusGeometry(1,.033,8,72),0xf9ab33)
 line(hoop,new T.TorusGeometry(1.046,.012,6,72),0xfff7d9)
 const halo=line(hoop,new T.RingGeometry(.929,1.11,64),0xffd461,.186)
 const flash=line(hoop,new T.RingGeometry(.887,1,64),0xfff8d1,.62)
 const arcs=new T.Group()
 hoop.add(arcs)
 for(let i=0;i<4;i++){
  const g=new T.RingGeometry(.987,1.039,8,1,i*PI/2,.29)
  line(arcs,g,0xfffdf1).position.z=.042
 }
 circle.rotation.x=-PI/2
 line(circle,new T.RingGeometry(.918,1,90),0xfffaf0)
 const colour=line(circle,new T.CircleGeometry(.925,72),0xff7638,.317)
 const dot=line(circle,new T.RingGeometry(.268,.414,54),0xfff4c7)
 line(circle,new T.CircleGeometry(.268,40),0xf58726)
 const base=line(circle,new T.RingGeometry(.49,.526,55),0xfff9df,.79)
 for(const m of [dot,base])m.position.z=.006
 const band=line(circle,new T.RingGeometry(.841,.927,90),0xec6433)
 const sparkle=new T.Group()
 root.add(sparkle)
 for(let i=0;i<22;i++){
  const o=line(sparkle,new T.PlaneGeometry(.038+.038*(i%3),.039+.112*(i%2)),[0xfff2c5,0xffae28,0xfc632d,0xbef9cf][i%4],.96)
  o.rotation.set(i*.79,i*.21,i*.174)
 }
 const landing=new T.Group()
 root.add(landing)
 const shadow=line(landing,new T.CircleGeometry(1,30),0x14212c,.18)
 shadow.rotation.x=-PI/2
 const ripple=line(landing,new T.RingGeometry(.817,1,48),0xfff9d1,.82)
 ripple.rotation.x=-PI/2
 function draw(p,s,f,t,w,time,replay){
  set(hoop,w.hoop);hoop.scale.setScalar(w.hoop.r)
  const a=f?t-f.enterAt:-66,d=f?t-f.t:-44
  const pass=a>=0&&f.hit
  rim.material.color.setHex(pass?0x369a68:0xffaa36)
  halo.material.color.setHex(pass?0x40d9ab:0xffe5bb)
  flash.visible=pass&&a<1.233
  if(flash.visible){
   flash.scale.setScalar(1+a*1.74)
   flash.material.opacity=.87*(1-smooth(a,.02,1.23))
  }
  hoop.visible=a<1.533||replay
  arcs.rotation.z=time*.465
  circle.position.set(w.x,.158,-w.y);circle.scale.setScalar(w.ring)
  const scored=f&&f.landed&&d>=-.04&&!s
  colour.material.color.setHex(scored?0x38dcbb:0xff8e44)
  band.material.color.setHex(scored?0x177054:0xf16737)
  colour.material.opacity=.347+.053*sin(3.26*time)
  const boom=s&&t>=f.grabAt?t-f.grabAt:scored?d:a
  sparkle.visible=(pass||scored||s)&&boom>=0&&boom<1.243
  if(sparkle.visible){
   const cross=boom===a
   set(sparkle,cross?w.hoop:p)
   for(const [i,o] of sparkle.children.entries()){
    const j=2.398*i,span=(cross?w.hoop.r:.119)+boom*(.416+i%5*.271)
    const z=cross?span*sin(j):.23+boom*(.49+i%6*.171)
    o.position.set(cross?-.781+boom*1.386:cos(j)*span,z+boom*.5-boom*boom*1.89,(cross?cos(j):sin(j))*span)
    o.rotation.set(j*.32+boom*4.41,j+boom*4.73,j*.261+boom*7.49)
    o.material.opacity=1-smooth(boom,.427,1.24)
   }
  }
  landing.visible=!!f&&t>=0&&!s
  if(landing.visible){
   const z=terrain(p.x,p.y)
   landing.position.set(p.x,z+.026,-p.y)
   const h=max(0,p.z-z),size=.139+.065*h
   shadow.scale.set(size,size*.656,1)
   shadow.material.opacity=.59/(1+h*1.284)
   ripple.visible=d>-.017&&d<1.06
   ripple.scale.setScalar(.083+max(0,d)*1.236)
   ripple.material.opacity=.884*(1-smooth(d,.1,1.06))
  }
 }
 return draw
}
// The folded mesh is parameterised along the crease, so the same vertex
// may be indexed many times but it only flutters once. Colours and printed
// markings follow the paper rather than a camera-facing plane.
function craft(src){
 const set=new Map(),p=campusPlan()
 stationery(p)
 const paints=colorsFor(p.colors)
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.716})
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.16,.149,.117);')
 }
 function model(aim){
  const id=aim.fold*3+aim.style
  if(!set.has(id)){
   const m=makePiece(gliderPart(p,aim.fold,aim.style),paints,material)
   const pos=m.geometry.getAttribute('position')
   const data=new Float32Array(pos.count*3)
   for(let i=0;i<pos.count;i++){
    data[i*3]=pos.getX(i);data[i*3+1]=pos.getY(i);data[i*3+2]=pos.getZ(i)
   }
   m.castShadow=false;m.receiveShadow=true
   src.add(m)
   set.set(id,{m,pos,data})
  }
  for(const [n,o] of set)o.m.visible=n===id
  return set.get(id)
 }
 let last=-1,openAt=-10
 return (aim,q,t,stamp,f,quiet,playing)=>{
  const {m,pos,data}=model(aim)
  if(last!==aim.fold){last=aim.fold;openAt=stamp}
  const fold=f||quiet?0:1-smooth(stamp-openAt,.02,.485)
  const tilt=1.139*fold,cs=cos(tilt),sn=sin(tilt)
  const lift=t>0&&t<f?.t&&playing&&!quiet?.0039:0
  const pulse=stamp*19.81
  for(let i=0;i<pos.count;i++){
   const x=data[i*3],y=data[i*3+1],z=data[i*3+2],w=Math.abs(x)
   const flex=lift*sin(pulse+z*7.21+x*1.71)*w/.12
   pos.setXYZ(i,x*cs,y+w*sn+flex,z)
  }
  pos.needsUpdate=true
  m.position.set(q.x,q.z,-q.y)
  m.rotation.set(q.pitch,-PI/2-q.yaw,-q.roll,'YXZ')
 }
}
// Show a sampled section of the actual path up to the gold ring. Leave
// the second half unmarked so the player still has to judge range and wind.
function guide(root){
 const n=15
 const sphere=new T.SphereGeometry(1,9,6)
 const dot=new T.InstancedMesh(sphere,new T.MeshBasicMaterial({color:0xfffbdf,toneMapped:false}),n)
 dot.frustumCulled=false
 root.add(dot)
 const bead=line(root,new T.TorusGeometry(.141,.029,7,24),0xffe875)
 bead.rotation.y=-Math.PI*.5
 let last=''
 const a=new T.Object3D()
 return (aim,w,visible)=>{
  dot.visible=bead.visible=!!visible
  if(!visible)return
  const key=[aim.fold,aim.tilt,aim.angle,aim.power,w.name].join(':')
  if(last===key)return
  last=key
  const f=launch(aim,w)
  for(let i=0;i<n;i++){
   const k=(i+1)/(n+1)
   // Compensate for foreshortening towards the far end.
   const t=f.enterAt*(.046+.954*k**1.71)
   const p=sample(f,t)
   set(a,p)
   a.scale.setScalar(.0079+.057*t/f.enterAt)
   a.updateMatrix()
   dot.setMatrixAt(i,a.matrix)
  }
  dot.instanceMatrix.needsUpdate=true
  const to=sample(f,f.enterAt)
  bead.position.set(to.x-.153,to.z,-to.y)
  bead.material.color.setHex(f.hit?0x8cffe2:0xffac4a)
 }
}
function stream(root){
 // Two short strips describe a curved trail between successive wing tips.
 const n=32,g=new T.BufferGeometry(),xyz=new Float32Array(2*2*n*3),index=[]
 const attr=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',attr)
 for(let i=0;i<2*n-1;i++){
  if(i===n-1)continue
  const j=i*2
  index.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 g.setIndex(index)
 const m=line(root,g,0xffffea,.59)
 m.frustumCulled=false
 return (f,t,seen,quiet)=>{
  m.visible=!!f&&t>=0&&!quiet&&t<=f.t+.624
  if(!m.visible)return
  const end=seen?f.grabAt:f.t
  if(t>=end+.624){m.visible=false;return}
  const span=f.p.fold?.098:.134
  for(let i=0;i<n;i++){
   const q=i/(n-1),a=sample(f,limit(t-q*.615,0,end))
   const s=.0063*(1-q*q),lift=.025+.035*q
   for(const d of [0,1]){
    const k=2*d*n+i*2,x=d?span:-span
    const dx=a.x-.095*cos(a.yaw)-x*sin(a.yaw)
    const dz=-a.y-.095*sin(a.yaw)+x*cos(a.yaw)
    const h=a.z+lift-.095*sin(a.pitch)-x*sin(a.roll)
    attr.setXYZ(k,dx,h-s,dz-s)
    attr.setXYZ(k+1,dx,h+s,dz+s)
   }
  }
  attr.needsUpdate=true
 }
}
function eye(cam,a,b,fov){
 cam.position.copy(a);cam.lookAt(b)
 if(Math.abs(fov-cam.fov)>.036){cam.fov=fov;cam.updateProjectionMatrix()}
}
function launchCam(cam,v,f,t,receiver,free,steady){
 const narrow=cam.aspect<.935
 const {lead,plane:p,success}=v
 const pos=position(p),desk=position(lead)
 const yaw=lead.yaw
 const lens=narrow?61:49
 const a=narrow?.312:.496,dist=narrow?.986:.886
 const off=V(-dist*cos(PI/2-yaw)+a*cos(yaw),-dist*cos(yaw)-a*sin(yaw),1.624)
 const initial=desk.clone().add(off)
 const aim=desk.clone().add(V(sin(yaw)*15,cos(yaw)*15,1.319+lead.wing.pitch*2.31))
 if(steady&&(!receiver||!v.receiver)){
  if(!f||t<0)return eye(cam,initial,aim,lens)
  const back=V(X-1.712,Y-2.842,deck+2.07)
  const track=pos.clone().add(V(.8,0,.146))
  const mix=smooth(t,.026,1.24)
  return eye(cam,initial.lerp(back,mix),aim.lerp(track,mix),blend(lens,28,mix))
 }
 if(receiver&&v.receiver){
  const r=position(v.receiver)
  const far=f&&t>=0?1:0,reach=f?smooth(t-f.grabAt,-1.33,.147):0
  const d=narrow?4.5:3.863
  const from=r.clone().add(V(d,-.45,2.056))
  const meet=r.clone().add(V(-2.1,0,1.54))
  const focus=meet.clone()
  if(far){
   const unit=pos.clone().sub(from).normalize()
   const adj=from.clone().addScaledVector(unit,from.distanceTo(meet))
   focus.lerp(adj,.427*(1-reach))
  }
  if(success&&reach>.01&&!steady){
   const walk=smooth(t-f.grabAt,-.115,.827)
   from.lerp(r.clone().add(V(-1.59,-1.421,1.768)),walk)
   focus.lerp(r.clone().add(V(-.142,0,1.267)),walk)
  }
  return eye(cam,from,focus,narrow?60:50)
 }
 if(!f||t<0)return eye(cam,initial,aim,lens)
 const delta=success?f.grabAt:f.t
 const done=smooth(t-delta,-.046,.57)
 const up=.357+.119*smooth(p.z,1,4)
 const side=narrow?.194:.328
 const chase=free?V(-.064,-1.331,.48):V(-1.177*cos(p.yaw)-side*sin(p.yaw),1.177*sin(p.yaw)-side*cos(p.yaw),up)
 const from=pos.clone().add(chase)
 const focus=pos.clone().add(free?V(.116,0,.066):V(.286*cos(p.yaw),-.286*sin(p.yaw),.095+.14*p.pitch))
 if(success&&v.receiver){
  const r=position(v.receiver)
  from.lerp(r.clone().add(V(-1.791,-.989,1.649)),done)
  focus.lerp(r.clone().add(V(-.186,0,1.277)),done)
 }
 const start=smooth(t,-.027,.872)
 // Dampen the view change when the plane first crosses the spectator rail.
 const dir=aim.clone().sub(initial).normalize()
 const fly=focus.clone().sub(from).normalize()
 initial.lerp(from,start)
 const gaze=initial.clone().add(dir.lerp(fly,start))
 eye(cam,initial,gaze,blend(lens,narrow?50:41.5,start))
}
export function gliderField(){
 let gl,root,update,trail,show,preview
 return {
  setup(t){gl=t},
  clear(){if(root)root.visible=false},
  camera(cam,m,effects){
   if(!root){
    root=new T.Group();root.name='西看台 · 纸飞机试飞'
    gl.scene.add(root)
    update=marks(root);show=craft(root);trail=stream(root);preview=guide(root)
   }
   root.visible=true
   const {v,p,f,t,w,stamp,view,receiver,replay}=m
   const {quiet}=effects
   const caught=v.success&&t>=f?.grabAt
   show(p,v.plane,t,stamp,f,quiet,!caught)
   update(v.plane,caught,f,t,w,stamp,replay)
   trail(f,t,caught,quiet)
   preview(p,w,!f&&!receiver)
   launchCam(cam,v,f,t,receiver,view===1,view===2||quiet&&view===0)
   return true
  }
 }
}

// A step-through city bike. All local dimensions are millimetres, in the
// same rig as the rider. The saddle, wheels and controls scale with stature.
import {T} from '../vendor/district117.mjs'
import {builder,V,cos,sin,clamp,smooth,TAU,PI} from './student-mesh.mjs'
import {basis,aimArm} from './student-arms.mjs'

const colors=[0x266b75,0x1e3853,0x2b705c,0x9b4232,0x464449,0x7f6f9b]
const alloy=0xa6b4ba,chrome=0xd7d8d2,rim=0x939caa,rubber=0x161d26,mud=0xb9c5c0
const leather=0x52352c,glint=0xe1aa46,black=0x26333c,rose=0xc72323
const hub=326,front=-546,rear=525,spindle=282,reach=-104,armLength=163,rack=712
const array=(n,make)=>Array.from({length:n},(_,i)=>make(i/n,i))
const sides=[-1,1]
const cache=new Map()
function metal(build){
 const b=builder()
 const arc=(x,y,z,rad,tube,c,start=0,end=TAU,n=40,k=6)=>{
  const path=array(n+1,(_,i)=>{
   const a=start+(end-start)*i/n
   return [x,y+cos(a)*rad,z+sin(a)*rad,tube]
  })
  b.sweep(c,path,k,1,[1,0,0])
 }
 const bar=(c,p,q,r,w=7,h=r)=>b.sweep(c,[[...p,r,h],[...q,r,h]],w)
 function box(c,x,y,z,u,v,w){
  const closed=[[y-v,.01,.01,z,x],[y-v,u,w,z,x,.114],[y+v,u,w,z,x,.114],[y+v,.01,.01,z,x]]
  b.loft(c,closed,8)
 }
 build({...b,bar,box,arc})
 const g=b.finish()
 g.deleteAttribute('skinWeight');g.deleteAttribute('skinIndex')
 g.computeBoundingSphere()
 return g
}
function wheelParts({arc,bar,ell}){
 arc(0,0,0,305,21,rubber,0,TAU,54,10)
 arc(0,0,0,289,12,rim,0,TAU,52)
 for(const x of [-15,15]){
  arc(x,0,0,293,2.4,chrome,0,TAU,48,5)
  arc(x,0,0,307,5.9,black,0,TAU,48,5)
 }
 for(let i=0;i<28;i++){
  const t=TAU*i/28,a=t+(i&2?-.19:.19)
  bar(i%3?rim:chrome,[i%2?24:-24,14*cos(a),14*sin(a)],[0,284*cos(t),284*sin(t)],1.31,4)
 }
 bar(alloy,[-43,0,0],[43,0,0],20,10)
 for(const s of sides){
  ell(rubber,50*s,0,0,8,12,12,8,4)
  ell(glint,0,s*236,23,7,15,49,9,4)
 }
}
function frameParts(c){
 return metal(({bar,sweep,ell,box,arc})=>{
  const ax=[0,spindle,reach],seat=[0,704,59]
  bar(c,ax,seat,24,12)
  bar(chrome,[0,693,56],[0,805,87],14,10)
  bar(black,[0,681,49],[0,708,58],27,10)
  sweep(c,[[0,309,-94,29],[0,338,-194,35],[0,415,-333,35],[0,615,-472,30]],12,3)
  sweep(c,[[0,443,-36,14],[0,456,-151,16],[0,511,-322,15],[0,699,-463,16]],10,3)
  sweep(c,[[0,591,-488,26],[0,750,-445,26]],12)
  bar(chrome,[0,673,-466],[0,717,-454],27,10)
  bar(alloy,[0,739,-448],[0,986,-427],13,10)
  bar(black,[0,737,-449],[0,755,-443],27,9)
  for(let s of sides){
   bar(c,[s*52,hub,rear],[s*30,301,-101],13)
   bar(c,[s*52,hub,rear],[s*21,671,53],11)
   bar(alloy,[s*49,hub+8,rear],[s*59,rack,656],7)
   bar(alloy,[s*49,hub+8,rear],[s*59,rack,340],6)
   bar(alloy,[s*46,hub,rear],[s*32,431,851],3.6)
   arc(s*16,hub,rear,354,15,mud,-1.55,1.39,29)
   for(let i=0;i<2;i++)bar(chrome,[s*85,348+i*13,-204-i*16],[s*85,348+i*13,8],2,5)
  }
  arc(0,hub,rear,353,16.2,mud,-1.55,1.39,29)
  // Closed chain guard, luggage carrier with two spring straps and rear reflector.
  sweep(c,[[58,331,560,24,7],[58,331,522,41,9],[58,329,343,33,8],[58,319,134,44,9],[58,287,-96,87,12],[58,282,-171,30,9]],9,1,[1,0,0])
  bar(black,[58,287,rear],[58,207,reach],5)
  bar(black,[-66,spindle,reach],[66,spindle,reach],30,9)
  for(const s of sides){
   bar(alloy,[s*62,rack,301],[s*62,rack,756],8)
   bar(black,[s*38,rack+4,422],[s*38,rack+4,689],8,6,6)
   bar(rim,[s*25,rack,281],[s*8,691,66],5)
  }
  for(let j=0;j<5;j++)bar(alloy,[-62,rack,302+j*111],[62,rack,302+j*111],6)
  box(black,0,686,769,57,23,12);box(rose,0,686,781,42,15,7)
  box(chrome,0,693,788,36,2,1.3)
  // Saddle.
  for(let s of sides)bar(black,[s*26,782,148],[s*26,794,26],8)
  sweep(leather,[[0,813,-68,19,9],[0,812,-23,29,19],[0,815,55,52,22],[0,818,133,82,26],[0,815,176,76,22],[0,817,199,32,9]],14,2,[0,1,0])
  ell(black,0,803,120,73,13,65,12,5)
 })
}
function handParts(c){
 // Steering pivots through the centre of the front wheel.
 return metal(({bar,sweep,ell,box,arc})=>{
  for(let s of sides){
   sweep(c,[[s*49,hub,0,14],[s*42,429,39,15],[s*41,579,53,17],[0,628,59,19]],9,3)
   arc(s*13,hub,0,356,16,mud,-1.49,.97,26)
   bar(alloy,[s*51,hub,0],[s*28,451,336],3)
   bar(alloy,[s*49,hub,0],[s*108,761,-172],4)
   bar(rubber,[s*185,1048,161],[s*294,1048,161],17,12)
   bar(chrome,[s*171,1048,161],[s*185,1048,161],18.1,10)
   ell(rubber,s*294,1048,161,7,18,18,9,4)
   sweep(rim,[[s*183,1054,159,7],[s*194,1033,124,6],[s*261,1023,116,6],[s*272,1023,119,6]],6,3)
   sweep(black,[[s*174,1044,157,3],[s*113,987,74,3],[s*46,863,52,3],[s*30,742,80,3]],5,4)
  }
  bar(alloy,[0,980,117],[0,1011,82],16)
  sweep(alloy,[[-200,1048,161,13],[-155,1042,152,13],[-113,1017,111,13],[-82,1007,84,13],[82,1007,84,13],[113,1017,111,13],[155,1042,152,13],[200,1048,161,13]],10,3)
  ell(black,0,1006,84,27,21,24,10,5)
  ell(black,-151,1051,137,27,12,27,10,5)
  ell(glint,-151,1061,137,26,16,26,12,6)
  bar(black,[-172,1053,155],[-190,1057,185],4)
  box(black,0,723,-128,43,30,31);box(0xffeab5,0,723,-162,35,23,9)
  // Tapered wire basket, with open sides and an enamel badge.
  const rail=(y,w,d,r)=>sweep(black,[[-w,y,d-125,r],[-w,y,-125-d,r],[w,y,-125-d,r],[w,y,d-125,r],[-w,y,d-125,r]],6)
  rail(762,141,103,6);rail(954,180,141,6);rail(920,172,134,3)
  for(const s of sides)for(let i=-6;i<=6;i++){
   const t=i/6
   bar(black,[s*141,762,-125+t*103],[s*180,954,-125+t*141],1.73,4)
   bar(black,[t*141,762,-125+s*103],[t*180,954,-125+s*141],1.84,4)
   bar(black,[-142,762,-125+t*103],[142,762,-125+t*103],2,4)
  }
  for(let i=1;i<=4;i++)rail(762+i*32,141+i*6.5,103+i*6.4,1.88)
  box(c,0,878,-257,57,32,6)
  for(let i=-1;i<=1;i++)bar(chrome,[-22+i*21,866,-264],[-6+i*21,894,-264],3.9,5)
 })
}


function bikeParts(trim){
 if(cache.has(trim)){
  const old=cache.get(trim);old.refs++;return old
 }
 const c=colors[trim]||colors[0]
 const model={refs:1,main:frameParts(c),fork:handParts(c),wheel:metal(wheelParts),
  crank:metal(({bar,arc})=>{
   arc(66,0,0,77,7,alloy,0,TAU,32)
   for(const s of sides){
    bar(black,[s*74,0,0],[s*74,s*armLength,0],12,7)
    bar(rim,[s*66,s*armLength,0],[s*152,s*armLength,0],7)
   }
  }),shoe:metal(({box})=>{
   box(black,0,0,0,49,10,32)
   box(glint,0,-1,31,41,4,3)
   box(glint,0,-1,-31,41,4,3)
  })}
 cache.set(trim,model)
 return model
}

export function bicycle(rig,fabric,look){
 const kit=bikeParts(look.trim)
 const root=new T.Group()
 root.name='放学单车';rig.add(root)
 function part(parent,g,name,x=0,y=0,z=0){
  const m=new T.Mesh(g,fabric)
  m.name=name;m.position.set(x,y,z);m.receiveShadow=true;parent.add(m)
  return m
 }
 part(root,kit.main,'车架')
 const fork=part(root,kit.fork,'车把',0,0,front)
 const fw=part(fork,kit.wheel,'前轮',0,hub)
 const rw=part(root,kit.wheel,'后轮',0,hub,rear)
 const crank=part(root,kit.crank,'曲柄',0,spindle,reach)
 const pedals=sides.map(s=>part(root,kit.shoe,s<0?'左踏板':'右踏板'))
 function release(){
  rig.rotation.set(0,0,0)
  root.removeFromParent()
  if(--kit.refs)return
  for(const g of Object.values(kit))g.dispose?.()
  cache.delete(look.trim)
 }
 return {root,fork,crank,fw,rw,pedals,release}
}

const axle=V(1,0,0)
const rotate=(q,b)=>q.clone().invert().multiply(b)
// Two rigid links in the body frame. Aim the knee towards the bars and a
// little outwards. Place the shoe sole on the pedal, not its ankle joint.
function leg(bones,{s,lx,thigh,shin,foot},hips,ankle,toe){
 const start=hips.position.clone().add(V(lx*s,0,0).applyQuaternion(hips.quaternion))
 const ray=ankle.sub(start)
 const d=clamp(ray.length(),126,784.997)
 ray.normalize()
 const pole=V(.12*s,0,-1)
 pole.addScaledVector(ray,-pole.dot(ray)).normalize()
 const along=(d*d+400**2-385**2)/(2*d)
 const knee=ray.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,400**2-along*along)))
 const joint=basis(knee,axle)
 const shank=basis(ray.multiplyScalar(d).sub(knee),axle)
 bones[thigh].quaternion.copy(rotate(hips.quaternion,joint))
 bones[shin].quaternion.copy(rotate(joint,shank))
 bones[foot].quaternion.copy(rotate(shank,toe))
}
export function pedal(joints,rig,model,data,scale){
 const {speed,distance,lean,steer,grade}=data
 const {bones,root,chest,head,sides}=joints
 const hips=bones[root],spine=bones[chest],face=bones[head]
 const {fork,crank,fw,rw,pedals}=model
 const rolling=smooth(speed,.059,1.47)
 const spin=distance/(scale*hub),theta=.62+spin*.452
 const tilt=lean*rolling
 rig.rotation.set(grade,0,-tilt,'ZXY')
 fork.rotation.y=-steer
 fw.rotation.x=rw.rotation.x=-spin
 crank.rotation.x=-theta
 hips.position.set(-26*(1-rolling)+5*sin(theta)*rolling,834+72*rolling+3*cos(2*theta)*rolling,99*rolling-22)
 hips.rotation.set(0,-.017*rolling*cos(theta),.017*rolling*sin(theta))
 const leanBody=.314+.132*rolling+Math.min(.058,.008*speed)
 spine.rotation.set(-leanBody,.032*rolling*cos(theta),tilt*.22,'YXZ')
 face.rotation.set(leanBody+.003+.019*sin(theta),clamp(data.glance||0,-.55,.55),.414*tilt)
 const joint=hips.quaternion.clone().multiply(spine.quaternion)
 const base=hips.position.clone().add(spine.position.clone().applyQuaternion(hips.quaternion))
 for(let j=0;j<2;j++){
  const a=sides[j],s=a.s
  const foot=pedals[j]
  foot.position.set(s*121,spindle+s*armLength*cos(theta),reach-s*armLength*sin(theta))
  const alpha=(-.08-.138*s*sin(theta))*rolling
  foot.rotation.x=alpha
  const toe=new T.Quaternion().setFromAxisAngle(axle,alpha)
  const ankle=foot.position.clone().add(V(0,90,91).applyQuaternion(toe))
  if(s<0)ankle.lerp(V(-209,80,-4),1-rolling)
  leg(bones,a,hips,ankle,toe)

  const grip=V(s*235,1048,161).applyQuaternion(fork.quaternion).add(fork.position)
  const shoulder=base.clone().add(bones[a.arm].position.clone().applyQuaternion(joint))
  const tangent=V(s*.071,-.64,-.77).normalize().applyQuaternion(fork.quaternion)
  const wrist=grip.clone().addScaledVector(tangent,-84)
  const axis=V(.72,-.66*s,.188*s).normalize().applyQuaternion(fork.quaternion)
  aimArm(bones,a,shoulder,joint,wrist,basis(tangent,axis),V(.58*s,-.86,.32),1,axle)
  bones[a.fingers].rotation.set(0,0,-s*.91)
 }
}

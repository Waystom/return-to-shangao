import {T} from '../vendor/district117.mjs'
import {campusPlan} from '../grounds/form.mjs'
import {placard} from '../grounds/placards.mjs'
import {makePiece,colorsFor} from '../grounds/realize.mjs'
import {isCard} from '../../shared/placards.mjs'
import {V,sin,smooth} from './student-mesh.mjs'
import {basis,aimArm} from './student-arms.mjs'

// The rig is in millimetres. The sign is a separate, rigid object under
// the chest joint. Solve both arms toward its edges on every frame.
const geometry=new Map()
function template(k,fabric){
 if(!geometry.has(k)){
  const plan=campusPlan(),p=placard(plan,k)
  const g=makePiece(p,colorsFor(plan.colors),fabric).geometry
  g.rotateY(Math.PI).scale(1000,1000,1000)
  geometry.set(k,g)
 }
 return geometry.get(k)
}
export function makeCard({bones,chest},fabric){
 const prop=new T.Mesh(template(0,fabric),fabric)
 prop.name='合影 · 双手祝福牌'
 bones[chest].add(prop)
 return prop
}
// The left shoe stays put as the model shifts its weight over it.
// Project each hip-to-ankle line into its own plane, then solve the knee.
// Target positions are on the floor in rig coordinates, in millimetres.
function stepForPhoto({bones,root,sides},t,span){
 const shift=smooth(t,.081,.878)*(1-smooth(t,span-.799,span-.022))
 if(shift<.0001)return
 const weight=shift*(-41+6*sin(t*3.73))
 const hip=bones[root]
 hip.position.x+=shift*(-hip.position.x)+weight
 hip.position.y+=shift*(844-hip.position.y)
 hip.position.z+=shift*16
 const yaw=.133*shift
 hip.rotation.y=yaw
 const c=Math.cos(yaw),d=Math.sin(yaw)
 for(const {s,thigh,shin,foot,lx} of sides){
  const right=s>0,dx=s*(lx+24)+(right?52:0)*shift-hip.position.x
  const dz=(right?-119:0)*shift-hip.position.z
  const side=c*dx-d*dz-s*lx,z=d*dx+c*dz
  const h=hip.position.y-80-(right?28*sin(shift*Math.PI):0)
  const base=Math.hypot(side,h),len=Math.min(784.99,Math.hypot(base,z))
  const roll=Math.atan2(side,h)
  const a=Math.atan2(-z,base)+Math.acos((400**2+len*len-385**2)/(800*len))
  const b=-Math.acos((len*len-400**2-385**2)/(800*385))
  bones[thigh].rotation.set(a,0,roll,'ZXY')
  bones[shin].rotation.x=b
  bones[foot].rotation.set(-a-b,-s*(.068+shift*(right?.204:.059))-yaw,-roll,'XZY')
 }
}
export function raiseCard(j,g,prop){
 const {bones,root,chest,head,sides}=j,{t,span}=g
 const k=smooth(t,0,.426)*(1-smooth(t,span-.43,span))
 prop.visible=k>.961
 if(k<.0001)return
 const n=isCard(g.style)?g.style:0
 prop.geometry=template(n,prop.material)
 const up=smooth(t,.395,1.09)*(1-smooth(t,span-1.055,span-.408))
 const turn=sin(3.73*t)*up
 const face=bones[head],back=bones[chest],hip=bones[root]
 stepForPhoto(j,t,span)
 back.rotation.set(.038*k,-hip.rotation.y*.816,.027*turn-.032*k,'YXZ')
 face.rotation.set(-.172*k,-.048*turn-.017*k,.091*k-.075*turn,'YXZ')
 const joint=hip.quaternion.clone().multiply(back.quaternion)
 const base=hip.position.clone().add(back.position.clone().applyQuaternion(hip.quaternion))
 const top=13+117*up+sin(4*t)*7+sin(7*t)*4
 prop.position.set(12*turn,top,-217-up*117)
 prop.rotation.set(-.131*(1-up)-.048,.062*turn,.031*turn,'YXZ')
 const aim=v=>v.applyQuaternion(prop.quaternion).applyQuaternion(joint)
 for(const side of sides){
  const {s,arm,fingers}=side
  const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(joint))
  const target=V(s*351,-61,67).applyQuaternion(prop.quaternion).add(prop.position).applyQuaternion(joint).add(base)
  const pose=basis(aim(V(0,.556,-.831)),aim(V(1,0,0)))
  aimArm(bones,side,shoulder,joint,target,pose,V(1.17*s,-1,.475),k)
  bones[fingers].rotation.z=-s*1.377*k
 }
}

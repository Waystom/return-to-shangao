import {T} from '../vendor/district117.mjs'
import {V,clamp} from './student-mesh.mjs'
export function basis(d,x){
 const y=d.clone().normalize().negate()
 const z=x.clone().cross(y).normalize()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z))
}
function armFrame(dir,axis){
 return basis(dir,axis||V(1,0,0))
}
const unit=x=>x.clone().normalize()
function orient(bone,parent,q,k){
 bone.quaternion.slerp(parent.clone().invert().multiply(q),k)
}

// Two-link shoulder / elbow. The pole vector chooses the elbow plane.
export function aimArm(bones,{arm,fore,hand},shoulder,joint,wrist,grip,pole,k,axis){
 const dir=wrist.sub(shoulder)
 const d=clamp(dir.length(),118,527.95),u=unit(dir)
 pole.addScaledVector(u,-pole.dot(u)).normalize()
 const a=(d*d+275*275-253*253)/(2*d)
 const elbow=u.clone().multiplyScalar(a).addScaledVector(pole,Math.sqrt(Math.max(0,275*275-a*a)))
 const up=armFrame(elbow,axis),down=armFrame(u.multiplyScalar(d).sub(elbow),axis)
 orient(bones[arm],joint,up,k)
 orient(bones[fore],up,down,k)
 orient(bones[hand],down,grip,k)
}

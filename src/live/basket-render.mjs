import {T} from '../vendor/district117.mjs'
import {palmBall} from './student.mjs'
import {byCourt,simulate,power,rounds,arc,hand,yawTo,radius} from '../../shared/shot.mjs'
import {distance} from './session.mjs'
const {max,min,cos,sin,PI}=Math
function basketball(){
 const g=new T.Group()
 const leather=new T.MeshStandardMaterial({color:0xee6824,roughness:.74,emissive:0x722105,emissiveIntensity:.4})
 const dark=new T.MeshStandardMaterial({color:0x251c1a})
 const ball=new T.Mesh(new T.SphereGeometry(radius,36,24),leather)
 g.add(ball)
 for(let k=0;k<2;k++){
  const seam=new T.Mesh(new T.TorusGeometry(radius,.0028,5,64),dark)
  seam.rotation.y=PI*.5*k;g.add(seam)
 }
 for(const k of [-1,1]){
  const pts=[]
  for(let j=0;j<64;j++){
   const a=j*PI/32
   pts.push(new T.Vector3(cos(a),k*(.58+.38*cos(a*2)),sin(a)).normalize().multiplyScalar(radius))
  }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),80,.0027,5,true),dark))
 }
 return g
}
const put=(o,p)=>o.position.set(p.x,p.z,-p.y)
function point(a,t){
 const j=t*120,k=Math.floor(j),first=min(k,a.length-1),p=a[first],q=a[min(first+1,a.length-1)],f=j-k
 return {x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f,z:p.z+(q.z-p.z)*f}
}
function rack(){
 const ball=basketball()
 const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x172129,depthWrite:false,transparent:true,opacity:.4}))
 shadow.rotation.x=-PI/2
 const group=new T.Group();group.add(ball,shadow)
 return {group,ball,shadow}
}
export function basketRender(scene,s,audio){
 const root=new T.Group(),pool=[],poses=new Map()
 scene.add(root)
 const trail=new T.InstancedMesh(new T.SphereGeometry(.033,8,6),new T.MeshBasicMaterial({color:0xfff4c7,transparent:true,depthWrite:false,opacity:.9}),20)
 trail.frustumCulled=false
 const ring=new T.Mesh(new T.RingGeometry(.49,.52,64),new T.MeshBasicMaterial({color:0xffdf98,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide}))
 ring.rotation.x=-PI/2
 root.add(trail,ring)
 const mx=new T.Matrix4()
 function guide(c,g,phase,k){
  const p=c.spots[g.i]
  ring.visible=true;ring.position.set(p.x,p.z+.015,-p.y)
  const charging=phase==='charge'
  const v=arc(c,g.i,charging?k:rounds[g.i].target)
  trail.count=0;trail.visible=true
  for(let j=1;j<=18;j++){
   const t=.04+v.time*j/19,z=v.z+v.vz*t-4.905*t*t
   if(z<c.floor+.12)break
   mx.makeScale(1,1,1).setPosition(v.x+v.vx*t,z,-v.y-v.vy*t)
   trail.setMatrixAt(trail.count++,mx)
  }
  trail.instanceMatrix.needsUpdate=true
  trail.material.opacity=charging?.98:.49
  trail.material.color.set(charging&&Math.abs(k-rounds[g.i].target)<rounds[g.i].width?0x76ffc3:0xffefbb)
 }
 function applyCamera(cam,c,g,shooting){
  const mobile=cam.aspect<.95
  if(shooting){
   const p=c.spots[g.i],yaw=yawTo(p,c),a=sin(yaw),b=cos(yaw)
   const side=mobile?.87:2.38,d=mobile?4.32:3.59
   cam.position.set(p.x-a*d+b*side,p.z+1.88,-p.y+b*d+a*side)
   cam.lookAt(c.x,c.floor+(mobile?1.97:2.05),-c.y)
   cam.fov=mobile?58:54
  }else{
   // The portrait camera needs more room. Avoid the dorm fence and the gym walls.
   const d=mobile?(['c14','c16','c21','c22'].includes(c.id)?-13.5:13.5):6.8
   // Slight diagonal sideline view frames the full parabolic arc and the shooter.
   const x=c.x+4.4*c.dx+c.dy*d,y=c.y+4.4*c.dy-c.dx*d
   cam.position.set(x,c.floor+2.38,-y)
   cam.lookAt(c.x+3.1*c.dx,c.floor+1.9,-c.y-3.1*c.dy)
   cam.fov=mobile?66:54
  }
  cam.updateProjectionMatrix()
 }
 function step(here,cam,current,now,contact,replay){
  poses.clear();poses.clipActor=null;root.visible=true;trail.visible=ring.visible=false
  let index=0
  for(const live of s.courts.values()){
   if(replay&&current!==live.id)continue
   const local=current===live.id,clip=local&&replay,g=clip?clip.game:live
   const c=byCourt.get(g.id)
   if(!c||distance(c,here)>50)continue
   const id=g.ids[g.turn],shooting=id===s.id
   if(local)applyCamera(cam,c,g,!clip&&(shooting||g.kind==='open'&&!g.private||g.kind==='done'))
   if(g.kind==='done'||g.kind==='open'&&!g.private||s.blocked(id))continue
   const p=c.spots[g.i],yaw=yawTo(p,c)
   // An observer standing on the sideline can cover the shooter on a narrow screen.
   if(local&&(clip||cam.aspect<.95&&!shooting)){
    for(const peer of s.players.values())if(peer.id!==id&&(clip&&g.ids.includes(peer.id)||distance(peer.pose,c.wait)<.75||peer.id===s.id))poses.set(peer.id,{hidden:true})
   }
   const t=clip?clip.elapsed:g.shot?(now-g.shot.at)/1000:-10
   const dt=clip?max(0,540+t*1000):contact&&shooting?performance.now()-contact.at:g.charge?max(0,now-g.charge):0
   const k=g.shot?g.shot.k:contact&&shooting&&contact.frozen!=null?contact.frozen:power(dt,g.i)
   const phase=t>=0?'release':t>=-.14?'lift':g.charge||contact&&shooting?'charge':'ready'
   const hoop={phase,power:k,t:phase==='lift'?t+.14:phase==='release'?t:dt/1000}
   poses.set(id,{...p,yaw,hoop})
   if(clip)poses.clipActor={...clip.actor,pose:{...p,yaw,pitch:0,action:'idle',u:c.u,zone:'campus'}}
   let kit=pool[index]
   if(!kit){kit=rack();pool.push(kit);root.add(kit.group)}
   index++
   kit.group.visible=true
   let q
   if(t>=0){
    const key=g.shot.at+g.id+(clip?clip.start:'')
    if(kit.key!==key){
     kit.key=key;kit.sim=simulate(c,g.i,k);kit.next=0
    }
    const events=kit.sim.events
    while(kit.next<events.length&&events[kit.next].t<=t){
     const e=events[kit.next++]
     if(local&&!clip?.still&&t-e.t<.33)audio.play(e.kind,min(1,.47+e.speed*.11))
    }
    q=point(kit.sim.path,t)
    kit.ball.rotation.set(t*9.1,-yaw,.3,'YXZ')
   }else{
    q=hand(p,yaw,palmBall(hoop));kit.ball.rotation.set(.14,-yaw,0)
   }
   put(kit.ball,q)
   kit.shadow.position.set(q.x,c.floor+.012,-q.y)
   kit.shadow.scale.setScalar(.13+.036*(q.z-c.floor))
   kit.shadow.material.opacity=.37/(1+q.z-c.floor)
   if(local&&shooting&&!g.shot)guide(c,g,phase,k)
  }
  for(let n=index;n<pool.length;n++)pool[n].group.visible=false
  return poses
 }
 return {step,hide(){root.visible=false}}
}

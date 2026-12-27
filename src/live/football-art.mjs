import {T} from '../vendor/district117.mjs'
import {V} from './student-mesh.mjs'
import {radius,grass,target,sideOf,aim,predict,closeEnough,range} from '../../shared/football.mjs'

// Truncate the 12 vertices of an icosahedron, then spherically subdivide each
// leather panel. Dark seams are part of the same vertex-coloured draw call.
export function panels(){
 const g=new T.IcosahedronGeometry(1,0),a=g.attributes.position
 const corners=[],faces=[],links=[]
 for(let i=0;i<a.count;i+=3){
  const side=[]
  for(let j=0;j<3;j++){
   const v=V().fromBufferAttribute(a,i+j).normalize()
   let ix=corners.findIndex(c=>c.distanceTo(v)<.00001)
   if(ix<0){ix=corners.push(v)-1;links[ix]=new Set()}
   side.push(ix)
  }
  const hex=[]
  for(let j=0;j<3;j++){
   const p=side[j],q=side[(j+1)%3]
   links[p].add(q);links[q].add(p)
   hex.push(corners[p].clone().lerp(corners[q],1/3).normalize(),corners[q].clone().lerp(corners[p],1/3).normalize())
  }
  faces.push(hex)
 }
 g.dispose()
 for(const [i,c] of corners.entries()){
  const u=V(0,1,0).cross(c).normalize(),v=c.clone().cross(u)
  const angle=q=>Math.atan2(q.dot(v),q.dot(u))
  faces.push([...links[i]].map(j=>c.clone().lerp(corners[j],1/3).normalize()).sort((x,y)=>angle(x)-angle(y)))
 }
 const pos=[],nor=[],col=[]
 const seam=new T.Color('#303a42')
 function facet(c,x,y,z,n=0){
  if(n){
   const d=x.clone().add(y).normalize(),e=y.clone().add(z).normalize(),f=z.clone().add(x).normalize()
   facet(c,x,d,f,n-1);facet(c,d,y,e,n-1);facet(c,f,e,z,n-1);facet(c,d,e,f,n-1)
   return
  }
  for(const q of [x,y,z]){pos.push(q.x*radius,q.y*radius,q.z*radius);nor.push(q.x,q.y,q.z);col.push(c.r,c.g,c.b)}
 }
 for(const [i,face] of faces.entries()){
  const center=face.reduce((a,b)=>a.add(b),V()).normalize()
  const inner=face.map(p=>p.clone().lerp(center,.039).normalize())
  const shade=new T.Color(face.length===5?(i%4===0?'#c94929':'#162d38'):'#fff9e3')
  for(const [j,q] of face.entries()){
   const k=(j+1)%face.length
   facet(shade,center,inner[j],inner[k],2)
   facet(seam,q,face[k],inner[k],2);facet(seam,q,inner[k],inner[j],2)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,data] of [['position',pos],['normal',nor],['color',col]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
 return geo
}
function contact(){
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,48)
 r.addColorStop(0,'#101713ff');r.addColorStop(.42,'#091611bf');r.addColorStop(1,'#0a1c1300')
 g.fillStyle=r;g.fillRect(0,0,96,96)
 const disc=new T.Mesh(new T.PlaneGeometry(.47,.47),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}))
 disc.rotation.x=-Math.PI/2
 return disc
}
const accent=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,toneMapped:false,depthWrite:false})
export function footballArt(scene){
 const root=new T.Group()
 root.name='田径场 · 踢球';root.visible=false;root.userData.omitFromNote=true
 const ball=new T.Mesh(panels(),new T.MeshStandardMaterial({vertexColors:true,roughness:.74,emissive:0x21201b,side:T.DoubleSide}))
 const shade=contact(),aimAt=new T.Group()
 const ring=new T.Mesh(new T.TorusGeometry(.85,.038,6,48),accent(0xffd855,.98))
 const ring2=new T.Mesh(new T.TorusGeometry(.68,.014,4,48),accent(0xffedab,.8))
 const mark=new T.Mesh(new T.CircleGeometry(.83,40),accent(0xffc130,.106));mark.material.side=T.DoubleSide
 const circle=new T.Mesh(new T.TorusGeometry(.26,.014,5,32),accent(0xffda66,.97))
 circle.rotation.x=-Math.PI/2
 aimAt.add(ring,ring2,mark)
 const dots=new T.InstancedMesh(new T.SphereGeometry(.048,8,6),accent(0xffefbb,.88),34)
 dots.frustumCulled=false
 const sample=new T.Object3D()
 root.add(shade,circle,ball,dots,aimAt);scene.add(root)
 let old=null
 function show(b,st,p,power,now){
  if(!b||!st){root.visible=false;old=null;return}
  root.visible=true
  if(old&&range(old,b)<3.7){
   const dx=b.x-old.x,dy=b.y-old.y
   const stride=Math.hypot(dx,dy)
   if(stride>.0001)ball.rotateOnWorldAxis(V(-dy,0,-dx).normalize(),stride/radius)
  }
  old={x:b.x,y:b.y}
  ball.position.set(b.x,b.h+grass,-b.y)
  const lift=Math.min(1,(b.h-radius)/3)
  shade.position.set(b.x,grass+.018,-b.y)
  shade.scale.setScalar(1+lift*1.74);shade.material.opacity=.78-lift*.58
  const play=st.active&&!st.lock
  circle.visible=play;circle.position.set(b.x,grass+.025,-b.y)
  circle.scale.setScalar(1+.06*Math.sin(now*.005)+Math.min(2,range(p,b)/18))
  aimAt.visible=play&&st.n===1
  if(aimAt.visible){
   const dir=sideOf(b),a=target(dir,st.round)
   aimAt.position.set(a.x,grass+a.h,-a.y+dir*.17)
   ring2.scale.setScalar(.93+Math.sin(now*.004)*.06)
  }
  dots.visible=play&&closeEnough(p,b)
  if(!dots.visible)return
  const points=predict(b,aim(p.yaw,p.pitch,power??.704))
  dots.material.color.set(power==null?0xffeeb4:power>=.86?0xff784a:0xffd049)
  dots.material.opacity=power==null?.72:.97
  dots.count=0
  for(let i=1;i<points.length;i++){
   const a=points[i]
   sample.position.set(a.x,a.h+grass,-a.y)
   sample.scale.setScalar(i===points.length-1?1.89:.6+.74*(i/points.length))
   sample.updateMatrix();dots.setMatrixAt(dots.count++,sample.matrix)
  }
  dots.instanceMatrix.needsUpdate=true
 }
 return {show}
}

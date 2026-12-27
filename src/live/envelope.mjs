import {T} from '../vendor/district117.mjs'

// A single folded envelope. No portrait, name or text is ever put on a texture.
function model(){
 const positions=[],colors=[],col=new T.Color()
 const tri=(a,b,c,color)=>{
  positions.push(...a,...b,...c);col.set(color)
  for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b)
 }
 const plane=(x1,y1,x2,y2,z,color)=>{
  const a=[x1,y1,z],b=[x2,y1,z],c=[x2,y2,z],d=[x1,y2,z]
  tri(a,b,c,color);tri(c,d,a,color)
 }
 const w=.194,h=.132
 plane(-w,-h,w,h,0,0xd5b079)
 for(const k of [-1,1]){
  tri([k*w,h,.002],[k*w,-h,.002],[k*.008,-.012,.012],k<0?0xecd7ae:0xf5e5bf)
  tri([k*w,-h,.006],[0,-h,.006],[0,.004,.016],0xffedc6)
  tri([k*w,h,.006],[0,h,.006],[0,-.028,.024],0xfff8e2)
  for(let i=-4;i<=4;i++){
   const y=k*h,x=i*.041-.010,p=y-k*.011,z=.009
   const a=[x,y,z],b=[x+.022,y,z],c=[x+.013,p,z],d=[x-.009,p,z]
   const ink=i%2===0?0xb64b36:0x2b645f
   tri(a,b,c,ink);tri(a,c,d,ink)
  }
 }
 const seal=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a)-.016,z]
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=a+Math.PI/12
  tri(seal(.033+(i%2)*.002,a,.027),seal(.033+((i+1)%2)*.002,b,.027),seal(0,0,.035),0xb63d2c)
 }
 tri([-.018,-.013,.036],[.015,0,.036],[-.001,-.021,.036],0xffe9ab)
 tri([-.001,-.033,.036],[.015,0,.036],[.009,-.026,.036],0xffce82)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const obj=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}))
 const ring=new T.Mesh(new T.RingGeometry(.18,.195,36),new T.MeshBasicMaterial({color:0xffd786,side:T.DoubleSide,transparent:true,opacity:.77,depthWrite:false,toneMapped:false}))
 ring.rotation.x=-Math.PI/2
 const root=new T.Group()
 root.add(obj,ring);root.traverse(m=>m.layers.set(12))
 return {obj,root,ring}
}

export function envelopeMarker(parent){
 let piece
 return (inbox,here,cam,t,actors,third)=>{
  let best=13,p=null
  if(inbox)for(const m of inbox){
   if(m.opened||m.pose.zone!==here.zone||Math.abs(m.pose.z-here.z)>1.46)continue
   const d=Math.hypot(m.pose.x-here.x,m.pose.y-here.y)
   if(d>=best||d<.45)continue
   p=m.pose;best=d
  }
  if(!p){if(piece)piece.root.visible=false;return false}
  if(!piece){piece=model();parent.add(piece.root)}
  const {obj,root,ring}=piece
  root.visible=true
  root.position.set(p.x,p.z,-p.y)
  let occupied=false
  for(const a of actors.values()){
   const g=a.doll.group,v=g.position
   if(g.visible&&Math.abs(v.y-p.z)<1.46&&Math.hypot(v.x-p.x,v.z+p.y)<.55){occupied=true;break}
  }
  // Float over the sender's head if they stay to wait for a friend.
  const height=occupied?2.037:third?1.53:1.214
  obj.position.y=height+.048*Math.sin(2.2*t)
  obj.quaternion.copy(cam.quaternion)
  obj.rotateY(.18*Math.cos(t*1.7))
  obj.rotateZ(-.09+.072*Math.sin(t*1.86))
  obj.scale.setScalar(Math.min(1.65,Math.max(.82,.64+best*.12)))
  ring.position.y=.036
  ring.scale.setScalar(1.04+.13*Math.sin(2.2*t))
  return true
 }
}

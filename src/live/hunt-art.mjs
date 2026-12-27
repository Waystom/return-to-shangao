import {T} from '../vendor/district117.mjs'
const {sin,cos,PI}=Math

// The contour map uses the same field as capture checks. Tall barriers and
// low surfaces must look distinct, especially in the canteen.
export function miniMap(c,field){
 const {w,h,tiles,x0,y0}=field
 const scale=Math.min(596/w,284/h)
 const source=document.createElement('canvas')
 source.width=w;source.height=h
 const ctx=source.getContext('2d')
 const a=ctx.createImageData(w,h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,val=tiles[k]
  const ink=val&2?[21,64,59]:val&1?[231,226,203]:[111,148,132]
  const off=4*((h-1-j)*w+i)
  a.data[off]=ink[0];a.data[off+1]=ink[1];a.data[off+2]=ink[2];a.data[off+3]=255
 }
 ctx.putImageData(a,0,0)
 const cw=c.width=Math.ceil(w*scale),ch=c.height=Math.ceil(h*scale),g=c.getContext('2d')
 const toX=x=>(x*10-x0+.5)*cw/w,toY=y=>(h+y0-y*10-.5)*ch/h
 function ring(x,y,r,color,l=2){
  g.beginPath();g.arc(x,y,r,0,PI*2);g.strokeStyle=color;g.lineWidth=l;g.stroke()
 }
 function dot(x,y,r,v){
  g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=v;g.fill()
 }
 return (p,clue,t,calls)=>{
  g.drawImage(source,0,0,cw,ch)
  const x=toX(p.x),y=toY(p.y)
  if(clue?.end>t){
   const pulse=t*.0018%1,u=clue.item
   if(u){
    const tx=toX(u.x),ty=toY(u.y)
    g.save()
    g.setLineDash([5,8]);g.strokeStyle='#b54121';g.lineWidth=3
    g.beginPath();g.moveTo(x,y)
    if(clue.way)for(const q of clue.way.slice(1))g.lineTo(toX(q.x),toY(q.y))
    else g.lineTo(tx,ty)
    g.lineWidth=7;g.strokeStyle='#fff8cf';g.stroke()
    g.lineWidth=4;g.strokeStyle='#ad3317';g.stroke()
    g.restore()
    dot(tx,ty,12,'#d66028');ring(tx,ty,14,'#fff',4);ring(tx,ty,19+pulse*24,'#b94b13',4)
   }else if(clue.sector!=null){
    const direction=clue.sector*PI/4-PI/2
    g.save();g.translate(x,y);g.rotate(direction)
    g.fillStyle='#c04d1d67';g.beginPath();g.moveTo(0,0);g.arc(0,0,cw+ch,-.424,.424);g.fill()
    g.beginPath();g.arc(0,0,32+155*pulse,-.42,.42);g.lineWidth=7;g.strokeStyle='#ae401d';g.stroke()
    g.restore()
   }else if(clue.origin){
    const a=toX(clue.origin.x),b=toY(clue.origin.y)
    dot(a,b,9,'#6a55be');ring(a,b,11+22*pulse,'#5951bd',4)
   }
  }
  if(calls?.size){
   g.save()
   for(const b of calls.values()){
    const xx=toX(b.x),yy=toY(b.y),pulse=t*.00134%1
    const color=b.self?'#395e55':'#5c41bd'
    ring(xx,yy,19+32*pulse,color,6)
    if(!b.self){
     dot(xx,yy,24,'#fff9df')
     dot(xx,yy,21,color)
     g.textAlign='center';g.font='700 30px sans-serif';g.fillStyle='#fff9df'
     g.fillText(b.n+1,xx,yy+11)
    }
   }
   g.restore()
  }
  g.save();g.translate(x,y);g.rotate(p.yaw)
  g.fillStyle='#0d747e44';g.beginPath();g.moveTo(0,0);g.arc(0,0,74,-2.17,-.97);g.fill()
  g.lineJoin='round';g.beginPath();g.moveTo(0,-27);g.lineTo(15,15);g.lineTo(0,9);g.lineTo(-15,15);g.closePath()
  g.strokeStyle='#173f39';g.lineWidth=9;g.stroke()
  g.strokeStyle='#fffce8';g.lineWidth=5;g.stroke()
  g.fillStyle='#c23e1e';g.fill();g.restore()
 }
}

export function paperPlane(color=0xffc94d){
 const pos=[],rgb=[]
 const nose=[0,.018,-.235],l=[-.175,.04,.18],r=[.175,.04,.18]
 const spine=[0,-.058,.13],a=[-.033,.004,.118],b=[.033,.004,.118]
 function fold(v,u,t,n){
  const ink=new T.Color(n)
  pos.push(...v,...u,...t)
  for(let i=0;i<3;i++)rgb.push(ink.r,ink.g,ink.b)
 }
 fold(nose,a,l,color)
 fold(nose,a,spine,0xcf641f)
 fold(nose,spine,b,0xef9338)
 fold(nose,b,r,0xffe78b)
 fold([.106,.037,.045],[.117,.037,.071],[.063,.022,.053],0xc34f28)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.77,vertexColors:true,emissive:0x602706,emissiveIntensity:.54})
 const mesh=new T.Mesh(geo,mat);mesh.name='课间 · 折纸飞机';return mesh
}

function planeSignal(){
 const o=new T.Group(),plane=paperPlane()
 o.add(plane)
 const ring=new T.Mesh(new T.RingGeometry(.31,.338,42),new T.MeshBasicMaterial({color:0xffc045,side:T.DoubleSide,depthWrite:false,toneMapped:false,transparent:true}))
 ring.rotation.x=-PI/2;ring.position.y=.026;o.add(ring)
 const vane=new T.Mesh(new T.OctahedronGeometry(.085),new T.MeshBasicMaterial({color:0xffe790,toneMapped:false}))
 vane.scale.y=1.42
 o.add(vane)
 const dotMat=new T.MeshBasicMaterial({color:0xffda66,toneMapped:false,depthWrite:false})
 for(let k=0;k<6;k++){
  const dot=new T.Mesh(new T.OctahedronGeometry(.015+.002*k),dotMat)
  dot.position.set(.196*cos(k*.65),.21+.084*k,.196*sin(k*.65))
  o.add(dot)
 }
 o.userData={plane,vane,ring}
 return o
}
function hunter(){
 const o=new T.Group()
 const pin=new T.Mesh(new T.ConeGeometry(.098,.145,4),new T.MeshBasicMaterial({color:0xff713b,toneMapped:false}))
 pin.rotation.z=PI
 o.add(pin)
 const halo=new T.Mesh(new T.TorusGeometry(.092,.014,6,20),new T.MeshBasicMaterial({color:0xffecb1,toneMapped:false}))
 halo.position.y=.155
 o.add(halo)
 return o
}
export function huntProps(scene){
 let planes=[],signals=[],parent,lit,guide
 const bit=new T.Object3D()
 const add=()=>{parent=new T.Group();parent.name='课间活动';scene.add(parent)}
 function clear(){
  if(parent){
   parent.traverse(m=>{if(m.isInstancedMesh)m.dispose();m.geometry?.dispose();m.material?.dispose()})
   parent.removeFromParent();parent=null
  }
  planes=[];signals=[];guide=null;lit=null
 }
 function showTrail(trail,y,time){
  if(!trail?.way||trail.end<=time){if(lit)lit.visible=false;return}
  if(!lit){
   const material=new T.MeshBasicMaterial({color:0xffce53,transparent:true,depthWrite:false,toneMapped:false})
   lit=new T.InstancedMesh(new T.OctahedronGeometry(1),material,200)
   lit.name='金色引路纸屑';lit.frustumCulled=false
   parent.add(lit)
  }
  lit.visible=true
  if(trail.way!==guide){
   guide=trail.way
   let len=.41,count=0
   for(let i=1;i<guide.length&&count<200;i++){
    const p=guide[i-1],q=guide[i],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)
    for(;len<=d&&count<200;len+=.52){
     bit.position.set(p.x+dx*len/d,y+.082+.025*sin(count),-p.y-dy*len/d)
     bit.rotation.set(.03,-Math.atan2(dx,dy),.12*cos(count))
     bit.scale.set(.05,.027,.145)
     bit.updateMatrix()
     lit.setMatrixAt(count++,bit.matrix)
    }
    len-=d
   }
   lit.count=count;lit.instanceMatrix.needsUpdate=true
  }
  lit.material.opacity=(.91+.084*sin(time*.006))*Math.min(1,(trail.end-time)/650)
 }
 function draw(active,field,state,peers,time,trail){
  if(!active){if(parent)clear();return}
  if(!parent)add()
  if(state.phase==='planes'){
   showTrail(trail,field.g.z,time)
   state.planes.forEach((p,i)=>{
    if(!p){if(planes[i])planes[i].visible=false;return}
    if(!planes[i]){planes[i]=planeSignal();parent.add(planes[i])}
    const o=planes[i],{plane,vane,ring}=o.userData,a=time*.0019+i
    o.visible=true;o.position.set(p.x,field.g.z,-p.y)
    plane.position.y=1+.066*sin(a*1.44)
    plane.rotation.set(.32+.065*sin(a),a*.72,.28*cos(a*.7))
    ring.scale.setScalar(1+.125*sin(a*2));ring.material.opacity=.74+.24*sin(a)
    vane.position.y=1.46+.048*cos(a*1.8);vane.rotation.y=a
   })
  }
  let count=0
  for(const p of peers){
   if(!p.seeker)continue
   if(!signals[count]){signals[count]=hunter();parent.add(signals[count])}
   const signal=signals[count++],v=p.pose
   signal.visible=true;signal.position.set(v.x,v.z+(v.action==='crouch'?1.52:1.94),-v.y)
   signal.rotation.y=time*.0025
  }
  for(let k=count;k<signals.length;k++)signals[k].visible=false
 }
 return {draw,clear}
}

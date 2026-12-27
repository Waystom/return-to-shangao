import {T} from '../vendor/district117.mjs'
import {builder,TAU,sin,cos,V,clamp} from './student-mesh.mjs'
import {NET,launcher,spot,facing,stance,sampleShot,responds} from '../../shared/shuttle.mjs'

function graphic(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4;return map
}
const plane=(w,h,map,opacity=1)=>{
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,opacity,
  depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 m.rotation.x=-Math.PI/2
 return m
}
function chalk(){
 const map=graphic(768,1536,(g,w,h)=>{
  g.translate(w/2,h/2);g.scale(100,100)
  g.fillStyle='#02646e45';g.fillRect(-3.05,-6.7,6.1,13.4)
  g.beginPath();g.rect(-3.05,-6.7,6.1,13.4)
  for(const s of [-1,1]){
   g.moveTo(s*2.59,-6.7);g.lineTo(s*2.59,6.7)
   for(const d of [1.98,5.94]){
    g.moveTo(-3.05,d*s);g.lineTo(3.05,d*s)
   }
   g.moveTo(0,s*1.98);g.lineTo(0,s*6.7)
  }
  g.lineWidth=.082;g.strokeStyle='#12222a61';g.stroke()
  g.lineWidth=.048;g.strokeStyle='#fff7ba';g.stroke()
  g.fillStyle='#edffc9'
  for(const i of [-1,1])for(const j of [-1,1]){
   g.save();g.scale(i,j)
   g.beginPath();g.moveTo(3.11,6.76);g.lineTo(3.34,6.76);g.lineTo(3.11,6.99);g.fill()
   g.restore()
  }
 })
 const p=plane(7.68,15.36,map,.88);p.position.y=.023;p.renderOrder=1
 return p
}

export function shuttleMesh(){
 const {grid,ell,sweep,loft,finish}=builder()
 const cork=0xffe8ac,elastic=0x183a3e
 ell(cork,0,-4,0,13.1,13.4,13.1,22,11)
 loft(cork,[[-6,13,13],[8,13,13]],20)
 loft(elastic,[[2,13.48,13.48],[7,13.49,13.49]],20)
 for(let i=0;i<16;i++){
  const arc=i*TAU/16,pale=i%2?0xfffdf4:0xf8ffcf
  const at=(h,u,r=10+h*.316)=>{
   const a=arc+u-.00167*h
   return [r*sin(a),h,r*cos(a)]
  }
  grid(4,7,(s,t)=>{
   const w=(2*s-1),k=28+42*t-8*w*w*t*t*t
   return at(k,.216*w*(.5+.48*sin(t*2.34)),10+k*.316+.87*(1-w*w)+.64*w)
  },pale)
  sweep(0xe4e5c6,[[...at(6,0),1.1],[...at(23,0),.85],[...at(47,0),.74],[...at(66,0),.56]],5)
 }
 for(const h of [17,22,27])loft(h===22?0xdde945:0xf9ffee,[[h,10.9+.316*h,10.9+.316*h],[h+1.8,11.5+.316*h,11.5+.316*h]],22)
 const o=new T.Mesh(finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,emissive:0x373726,side:T.DoubleSide}))
 o.name='羽毛球 · 十六羽';return o
}
// A wheeled launcher at the north service box for solo practice.
function feeder(){
 const {sweep,loft,ell,finish}=builder()
 const dark=0x152837,grey=0x4e6a71,bone=0xe1e9df,mustard=0xff9b23
 function rod(c,a,b,r){sweep(c,[[...a,r],[...b,r]],12)}
 for(const i of [-1,1])for(const j of [-1,1]){
  rod(grey,[0,151,0],[i*275,91,j*231],26)
  rod(dark,[i*275-27,59,j*231],[i*275+27,59,j*231],57)
  rod(grey,[i*275-29,59,j*231],[i*275+29,59,j*231],29)
 }
 loft(dark,[[132,230,148,0,0,.36],[163,259,171,0,0,.36],[432,237,154,0,0,.38],[455,181,133,0,0,.38]],24)
 loft(mustard,[[393,244,161,0,0,.38],[422,242,161,0,0,.38]],24)
 rod(grey,[0,415,0],[0,1295,0],48)
 for(const x of [-1,1])rod(bone,[x*138,441,0],[x*138,1254,0],23)
 rod(mustard,[0,1252,-117],[0,1330,166],118)
 rod(dark,[0,1328,158],[0,1343,209],85)
 for(const x of [-1,1]){
  ell(dark,120*x,1284,66,82,145,154)
  ell(mustard,160*x,1284,66,51,102,112)
 }
 for(let i=0;i<13;i++)loft(bone,[[1398+27*i,23,23,-40],[1454+27*i,52,52,-40]],14)
 for(const s of [-1,1])rod(grey,[s*63,1376,-40],[s*63,1802,-40],8)
 rod(mustard,[0,1794,-40],[0,1811,-40],79)
 const m=new T.Mesh(finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.57,side:T.DoubleSide}))
 m.name='练习发球器';m.scale.setScalar(.001);m.position.set(launcher.x,.014,-launcher.y);m.rotation.y=launcher.yaw;return m
}
function marker(goal){
 const map=graphic(192,192,g=>{
  g.translate(96,96)
  const ring=(r,c,w)=>{g.beginPath();g.arc(0,0,r,0,TAU);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  if(goal){
   g.beginPath();g.arc(0,0,80,0,TAU);g.fillStyle='#f29417b5';g.fill()
   ring(78,'#8a5613',18);ring(78,'#ffec79',10);ring(51,'#fff3be',4)
   g.beginPath();for(let i=0;i<=10;i++){
    const a=i*TAU/10,r=i%2?15:35
    g.lineTo(sin(a)*r,-cos(a)*r)
   }
   g.fillStyle='#fffcd0';g.fill()
  }else{
   ring(71,'#073749af',20);ring(71,'#c4ffff',10)
   for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.fillStyle='white';g.fillRect(-5,-96,10,39)}
   ring(7,'#bfffff',12)
  }
 })
 const o=plane(goal?2.13:1.18,goal?2.13:1.18,map)
 o.renderOrder=goal?3:4
 return o
}
function aura(){
 const map=graphic(128,128,g=>{
  const r=g.createRadialGradient(64,64,8,64,64,64)
  r.addColorStop(0,'#ffffb8e8');r.addColorStop(.25,'#edf43e9a')
  r.addColorStop(.54,'#edaf032f');r.addColorStop(1,'#ffe62400')
  g.fillStyle=r;g.fillRect(0,0,128,128)
  g.beginPath();g.arc(64,64,40,0,TAU);g.strokeStyle='#1c362aab';g.lineWidth=8;g.stroke()
  g.lineWidth=4;g.strokeStyle='#faff83';g.stroke()
 })
 const s=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}))
 s.renderOrder=6;s.scale.set(.56,.56,1);return s
}
function ribbon(){
 const n=13,pos=new T.BufferAttribute(new Float32Array(n*6),3)
 const geo=new T.BufferGeometry(),indices=[],uv=[]
 for(let i=0;i<n;i++){
  const v=i*2
  if(i>0)indices.push(v-2,v-1,v,v,v-1,v+1)
  uv.push(i/(n-1),0,i/(n-1),1)
 }
 geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
 const map=graphic(256,16,(g,w,h)=>{
  const grd=g.createLinearGradient(0,0,w,0)
  grd.addColorStop(0,'#fffcbe');grd.addColorStop(.37,'#fff982b3');grd.addColorStop(1,'#fffeb200')
  g.fillStyle=grd;g.fillRect(0,0,w,h)
 })
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,opacity:.96,toneMapped:false,side:T.DoubleSide,depthWrite:false}))
 m.frustumCulled=false;m.renderOrder=5
 m.userData.draw=(v,t,front)=>{
  for(let i=0;i<n;i++){
   const b=sampleShot(v,t-14*i)
   const right=V(b.vx,b.vz,-b.vy).cross(front).normalize().multiplyScalar(.042*(1-i/n))
   pos.setXYZ(i*2,b.x+right.x,b.z+right.y,-b.y+right.z)
   pos.setXYZ(i*2+1,b.x-right.x,b.z-right.y,-b.y-right.z)
  }
  pos.needsUpdate=true
 }
 return m
}

export function badmintonCourt(scene){
 const root=new T.Group()
 scene.add(root)
 root.name='课间羽毛球';root.position.set(NET.x,NET.z,-NET.y)
 const aim=marker(false),target=marker(true),machine=feeder(),ball=shuttleMesh(),light=aura(),trail=ribbon()
 const map=graphic(160,160,g=>{
  const r=g.createRadialGradient(80,80,14,80,80,80)
  r.addColorStop(0,'#102320');r.addColorStop(1,'#07151c00');g.fillStyle=r;g.fillRect(0,0,160,160)
 })
 const shadow=plane(.56,.56,map),fixed=plane(1.31,1.17,map,.65)
 fixed.position.set(launcher.x,.027,-launcher.y);shadow.renderOrder=2
 root.add(chalk(),machine,fixed,shadow,aim,target,trail,ball,light)
 const y=V(0,1,0)
 function draw(g,now,v,choice){
  root.visible=true
  const sign=facing(g.me),p=sampleShot(v,now)
  const solo=g.style==='solo'
  machine.visible=fixed.visible=solo
  const q=spot(g.me,choice.lane,choice.depth)
  aim.position.set(q.x,.037,-q.y)
  aim.visible=responds(g.style,v)&&v.from!==g.me||g.style!=='solo'
  aim.scale.setScalar(1+.063*sin(.008*now))
  target.visible=!!g.goal
  if(g.goal){
   const dest=spot(g.me,g.goal.lane,g.goal.depth)
   target.position.set(dest.x,.029,-dest.y)
   target.rotation.z=sign===1?0:Math.PI
   target.material.opacity=.89+.11*sin(.007*now)
  }
  const k=clamp((now-v.at)*.01)
  const flying=now>=v.at&&now<=v.at+v.ms
  ball.visible=light.visible=shadow.visible=trail.visible=flying
  if(!flying)return
  const speed=V(p.vx,p.vz,-p.vy).normalize()
  ball.position.set(p.x,p.z,-p.y)
  ball.quaternion.setFromUnitVectors(y,speed.negate());ball.rotateY(.017*(now-v.at))
  ball.scale.setScalar(.00168)
  light.position.copy(ball.position)
  light.material.opacity=.91
  light.scale.setScalar((.59+.09*sign*p.y/6)*(1+.8*(1-k)))
  shadow.position.set(p.x,.032,-p.y)
  shadow.scale.setScalar(.82+.06*p.z);shadow.material.opacity=.91-.079*p.z
  trail.userData.draw(v,now,V(0,-.4,-sign))
  trail.material.color.setHex(v.kind==='out'?0xff885f:v.grade==='clean'?0x91ffec:0xffffb1)
 }
 function clear(){root.visible=false}
 function camera(cam,g){
  const sign=facing(g.me)
  // Keep the near baseline in view in phone portrait, with the top of the
  // high clear below the score. No camera shake and no compulsory tracking.
  const tall=clamp((1.19-cam.aspect)/.69)
  const short=clamp((810-innerHeight)/460)
  const compact=short*(1-tall)
  const fov=59.5+15.5*tall+7.8*compact+8.1*short*tall+Math.max(0,(.43-cam.aspect)*118)
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  const h=6.4+2.78*tall+.82*compact
  const distance=14.18-1.6*tall+.28*compact
  cam.position.set(NET.x,NET.z+h,-NET.y+sign*distance)
  cam.rotation.set(-.337-.389*tall-.061*compact+.014*tall*short,g.me?Math.PI:0,0,'YXZ')
 }
 return {draw,clear,camera}
}

export function courtPlayers(g,v,now,s,originals){
 return g.group.map(m=>{
  const r=stance(m.n,v,v===g.flight?g.next:null,now)
  const base=s.players.get(m.id)
  if(base?.look)originals.set(m.n,base.look)
  return {id:m.id,name:m.name,look:base?.look||originals.get(m.n),pose:{...r,x:r.x+NET.x,y:r.y+NET.y,
   z:NET.z+.016,pitch:0,u:0,zone:'campus'}}
 })
}

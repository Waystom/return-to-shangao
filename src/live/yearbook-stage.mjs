import {T} from '../vendor/district117.mjs'
import {breathe} from '../launch.mjs'
import {createStudent} from './student.mjs'
import {photoMax} from '../../shared/graduation.mjs'

// Photo sets are temporary scene objects. Participants stay in their own
// classroom, including those sitting, and never send artificial pose updates.
const places=[
 {x:0,y:-65.5,z:.064,yaw:0},
 {x:-.1,y:-96.85,z:.119,yaw:.015},
 {x:11.2,y:149,z:.097,yaw:-Math.PI/2}
]
const sin=Math.sin,cos=Math.cos
const width=2048,height=1236
export function formation(count,where){
 if(!Number.isInteger(count)||count<1||count>photoMax||!places[where])throw Error('合影人数或场景无效')
 const base=places[where]
 const rows=count<7?1:count<=16?2:count<=30?3:4
 const columns=Math.ceil(count/rows)
 const delta=columns<=6?.696:.722
 const pitch=rows<3?.436:.475,rise=.74
 const span=Math.max(2.7,(columns-1)*delta+1.36)
 const fov=where===0?44:39
 const aspect=width/height
 const eye=1.33+.339*(rows-1)+Math.max(0,columns-5)*.036
 const half=fov*Math.PI/360
 const full=count>=5
 // Choose the distance using both the horizontal extent AND the elevation
 // to the front row's shoes. Leave extra head-room for the clock.
 const elevation=where===0?.035:where===1?.005:-.063
 const dist=Math.max(where===0?2.02:2.27,(span+.22)/aspect/(2*Math.tan(half)),full?eye/Math.tan(half-elevation-.045):0)
 const aim=full?Math.min(half-Math.atan2(eye,dist)-.039,elevation+(columns-5)*.004):where===0?.096:.056
 const front=-.5*(rows-1)*rise
 const slots=[],floor=[]
 for(let r=0,i=0;r<rows;r++){
  const n=Math.floor(count/rows)+(r>=rows-count%rows?1:0)
  const back=front+r*rise
  const offset=rows<2?0:(r%2?1:-1)*.09
  if(r>0)floor.push({back,h:r*pitch,w:n*delta+.45,offset})
  for(let k=0;k<n;k++){
   const x=(k-(n-1)*.5)*delta+offset
   slots.push({i:i++,r,k,x,back,h:r*pitch,face:-Math.atan2(x,dist+r*rise)*.76})
  }
 }
 const cam={x:base.x+sin(base.yaw)*(front-dist),y:base.y+cos(base.yaw)*(front-dist),z:base.z+eye}
 const rot={yaw:base.yaw,pitch:aim}
 return {base,slots,floor,cam,rot,fov,width,height}
}
function shadow(group){
 const c=Object.assign(document.createElement('canvas'),{width:96,height:96})
 const g=c.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,48)
 r.addColorStop(0,'rgba(13,17,24,.79)');r.addColorStop(.49,'rgba(16,20,28,.38)');r.addColorStop(1,'rgba(13,19,24,0)')
 g.fillStyle=r;g.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(c)
 const plane=new T.PlaneGeometry(.78,.51)
 const ink=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,toneMapped:false})
 return {
  at(x,h,z,angle){
   const m=new T.Mesh(plane,ink)
   m.position.set(x,h+(h===0?.016:.002),z+.024)
   m.rotation.set(-Math.PI/2,angle,0,'YXZ')
   group.add(m)
  },
  dispose(){plane.dispose();ink.dispose();map.dispose()}
 }
}
function platform(group,floor){
 const box=new T.BoxGeometry(1,1,1)
 const oak=new T.MeshStandardMaterial({color:0xa3744d,roughness:.76})
 const metal=new T.MeshStandardMaterial({color:0x344d51,roughness:.38,metalness:.27})
 const edge=new T.MeshStandardMaterial({color:0xc1c6b8,roughness:.5,metalness:.42})
 const put=(material,x,y,z,w,h,d)=>{
  const m=new T.Mesh(box,material)
  m.position.set(x,y,z);m.scale.set(w,h,d)
  m.receiveShadow=true;m.castShadow=true
  group.add(m)
 }
 for(const {back,h,w,offset} of floor){
  put(oak,offset,h-.026,-back,w,.052,.736)
  put(edge,offset,h-.03,-back+.368,w,.044,.009)
  put(metal,offset,h-.089,-back+.31,w,.068,.055)
  put(metal,offset,.162,-back-.21,w,.047,.045)
  for(let n=Math.ceil(w/1.45),i=0;i<=n;i++){
   const x=offset+(i/n-.5)*(w-.146)
   put(metal,x,h-.083,-back,.045,.045,.686)
   for(const k of [-.265,.265])put(metal,x,h*.5-.03,-back+k,.055,h-.06,.06)
  }
 }
 return ()=>{box.dispose();oak.dispose();metal.dispose();edge.dispose()}
}
export async function assemble(students,where,progress=()=>true){
 const layout=formation(students.length,where)
 const {slots,base,floor,cam}=layout
 const group=new T.Group(),models=[]
 group.name='毕业留影'
 group.position.set(base.x,base.z,-base.y)
 group.rotation.y=-base.yaw
 const release=platform(group,floor),soft=shadow(group)
 const sizes=[170,158,162,166,174,178,182]
 const line=[...students]
 if(floor.length)line.sort((a,b)=>sizes[a.look?.stature||0]-sizes[b.look?.stature||0])
 for(const row of new Set(slots.map(a=>a.r))){
  const first=slots.findIndex(a=>a.r===row),n=slots.filter(a=>a.r===row).length
  if(n>1){
   // Keep raised right hands near the edge of the picture.
   const run=line.slice(first,first+n).sort((a,b)=>(b.pose===1)-(a.pose===1))
   line.splice(first,n,...run)
  }
 }
 const constrained=matchMedia('(pointer:coarse)').matches||navigator.deviceMemory&&navigator.deviceMemory<6
 let disposed=false
 function dispose(){
  if(disposed)return
  disposed=true;group.removeFromParent()
  for(const m of models)m.dispose()
  release();soft.dispose()
 }
 try{
  let t=performance.now()
  for(const s of slots){
   const {look,pose}=line[s.i]
   const low=constrained&&slots.length>21&&s.r>0
   const model=createStudent(look,low)
   models.push(model)
   model.quality(77)
   const {x,h,back}=s
   model.group.position.set(x,h,-back)
   model.group.rotation.y=Math.PI+s.face
   const inclination=Math.atan2(cam.z-base.z-h-model.height+.12,Math.hypot(x,cam.x-base.x,cam.y-base.y)+back)
   model.animate({action:pose===1?'wave':'idle',held:pose===2?'book':pose===3?'water':'',
      t:1+s.i*.73,deskPose:{yaw:s.face*.3,pitch:inclination-.066}})
   model.group.traverse(o=>{if(o.isMesh)o.castShadow=true})
   group.add(model.group);soft.at(x,h,-back,s.face)
   if(performance.now()-t>22||s.i===slots.length-1){
    if(!progress(s.i+1,slots.length)){dispose();return null}
    await breathe();t=performance.now()
   }
  }
  return {group,layout,dispose}
 }catch(e){dispose();throw e}
}

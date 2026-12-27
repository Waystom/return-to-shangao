import {T} from '../vendor/district117.mjs'
import {snowCover,roofAt} from './weather-cover.mjs'
import {wet} from './weather.mjs'

// Only short-lived tracks for the local walker are painted here. Nothing
// goes to the socket or disk. No tracks of opponents during hide and seek.
const size=512,ppm=32,meters=size/ppm,life=35
let data=null
const image={value:null},area={value:new T.Vector4()}
export const printUniforms={stepsImage:image,stepsBox:area}
export const stepGLSL=`
uniform sampler2D stepsImage;
uniform vec4 stepsBox;
float footprint(vec3 world){
 if(stepsBox.w<.5)return 0.;
 vec2 st=(vec2(world.x,-world.z)-stepsBox.xy)*stepsBox.z;
 if(max(abs(st.x-.5),abs(st.y-.5))>=.5)return 0.;
 vec2 ink=texture(stepsImage,st).rg;
 if(ink.r<.015)return 0.;
 float level=ink.g/ink.r*32.-3.;
 return smoothstep(.25,.94,ink.r)*(1.-smoothstep(.23,.82,abs(level-world.y)));
}
`
const {max,min,abs,sin,cos,hypot,floor,round}=Math
// Sharper tread at the heel, a narrow dry seam across the arch and a
// rounded toe. The green channel is height premultiplied by tread alpha.
function sole(m,x0,y0,opacity){
 const ox=(m.x-x0)*ppm-.5,oy=(m.y-y0)*ppm-.5,a=cos(m.yaw),b=sin(m.yaw)
 const H=(m.z+3)/32
 for(let j=max(0,floor(oy)-6);j<min(size,floor(oy)+7);j++)for(let i=max(0,floor(ox)-6);i<min(size,floor(ox)+7);i++){
  const px=(i-ox)/ppm,py=(j-oy)/ppm
  const s=(px*b+py*a),x=(px*a-py*b)*m.side
  const dx=max(-.012-s,s-.078,0),heel=max(-.107-s,s+.069,0)
  const toe=hypot((x+.005)/.064,dx/.069)
  const back=hypot((x-.003)/.055,heel/.049)
  const rim=min(toe,back)
  if(rim>=1.18)continue
  const grip=(s<-.024&&s>-.054&&x<.013||abs(s-.045)<.007)?.64:1
  const alpha=round(255*opacity*min(1,(1.19-rim)*2.08)*grip)
  const q=2*(j*size+i)
  if(data[q]>=alpha)continue
  data[q]=alpha;data[q+1]=round(H*alpha)
 }
}
let marks=[],age=0,last=-10,side=-1,progress=0,old,mode=0
export function clearPrints(){
 old=null;marks.length=0;area.value.w=0;progress=0;mode=0
}
function footprint(m,k){
 const off=k*.117
 const x=m.x+off*cos(m.yaw),y=m.y-off*sin(m.yaw)
 if(roofAt(x,y)>m.z+.325)return
 marks.push({x,y,z:m.z,yaw:m.yaw+.094*k,side:k,t:age})
}
export function traceWalk(p,dt){
 const sky=snowCover.value>.01?2:wet.value>.05?1:0
 if(!sky||sky!==mode||!p||old&&old.zone!==p.zone||old&&hypot(old.x-p.x,old.y-p.y,old.z-p.z)>2.66){
  clearPrints()
  if(!sky||!p)return
 }
 mode=sky;age+=dt
 let dirty=false
 if(old&&p.action!=='sit'&&p.action!=='jump'){
  const length=p.action==='run'?1.09:p.action==='crouch'?.412:.695
  const d=hypot(old.x-p.x,old.y-p.y)
  if(old.action==='jump'){
   footprint(p,-1);footprint(p,1)
   dirty=true;progress=0
  }else if(d<1.65&&d>.0002){
   const a=Math.atan2(Math.sin(p.yaw-old.yaw),Math.cos(p.yaw-old.yaw))
   progress+=d/length
   while(progress>=1){
    progress--
    const f=Math.max(0,1-progress*length/d)
    footprint({x:old.x+f*(p.x-old.x),y:old.y+f*(p.y-old.y),z:p.z,yaw:old.yaw+f*a},side)
    side=-side;dirty=true
   }
  }
 }
 old={zone:p.zone,x:p.x,y:p.y,z:p.z,yaw:p.yaw,action:p.action}
 if(!marks.length||(!dirty&&age-last<.24))return
 const TTL=mode===2?life:7.5
 marks=marks.filter(m=>age-m.t<TTL&&Math.abs(m.x-p.x)<8.5&&Math.abs(m.y-p.y)<8.5).slice(-65)
 if(!marks.length){area.value.w=0;return}
 if(!data){
  data=new Uint8Array(size*size*2)
  const map=new T.DataTexture(data,size,size,T.RGFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  image.value=map
 }
 const x=round(p.x*ppm)/ppm-meters*.5,y=round(p.y*ppm)/ppm-meters*.5
 data.fill(0)
 for(const m of marks)sole(m,x,y,min(1,1.42*(1-(age-m.t)/TTL)))
 last=age
 area.value.set(x,y,1/meters,1)
 image.value.needsUpdate=true
}
export function traceStatus(){return {weather:mode,count:marks.length,visible:area.value.w>0,prints:marks.map(({x,y,z,side})=>[x,y,z,side])}}

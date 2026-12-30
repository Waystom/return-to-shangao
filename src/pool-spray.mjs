import {T} from './vendor/district117.mjs'
import {heads,pressure} from './grounds/fountain.mjs'
import {tau,cos,sin,seed} from './grounds/form.mjs'
import {overcast} from './live/weather.mjs'

// Each nozzle has a ballistic centreline, a twisted tubular core and a
// distribution of droplets breaking away from it, then a lower spray at the
// actual impact site. The same 12 vectors locate ripples in the water shader.
const constants=`
 attribute vec3 nozzle;
 uniform vec4 jets[12];
 uniform float stamp,night,cloudy,duet;
 varying vec4 ink;
 vec3 scatter(vec3 c,float h){
  c*=1.-.28*cloudy;
  vec3 glow=mix(vec3(.26,.53,.68),vec3(.99,.599,.196),smoothstep(.0,1.,h));
  return mix(c,(.23*c+(.22+.63*duet)*glow),night);
 }
 vec3 track(vec3 p,vec4 jet,float t){
  return p+vec3(jet.x*t,(4.*jet.z*t+.061)*(1.-t),jet.y*t);
 }
`
const project=`
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 ink.a*=1.-smoothstep(59.,94.,length(w-cameraPosition));
`
const finish=`
 if(ink.a<.005)discard;
 gl_FragColor=ink;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
const begin=`
 if(jet.w<.004){
  gl_Position=vec4(3.,3.,3.,1.);ink=vec4(0.);return;
 }
 vec3 start=vec3(nozzle.x,.249,nozzle.y);
`
const body=`
void main(){
 vec4 jet=jets[int(nozzle.z)];
 ${begin}
 float t=position.x;
 vec3 p=track(start,jet,t);
 vec3 speed=vec3(jet.x,4.*jet.z*(1.-2.*t)-.061,jet.y);
 float turn=t*73.+nozzle.z*8.3-stamp*31.5;
 vec3 axis=normalize(speed+vec3(.000001,0.,.000002));
 vec3 across=normalize(vec3(axis.z,0.,-axis.x));
 vec3 radial=across*position.y+cross(axis,across)*position.z;
 float rip=sin(turn)*cos(turn*.337)+sin(3.771*turn)*.46;
 float width=(.012+.0029*jet.z+.012*t*t)*(1.+.176*rip);
 vec3 delta=vec3(sin(turn*.332),0.,cos(turn*.479))*.016*t*(.48+.42*t);
 vec3 w=p+radial*width+delta;
 vec3 eye=normalize(cameraPosition-p);
 float line=abs(dot(radial,eye));
 float ray=dot(radial,vec3(.38,.855,.376));
 float white=smoothstep(.27,.94,ray+.283*rip+.146*sin(turn));
 float edge=pow(1.-line,2.);
 vec3 clear=mix(vec3(.106,.202,.217),vec3(.738,.931,1.),.19+.74*white);
 vec3 tint=scatter(clear+edge*.32,t*.5+nozzle.z*.041);
 ink=vec4(tint,(.38+.28*white+.16*edge)*jet.w);
 ${project}
}`
const drops=`
void main(){
 vec4 jet=jets[int(nozzle.z)];
 gl_PointSize=1.;
 ${begin}
 float shift=position.z;
 float k=position.x;
 vec3 w;
 float alpha;
 float radius;
 if(k<.59){
  float dt=sqrt(8.*jet.z/9.81+.04);
  float age=fract(shift+stamp/(dt*(.977+.039*k)));
  w=track(start,jet,age);
  float dir=position.y*6.28+floor(shift+stamp/dt)*3.83;
  float farther=step(.77,position.y);
  float spread=(.045*k+.196*k*farther+.021)*age*age*(1.+.18*jet.z);
  w+=spread*vec3(cos(dir)*1.4,.46*sin(4.2*dir),sin(dir)*1.4);
  w.y=max(w.y,.248);
  alpha=.436+.371*shift;
  radius=.004+.008*position.y;
 }else{
  float dt=.138+.29*position.y+.039*jet.z;
  float index=shift+stamp/dt,age=fract(index);
  float dir=k*56.7+floor(index)*3.614+shift;
  float reach=(.065+.456*shift)*age*min(1.25,.566+.459*jet.z);
  w=track(start,jet,1.);
  w+=vec3(cos(dir)*reach,4.905*dt*dt*age*(1.-age),sin(dir)*reach);
  alpha=.871-.411*age;
  radius=.006+.011*position.y;
 }
 float dist=max(.5,length(w-cameraPosition));
 float d=radius*1510./dist;
 gl_PointSize=clamp(d,1.28,8.);
 vec3 tint=mix(vec3(.481,.721,.791),vec3(1.14,1.32,1.36),position.y);
 ink=vec4(scatter(tint,k),alpha*jet.w*min(1.,.14+d));
 ${project}
}`
function make(uniforms,small){
 const pos=[],n=[],indices=[],rand=seed(4826)
 let count=0,headCount=0
 for(let i=0;i<heads.length;i++){
  const [x,y]=heads[i]
  if(small){
   for(let j=0;j<338;j++){
    pos.push(rand(),rand(),rand())
    n.push(x,-y,i);count++
   }
  }else{
   const length=48,sides=7
   for(let j=0;j<=length;j++)for(let l=0;l<sides;l++){
    const a=tau*l/sides
    pos.push(j/length,cos(a),sin(a))
    n.push(x,-y,i)
    if(j){
     const b=count+(l+1===sides?1-sides:1)
     indices.push(count-sides,b-sides,b,count-sides,b,count)
    }
    count++
   }
  }
  if(i===1)headCount=small?count:indices.length
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('nozzle',new T.Float32BufferAttribute(n,3))
 if(!small)geo.setIndex(indices)
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthTest:true,depthWrite:false,
  vertexShader:constants+(small?drops:body),
  fragmentShader:'varying vec4 ink;\nvoid main(){\n'+
   (small?'float k=length(gl_PointCoord-.5);if(k>.5)discard;\n':'')+finish+'\n}'})
 const o=small?new T.Points(geo,m):new T.Mesh(geo,m)
 o.name=small?'泮池 · 落点与飞沫':'泮池 · 弧形喷流'
 o.frustumCulled=false;o.visible=false;o.renderOrder=small?4:3
 return {o,headCount}
}
export const jetVectors=()=>({value:heads.map(()=>new T.Vector4())})
export function liveJets(scene,jets){
 const uniforms={jets,stamp:{value:0},night:{value:0},cloudy:overcast,duet:{value:0}}
 const batches=[make(uniforms,false),make(uniforms,true)]
 for(const {o} of batches)scene.add(o)
 function update(day,eye,outside,t,show,reduced){
  const visible=!outside&&Math.abs(eye.x)<84&&Math.abs(eye.z-33)<96&&eye.y<59
  for(const {o,headCount} of batches){
   o.visible=visible
   if(visible)o.geometry.setDrawRange(0,show?Infinity:headCount)
  }
  if(!visible)return
  uniforms.stamp.value=reduced?0:t
  uniforms.night.value=day===2?1:day===1?.346:0
  uniforms.duet.value=show?.answer>=0?Math.min(1,(show.age-show.answer)*.001):0
  for(let i=0;i<heads.length;i++)jets.value[i].set(...pressure(i,t,show,reduced))
 }
 return {update}
}

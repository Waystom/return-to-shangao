import {tableLight,tableHeader} from './stone-light.mjs'
import {houseLights,hallHeader} from '../venue-light.mjs'
import {T} from '../vendor/district117.mjs'
import {lampHeader,lampField,lampDirection} from '../lamps.mjs'
import {sunPhase} from '../surfaces.mjs'
import {lighting,lightHeader} from '../daylight.mjs'

// Buildings use a large static sun map. Render just the nearest moving bodies
// to a small orthographic map so the baked campus needn't be redrawn on a step.
const empty=new T.DepthTexture(1,1)
empty.compareFunction=T.LessEqualCompare
empty.needsUpdate=true
export const humanField={
 studentDepth:{value:empty},
 studentClip:{value:new T.Matrix4()},
 studentTuning:{value:new T.Vector4(0,0,0,0)}
}
export const humanHeader=`
uniform highp sampler2DShadow studentDepth;
uniform mat4 studentClip;
uniform vec4 studentTuning;
float studentLight(vec3 world){
 if(studentTuning.x<.001)return 1.;
 vec3 p=(studentClip*vec4(world,1.)).xyz;
 float rim=max(max(abs(p.x),abs(p.y)),abs(p.z));
 if(rim>=.999)return 1.;
 vec3 q=p*.5+.5;
 q.z-=studentTuning.z;
 vec2 u=studentTuning.yy;
 float sun=.25*(
  texture(studentDepth,q+vec3( .25*u.x, .79*u.y,0.))+
  texture(studentDepth,q+vec3(-.79*u.x, .25*u.y,0.))+
  texture(studentDepth,q+vec3(-.25*u.x,-.79*u.y,0.))+
  texture(studentDepth,q+vec3( .79*u.x,-.25*u.y,0.)));
 return 1.-studentTuning.x*(1.-sun)*(1.-smoothstep(.83,.999,rim));
}
`
export const humanReceiver=`
 float sunMask=studentLight(pWorld);
 reflectedLight.directDiffuse*=sunMask;
 reflectedLight.directSpecular*=sunMask;
`

// The same 3D field used by the walls provides the local bounce and shelter
// for skin, the uniform and books. The wardrobe preview has its own lighting.
export function studentFabric(shader){
 Object.assign(shader.uniforms,humanField,{houseLights,tableLight,sunPhase,campusLamps:lampField,campusDaylight:lighting.field,simpleLighting:lighting.fallback})
 shader.vertexShader='varying vec3 friendWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  friendWorld=(modelMatrix*vec4(transformed,1.)).xyz;
 `)
 shader.fragmentShader='varying vec3 friendWorld;\n'+humanHeader+lightHeader+lampHeader+hallHeader+tableHeader+
 shader.fragmentShader.replace('#include <aomap_fragment>',`
  #include <aomap_fragment>
  vec3 orient=inverseTransformDirection(normal,viewMatrix);
  vec2 localField=readLight(friendWorld,orient);
  float sky=clamp(.39+localField.r*.72+simpleLighting*.43,.35,1.);
  float lit=studentLight(friendWorld+orient*studentTuning.w);
  float lantern=min(1.35,sqrt(localField.g)*.72+.12*localField.g);
  reflectedLight.directDiffuse*=mix(.22,1.,lit);
  reflectedLight.directSpecular*=lit;
  reflectedLight.indirectDiffuse*=sky;
  reflectedLight.indirectSpecular*=sky;
  float side=smoothstep(-.9,.3,orient.y);
  totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.104,.094,.086)+
   vec3(.78,.67,.52)*lantern*(.64+.36*side)*(.29+.295*(1.-sky)));
  if(sunPhase>1.5){
   vec3 pools=campusGlow(friendWorld,orient,localField.r,.527);
   float back=1.-abs(dot(normal,normalize(vViewPosition)));
   vec3 edge=vec3(.074,.122,.204)*back*back*(.54+.46*side);
   vec3 soft=vec3(.084,.105,.166)*(.496+.61*side)+edge;
   vec3 indoor=vec3(.281,.221,.174)*lantern*(.41+.59*side);
   totalEmissiveRadiance+=diffuseColor.rgb*(soft*sky+pools*.801*mix(.16,1.,lit)+indoor);
  }
  if(tableLight>.001&&sunPhase>1.5)totalEmissiveRadiance+=lampAtTable(friendWorld,orient)*diffuseColor.rgb*1.137;
  if(houseLights.x>.001&&friendWorld.x< -169.74&&friendWorld.x> -214.84&&abs(friendWorld.z+196.)<17.87&&friendWorld.y<7.9){
   vec3 wash=showTint()*(.31+.28*houseLights.z)*(.73-.49*orient.x);
   vec3 fade=mix(vec3(1.),vec3(.24,.23,.319),houseLights.x);
   reflectedLight.indirectDiffuse*=fade;
   reflectedLight.directDiffuse*=fade;
   totalEmissiveRadiance=totalEmissiveRadiance*fade+diffuseColor.rgb*wash*houseLights.x;
  }
 `)
}

const {studentDepth,studentClip,studentTuning}=humanField
const matrix=studentClip.value,options=studentTuning.value
export const noPeople=()=>{options.x=0}
export function castPeople(scene,subjects){
 const light=new T.OrthographicCamera(-1,1,1,-1,.1,36)
 const lamp=new T.Vector3()
 const aim=new T.Vector3(),forward=new T.Vector3()
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 const visible=[],selected=[]
 let target,size=0,count=0
 const small=()=>matchMedia('(pointer:coarse)').matches
 function prepare(n,width){
  if(!target||size!==n){
   size=n
   target?.dispose()
   const map=new T.DepthTexture(n,n,T.UnsignedIntType)
   map.compareFunction=T.LessEqualCompare
   map.minFilter=map.magFilter=T.LinearFilter
   target=new T.WebGLRenderTarget(n,n,{depthTexture:map,depthBuffer:true})
   studentDepth.value=map
  }
  light.left=light.bottom=-width;light.top=light.right=width
  light.updateProjectionMatrix()
 }
 function paint(renderer,cam,dir,day,cover,detail){
  noPeople();count=0
  const night=day===2
  if(!subjects.size||!night&&(cover>=.82||dir.y<.09))return
  let amount=.927*(1.-.88*cover)
  if(night){
   amount=.64*lampDirection(cam.position,lamp)
   if(amount<.018)return
   dir=lamp
  }
  const full=detail&&!small(),max=full?9:detail?5:3,n=full?1024:detail?768:512
  const width=full?9:detail?7.5:6.2
  cam.getWorldDirection(forward)
  aim.copy(cam.position).addScaledVector(forward,Math.min(width*.45,4.16))
  aim.y=cam.position.y-1+forward.y*2
  selected.length=0
  for(const actor of subjects.values()){
   actor.cast=false
   if(actor.cached||!actor.casts)continue
   const p=actor.doll.group.position
   const d=p.distanceToSquared(aim)
   if(d>(width+2.5)**2||Math.abs(p.y-aim.y)>4.5)continue
   actor.r2=d
   selected.push(actor)
  }
  selected.sort((a,b)=>a.r2-b.r2)
  if(!selected.length)return
  for(let i=0;i<Math.min(max,selected.length);i++)selected[i].cast=true
  prepare(n,width)
  light.position.copy(aim).addScaledVector(dir,18)
  light.lookAt(aim);light.updateMatrixWorld(true)
  matrix.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
  // Snap the light origin to texel centers to avoid shimmering when turning.
  for(const k of [12,13]){
   const t=matrix.elements[k]
   light.projectionMatrix.elements[k]+=Math.round(t*n*.5)*2/n-t
  }
  matrix.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
  const previous=renderer.getRenderTarget(),update=renderer.shadowMap.needsUpdate
  visible.length=0
  try{
   for(const a of subjects.values()){
    const group=a.doll.group
    visible.push(a);a.beforeLight=group.visible
    group.visible=a.cast
    if(a.cast){
     a.doll.cast(full&&count<4&&a.r2<33||detail&&count<2&&a.r2<17)
     count++
    }
   }
   // Never consume the pending update of the main static shadow.
   renderer.shadowMap.needsUpdate=false
   scene.overrideMaterial=depth
   renderer.setRenderTarget(target)
   renderer.render(scene,light)
  }finally{
   scene.overrideMaterial=null
   for(const a of visible){
    if(a.cast)a.doll.cast(null)
    a.doll.group.visible=a.beforeLight
   }
   visible.length=0;selected.length=0
   renderer.setRenderTarget(previous)
   renderer.shadowMap.needsUpdate=update
  }
  const pixel=width*2/n
  options.set(amount,(night?1.83:1)/n,.00021+pixel*.005,pixel*.84+.007)
 }
 return {paint,stats:()=>({cas:options.x?count:0,size,amount:options.x})}
}

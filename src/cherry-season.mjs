import {T} from './vendor/district117.mjs'
import {cherryAtlas} from './cherry-atlas.mjs'
import {cherryModel} from './grounds/cherry.mjs'
import {cherrySites} from './grounds/cherry-sites.mjs'
import {campusPlan,seed,tau} from './grounds/form.mjs'
import {colorsFor,makePiece} from './grounds/realize.mjs'
import {skyTime,breeze} from './live/weather-cover.mjs'
import {overcast} from './live/weather.mjs'
import {lampField,lampHeader} from './lamps.mjs'

function cherryMaterial(tint){
 const image=cherryAtlas(innerWidth<570?384:512)
 const map=new T.CanvasTexture(image)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=new T.MeshStandardMaterial({map,alphaTest:.265,roughness:.78,metalness:0,side:T.DoubleSide})
 m.shadowSide=T.DoubleSide
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{skyTime,windLoad:breeze,campusLamps:lampField,tod:tint,cloudy:overcast})
  s.vertexShader=`varying vec3 worldBloom;varying float open;
   uniform float skyTime,windLoad;
  `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 loc=instanceMatrix[3].xyz;
   vec3 v=(instanceMatrix*vec4(transformed,1.)).xyz;
   float gust=sin(1.89*skyTime-dot(loc.xz,vec2(.324,.126)));
   float sweep=sin(skyTime*2.552-1.11*v.x+.826*v.y-.528*v.z+gust*.8);
   float tip=sin(4.67*skyTime-1.141*v.y+1.466*v.z+1.371*v.x);
   float amount=windLoad*(1.-smoothstep(22.,59.,length(v-cameraPosition)));
   float t=fract(uv.y*3.);
   float power=amount*(.044*gust*smoothstep(.18,6.4,position.y)+t*(.031*sweep+.028*tip+.013*gust));
   transformed+=vec3(power,.07*power+.012*t*tip*amount,-.67*power);
   worldBloom=(instanceMatrix*vec4(transformed,1.)).xyz;
   open=clamp(.24+.061*position.y+.136*length(position.xz)+.061*sin(v.y*3.18+v.z*1.632),.19,1.);
  `)
  s.fragmentShader=lampHeader+`
   varying vec3 worldBloom;varying float open;
   uniform float tod,cloudy;
  `+s.fragmentShader.replace('#include <map_fragment>',`
   vec4 blossom=texture2D(map,vMapUv,-.72);
   diffuseColor*=blossom;
   float brightPetal=smoothstep(.173,.567,diffuseColor.g);
   float blush=.5+.5*sin(worldBloom.x*2.36+.351*worldBloom.z+1.042*worldBloom.y);
   diffuseColor.rgb*=mix(vec3(.72,.587,.63),vec3(1.038,.977,.927),.633*open+.377*blush);
  `).replace('#include <aomap_fragment>',`
   #include <aomap_fragment>
   vec3 glow=campusGlow(worldBloom,vec3(0.,1.,0.),.91,.489);
   float fill=brightPetal*(.167+open*.28);
   reflectedLight.indirectDiffuse*=.711+.43*open;
   totalEmissiveRadiance+=diffuseColor.rgb*(vec3(fill*(1.-tod)*(1.-.43*cloudy))+tod*(vec3(.069,.062,.072)+glow*.774));
  `)
 }
 m.customProgramCacheKey=()=>'shangao-pink-sprays'
 return m
}
// Indexed blossoms keep a smooth normal pointing out of the crown. Their
// texture coordinates and the bend in each spray stay independent.
function plates(part,m){
 const g=new T.BufferGeometry(),points=[],normal=[]
 for(const [x,y,z] of part.points){
  points.push(x,z,-y)
  const r=Math.hypot(x,z-1.268,y)||1
  normal.push(x/r,(z-1.268)/r,-y/r)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(part.uv.flat(),2))
 g.setIndex(part.faces.flatMap(([a,b,c])=>[a,b,c]))
 g.computeBoundingSphere();g.boundingSphere.radius+=.229
 const batch=new T.InstancedMesh(g,m,part.copies.length)
 for(const [i,[x,y,z,a,w,d,h]] of part.copies.entries()){
  const pose=new T.Matrix4().makeRotationY(a)
  pose.scale(new T.Vector3(w,h,d));pose.setPosition(x,z,-y)
  batch.setMatrixAt(i,pose)
 }
 batch.computeBoundingSphere()
 batch.castShadow=true;batch.receiveShadow=true
 batch.name=part.name
 return batch
}
function confetti(tint){
 const rng=seed(2178),mesh=new T.InstancedBufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute([
  0,-1.06,0,-.48,-.66,.223,-.703,.081,.247,-.638,.747,.166,-.362,1.064,.203,
  .072,.809,.165,.277,1.023,.201,.618,.843,.188,.711,.123,.275,.488,-.646,.208,
  0,.06,-.228],3))
 const indices=[]
 for(let j=0;j<10;j++)indices.push(j,(j+1)%10,10)
 mesh.setIndex(indices)
 const vectors=[],initial=[]
 for(const [x,y,z,,, ,height] of cherrySites)for(let i=0;i<99;i++){
  const theta=rng(0,tau),r=1.28+2.522*Math.sqrt(rng())
  vectors.push(x+r*Math.sin(theta),z,-y+r*Math.cos(theta),height)
  initial.push(rng(),rng(.829,1.235),rng(0,1),rng(.008,.016))
 }
 mesh.instanceCount=initial.length/4
 mesh.setAttribute('place',new T.InstancedBufferAttribute(new Float32Array(vectors),4))
 mesh.setAttribute('initial',new T.InstancedBufferAttribute(new Float32Array(initial),4))
 const mat=new T.ShaderMaterial({
  uniforms:{skyTime,breeze,tod:tint},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`
    attribute vec4 place,initial;
    uniform float skyTime,breeze,tod;
    varying vec4 ink;
    vec3 spin(vec3 v,float a,float b){
     vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz;
     return vec3(mat2(cos(b),sin(b),-sin(b),cos(b))*vec2(v.x,q.x),q.y);
    }
    void main(){
     float speed=initial.y;
     float t=fract(skyTime*speed*.143+initial.x);
     float phase=initial.z*128.;
     float time=skyTime*(1.62+initial.x)+phase;
     float drift=sin(1.417*skyTime+dot(place.xz,vec2(.66,.128)));
     float dz=4.813*place.w;
     vec3 p=place.xyz;
     p.y+=dz*(1.-t)+.086*sin(time+.227*time)-.175*t;
     p.x+=breeze*(1.64*t+.437*sin(time)+.256*drift+.3*sin(phase));
     p.z+=breeze*(.398*cos(time+phase)+.726*t);
     vec3 eye=cameraPosition-p;
     float r=initial.w*(1.+smoothstep(6.,20.,length(eye))*.931);
     vec3 local=spin(position*r,2.102*time+.862*sin(time),1.127*time);
     float alpha=smoothstep(.01,.13,t)*(1.-smoothstep(.944,.999,t))*(1.-smoothstep(13.,27.,length(eye)));
     alpha*=smoothstep(.07,.32,p.y);
     vec3 pink=mix(vec3(.813,.389,.421),vec3(1.161,.92,.901),initial.z);
     ink=vec4(pink*(.782+.17*cos(time))*(1.-tod*.731),alpha);
     gl_Position=projectionMatrix*viewMatrix*vec4(local+p,1.);
    }`,
  fragmentShader:`
   varying vec4 ink;
   void main(){
    gl_FragColor=ink;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const o=new T.Mesh(mesh,mat)
 o.name='樱树 · 随风落瓣'
 o.frustumCulled=false;o.renderOrder=4
 return o
}
export function cherrySeason(scene,worldmat,tint){
 let root,parts,petals
 function grow(){
  const c=cherryModel(campusPlan())
  const palette=colorsFor(c.colors),m=cherryMaterial(tint)
  parts=[];root=new T.Group();root.name='善高四月 · 染井樱'
  for(const part of c.parts){
   const o=part.uv?plates(part,m):makePiece(part,palette,worldmat)
   const list=[]
   for(let i=0;i<part.copies.length;i++){
    const transform=new T.Matrix4()
    o.getMatrixAt(i,transform)
    list.push(transform)
   }
   parts.push({o,list,fine:part.options.shadow===false})
   root.add(o)
  }
  petals=confetti(tint);root.add(petals)
  scene.add(root)
 }
 return function show(on,x,y,exclude,smooth,sky,still){
  if(!on){if(root)root.visible=false;return}
  if(!root)grow()
  root.visible=true
  for(const {o,list,fine} of parts){
   o.count=0
   const range=fine?(smooth?23:49):sky?450:smooth?103:174
   for(const m of list){
    const [u,v]=[m.elements[12],-m.elements[14]]
    if(!exclude?.(u,v)&&(u-x)**2+(v-y)**2<range**2)o.setMatrixAt(o.count++,m)
   }
   o.instanceMatrix.needsUpdate=!!o.count
  }
  petals.visible=!still&&!sky&&cherrySites.some(([u,v])=>Math.abs(u-x)<30&&Math.abs(v-y)<30)
 }
}

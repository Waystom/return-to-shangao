// Near foliage follows the spatial clusters of the editable Blender tree.
// Four different botanical silhouettes share a single texture and shadow mask.
import {T,fitVegetationPatch} from './vendor/district117.mjs'
import {distantBranches} from './horizon.mjs'
import {skyTime,breeze,snowCover} from './live/weather-cover.mjs'
import {lampField,lampHeader} from './lamps.mjs'
import {lighting,lightHeader} from './daylight.mjs'
import clearance from './treeline.json'
// Wall-side growth is limited in the building frame only. The single-sided
// bend shares its coefficients with the editable Blender node modifier.
const trimIndex=new Map(clearance.map(([x,y,...dist])=>{
 const limit=Math.min(...dist),side=dist.indexOf(limit)
 return [Math.round(100*x)+'/'+Math.round(100*y),[[1,0],[-1,0],[0,-1],[0,1]][side].concat(limit)]
}))
const noWall=[0,0,0]
function locateTrim(matrix){
 const e=matrix.elements
 return trimIndex.get(Math.round(e[12]*100)+'/'+Math.round(-e[14]*100))||noWall
}
const bending=`
 attribute vec3 wallSide;
 vec3 growToWall(vec3 local){
 #ifdef USE_INSTANCING
  if(wallSide.z>.001){
   vec3 n=vec3(wallSide.x,0.,wallSide.y);
   vec3 i=instanceMatrix[0].xyz,j=instanceMatrix[1].xyz,k=instanceMatrix[2].xyz;
   vec3 direction=vec3(dot(i,n),dot(j,n),dot(k,n));
   vec3 retract=direction/max(vec3(.000001),vec3(dot(i,i),dot(j,j),dot(k,k)));
   float w=min(1.4,wallSide.z*.55);
   float t=max(0.,dot(direction,local)-wallSide.z+w);
   return local-retract*t*t/(t+w);
  }
 #endif
 return local;
 }
`


function leafAtlas(){
 const c=document.createElement('canvas'),n=512
 c.width=n*3;c.height=n*2
 const ctx=c.getContext('2d')
 let seed=2081
 const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
 function leaf(x,y,a,l,w,d){
  ctx.save()
  ctx.translate(x,y);ctx.rotate(a)
  let t=rand()-.5,g=Math.min(246,Math.floor((154+rand()*62)*d)),dk=Math.floor(g*(.66+rand()*.18))
  let tip=t*w*.36
  ctx.fillStyle='rgb('+g+','+Math.floor(g*(.99+rand()*.08))+','+Math.floor(g*(.85+rand()*.23))+')'
  ctx.beginPath()
  ctx.moveTo(0,0)
  ctx.bezierCurveTo(-w*.38,-l*.092,-w*.88,-l*.39,-w*.38,-l*.735)
  ctx.quadraticCurveTo(-w*.21,-l*.853,tip,-l)
  ctx.quadraticCurveTo(tip+w*.041,-l*.896,w*.315,-l*.697)
  ctx.bezierCurveTo(w*.904,-l*.346,w*.389,-l*.091,0,0);ctx.fill()
  ctx.beginPath();ctx.moveTo(0,0)
  ctx.bezierCurveTo(-w*.38,-l*.092,-w*.88,-l*.39,-w*.38,-l*.735)
  ctx.quadraticCurveTo(-w*.21,-l*.853,tip,-l)
  ctx.quadraticCurveTo(w*.113,-l*.375,0,0)
  ctx.fillStyle='rgb('+dk+','+Math.floor(dk*1.04)+','+dk+')';ctx.fill()
  ctx.beginPath();ctx.moveTo(0,1);ctx.quadraticCurveTo(w*.053,-l*.551,tip,-l*.895)
  ctx.lineWidth=w*.045;ctx.strokeStyle='rgba(237,241,175,.37)';ctx.stroke()
  ctx.restore()
 }
 function stem(x,y,X,Y,w){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle='#735f43';ctx.lineCap='round';ctx.lineWidth=w;ctx.stroke()
 }
 for(let i=0;i<4;i++){
  ctx.save()
  ctx.translate((i%2)*n,(i>>1)*n)
  ctx.beginPath();ctx.rect(5,5,n-10,n-10);ctx.clip()
  let sprouts=[],ox=248+rand()*41,oy=500
  const variant=i%2
  function spray(x,y,X,Y,n,k){
   const a=Math.atan2(X-x,y-Y)
   let q=x,b=y
   let curve=(rand()-.5)*28
   stem(x,y,X,Y,2.62)
   for(let j=1;j<=n;j++){
    const t=j/n,g=curve*t*(1-t)*4
    const u=x+(X-x)*t+g*Math.cos(a),v=y+(Y-y)*t+g*Math.sin(a)
    stem(q,b,u,v,Math.max(.53,3.2*(1-t)))
    const r=(j%2?1:-1)
    const l=(39+rand()*44)*(.972-.127*t)*(variant?1.02:1.04),w=l*(.326+rand()*.182)*(variant?1:1.02)
    sprouts.push([u,v,a+r*(.54+rand()*.97),l,w,k*(.79+.28*t)])
    if(j%4===2)sprouts.push([u,v,a-r*(.69+rand()*.69),l*1.063,w*(.68+rand()*.51),k*(.89+.21*t)])
    q=u;b=v
   }
   sprouts.push([X,Y,a,39+rand()*14,23,k*1.28])
  }
  let x0=ox,y0=oy
  for(let j=0;j<7;j++){
   const x=260+31*Math.sin(j*.707+i*1.357),y=446-j*49
   stem(x0,y0,x,y,5.8-j*.705)
   const spread=(1-Math.pow(Math.abs(j-2.94)/4.9,2))*174
   for(let s of [-1,1]){
    if(j%3===1&&s===(variant?1:-1))continue
    let X=256+(spread+rand()*41-12)*s,Y=349-j*47+rand()*65
    spray(x,y,X,Y,4+(j%2),.722+rand()*.42)
    if(j===1||j===4&&s===-1)spray(x,y,X*.663+84,Y-66,4,1.09)
   }
   x0=x;y0=y
  }
  spray(x0,y0,254,69,5,1.18)
  for(let j=0;j<3;j++){
   let x=236+rand()*68,y=382-j*78
   spray(x,y,x+rand()*84-53,y-72,3,1.03)
  }
  // Draw in depth order. Midribs and two sides are separate so the leaves
  // keep relief when a canopy is back-lit.
  for(const a of sprouts.sort((a,b)=>a[5]-b[5]))leaf(...a)
  ctx.restore()
 }
 // The two last cells are dedicated to the fan-shaped leaves of the ginkgo row.
 for(let j=0;j<2;j++){
  ctx.save();ctx.translate(2*n,j*n)
  ctx.beginPath();ctx.rect(4,4,n-8,n-8);ctx.clip()
  let sprays=[]
  function fan(x,y,angle,l){
   const size=l*(.71+.32*rand()),shade=126+98*rand()
   ctx.save();ctx.translate(x,y);ctx.rotate(angle)
   stem(0,0,0,-l*.35,1.08)
   ctx.translate(0,-l*.31)
   let arc=[]
   for(let i=0;i<=16;i++){
    const t=-.83+i*1.668/16
    const R=size*(i===8?.716:i===16||i===0?.791:.944+rand()*.056)
    arc.push([R*Math.sin(t),-R*Math.cos(t)])
   }
   for(let i=1;i<arc.length;i++){
    const c=(shade*(.831+.15*rand())*(i<9?1.:.914))|0
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(...arc[i-1]);ctx.lineTo(...arc[i]);ctx.closePath()
    ctx.fillStyle='rgb('+c+','+Math.min(246,c+17)+','+Math.round(.716*c)+')';ctx.fill()
    ctx.strokeStyle='rgba(195,202,147,.42)';ctx.lineWidth=1.1;ctx.stroke()
   }
   ctx.restore()
  }
  for(let k=0;k<8;k++){
   let x=242+41*Math.sin(j+k*.37),y=456-46*k
   stem(x,y,x+14*Math.cos(k*.51),y-56,5.61-.58*k)
   for(let d of [-1,1]){
    if(k===7&&d>0)continue
    let X=252+d*(139+rand()*61),Y=y-65+62*(rand()-.5)
    stem(x,y,X,Y,2.42)
    for(let p of [.27,.57,.91]){
     let px=x+(X-x)*p,py=y+(Y-y)*p
     for(let r=0;r<3;r++)sprays.push([px,py,d*(r*.894+rand()*.52-.149),22+rand()*27])
    }
   }
  }
  for(const p of sprays.reverse())fan(...p)
  ctx.restore()
 }
 const texture=new T.CanvasTexture(c);texture.anisotropy=3
 texture.minFilter=T.LinearMipmapLinearFilter
 return texture
}

const vr=bending+'attribute vec3 sprig; varying vec3 growth;\n'
// xyz belongs to the walking camera and w is the current shoulder-to-eye arm.
// Keeping that eye point here lets the reflection cameras draw complete crowns.
// Shadow maps, the scene graph, obstacles and shared player poses stay untouched.
export const walkingLens={value:new T.Vector4(0,0,0,0)}
export function canopyMaterial(glsl,tint,sun){
 const atlas=leafAtlas()
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 const leaf=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.784})
 depth.customProgramCacheKey=()=>'shangao-twig-depth1'
 depth.onBeforeCompile=s=>{
  s.uniforms.leaves={value:atlas}
  s.vertexShader=vr+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=growToWall(transformed);growth=sprig;')
  s.fragmentShader='varying vec3 growth;uniform sampler2D leaves;\n'+s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n if(growth.z>.01&&texture2D(leaves,growth.xy,-.58).a<.344)discard;')
 }
 leaf.customProgramCacheKey=()=>'shangao-leaf2'
 leaf.onBeforeCompile=s=>{
  s.uniforms.leaves={value:atlas};s.uniforms.tod=tint
  s.uniforms.sunbeam=sun;s.uniforms.walkingLens=walkingLens
  s.uniforms.skyTime=skyTime;s.uniforms.windLoad=breeze;s.uniforms.snowCover=snowCover
  s.uniforms.campusLamps=lampField;s.uniforms.campusDaylight=lighting.field
  s.vertexShader=vr+'uniform float skyTime,windLoad; varying vec3 barkPos; varying float hue; varying float elevation;\n'+s.vertexShader.replace(
    '#include <begin_vertex>',`
    #include <begin_vertex>
    growth=sprig;
    vec3 loc=vec3(0.);
    #ifdef USE_INSTANCING
     loc=instanceMatrix[3].xyz;
     vec3 original=(instanceMatrix*vec4(transformed,1.)).xyz;
     float reach=1.-smoothstep(18.,49.,length(original-cameraPosition));
     if(windLoad>.001&&reach>.001){
      float height=original.y-loc.y;
      float flex=smoothstep(.24,7.12,height);
      float leafMove=smoothstep(.013,.27,growth.z);
      float gust=sin(1.206*skyTime-dot(loc.xz,vec2(.245,.063)));
      float sway=sin(2.48*skyTime-dot(original.xz,vec2(.7,.22))+.498*original.y);
      float tip=sin(skyTime*4.31+1.959*original.x-1.82*original.y-.33*original.z);
      float amount=windLoad*reach*((.037+.067*gust+.021*sway)*flex+leafMove*(.011*sway+.009*tip));
      vec3 drift=vec3(amount,amount*(.141*tip-.239),-.37*amount);
      transformed+=vec3(dot(instanceMatrix[0].xyz,drift),dot(instanceMatrix[1].xyz,drift),dot(instanceMatrix[2].xyz,drift))/
       max(vec3(.0001),vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
     }
    #endif
    transformed=growToWall(transformed);
    vec4 b=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     b=instanceMatrix*b;
    #endif
    barkPos=(modelMatrix*b).xyz;
    elevation=b.y-loc.y;
    hue=fract(sin(dot(floor(loc.xz*14.),vec2(24.332,62.707)))*421.432);
   `)
  s.fragmentShader='uniform vec4 walkingLens;varying vec3 growth;varying vec3 barkPos;varying float elevation;varying float hue;uniform sampler2D leaves;uniform vec3 sunbeam;uniform float tod,snowCover;\n'+glsl+lampHeader+lightHeader+s.fragmentShader
    .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 plantGlow=vec3(0.);
    vec3 diff=barkPos-cameraPosition;float ds=length(diff);
    // Ease through hedges without jumping forward and back between leaves.
    // A tapered volume protects the line of sight down to the walker's feet.
    // Terminate at the walker so the planting ahead remains opaque.
    if(walkingLens.w>.0&&ds<walkingLens.w+.9&&distance(cameraPosition,walkingLens.xyz)<.002){
      vec3 eye=mat3(viewMatrix)*diff;
      float t=clamp(-eye.z/walkingLens.w,0.,1.);
      float radius=mix(1.31,.49,t);
      float side=length(vec2(eye.x,eye.y+clamp(-eye.y,0.,1.25*t)));
      float cover=min(radius-side,walkingLens.w+eye.z-.025);
      if(cover>.0){
        float pattern=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(cover>.172*pattern)discard;
      }
    }
    bool frond=growth.z>.016;
    float sunmask=0.;float shading=0.;
    if(frond){
      vec4 d=texture2D(leaves,growth.xy,-1.093);
      float m=1.-smoothstep(19.,87.,ds);
      if(d.a<.166+.228*m)discard;
      // Gentle SSS on thin leaves facing the afternoon light
      float viewSun=pow(max(0.,dot(normalize(diff),sunbeam)),3.7);
      float open=smoothstep(.12,1.18,growth.z);
      vec3 fresh=mix(vec3(.676,.967,.856),vec3(1.12,.931,.814),hue);
      vec2 st=barkPos.xz+vec2(.454,-.451)*barkPos.y;
      float blotches=.464*noise(st*1.47)+.276*noise(st*3.526)+.211*noise(st*13.91);
      shading=smoothstep(.134,.814,blotches+.317*open-.178);
      diffuseColor.rgb*=fresh*(.47+.561*open)*(.42+.773*shading)*(.077+1.31*d.rgb);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.23,.64,.13))),.142);
      if(snowCover>.01){
       float shelf=.76*noise((barkPos.xz+vec2(.96,.419)*barkPos.y)*.943);
       shelf+=.36*noise(st*3.151)+.21*noise(barkPos.xy*.74)+.27*shading+.067*open;
       float winter=smoothstep(.928,1.367,shelf)*snowCover;
       float snow=clamp(winter*(.387+open*.77),0.,.83);
       vec3 pale=vec3(.554,.649,.744)*(.73+.21*blotches+.4*d.g);
       diffuseColor.rgb=mix(diffuseColor.rgb,pale,snow);
       diffuseColor.rgb*=mix(vec3(1.),vec3(.85,.955,1.071),snowCover);
      }
      sunmask=(.213+viewSun*1.47)*(.439+.618*open);
      plantGlow=vec3(.926,.824,.516)*diffuseColor.rgb*sunmask*(1.-.857*tod)*(1.-.874*snowCover);
    }else{
      float nearBark=1.-smoothstep(8.,31.,ds);
      vec3 p=barkPos;
      vec2 axis=vec2(p.x+p.z*.77+.052*noise(p.yz*3.79),p.y);
      float blot=noise(axis*6.221)+noise(axis*13.711)*.669;
      vec2 seam=axis*vec2(51.,7.564);
      float patina=noise(seam+.751*blot)+.68*noise(seam*vec2(1.838,2.47));
      float grooves=1.-smoothstep(.174,.514,patina);
      float dust=noise(axis*134.);
      diffuseColor.rgb*=.878+.279*blot+nearBark*(.39*dust+.402*patina-.596*grooves-.359);
      diffuseColor.rgb+=vec3(.061,.068,.054)*smoothstep(1.065,1.61,blot);
      diffuseColor.rgb=mix(vec3(.053,.068,.032),diffuseColor.rgb,.53+.47*smoothstep(.1,.623,elevation+.064*blot));
      plantGlow=diffuseColor.rgb*.056;
    }
  `).replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    if(frond){
     // Lower leaves are lit on both surfaces, not like rigid planar shutters
     if(!gl_FrontFacing)normal=-normal;
     normal=normalize(normal+(viewMatrix*vec4(0.,.213,0.,0.)).xyz);
    }
   `).replace('#include <aomap_fragment>',`
    #include <aomap_fragment>
    float sky=readLight(barkPos,vec3(0.,1.,0.)).x;
    if(tod>.9){
     vec3 facing=inverseTransformDirection(normal,viewMatrix);
     vec3 lit=campusGlow(barkPos,facing,sky,.429);
     totalEmissiveRadiance+=diffuseColor.rgb*(.774*lit+vec3(.029,.043,.076)*sky);
    }
    reflectedLight.indirectDiffuse*=mix(.51,1.15,smoothstep(.087,.927,sky));
    reflectedLight.directSpecular*=.196;
    reflectedLight.indirectSpecular*=.26;
    totalEmissiveRadiance+=plantGlow*(.452+.649*sky);
   `)
 }
 return {leaf,depth}
}

export function canopyBuffer(geo,bush,ginkgo=false){
 const {position,normal,color,kind}=geo.attributes
 const n=position.count
 const sprig=new Float32Array(n*3)
 const smooth=new Float32Array(n*3)
 const v=new T.Vector3(),lite=new T.Vector3()
 const trunk=new Map(),kinds=kind.array
 const col=color.array,fac=bush?.186:1.
 const U=[0,1,1,0,1,0],V=[0,0,1,0,1,1]
 const p=position.array
 const id=i=>Math.round(1000*p[i*3])+7201*(Math.round(1000*p[i*3+1])+7001*Math.round(1000*p[i*3+2]))
 for(let i=0;i<n;){
  if(kinds[i]===8){
   const atlas=(Math.imul((i/6)|0,13301)>>>2)%4
   const h=(p[3*i+1]+p[3*i+7])*.5
   const x=(p[i*3]+p[i*3+6])*.5
   const z=(p[i*3+2]+p[i*3+8])*.5
   const q=v.set(x*.719,(h-(bush?.377:3.966))*(bush?1.14:1.271),z*.719)
   let sky=.83*q.length()/(bush?.512:1.927)+.13*Math.sin(x*7.2+z*6.655)+.086
   q.y+=.263*fac
   q.normalize();lite.fromBufferAttribute(normal,i)
   if(lite.y<-.21)lite.negate()
   q.multiplyScalar(.718).addScaledVector(lite,.461);q.y+=.192;q.normalize()
   for(let k=0;k<6&&i<n;k++,i++){
    let j=i*3
    smooth[j]=q.x;smooth[j+1]=q.y;smooth[j+2]=q.z
    sprig[j]=((ginkgo?2:atlas%2)+.007+U[k]*.986)/3
    sprig[j+1]=.5*((atlas>>1)+.007+V[k]*.986)
    sprig[j+2]=Math.max(.118,Math.min(1.33,sky))
    const isRed=col[j]>col[j+1]*1.57
    if(!isRed){
     let t=Math.min(1,Math.max(.0,(col[j+1]-14)/77))
     let r=Math.min(1.15,Math.max(.121,t*.79+sky*.226))
     const green=Math.round(ginkgo?25+80*r:10+52*r)
     col[j]=Math.round(green*(ginkgo?.738+.202*r:.481+.317*r))
     col[j+1]=ginkgo?Math.round(1.265*green):green
     col[j+2]=Math.round(ginkgo?4+green*.194:3+green*.248)
    }
   }
  }else{
   const key=id(i)
   if(!trunk.has(key))trunk.set(key,new T.Vector3())
   const l=trunk.get(key)
   l.add(v.fromBufferAttribute(normal,i))
   i++
  }
 }
 for(let i=0;i<n;i++)if(kinds[i]!==8)trunk.get(id(i)).normalize().toArray(smooth,i*3)
 geo.setAttribute('normal',new T.BufferAttribute(smooth,3))
 geo.setAttribute('sprig',new T.BufferAttribute(sprig,3))
 geo.computeBoundingSphere()
}

export function addCrowns(name,list,veget,geos,scene,materials){
 const small=/女贞|黄杨|红叶/.test(name)
 const pieces=new Map()
 for(const m of list){
  let k=Math.floor(m.elements[12]/69)+' '+Math.floor(-m.elements[14]/69)
  if(!pieces.has(k))pieces.set(k,[])
  m.wallLimit=small?noWall:locateTrim(m)
  pieces.get(k).push(m)
 }
 const models=[0,1,2].map(k=>geos[name+'|'+k])
 // Every patch shares the same vertex buffer. fitVegetationPatch only
 // needs the prototype box before transforming it to the local patch.
 for(const geo of models){
  if(!geo)continue
  canopyBuffer(geo,small,name.includes('银杏'))
  geo.computeBoundingBox()
 }
 // Reuse the middle LOD's buffers until the individual branches arrive.
 // Leave separate instance lists so moving does not depend on that download.
 models[2]??=models[0]
 const branches=distantBranches(T,models[1],name)
 for(const subset of pieces.values()){
  let meshes=models.map((geo,i)=>{
   // Share the prototype buffers. Each spatial patch owns only its
   // per-instance limits, kept in sync with its distance-selected matrices.
   const instanceGeometry=new T.BufferGeometry()
   for(const [attr,buf] of Object.entries(geo.attributes))instanceGeometry.setAttribute(attr,buf)
   instanceGeometry.index=geo.index
   instanceGeometry.boundingBox=geo.boundingBox.clone()
   instanceGeometry.boundingSphere=geo.boundingSphere.clone()
   instanceGeometry.setAttribute('wallSide',new T.InstancedBufferAttribute(new Float32Array(subset.length*3),3).setUsage(T.DynamicDrawUsage))
   const m=new T.InstancedMesh(instanceGeometry,materials.leaf,subset.length)
   m.name=name+' · '+i
   m.frustumCulled=true
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.castShadow=i!==1;m.receiveShadow=true
   m.customDepthMaterial=materials.depth
   fitVegetationPatch(m,subset)
   m.count=0;scene.add(m);return m
  })
  veget.push({name,list:subset,small,meshes,branches})
 }
}
// The avenue reuses tree shapes from the campus, but its plantings have
// different counts and locations. A campus patch's wall clearance is a
// dynamic *instance* attribute, not part of the shared prototype. Keep the
// indexed hedge subsets and custom trunk colours, without duplicating their
// vertex arrays. Street trees grow freely, with no campus wall clipping.
export function bindStreetCanopies(group,veg){
 const depth=veg[0]?.meshes[0]?.customDepthMaterial
 group.traverse(o=>{
  if(!o.isInstancedMesh||!o.geometry.attributes.wallSide)return
  const src=o.geometry,dest=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(src.attributes)){
   if(name!=='wallSide')dest.setAttribute(name,attr)
  }
  dest.setIndex(src.index)
  for(const part of src.groups)dest.addGroup(part.start,part.count,part.materialIndex)
  dest.setDrawRange(src.drawRange.start,src.drawRange.count)
  dest.boundingBox=src.boundingBox?.clone()||null
  dest.boundingSphere=src.boundingSphere?.clone()||null
  dest.setAttribute('wallSide',new T.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count*3),3))
  o.geometry=dest
  if(depth&&dest.attributes.sprig)o.customDepthMaterial=depth
 })
}

export function updateCrowns(veg,x,y,exclude,smooth,air=false,bloom=false){
 for(const {name,list,meshes,small,branches} of veg){
  if(bloom&&name==='染井樱'){for(const o of meshes)o.count=0;continue}
  if(branches)meshes[1].geometry.setIndex(smooth&&!air&&!(__LOCAL_TEST__&&globalThis.__qa?.noHorizon)?branches:null)
  const c=[0,0,0]
  const near=small?(smooth?144:408):(smooth?353:1017)
  const mid=small?2209:(smooth?2405:4281)
  for(let m of list){
   const u=m.elements[12],v=-m.elements[14]
   const d=(x-u)**2+(y-v)**2
   if((!air&&d>(small?15634:53981))||exclude?.(u,v))continue
   let i=air?(d<(small?3800:8600)?0:1):d>mid?1:d<near?2:0
   meshes[i].geometry.attributes.wallSide.setXYZ(c[i],...m.wallLimit)
   meshes[i].setMatrixAt(c[i]++,m)
  }
  for(let i=0;i<3;i++){
   let mesh=meshes[i]
   mesh.count=c[i]
   if(c[i]){mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.wallSide.needsUpdate=true}
  }
 }
}

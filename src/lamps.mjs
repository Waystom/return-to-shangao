// The 119 light volume already handles individual interior lamps. Large
// exterior fixtures have a longer penumbra, especially the floodlights on
// imported instances which weren't part of the static bake. Accumulate
// their falloff and principal direction in one metre cells, once at load.
import {avenueLights} from './avenue.mjs'
const X=-240,Y=-128,W=360,H=464
// One contiguous sampler. Keep 1 m cells across the campus. The second
// rectangle covers 720 m x 1752 m along the road at 2 m resolution.
const RX=-556,RY=-274,RH=876,totalH=H+RH
export const lampField={value:null}
export function lanterns(meta){
 const lamps=[]
 for(const [x,y,z,range,,kind] of meta.lights){
  if(kind!==1||range<6.2||z<2.38||z>6.6)continue
  const small=z<3.55
  lamps.push([x,y,z+.131,small?17.8:16.1,small?.48:.401,small?.8:1.21,0,0])
 }
 for(const m of meta.kits['篮球场 · 场边球架灯']?.rows||[]){
  const x=m[3]-.223*m[1],y=m[7]-.223*m[5],z=m[11]+9.833
  lamps.push([x,y,z,25,.786,1.51,.533*m[0],.533*m[4]])
 }
 return lamps
}
export function outdoorField(lights,route=false){
 const scale=route?2:1,rows=route?RH:H
 const bytes=new Uint8Array(W*rows*4)
 const sums=new Float32Array(bytes.length)
 for(const [a,b,z,radius,power] of lights){
  const x=(a-(route?RX:X))/scale-.5,y=(b-(route?RY:Y))/scale-.5,h=Math.max(1,z-.81)/scale,r=radius/scale
  const x1=Math.max(0,Math.floor(x-r)),x2=Math.min(W-1,Math.ceil(x+r))
  const y1=Math.max(0,Math.floor(y-r)),y2=Math.min(rows-1,Math.ceil(y+r))
  const flood=z>8
  for(let j=y1;j<=y2;j++)for(let i=x1;i<=x2;i++){
   const u=x-i,v=y-j,dist=u*u+v*v,t=dist/(r*r)
   if(t>=1)continue
   const strength=power*(1-t)*(1-t)/(1+(flood?2.69:4.25)*t)
   const den=Math.sqrt(dist+h*h),k=4*(j*W+i)
   sums[k]+=strength*u/den;sums[k+1]+=strength*v/den
   sums[k+2]+=strength*z;sums[k+3]+=strength
  }
 }
 for(let i=0;i<bytes.length;i+=4){
  const light=sums[i+3]
  if(light<.001)continue
  bytes[i]=Math.round(127.5+127.5*sums[i]/light)
  bytes[i+1]=Math.round(127.5+127.5*sums[i+1]/light)
  bytes[i+2]=Math.min(255,Math.round(255*sums[i+2]/(light*12)))
  bytes[i+3]=Math.min(255,Math.round(light*185))
 }
 return {bytes,W,H:rows}
}

export const lampHeader=`
 uniform highp sampler2D campusLamps;
 vec3 campusGlow(vec3 p, vec3 n, float sky, float wrap){
  vec2 world=vec2(p.x,-p.z);
  vec2 cell=world+vec2(240.,128.);
  if(any(lessThan(cell,vec2(1.)))||any(greaterThan(cell,vec2(359.,463.)))){
   cell=(world+vec2(556.,274.))*.5;
   if(any(lessThan(cell,vec2(1.)))||any(greaterThan(cell,vec2(359.,875.))))return vec3(0.);
   cell.y+=464.;
  }
  vec4 light=texture2D(campusLamps,cell/vec2(360.,1340.));
  if(light.a<.003)return vec3(0.);
  vec2 dx=light.rg*2.-1.;
  vec3 dir=vec3(dx.x,sqrt(max(.001,1.-dot(dx,dx))),-dx.y);
  float height=12.*light.b;
  float top=1.-smoothstep(height-.42,height+2.15,p.y);
  float open=smoothstep(.08,.46,sky);
  float face=clamp(.86*dot(dir,n)+.224,0.,1.);
  float diffuse=mix(face,.58,wrap);
  vec3 shade=mix(vec3(1.,.622,.332),vec3(.83,.906,1.),smoothstep(5.87,9.37,height));
  return shade*(top*light.a*1.38)*diffuse*open;
 }
`
export function lightStreets(T,scene,meta,tint,clouds,cut){
 const lamps=lanterns(meta).concat(avenueLights())
 const bytes=new Uint8Array(W*totalH*4)
 bytes.set(outdoorField(lamps).bytes)
 bytes.set(outdoorField(lamps,true).bytes,W*H*4)
 const texture=new T.DataTexture(bytes,W,totalH,T.RGBAFormat,T.UnsignedByteType)
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
 lampField.value=texture
 // Small halos share a single draw. The camera projection, depth and fog
 // are the same as for the glass, so a nearby wall can obscure the source.
 const pos=[],sizes=[],index=[],corners=[]
 function sprite(x,y,z,r){
  const i=sizes.length
  for(let j=0;j<4;j++){
   pos.push(x,z,-y);sizes.push(r)
   corners.push(j&1?1:-1,j&2?1:-1)
  }
  index.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 for(const [x,y,z,,,r,dx,dy] of lamps){
  if(dx||dy){
   sprite(x+dx,y+dy,z,r)
   sprite(x-dx,y-dy,z,r)
  }else sprite(x,y,z,r)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('reach',new T.Float32BufferAttribute(sizes,1))
 g.setAttribute('corner',new T.Float32BufferAttribute(corners,2))
 g.setIndex(index)
 const mat=new T.ShaderMaterial({
  blending:T.AdditiveBlending,depthWrite:false,transparent:true,
  uniforms:{lampNight:tint,lampClouds:clouds,lampCut:cut},
  vertexShader:`
   attribute vec2 corner;
   attribute float reach;
   uniform float lampNight,lampClouds,lampCut;
   varying vec2 uvLamp;
   varying float strength,farWhite;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    float d=-eye.z;
    uvLamp=corner;
    farWhite=step(7.6,position.y);
    strength=lampNight*(.755+lampClouds*.739)*smoothstep(.8,3.8,d)*(1.-smoothstep(45.,117.,d));
    if(lampCut>.01||strength<.001){gl_Position=vec4(3.,3.,3.,1.);return;}
    eye.xy+=corner*reach*(1.278+.419*lampClouds+.011*d);
    eye.z+=.069;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec2 uvLamp;
   varying float strength,farWhite;
   void main(){
    float r=dot(uvLamp,uvLamp);
    if(r>1.)discard;
    float glow=(.89*exp(-12.*r)+.269*exp(-4.1*r))*(1.-r);
    vec3 tint=mix(vec3(1.,.507,.19),vec3(.812,.915,1.),farWhite);
    gl_FragColor=vec4(tint,glow*.271*strength);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const glow=new T.Mesh(g,mat);glow.name='沿路灯晕';glow.frustumCulled=false;glow.renderOrder=6
 scene.add(glow)
}


// The short-range shadow uses the same bilinear vector field. Its direction
// changes continuously between two fixtures and its weight vanishes in gaps.
export function lampDirection(p,direction){
 const bytes=lampField.value?.image?.data
 if(!bytes||p.y>12)return 0
 let x=p.x-X-.5,y=-p.z-Y-.5
 if(x<.5||y<.5||x>W-1.5||y>H-1.5){
  if(bytes.length<=W*H*4)return 0
  x=(p.x-RX)*.5-.5;y=(-p.z-RY)*.5-.5
  if(x<.5||y<.5||x>W-1.5||y>RH-1.5)return 0
  y+=H
 }
 const a=Math.floor(x),b=Math.floor(y)
 let u=0,v=0,h=0,level=0
 for(let j=b;j<=b+1;j++)for(let i=a;i<=a+1;i++){
  const k=4*(j*W+i),weight=(1-Math.abs(x-i))*(1-Math.abs(y-j))*bytes[k+3]/255
  u+=weight*(bytes[k]/127.5-1);v+=weight*(bytes[k+1]/127.5-1)
  h+=weight*bytes[k+2]*(12/255);level+=weight
 }
 if(level<.005)return 0
 u/=level;v/=level;h/=level
 direction.set(u,Math.sqrt(Math.max(.119,1-u*u-v*v)),-v).normalize()
 return Math.max(0,Math.min(1,level*6.5-.045))*Math.max(0,Math.min(1,(h+1.1-p.y)*.6))
}

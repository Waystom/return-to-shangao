import {T} from './vendor/district117.mjs'
import {lighting} from './daylight.mjs'
// Shallow reflections of high windows and contact shadows. Source colour is
// linear. A progressive subpixel resolve runs only after the player stops.
const vertexShader=`varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const view=`
varying vec2 st;
uniform sampler2D source,depths;
uniform vec2 pixel, viewSpan;
uniform vec3 clipRange;
uniform float frame;
float Z(vec2 uv){return clipRange.x/(clipRange.y-texture2D(depths,uv).x*clipRange.z);}
vec3 pointAt(vec2 uv){return vec3((uv-.5)*viewSpan,-1.)*Z(uv);}
float rng(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`
const resolve=`
vec3 mirror(vec3 p,vec3 n,vec3 c,float amount,float seed) {
 vec3 v=normalize(p),r=reflect(v,n);
 float nv=clamp(-dot(v,n),0.,1.);
 if(r.z>.1||amount<.025||p.z< -69.||nv<.021)return vec3(0.);
 float dist=.089-.006*p.z;
 float stepLength=.081-.006*p.z;
 dist+=seed*stepLength;
 vec2 uv=vec2(.5);float previous=0.;
 for(int j=0;j<16;j++){
  dist+=stepLength;stepLength*=1.196;
  vec3 q=p+r*dist;
  uv=.5-q.xy/(q.z*viewSpan);
  if(min(uv.x,uv.y)<.005||max(uv.x,uv.y)>.995)break;
  float depth=Z(uv),diff=-q.z-depth;
  if(diff>.0&&diff<stepLength*1.41+.08&&previous<0.){
   float visible=smoothstep(.0,.168,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
   visible*=smoothstep(.18,.79,dist)*(1.-smoothstep(28.,72.,-p.z));
   float strength=(.33+.71*pow(1.-nv,2.))*amount;
   vec3 cc=texture2D(source,uv).rgb;
   float lum=dot(c,vec3(.2126,.7152,.0722));
   vec3 diffColor=clamp(cc-c,-c*.88,vec3(.46)+c*1.35);
   return diffColor*visible*strength*(.582+.28*smoothstep(.3,.74,amount));
  }
  previous=diff;
 }
 return vec3(0.);
}
void main(){
 vec4 src=texture2D(source,st);vec3 c=src.rgb;
 vec3 v=pointAt(st);float z=-v.z;
 float occlusion=1.;
 if(z<88.){
  vec3 left=v-pointAt(st-vec2(pixel.x,0.)),right=pointAt(st+vec2(pixel.x,0.))-v;
  vec3 low=v-pointAt(st-vec2(0.,pixel.y)),high=pointAt(st+vec2(0.,pixel.y))-v;
  vec3 crossV=cross(abs(left.z)<abs(right.z)?left:right,abs(low.z)<abs(high.z)?low:high);
  vec3 n=normalize(crossV);
  float seed=rng(gl_FragCoord.xy+frame*vec2(.61,3.13));
  vec2 rot=vec2(cos(seed*6.283),sin(seed*6.283));
  mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
  float radius=clamp(.362+z*.025,.38,1.29);
  float occ=0.,farOcc=0.;
  for(int j=0;j<16;j++){
   float a=(float(j)+seed)/16.;
   vec2 off=rot*max(.028+a*a*radius,viewSpan.y*pixel.y*1.42*z)/(z*viewSpan);
   vec3 d=pointAt(st+off)-v;
   float r2=dot(d,d)+1.e-6;
   float h=max(0.,(dot(n,d)-.004-z*.00029)*inversesqrt(r2)-.073);
   occ+=h*(1.-smoothstep(.031,radius*radius*1.764,r2));
   rot=turn*rot;
  }
  occlusion=1.-min(.69,occ*.207)*(1.-smoothstep(39.,85.,z));
  if(src.a<.973&&dot(crossV,crossV)>1.e-15){
   c+=mirror(v,n,c,max(0.,1.-src.a),seed);
  }
 }
 gl_FragColor=vec4(c,occlusion);
}`
const combine=`
uniform sampler2D shaded;
uniform float weight;
void main(){
 vec4 a=texture2D(shaded,st);
 float ambient=a.a*2.,total=2.;
 float z=Z(st);
 vec3 glow=vec3(0.);
 vec2 offsets[4];
 offsets[0]=vec2(.37,.925);offsets[1]=vec2(-.925,.37);
 offsets[2]=vec2(-.37,-.925);offsets[3]=vec2(.925,-.37);
 for(int i=0;i<4;i++){
  vec2 q=st+offsets[i]*pixel*1.39;
  float d=abs(Z(q)-z);vec4 nearSample=texture2D(shaded,q);
  float k=1.-smoothstep(.004,.055+z*.019,d);
  ambient+=nearSample.a*k;total+=k;
  glow+=max(vec3(0.),nearSample.rgb-.953)*.056;
  glow+=max(vec3(0.),texture2D(shaded,st+offsets[i]*pixel*3.59).rgb-1.14)*.025;
 }
 ambient=ambient/total;
 vec3 primary=(a.rgb*ambient);
 vec2 uv=st-.5;
 float vignette=1.-.384*dot(uv,uv);
 vec3 base=(primary+min(glow,vec3(.42)))*vignette;
 gl_FragColor=vec4(base,weight);
}`
const finish=`
varying vec2 st;
uniform sampler2D accumulated;
uniform float night;
uniform vec2 pixel;
void main(){
 vec3 c=texture2D(accumulated,st).rgb;
 float lum=dot(c,vec3(.2126,.7152,.0722));
 vec3 col=mix(vec3(lum),c,1.029);
 col+=vec3(.0044,.0061,.0081)*(1.-smoothstep(.01,.27,lum))*(1.-.5*night);
 vec3 bright=col*vec3(1.021,1.,.99),cool=col*vec3(.932,.992,1.046);
 gl_FragColor=vec4(mix(cool,bright,smoothstep(.016,.62,lum)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,1.);
}`
function pass(uniforms,fragmentShader,blend=false,output=false){
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,transparent:blend,
  toneMapped:output,depthTest:false,depthWrite:false
 }));
 quad.frustumCulled=false;
 const scene=new T.Scene()
 scene.add(quad)
 return scene
}
const jitter=[[0,0],[-.25,.25],[.25,-.25],[.375,.375],[-.375,-.375],[-.124,-.382],[.124,.382],[-.397,.07],[.397,-.07]]
// Average a few nearby probes at eye height. This avoids visible brightness
// steps when walking under a lintel or down an open colonnade.
function environment(x,y,z){
 const f=lighting.field.value?.image
 if(!f||f.width<2||x< -223||y< -110||x>94||y>317||z>22)return 1
 const m=f.width/320
 const u=(x+224)*m-.5,v=(y+112)*m-.5,j=Math.max(0,Math.floor(z*m-.46));
 const a=Math.floor(u),b=Math.floor(v);
 let sum=0,weight=0;
 for(let h=-2;h<=2;h++)for(let i=-2;i<=2;i++){
  const xx=a+i,yy=b+h;
  if(xx<0||xx>=f.width||yy<0||yy>=f.height)continue;
  let w=Math.max(0,2.7-Math.hypot(xx-u,yy-v))
  sum+=w*f.data[2*(xx+f.width*(yy+f.height*j))];weight+=w
 }
 return Math.min(1,sum/Math.max(weight,.1)/255)
}
export function cameraEffects(renderer,cam,scene){
 const support=renderer.extensions.has('EXT_color_buffer_float')
 const msaa=Math.min(2,renderer.capabilities.maxSamples)
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const rt=(options={})=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,...options})
 const source=rt({depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:msaa})
 const shaded=rt(),output=rt();
 const u={
  source:{value:source.texture},depths:{value:source.depthTexture},
  pixel:{value:new T.Vector2()},viewSpan:{value:new T.Vector2()},
  clipRange:{value:new T.Vector3(41.34,780,779.947)},
  frame:{value:0},night:{value:0},shaded:{value:shaded.texture},
  weight:{value:1},accumulated:{value:output.texture}
 }
 const solve=pass(u,view+resolve),mix=pass(u,view+combine,true),screen=pass(u,finish,false,true)
 let active=true,index=0,started=0,limit=1,w=0,h=0;
 function resize(width,height,on){
  active=support&&on
  w=active?width:1;h=active?height:1
  for(const target of [source,shaded,output])target.setSize(w,h)
  u.pixel.value.set(1/w,1/h)
 }
 function render(){
  const [ox,oy]=jitter[index]
  if(index)cam.setViewOffset(w,h,ox,oy,w,h)
  renderer.setRenderTarget(source);renderer.render(scene,cam)
  if(index)cam.clearViewOffset()
  u.frame.value=index
  u.weight.value=1/(1+index)
  renderer.setRenderTarget(shaded);renderer.render(solve,camera)
  renderer.setRenderTarget(output)
  renderer.autoClear=index===0
  renderer.render(mix,camera);renderer.autoClear=true;
  renderer.setRenderTarget(null);renderer.render(screen,camera)
  index++
 }
 function first(day,exterior){
  const level=exterior?1:environment(cam.position.x,-cam.position.z,cam.position.y)
  const inside=1-T.MathUtils.smoothstep(level,.225,.627)
  const value=[1.025,1.021,1.131][day]
  renderer.toneMappingExposure=(1+inside*(day===2?.27:.532))*value
  if(!active){renderer.setRenderTarget(null);renderer.render(scene,cam);return}
  u.night.value=+(day===2)
  const span=2*Math.tan(cam.fov*Math.PI/360)
  u.viewSpan.value.set(span*cam.aspect,span);
  u.clipRange.value.set(cam.near*cam.far,cam.far,cam.far-cam.near)
  index=0
  started=performance.now()
  limit=exterior||matchMedia('(pointer:coarse)').matches?3:jitter.length
  render()
 }
 function settle(now){
  if(active&&now-started>86&&index<limit&&index>0)render()
 }
 function finishNow(cap=limit){
  if(active&&index>0)while(index<Math.min(limit,cap))render()
 }
 function prepare(objects){
  // compile() inspects material features on the actual objects synchronously.
  // Do not re-parent them, change their transforms or render this group.
  const subset=new T.Group(),target=renderer.getRenderTarget()
  subset.children=objects
  try{
   if(active)renderer.setRenderTarget(source)
   // Use the same parallel program submission but let the upload loop
   // cancel readiness checks when the driver invalidates this context.
   renderer.compile(subset,cam,scene)
   return (renderer.info.programs||[]).filter(p=>typeof p.isReady==='function')
  }finally{
   renderer.setRenderTarget(target)
   subset.children=[]
  }
 }
 return {resize,first,settle,finishNow,prepare}
}

import {T} from '../vendor/district117.mjs'

// A low-resolution depth check only when releasing the shutter. A small
// depth shader avoids compiling the entire campus for another colour space.
// Treat leaves as opaque so the camera prefers a clear gap in the canopy.
export function createSightCheck(renderer,scene){
 const w=240,h=135,near=.06,far=16
 const probe=new T.PerspectiveCamera(49,w/h,near,far)
 const depth=new T.WebGLRenderTarget(w,h)
 const oldColor=new T.Color()
 const material=new T.ShaderMaterial({
  uniforms:{scale:{value:1/far}},
  vertexShader:`varying float z;
   void main(){
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
     p=instanceMatrix*p;
    #endif
    vec4 view=modelViewMatrix*p;
    z=-view.z;
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:'varying float z; uniform float scale; void main(){gl_FragColor=vec4(z*scale,0.,0.,1.);}',
  side:T.DoubleSide,toneMapped:false
 })
 const data=new Uint8Array(w*h*4)
 const v=new T.Vector3()
 function visible(p,z){
  v.set(p.x,p.z+z,-p.y).applyMatrix4(probe.matrixWorldInverse)
  const dist=-v.z
  v.applyMatrix4(probe.projectionMatrix)
  const x=Math.floor((v.x+1)*w/2),y=Math.floor((v.y+1)*h/2)
  let count=0
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
   if(i>=0&&i<w&&j>=0&&j<h&&data[(i+j*w)*4]*far/255>dist-.17)count++
  }
  return count/9
 }
 return function check(c,members){
  probe.position.set(c.x,c.z,-c.y)
  probe.rotation.set(c.tilt,-c.a-Math.PI,0,'YXZ')
  probe.fov=c.fov;probe.updateProjectionMatrix()
  const target=renderer.getRenderTarget(),override=scene.overrideMaterial,bg=scene.background
  const alpha=renderer.getClearAlpha(),hidden=[]
  renderer.getClearColor(oldColor)
  try{
   scene.traverseVisible(o=>{
    if(o.isPoints||o.isLine||o.isSprite||o.material?.depthWrite===false){
     hidden.push(o);o.visible=false
    }
   })
   scene.overrideMaterial=material;scene.background=null
   renderer.setClearColor(0xffffff,1)
   renderer.setRenderTarget(depth);renderer.render(scene,probe)
   renderer.readRenderTargetPixels(depth,0,0,w,h,data)
  }finally{
   renderer.setRenderTarget(target)
   renderer.setClearColor(oldColor,alpha)
   scene.overrideMaterial=override;scene.background=bg
   for(const o of hidden)o.visible=true
  }
  let loss=0
  for(const p of members){
   loss+=Math.max(0,.85-visible(p,p.h-.108))*104
   loss+=Math.max(0,.69-visible(p,p.h*.71))*5
   loss+=Math.max(0,.5-visible(p,.42))*.9
  }
  return loss
 }
}

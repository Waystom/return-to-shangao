import {T} from '../vendor/district117.mjs'
import {V,sin,PI,smooth,builder} from './student-mesh.mjs'
import {aimArm,basis} from './student-arms.mjs'

const rods=new Map()
const tones=[0xb5a6ff,0xff9574,0x78ffea,0xffd363]
function wand(style){
 if(rods.has(style))return rods.get(style)
 const mesh=builder()
 const c=tones[style]
 mesh.loft(0x434052,[[-91,12,12],[-88,17,17],[-66,16,16],[63,15,15],[85,19,19]],9)
 mesh.loft(0xfeecda,[[54,18,18],[65,19,19],[71,19,19]],9)
 mesh.loft(c,[[-78,17,17],[-71,17,17]],9)
 mesh.loft(0xfdffff,[[79,17,17],[86,20,20],[266,18,18],[277,16,16],[282,9,9]],11)
 mesh.loft(c,[[84,21,21],[87,22,22],[113,22,22],[246,19,19],[266,18.5,18.5]],11)
 for(let j=0;j<6;j++){
  const b=j*PI/3,x=Math.cos(b),y=sin(b)
  mesh.sweep(0xfffbe5,[[x*22,89,y*22,1.65],[x*18.4,262,y*18.4,1.41]],5)
 }
 const g=mesh.finish()
 rods.set(style,g);return g
}
// Positive local x is the student's right. Each prop remains fixed in
// palm coordinates for the whole sweep, including both ends of the lift.
let material
export function makeGlow(joints){
 material??=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 return joints.sides.map(side=>{
  const mesh=new T.Mesh(wand(0),material)
  mesh.name='举灯 · '+(side.s>0?'右':'左')
  mesh.rotation.x=-PI/2
  mesh.position.set(side.s*-30,-94,-3)
  joints.bones[side.hand].add(mesh)
  return mesh
 })
}
export function glowPose(joints,sticks,light,t){
 const {bones,root,chest,sides,head}=joints
 const hips=bones[root],spine=bones[chest]
 const {style,raises,offset,finish}=light
 const breathe=sin(offset+t*3.26)
 const mid=raises[1],left=raises[0],right=raises[2]
 const swing=right-left
 const cheer=finish?.758+.211*breathe:0
 spine.rotation.z-=swing*.047+.016*breathe
 spine.rotation.x+=.072*mid
 bones[head].rotation.x+=.116+.039*mid
 bones[head].rotation.y-=.148*swing
 const joint=hips.quaternion.clone().multiply(spine.quaternion)
 const base=hips.position.clone().add(spine.position.clone().applyQuaternion(hips.quaternion))
 for(let i=0;i<2;i++){
  const side=sides[i],{s,arm,fingers}=side
  const dir=s<0?left:right
  const lift=Math.max(cheer,dir,mid)
  // Maintain a slight lateral offset from the aisle arm and a clear view
  // through the gap between the two wands on central cues.
  const sway=.009*breathe+(finish?.073*sin(t*5+offset):0)
  const tilt=s*(.049+dir*.054+mid*.013)+sway
  const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(joint))
  const target=V(s*(19+dir*7+mid*14),-167+lift*368+6*breathe,-392-lift*22).add(shoulder)
  const grip=basis(V(0,-.274+lift*.288,-1),V(1,-tilt,-s*.128))
  aimArm(bones,side,shoulder,joint,target,grip,V(s*.37,-1,.324),1)
  bones[fingers].rotation.z=-s*1.39
  sticks[i].geometry=wand(style)
  sticks[i].visible=true
 }
}
export function raiseWeight(age){
 return smooth(age,-34,176)*(1-smooth(age,370,925))
}


// One draw call for all the luminous tubes within avatar visibility range.
// The sprites move with each handle, fade close to the eye, and respect depth.
export function glowMist(root){
 const v=new T.Vector3(),m=new T.Matrix4(),tint=new T.Color()
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:tint}},
  vertexShader:`varying vec2 p;
   void main(){
    p=2.*uv-1.;
    vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    c.xy+=p*.189;
    c.z+=.029;
    gl_Position=projectionMatrix*c;
   }`,
  fragmentShader:`uniform vec3 tint;varying vec2 p;
   void main(){
    float d=dot(p,p);
    gl_FragColor=vec4(tint,.199*exp(-5.7*d)+.23*exp(-68.*d));
   }`
 })
 const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,128)
 o.frustumCulled=false;o.count=0;o.name='灯棒余光'
 o.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(o)
 return {
  clear(){o.count=0;o.visible=false},
  add(rods,style){
   if(!rods||o.count>124)return
   if(!o.count)tint.setHex(tones[style])
   for(const rod of rods)if(rod.visible){
    rod.updateWorldMatrix(true,false)
    for(const y of [147,226]){
     v.set(0,y,0).applyMatrix4(rod.matrixWorld)
     o.setMatrixAt(o.count++,m.makeTranslation(v.x,v.y,v.z))
    }
   }
  },
  end(){if(o.count){o.visible=true;o.instanceMatrix.needsUpdate=true}}
 }
}

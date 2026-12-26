// Sample only ground faces from the edited Blender model. Written paths, paving,
// drains, the river and the two goal areas override the earth underneath them.
// The lattice is private to the viewer. An edit to the mesh needs no new mask.
import {T} from './vendor/district117.mjs'
const density=6,X=-223,Y=-95,W=312*density,H=405*density
export function groundField(){
 const cells=new Uint16Array(W*H)
 // Input is in mm, Blender z is up. Bottom 2 bits identify the exposed material.
 function block(faces,materials){
  for(let n=0;n<faces.length;n+=10){
   const z=faces[n+2],b=faces[n+5],c=faces[n+8]
   if(z< -89||z>899||b< -89||b>899||c< -89||c>899)continue
   const k=materials[faces[n+9]][3]
   const code=k===5?1:k===53?2:3
   const x=(faces[n]*.001-X)*density-.5,y=(faces[n+1]*.001-Y)*density-.5
   const x1=(faces[n+3]*.001-X)*density-.5,y1=(faces[n+4]*.001-Y)*density-.5
   const x2=(faces[n+6]*.001-X)*density-.5,y2=(faces[n+7]*.001-Y)*density-.5
   const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y
   const det=dx*ey-ex*dy
   if(Math.abs(det)<.0034)continue
   const xa=Math.max(0,Math.ceil(Math.min(x,x1,x2))),xb=Math.min(W-1,Math.max(x,x1,x2))
   const ya=Math.max(0,Math.ceil(Math.min(y,y1,y2))),yb=Math.min(H-1,Math.max(y,y1,y2))
   const f=1/det
   for(let j=ya;j<=yb;j++){
    const a=(j-y)*f
    for(let i=xa;i<=xb;i++){
     const t=(i-x)*f
     const u=t*ey-a*ex,v=a*dx-t*dy
     if(u<-.00001||v<-.00001||u+v>1.00001)continue
     const id=i+j*W,h=((100+Math.round(z+(b-z)*u+(c-z)*v))<<2)+code
     if(cells[id]<h)cells[id]=h
    }
   }
  }
 }
 function finish(scene,mat){
  // A short tuft has a dark base, an irregular broad centre and tapering tips.
  const p=[],colors=[],index=[],kinds=[],normals=[]
  let state=131317
  const rand=()=>((state=state*48271%2147483647)/2147483647)
  for(let blade=0;blade<13;blade++){
   const a=2.403*blade+rand()*.9,c=Math.cos(a),s=Math.sin(a)
   const root=rand()*.081,h=.043+rand()*.066,lean=.011+rand()*.082
   const wide=.00293+.00497*rand(),tone=.65+.52*rand(),hue=.758+.44*rand()
   const side=blade%2?.76:-.28
   const base=p.length/3
   function vert(v,y,w,brightness){
    const u=root+v*lean,w1=w*wide
    p.push(c*u-s*w1,y,s*u+c*w1)
    const t=brightness*tone
    colors.push(.128*t*hue,.229*t,.039*t*hue)
    kinds.push(78);normals.push(.21*c,.94,.18*s)
   }
   vert(0,-.009,-1,.361);vert(0,-.009,1,.525)
   vert(.283,.726*h,side-.74,.922);vert(.283,.726*h,side+.74,1.175)
   vert(1,h,.41,1.946)
   index.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  for(const [tag,data] of Object.entries({color:colors,position:p,normal:normals,kind:kinds})){
   g.setAttribute(tag,new T.Float32BufferAttribute(data,tag==='kind'?1:3))
  }
  const cap=19400,m=new T.Matrix4(),beds=new T.InstancedMesh(g,mat,cap)
  beds.name='草坪 · 短草与初夏新叶';beds.frustumCulled=false
  beds.receiveShadow=true;beds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  beds.count=0;scene.add(beds)
  let sx=-9999,sy=-9999
  function update(x,y,z,active){
   let count=0
   if(!active||z>12||y<Y-10||x<X-16){beds.count=0;sx=sy=-9999;return}
   if((x-sx)**2+(y-sy)**2<4.948)return
   sx=x;sy=y
   const xc=Math.round((x-X)*density),yc=Math.round((y-Y)*density)
   const reach=76
   // Only upload grass on approach. The fade is continuous on the GPU.
   for(let j=Math.max(1,yc-reach);j<=Math.min(H-2,yc+reach);j++){
    const yy=Y+(j+.5)/density,dz=yy-y
    for(let i=Math.max(1,xc-reach);i<=Math.min(W-2,xc+reach);i++){
     const id=i+j*W,pix=cells[id],code=pix&3
     if(code!==1&&code!==2)continue
     const xx=X+(i+.5)/density,dx=xx-x
     if(dx*dx+dz*dz>reach*reach/(density*density))continue
     const edge=cells[id-1]!==pix||cells[id+1]!==pix||cells[id-W]!==pix||cells[id+W]!==pix
     if(edge&&code===2)continue
     const floor=((pix>>2)-100)*.001
     // Exclude the street's approach slab which belongs to the district renderer.
     if(yy< -89+xx*.197&&floor<.04)continue
     state=1+((Math.imul(id,1432768619)^(id*5381>>>5))>>>1)
     const a=rand()*Math.PI*2,c=Math.cos(a),s=Math.sin(a)
     const span=(.65+rand()*.73)*(edge?.627:1)
     const h=(.471+rand()*.76)*(floor<.097?1.11:.832)*(code===2?.339:1)
     const x0=xx+(rand()-.5)*.137,y0=yy+(rand()-.5)*.137
     m.set(span*c,0,-span*s,x0,0,h,0,floor-.002,span*s,0,span*c,-y0,0,0,0,1)
     beds.setMatrixAt(count++,m)
     if(count===cap)break
    }
    if(count===cap)break
   }
   beds.count=count
   if(count)beds.instanceMatrix.needsUpdate=true
  }
  return update
 }
 return {block,finish}
}

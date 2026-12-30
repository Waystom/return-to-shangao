// Third-person arm. Build a separate broad-phase index for the *camera* from the
// 119 export during load. It follows floors, slab openings, inclined stairs, glazing
// and doors, with no collision against the walker's shoes or a chair under the camera.
// Coordinates in this module, including all public calls, are campus east/north/up.
import {atSteps} from '../grounds/forecourt.mjs'
const {min,max,round,floor,abs}=Math
// The observatory's top landing is above 30 m. Include the upper windows
// as well as the wall below them, even when the camera tilts up behind you.
const width=102, depth=123, stride=width*depth, layers=10, x0=71, y0=38
const areaThreshold = area => (area*2e6)**2   // area in m², raw integer vertices in mm
const pageSize=16384

// Each selected triangle occupies 18 bytes. Repeated references from adjacent cells
// use 4 bytes per ID. No reference to the large source byte buffer remains after build.
export function collectBoom(meta,inspect){
  const pages=[]
  const sizes=new Uint32Array(stride*layers+1)
  let length=0,haveGates=false,haveStairWindows=false
  function add(ax,ay,az,bx,by,bz,cx,cy,cz) {
    if(max(az,bz,cz)<-30 || min(az,bz,cz)>layers*4000 ||
       max(ax,bx,cx)<-284000 || min(ax,bx,cx)>124000 ||
       max(ay,by,cy)<-152000 || min(ay,by,cy)>340000)return
    if(inspect)inspect(ax,ay,az,bx,by,bz,cx,cy,cz)
    // Quantisation in 1.25 cm increments covers the entire campus and its approaches.
    const i=length&(pageSize-1)
    if(!i)pages.push(new Int16Array(9*pageSize))
    const page=pages[length>>>14], o=i*9
    page[o]  =max(-32767,min(32767,round(ax*.08)))
    page[o+1]=max(-32767,min(32767,round(ay*.08)))
    page[o+2]=round(az*.08)
    page[o+3]=max(-32767,min(32767,round(bx*.08)))
    page[o+4]=max(-32767,min(32767,round(by*.08)))
    page[o+5]=round(bz*.08)
    page[o+6]=max(-32767,min(32767,round(cx*.08)))
    page[o+7]=max(-32767,min(32767,round(cy*.08)))
    page[o+8]=round(cz*.08)
    length++
  }
  function block([count,key,skip,id,layer],data){
    if(id===9&&!key&&meta.names?.[9]?.includes('内庭楼梯间'))haveStairWindows=true
    if(id===221&&!key&&meta.names?.[221]?.includes('蒙子桥'))haveGates=true
    if(id===43 || (key && !key.startsWith('@')))return
    let rows
    if (key) {
      const name=key.slice(1)
      if(!/门|过梁|窗|书架|柜|黑板|墙|玻璃|扶手|楼梯|隔断|盥洗|立柱|侧段|上升|回身|向上|球架/.test(name))return
      rows=meta.kits[name]?.rows
      if(!rows?.length)return
    }
    const cutoff=areaThreshold(layer==='glass' ? .035 : rows ? .119 : skip ? .48 : .083)
    for(let q=0;q<count*10;q+=10){
      const a=data[q],b=data[q+1],c=data[q+2]
      const d=data[q+3],e=data[q+4],f=data[q+5]
      const g=data[q+6],h=data[q+7],i=data[q+8]
      const nx=(e-b)*(i-c)-(f-c)*(h-b)
      const ny=(f-c)*(g-a)-(d-a)*(i-c)
      const nz=(d-a)*(h-b)-(e-b)*(g-a)
      if(nx*nx+ny*ny+nz*nz<cutoff)continue
      if(!rows){add(a,b,c,d,e,f,g,h,i);continue}
      for(const r of rows){
        const x=r[3]*1000,y=r[7]*1000,z=r[11]*1000
        add(x+r[0]*a+r[1]*b+r[2]*c,y+r[4]*a+r[5]*b+r[6]*c,z+r[8]*a+r[9]*b+r[10]*c,
            x+r[0]*d+r[1]*e+r[2]*f,y+r[4]*d+r[5]*e+r[6]*f,z+r[8]*d+r[9]*e+r[10]*f,
            x+r[0]*g+r[1]*h+r[2]*i,y+r[4]*g+r[5]*h+r[6]*i,z+r[8]*g+r[9]*h+r[10]*i)
      }
    }
  }

  function place(list) {
    for(let id=0;id<length;id++){
      const p=pages[id>>>14],o=(id&16383)*9
      const i0=max(0,floor(min(p[o],p[o+3],p[o+6])/320)+x0)
      const i1=min(width-1,floor(max(p[o],p[o+3],p[o+6])/320)+x0)
      const j0=max(0,floor(min(p[o+1],p[o+4],p[o+7])/320)+y0)
      const j1=min(depth-1,floor(max(p[o+1],p[o+4],p[o+7])/320)+y0)
      const k0=max(0,floor(min(p[o+2],p[o+5],p[o+8])/320))
      const k1=min(layers-1,floor(max(p[o+2],p[o+5],p[o+8])/320))
      for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++){
        const row=j*width+k*stride
        for(let i=row+i0;i<=row+i1;i++){
          if(list)list[--sizes[i]]=id
          else sizes[i]++
        }
      }
    }
  }
  function finish(panels){
    // Each iron bar is narrower than the normal broad-phase cutoff and
    // camera rays can pass BETWEEN them. The four open leaves of 蒙子桥
    // run down the edges of the span. Keep a continuous camera stop there.
    if(haveGates)for(const side of [-1,1]){
      for(const [a,b] of [[-138602,-135758],[-121328,-124172]]){
        const y0=65702+side*2645,y1=65702+side*2560
        add(a,y0,414,b,y1,414,b,y1,2830)
        add(b,y1,2830,a,y0,2510,a,y0,414)
      }
    }
    // Openings between the slender mullions at both ends of the courtyard
    // stairs have no large glazed face. Trace only the five window bays,
    // never the side entrances connecting the landing to the corridors.
    if(haveStairWindows)for(const y of [24000,38000])for(let floor=0;floor<5;floor++){
      const low=970+3800*floor,high=3120+3800*floor
      add(-57820,y,low,-52200,y,low,-52200,y,high)
      add(-57820,y,low,-52200,y,high,-57820,y,high)
    }
    place(null)
    for(let i=1;i<sizes.length;i++)sizes[i]+=sizes[i-1]
    const indices=new Uint32Array(sizes.at(-1))
    place(indices)
    return arm({pages,sizes,indices},panels)
  }
  return {block,finish}
}

function arm({pages,sizes,indices},panels) {
  return function boom(x,y,z,dx,dy,dz,limit){
    if(!(limit>0))return 0
    let best=limit
    // Dynamic leaves are independent of the static triangle grid. Solve the moving
    // vertical plane and project along the leaf so the far edge and both faces work.
    for(const d of panels){
      const ax=d.hx-x,ay=d.hy-y
      if(abs(ax)>best+1.25 || abs(ay)>best+1.25 || abs(d.f.z-z)>best+2.33)continue
      const v=dx*d.ty-dy*d.tx
      if(abs(v)<1e-7)continue
      const along=(ax*d.ty-ay*d.tx)/v
      if(along<=0 || along>=best)continue
      const height=z+along*dz-d.f.z
      const side=(along*dx-ax)*d.tx+(along*dy-ay)*d.ty
      if(height>=0&&height<=2.30&&side>=-.04&&side<=1.24)best=along
    }
    // Usually 1–4 cells for a 3.16 m boom. A cheap segment box avoids sorting the
    // candidate triangles or allocating any vectors during animation.
    const X=x+dx*best,Y=y+dy*best,Z=z+dz*best
    const i0=max(0,floor(min(x,X)*.25)+x0)
    const i1=min(width-1,floor(max(x,X)*.25)+x0)
    const j0=max(0,floor(min(y,Y)*.25)+y0)
    const j1=min(depth-1,floor(max(y,Y)*.25)+y0)
    const k0=max(0,floor(min(z,Z)*.25))
    const k1=min(layers-1,floor(max(z,Z)*.25))
    if(i1<i0 || j1<j0 || k1<k0)return best
    x*=80;y*=80;z*=80;best*=80
    for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++) {
      const row=j*width+k*stride
      const end=sizes[row+i1+1]
      for(let m=sizes[row+i0];m<end;m++){
        const id=indices[m], p=pages[id>>>14], o=(id&16383)*9
        const a=p[o],b=p[o+1],c=p[o+2]
        const ex=p[o+3]-a,ey=p[o+4]-b,ez=p[o+5]-c
        const fx=p[o+6]-a,fy=p[o+7]-b,fz=p[o+8]-c
        const hx=dy*fz-dz*fy,hy=dz*fx-dx*fz,hz=dx*fy-dy*fx
        const det=ex*hx+ey*hy+ez*hz
        if(abs(det)<1e-6)continue
        const ax=x-a,ay=y-b,az=z-c
        const u=(ax*hx+ay*hy+az*hz)/det
        if(u<-.0001||u>1.0001)continue
        const qx=ay*ez-az*ey,qy=az*ex-ax*ez,qz=ax*ey-ay*ex
        const v=(dx*qx+dy*qy+dz*qz)/det
        if(v<-.0001||v+u>1.0001)continue
        const t=(fx*qx+fy*qy+fz*qz)/det
        if(t>0&&t<best)best=t
      }
    }
    return best/80
  }
}

export function buildBoom(meta,data,panels) {
  const state=collectBoom(meta)
  let offset=0
  if(data)for(const group of meta.blocks){
    state.block(group,data.subarray(offset,offset+group[0]*10))
    offset+=group[0]*10
  }
  return state.finish(panels)
}

// Only a walking third-person camera uses these volumes. Rocks and the tall
// potted palms are in the building meshes, independent of foliage LOD.
// Approximate envelopes in campus metres, checked against the model vertices.
export function gardenCamera(kits){
 const shells=[
  [-1.75,-56.41,1.15,1.09,1.00,.94],
  [.54,-56.34,1.04,1.048,1.20,1.06],
  [1.94,-56.69,1.05,1.006,.975,.87]
 ]
 for(const [key,kit] of Object.entries(kits||{})){
  if(!key.startsWith('门厅盆栽 '))continue
  for(const r of kit.rows){
   const scale=r[10]
   if(scale<1.39||atSteps(key,r))continue
   shells.push([r[3],r[7],r[11]+.88*scale,.522*scale,.522*scale,.515*scale])
  }
 }
 return (x,y,z,dx,dy,dz,limit)=>{
  for(const b of shells){
   const X=x-b[0],Y=y-b[1],Z=z-b[2]
   if(abs(X)>limit+b[3]||abs(Y)>limit+b[4]||abs(Z)>limit+b[5])continue
   // Map the ray to a unit sphere, then solve for the first intersection.
   const a=X/b[3],c=Y/b[4],e=Z/b[5],u=dx/b[3],v=dy/b[4],w=dz/b[5]
   const dot=a*u+c*v+e*w
   if(dot>=0)continue
   const square=u*u+v*v+w*w,disc=dot*dot-square*(a*a+c*c+e*e-1)
   if(disc<=0)continue
   limit=min(limit,max(.05,(-dot-Math.sqrt(disc))/square-.16))
  }
  return limit
 }
}

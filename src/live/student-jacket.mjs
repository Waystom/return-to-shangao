import {TAU,sin,cos,smooth,sample,mix,shade} from './student-mesh.mjs'

// Two cuts seen at the 2025 cohort's November assembly. Only the first
// palette on each is intended as a match to the photograph. The trim
// choices remain free for players. Shared with the first-person sleeve.
const dyes=[
 [0x182948,0xf2f3f1,0x5393c5],[0x223452,0xeaf1f4,0x8398b1],
 [0x174844,0xecf1e7,0x6eb2a5],[0x78253a,0xf3ede5,0xca7870],
 [0x242f41,0xebeaeb,0x93979b],[0x45355f,0xf0eef4,0x9c8bb3]
]
export function schoolCut(look){
 if(look.uniform!==4&&look.uniform!==5)return null
 const [deep,pale,edge]=dyes[look.trim]||dyes[0]
 const vee=look.uniform===4
 const sky=vee?pale:look.trim===0?0x8dc7e6:mix(edge,pale,.52)
 return {vee,sky,pale,edge,deep}
}

// The three curved flights follow the alumnus-supplied red-and-white mark.
// Sew the mark onto the curved front of the garment without a texture map.
export function wings({grid},front,x,y,c,bg){
 const at=(a,b,z)=>[x-a,y+b,front(x-a,y+b)-z]
 grid(28,4,(u,v)=>at(-2+14.4*v*sin(TAU*u),14.4*v*cos(TAU*u),4.1),c,true)
 const trace=(nodes,ink,depth)=>{
  const axis=(u,d)=>sample(nodes,u)[d]
  grid(23,2,(u,v)=>{
   const a=axis(u,0),b=axis(u,1),r=axis(u,2)
   const dx=axis(u+.019,0)-axis(u-.019,0),dy=axis(u+.019,1)-axis(u-.019,1)
   const k=(v-.5)*r/(Math.hypot(dx,dy)||1)
   return at(a+dy*k,b-dx*k,depth)
  },ink)
 }
 for(let i=0;i<3;i++){
  const y=-2.49*i
  trace([[-21+i*5.8,5.4+y,.21],[-17+i*4.7,5.5+y,2.54],[-10+i*3.01,-.3+y,2.36],[-4+i*3,.41+y,3.09],[5+i*3.62,11.68+y,3.29],[11+i*3.87,16.58+y,2.84],[17+i*3.13,18.74+y,.13]],c,4.41+i*.15)
 }
 for(let i=0;i<3;i++){
  const y=-2.5*i
  trace([[-17+i*4,5+y,.31],[-12+i*3,1.1+y,1.97],[-7+i*3,-.44+y,2.98],[-2+i*3,1.91+y,3.02],[4+i*3,9.57+y,2.25],[7.81+i*2.667,13.34+y,.26]],bg,5.016+i*.18)
 }
}

// Folded pocket welts, striped elastic and a slant seam around the ribs.
export function piping(mesh,ctx){
 const {grid,sweep,ell}=mesh
 const {cut,root,chest,front,body,hem,w}=ctx
 const {vee,sky,pale,edge,deep}=cut
 mesh.joint=(x,y)=>[root,chest,smooth(y,920,1090)]
 for(const s of [-1,1]){
  // A seam projected onto the front and rear. A narrow underlap hides
  // the soft colour transition used in the distant model.
  if(vee)for(const rear of [true,false]){
   const at=(u,v,dz)=>{
    const a=u*161*w,x=s*a,y=1189+u*105+v-(rear?32:0)
    return [x,y,rear?front(x,y,true)+dz:front(x,y)-dz]
   }
   for(const [lo,hi,k] of [[-57,-11,deep],[-11,-6,edge],[-6,-2,deep],[-2,2,pale],[2,6,deep],[6,56,sky]])
    grid(15,2,(u,v)=>at(u,lo+(hi-lo)*v,2.49),k,false,(s<0)!==rear)
  }
  if(!vee){
   const offset=(y,q)=>w*(68+q+8*sin((y-1029)*.005)+smooth(y,1220,1392)*57)
   for(const [lo,hi,k] of [[-27,-23,pale],[-23,-20,deep],[-20,12,deep],[12,16,edge],[16,20,pale],[20,25,deep]])
    grid(2,26,(u,v)=>{
     const y=hem+11+(1386-hem-11)*v,x=offset(y,lo+u*(hi-lo))*s
     return [x,y,front(x,y)-2.64]
    },k,false,s<0)
  }
  const details=[[-7,-3,shade(deep,.83)],[-3,0,edge],[0,2,shade(deep,.72)],[2,9,deep]]
  for(const [lo,hi,k] of details)grid(2,15,(u,v)=>{
   const y=hem+72+v*101,x=(83+v*41+lo+(hi-lo)*u)*w*s
   return [x,y,front(x,y)-3.91]
  },k,false,s<0)
  const slot=(q,d)=>{
   const y=hem+139,x=s*110*w
   return [x+q,y+d,front(x,y)-6.2,1.38]
  }
  sweep(0x89919e,[slot(0,6),slot(2,8),slot(3,-5),slot(-.27,-7),slot(0,6)],5,1,[1,0,0])
 }
 const zip=body.slice(0,-1).map(([y])=>[0,y,front(0,y)-4.28,5.63,1.66])
 sweep(deep,zip,6,2)
 sweep(edge,zip.map(([x,y,z])=>[x,y,z-1.86,1.71]),6,2)
 for(let j=0;j<48;j++){
  const y=961+j*9.28
  ell(0x96a5b9,j%2?.91:-.91,y,front(0,y)-5.91,1.31,1.51,.92,4,2)
 }
 // The high pull runs down a short placket over the taped zip.
 mesh.joint=chest
 sweep(deep,[[0,1441,-62,6,2],[0,1428,-64,6,2],[0,1403,-72,6,2],[0,1389,-81,6,2]],6)
 ell(0x8996a8,0,1419,-69,5,7,3,8,5)
 sweep(shade(deep,.66),[[0,1422,-68,3.9,2],[-2,1419,-73,4.9,2],[-8,1396,-82,4.6,2],[-9,1393,-83,3,2]],6,2)
}

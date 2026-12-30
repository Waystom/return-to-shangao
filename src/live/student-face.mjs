import {PI,TAU,sin,cos,abs,max,pow,sqrt,smooth,clamp,shade,mix,sample} from './student-mesh.mjs'
const gauss=x=>Math.exp(-x*x)
const faceSkin=[0xeeb79a,0xffd2b6,0xf5bd94,0xde9b70,0xc48055,0xa46448]
const darkHair=[0x29242a,0x432c28,0x4d3d3a,0x684431,0x202738]
export function pigment(look){
 return {skin:faceSkin[look.skin],hair:darkHair[look.tint],lip:mix(faceSkin[look.skin],0xb33a46,.48)}
}
export function portrait(mesh,look,lid,smile){
 const {grid,ell,sweep,low}=mesh
 const {skin,hair,lip}=pigment(look)
 const soft=look.shape===1||look.face===1
 const jaw=[1,.90,1.082,.884,1.164][look.face],width=[1,.985,1.064,.95,1.026][look.face]
 const table=[ // height, temple radius, anterior radius, posterior radius
  [-.6,1,0,0,-68],[1,13,11,15,-64],[3,18,17,19,-62],[6,23,24,29,-57],
  [10,29,36,36,-47],[16,36,50,45,-33],[23,44,66,57,-19],
  [30,50,77,66,-10],[40,56,85,71,-2],[50,61,86,78,0],
  [63,66.2,86.7,86,0],[76,71,88.6,91,0],[90,73,89.9,97,0],
  [102,73.8,89.1,99.4,0],[115,73,90,101.2,0],[127,73,89.7,102,0],
  [142,74,86,101,0],[157,73,81.8,98,0],[175,68,75,90,0],
  [190,58,64,78,0],[201,46,52,64,0],[209,31,35,44,0],[213,19,21,28,0],[215,1,1,1,0]]
 const profiles=new Map()
 function profile(y){
  if(profiles.has(y))return profiles.get(y)
  let i=0
  while(i<table.length-2&&table[i+1][0]<y)i++
  let r=sample(table,(i+clamp((y-table[i][0])/(table[i+1][0]-table[i][0])))/(table.length-1))
  r[1]*=(width+(jaw-width)*gauss((y-25)/36))*(1-.142*smooth(y,132,183))
  r[2]*=1-.108*smooth(y,141,184)
  r[3]*=1-.098*smooth(y,123,178)
  profiles.set(y,r)
  return r
 }
 const eyeX=31*width,eyeY=102,eyeW=[14.2,14.9,14.6,14.3,14.6][look.eyes],eyeH=[1,1.12,.806,.94,.97][look.eyes]
 const slope=[1.27,.94,1.38,2.42,-.44][look.eyes]
 function feature(x,y){
  const q=abs(x)
  const eye=-3.68*gauss((q-eyeX)/20)*gauss((y-104)/9.8)
  const brow=2.7*gauss((q-29)/24)*gauss((y-116)/8)
  const nose=(soft?.94:1)*(9*gauss(x/9)*gauss((y-85)/25)
    +12.7*gauss(x/9.4)*gauss((y-72)/8)
    +6.7*gauss((q-10.7)/5)*gauss((y-68)/5.4)
    -1.3*gauss(x/13)*gauss((y-63)/3))
  const cheek=(look.face===2?5:3.2)*gauss((q-35)/19)*gauss((y-76)/18)
  const mouth=3.6*gauss(x/24)*gauss((y-44)/14)+2.3*gauss(x/16)*gauss((y-41)/6)-2.85*gauss(x/14)*gauss((y-30)/5.5)
  return eye+brow+nose+cheek+mouth
 }
 function front(x,y){
  let [,r,d,,z]=profile(y)
  let s=clamp(abs(x)/r)
  return z-d*sqrt(max(0,1-s*s))*(1+.162*s*s)-feature(x,y)
 }
 function frontShade(x,y){
  const q=abs(x)
  const rouge=gauss((q-39)/21)*gauss((y-73)/13)*.25+.13*gauss(x/14)*gauss((y-72)/9)
  const occlusion=.21*gauss((y-106)/10)*gauss((q-eyeX)/16)+.12*gauss((y-63)/3)*gauss(q/14)
  return shade(mix(skin,mix(skin,0xbd5444,.63),rouge*(soft?1:.75)),1-occlusion-.14*gauss((y-30)/5)*gauss(x/14)-.26*gauss(y/7))
 }
 // The lips, crease and the lower surface of the face share one field.
 // Both edges of the mouth can lift without separating from the cheeks.
 const still=mesh.joint
 const happy=smile==null?still:(x,y,z)=>{
  const h=y,q=abs(x)
  const corner=smooth(q,1.5,21)*gauss((q-22)/15)*gauss((h-46)/14)
  const cheek=.604*gauss((q-35)/19)*gauss((h-70)/18)
  const lift=(corner+cheek)*smooth(-z,32,58)*(1-smooth(h,84,96))
  return [still,smile,max(0,lift)]
 }
 mesh.joint=happy
 const rings=low?table.map(x=>x[0]):[-.6,1,3,5,8,11,14,18,22,25,28,31,34,36,38,40,42,44,46,48,51,54,57,59,61,63,65,67,69,71,73,75,77,79,82,85,88,91,93,95,97,99,101,103,105,107,109,111,114,117,120,124,128,132,136,141,147,153,159,166,173,180,187,193,198,203,208,212,214,215]
 grid(low?22:76,rings.length-1,(u,v,i,j)=>{
  let t=(u-.5)*TAU
  // Denser sampling toward the centre of the face.
  t-=.54*sin(t)
  const y=rings[j],[,r,,d,z]=profile(y),x=r*sin(t),s=cos(t)
  return [x,y,s>=0?front(x,y):z-d*s]
 },(u,v,x,y,z)=>z< -20?frontShade(x,y):shade(skin,.93),true)
 mesh.joint=still
 for(const side of [-1,1]){
  const s=side
  const anchor=71.8*width
  ell(shade(skin,.96),s*anchor,87,-4,11,21,12,low?6:12,low?4:8,-s*.15)
  if(!low){
   ell(mix(skin,0xc35c43,.37),s*(anchor+8),89,-7,4.2,13.4,7,10,7,-s*.18)
   sweep(mix(skin,0xffcca1,.12),[[s*(anchor+3),72,-7,1.6],[s*(anchor+7),78,-10,2.4],[s*(anchor+10),94,-11,2.6],[s*(anchor+6),104,-9,2.9],[s*(anchor-2),102,-8,1.6]],7,3)
   ell(shade(skin,.86),s*(anchor+8),87,-13,2.5,3,3,8,4)
  }
  const at=(x,y,k=1)=>[x,y,front(x,y)-k]
  function edge(u){
   const x=s*(eyeX+u*eyeW),y=eyeY+slope*u
   const f=pow(max(0,1-u*u),.78)
   return [x,y-4.27*eyeH*f,y+6.38*eyeH*f*(1+.115*u)]
  }
  function cornea(x,y){
   return front(x,y)-1.15-1.44*gauss((abs(x)-eyeX)/12)*gauss((y-eyeY)/8)
  }
  if(low){
   ell(shade(hair,.37),s*eyeX,eyeY,front(eyeX,eyeY)-2,9,5,3.5,7,4,s*.09)
  }else{
   const face=mesh.joint
   mesh.joint=lid??face
   const iris=eyeX-1.02
   grid(34,13,(u,v)=>{
    let [x,a,b]=edge((u*2-1)*s),y=a+v*(b-a)
    return [x,y,cornea(x,y)]
   },(u,v,x,y)=>{
    const r=Math.hypot(abs(x)-iris,y-eyeY-2.18)
    const whites=mix(0xece1d9,0xcb9f8e,smooth(abs(x-s*eyeX),7,13))
    const base=mix(0x2b181a,0x74432b,1-smooth(y,eyeY-3,eyeY+3))
    const pigment=mix(0x170f13,base,smooth(r,2.65,3.6)*(1-smooth(r,4.66,5.84)))
    return shade(mix(pigment,whites,smooth(r,5.91,6.3)),1-.52*smooth(v,.62,.992)-.13*(1-smooth(v,0,.18)))
   })
   for(const [dx,dy,r] of [[-2,3.84,1.18],[2.44,.85,.46]]){
    const x=s*iris+dx,y=eyeY+dy
    ell(0xfffff0,x,y,cornea(x,y)-.38,r,r,.51,8,4)
   }
   const points=(kind)=>{
    const path=[]
    for(let j=0;j<=18;j++){
     const t=-1+j/9,[x,l,h]=edge(t)
     const radius=pow(max(0,1-t*t),.4)
     const y=kind==='lid'?h+.27:kind==='line'?h+3.73:l-.14
     const z=cornea(x,y)-(kind==='line'?-1.25:.12)
     const r=kind==='lid'?.32+radius*(soft?1.07:.97)+.27*t:kind==='line'?.12+radius*.24:.14+radius*.375
     path.push([x,y,z,r,r*.82])
    }
    return path
   }
   const lashes=points('lid')
   lashes.push([s*(eyeX+eyeW+2),eyeY+slope+1.22,front(eyeX+eyeW+2,eyeY+slope+1.22)-1.7,.13,.12])
   sweep(shade(hair,.48),lashes,6)
   sweep(mix(skin,0x672327,.63),points('lower'),5)
   sweep(mix(skin,0x6c372c,.49),points('line'),4)
   mesh.joint=face
   const alar=[]
   for(const [x,y,r] of [[4.4,65.62,.17],[6.8,66.66,.79],[9.1,66.96,1.06],[11.6,66.51,.08]])alar.push([...at(s*x,y,.95),r])
   sweep(mix(skin,0x491f1c,.76),alar,6,3)
  }
  const brow=[]
  for(let i=0;i<=12;i++){
   const t=i/12,x=s*(13+40*t)*width
   const y=117.6+sin(t*PI*.98)*[3.7,5.5,3.2,3.6][look.brow]+[.04,-1,-.46,4][look.brow]*t
   const r=[2.31,1.7,3.2,2.5][look.brow]*(.47+.64*smooth(t,0,.16))*(1-.96*smooth(t,.52,1.02))
   brow.push([...at(x,y,1.08),r,.67])
  }
  sweep((u,v)=>mix(hair,skin,.07+.34*(1-smooth(v,0,.23))),brow,low?3:7)
 }
 // Concave mouth corners, two distinct lip surfaces, fine crease.
 mesh.joint=happy
 const mouthWidth=(soft?19.3:20.2)*width
 function mouth(x){
  let t=x/mouthWidth,f=max(0,1-t*t)
  const c=42+.61*gauss(x/3.8)+3.44*pow(abs(t),2.2)
  return [c,c-6.6*f,c+f*(4.35+1.6*gauss((abs(x)-5)/3)-.88*gauss(x/3.7))]
 }
 if(!low)for(const bottom of [true,false]){
  grid(30,5,(u,v)=>{
   const x=(2*u-1)*mouthWidth,[c,l,h]=mouth(x),p=bottom?1-v:v,y=c+((bottom?l:h)-c)*p
   return [x,y,front(x,y)-.62-(1-.71*p+1.45*sin(p*PI))*(1-pow(2*u-1,2))]
  },(u,v)=>mix(shade(lip,bottom?1.05:.87),skin,.59*smooth(bottom?1-v:v,.44,1)))
 }
 const crease=[]
 for(let i=0;i<=24;i++){
  const x=(i-12)*mouthWidth/12,c=mouth(x)[0]
  crease.push([x,c,front(x,c)-2.15+.97*(x/mouthWidth)**2,.57+.12*cos(x/3)])
 }
 sweep(mix(lip,0x511d20,.67),crease,low?4:6)
 mesh.joint=still
 if(!low&&look.glasses){
  const round=look.glasses===2||look.glasses===4,metal=look.glasses!==1
  const frame=[0,0x23222b,0xa2a5b0,0x533933,0x98703c][look.glasses]
  const r=round?1.12:metal?1.53:1.98
  for(const s of [-1,1]){
   const a=[]
   for(let i=0;i<=40;i++){
    let t=TAU*i/40,dx=sin(t),dy=cos(t)
    if(!round){dx=Math.sign(dx)*pow(abs(dx),.664);dy=Math.sign(dy)*pow(abs(dy),.677)}
    let x=s*(eyeX+3+25.9*dx),y=eyeY-3+(round?21.9:17.76)*dy+1.63*dx
    a.push([x,y,-103.41+8.163*dx,look.glasses===3&&dy<0?.54:r])
   }
   sweep(frame,a,7)
   sweep(frame,[[s*9,102,-109,1.21],[s*9.6,98,-102,1.22],[s*11.38,93,-91,2.51]],6,2)
   sweep(frame,[[s*(eyeX+27),105,-96,r],[s*70,105,-88,r+1.16],[s*76,105,-60,r+.14],[s*76.9,106,1,r+.26],[s*76,99,17,r+.28]],6,3)
  }
  sweep(frame,[[-10,101,-111,r],[0,104,-112,r],[10,101,-111,r]],6,5)
 }
}

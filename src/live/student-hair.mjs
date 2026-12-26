import {abs,TAU,PI,sin,cos,max,clamp,smooth,shade} from './student-mesh.mjs'
import {pigment} from './student-face.mjs'

export function hairstyle(mesh,look,tips){
 const {hair:h}=pigment(look)
 const {grid,ell,sweep,low}=mesh
 const mode=look.hair,fringe=mode===0||mode===2||mode===5
 const crop=mode===4,side=mode===3,bob=mode===2,middle=mode===6,bun=mode===7,messy=mode===8
 const r=[82.3,80,85,83,80,80,83,79,81][mode]*[1,.99,1.035,.97,1.023][look.face]
 const depth=crop?105:side?108:107,size=crop?101:bun?104:109
 function head(a,t){
  const crown=cos(a),back=smooth(-crown,.02,.92)
  const front=smooth(crown,.28,.75)
  let edge=109+front*(crop?50:fringe?37:side?32:52)-back*(bob?95:56)
  if(side)edge+=front*max(0,8*cos(3*a))
  if(front>.01)edge+=front*(crop?3:6)*cos(a*5+1.5)+.85*sin(a*14)
  let p=t*Math.acos(clamp((max(82,edge)-120)/size,-1,1))
  const l=sin(p),curve=cos(p)
  let x=sin(a)*r*l-1.1*curve,z=-crown*depth*l+7
  if(edge<82){
   x*=1+.11*pow3(t)
   z*=1-(bob?.035:.045)*pow3(t)
  }
  return [x,120+size*curve+Math.min(0,edge-82)*pow3(t),z]
 }
 function pow3(t){return t*t*t}
 grid(low?22:78,low?9:18,(u,v)=>head(TAU*u,1-v),(u,v)=>shade(h,.69+.32*v+.108*sin(178*u)+.15*pow3(.5+.5*sin(201*u+5*v))),true)
 function lock(path,n=6,steps=2,q=1,normal){
  sweep((u,v)=>shade(h,q*(.84+.185*cos(TAU*u)+.14*sin(v*PI)+.17*sin(TAU*3*u+v*2.5))),path,n,steps,normal)
 }
 grid(low?22:78,2,(u,v)=>{
  const [x,y,z]=head(TAU*u,1)
  const f=.833+.167*v
  return [x*f,y+1.32*(1-v),z*f]
 },shade(h,.745),true)
 // Crown grain follows the comb direction; random-looking spacing is deterministic.
 if(!low){
  for(let j=0;j<(crop?24:40);j++){
   let a=j*TAU/(crop?24:40),path=[]
   for(let i=0;i<=6;i++){
    let t=.16+.85*i/6
    const b=a+(.13*sin(a*3.12)+.15)*(1-t)
    const [x,y,z]=head(b,t)
    path.push([x,y,z,(.12+sin(i*PI/6))*6.8,(.13+sin(i*PI/6))*(crop?1.5:2.8)])
   }
   lock(path,5,1,.9+.27*sin(.56+j*3.45),[sin(a),.2,-cos(a)])
  }
 }
 if(fringe){
  for(let i=0;i<13;i++){
   const k=i/6-1,x=61*k+1.9*sin(i*7.1),curve=k*11
   const f=max(0,abs(k)-.63)*68,z=.00672*x*x
   const forward=(mode===0?12:7)*sin(i*.84-.19)+(mode===0?-10:4)
   const end=(mode===0?127:121)+6.2*sin(i*2.4)-f
   lock([[x*.36-12,215,-39,5,4],[x*.78-10,194+2*sin(2*i),-75+z*.31,13,9],
         [x-3,164,-97+z*.79,13.4,8],
         [x+.35*forward,139-f*.3,-96+z*1.25,9.5,6.2],
         [x+forward+curve*.375,end,-94+z*1.18,.36,.42]],low?4:8,low?1:3,.82+.24*(.5+.5*cos(i*6.75)))
  }
 }
 if(side||mode===1){
  const a=side?-1:1
  for(const s of [-1,1]){
   const wide=s===a
   for(let i=0;i<5;i++){
    const dx=i*8-14,dm=i*4-8
    lock([[18*-a+dx*.37,213,-24,5,3],[22*-a+dx,190+dm,-68,19,8],
          [s*(wide?16:42),(side?158:166)+dm,-92+(wide?0:11),17,9],
          [s*(wide?55:62),(side?136:148)+dm,-76+(wide?0:10),13,7],
          [s*(72+dm*.56),side?120+dm:130+dm,-36+dm,6,4],
          [s*(72+dm*.56),104+dm,-22+dm,.6,.43]],low?5:8,low?1:3,.9+i*.058)
   }
  }
 }
 for(const s of [-1,1]){
  lock([[s*(r*.71),168,-40,10,6],[s*(r*.92),136,-39,14,7],[s*(r*.907),109,-33,9,6],[s*(r*.91),crop?96:bob?21:82,-23,.7,.9]],6,2,1,[s,.1,0])
  if(bob){
   for(let i=0;i<11;i++){
    const t=i/10,a=t*1.81+1.13
    const x=sin(a),z=-cos(a),y=4+sin(a*1.87)*12
    lock([[s*59*x,181,z*72+8,13,12],[s*84*x,125,z*100+5,20,15],
          [s*88*x,66,z*101+4,19,13],[s*84*x,y,z*88+3,17,11],
          [s*74*x,y-14+8*cos(i*2.34),z*81-5,5,7]],low?4:7,low?1:3,.91+.24*sin(i*1.8),[s*x,0,z])
   }
  }
 }
 if(middle)for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const delta=5*i
   lock([[s*(4+i),211,-34,5,4],[s*(23+i*3),199+delta*.23,-66+i,16,11],
    [s*(33+delta),169+delta*.54,-90+i*8,17,11],
    [s*(42+delta),143+delta*.36,-91+i*4.2,14,10],
    [s*(60+i*4),131+delta*.58,-73+i*9,11,9],
    [s*(64+i*3),102+i*3,-62+i*9,.62]],
     low?4:7,low?1:3,.89+.038*i)
  }
 }
 if(bun){
  // The bunched ends rise just above the crown. A narrow tie gathers the rear.
  ell(0x473755,0,207,69,42,18,36)
  ell(h,0,232,83,51,45,44,low?9:14,low?5:9)
  if(!low)for(let i=0;i<5;i++){
   const strand=[]
   for(let j=0;j<10;j++){
    const a=(i/5+Math.min(j/9,.999))*TAU
    const y=198+i*13.5+j*1.56+12*sin(a+1.02*i)
    const size=Math.sqrt(max(.14,1-((y-232)/41)**2))
    strand.push([46*size*sin(a),y,84+39*size*cos(a),7,8])
   }
   lock(strand,6,2,.93+i*.065,[0,1,0])
  }
  for(const s of [-1,1]){
   lock([[s*38,193,-60,11],[s*63,161,-60,13],[s*72,129,-41,7],[s*67,99,-47,3.7],[s*68,78,-42,.41]],6,3)
   lock([[s*9,200,-65,5],[s*21,175,-89,4.7],[s*43,152,-89,3.4],[s*50,127,-79,1.2],[s*45,119,-84,.25]],5,3)
  }
 }
 if(messy){
  for(let j=0;j<27;j++){
   const a=TAU*(j%14)/14+(j>13?.237:0)
   const x=sin(a),z=-cos(a)
   const y=198+4.2*sin(j*7.4)-(j>13?0:32)
   lock([[x*22,211,z*23,7,6],[x*48+8,y+8,z*54,17,10],[x*62+4,y,z*71,15,9],[x*76-11,y-32+9*cos(j*5),z*97+5,.47]],low?4:6,low?1:2,.89+.12*sin(j*2.2),[x,.7,z])
  }
  for(let j=0;j<9;j++){
   const x=13*j-52,y=124+10*sin(j*4.76)
   lock([[x*.6,201,-62,12,8],[x+8,176,-96+.008*x*x,17,13],
    [x,149,-97+.006*x*x,12,9],[x-13,y,-94+.007*x*x,.62]],low?4:7,low?1:3,.89+j*.035)
  }
 }
 const headBone=mesh.joint
 if(tips)mesh.joint=tips
 if(mode===1){
  ell(h,0,172,99,37,34,39)
  ell(0x4e5e88,0,164,123,32,28,20)
  for(let i=0;i<8;i++){
   const t=TAU*i/8,x=sin(t),z=cos(t)
   lock([[x*9,169,127+7*z,13],[x*14,181,150+7*z,20],[x*22-4,139,180+z*21,19],
    [x*26+4,53,175+z*25,18],[x*17+6,-17,z*22+178,14],[x*19+25,-65+14*cos(2.74*i),z*17+194,.86]],low?4:7,low?1:3,.86+i*.037)
  }
 }
 if(mode===5)for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   const path=[]
   for(let j=0;j<13;j++){
    const a=j*.99+i*TAU/3
    path.push([s*(62+11*sin(a)+j*3.5),82-j*13.5,44+7*cos(a)+j*5.32,max(8,16-j*.4)])
   }
   lock(path,low?4:7,low?1:2,.92+i*.075)
  }
  ell(0xab4b49,s*104,-78,108,21,10,21)
  lock([[s*104,-78,108,17],[s*102,-97,113,18],[s*110,-125,117,2]],7,2)
 }
 mesh.joint=headBone
 if(look.mark===3&&!low){
  for(let j=0;j<2;j++)sweep(j?0xd9e3f3:0xefb96d,[[52,144-j*8,-88,2.3],[68,141-j*8,-68,2.67],[78,137-j*8,-51,2]],8,3)
 }
}

import {PI,TAU,sin,cos,max,abs,pow,clamp,smooth,shade,mix,sample} from './student-mesh.mjs'
import {schoolCut,piping,wings} from './student-jacket.mjs'
import {stature} from './student-look.mjs'
import {pigment} from './student-face.mjs'

export const dimensions=look=>({
 width:[1,.925,1.066,1.012][look.shape],depth:[1,.93,1.075,1.055][look.shape],
 height:stature(look)
})
export const uniformColors=[0x285ebe,0x243756,0x26655c,0x922c3d,0x414754,0x665a88]
const bags=[0,0x273c5c,0xbcae9d,0xd2a3a7,0x526053,0x343541]
const shoeColors=[0xe9eeee,0x313036,0x3e68a9,0xb7333c,0xe5d6c5]
const white=0xe9edf2,pearl=0xd7dce4,shadow=0xafb9c4
export function wardrobe(mesh,look,joints){
 const {low,ell,sweep,loft,grid}=mesh
 const {width:w,depth:d}=dimensions(look)
 const {skin}=pigment(look)
 const cut=schoolCut(look)
 const blue=cut?.deep??uniformColors[look.trim],navy=mix(0x1b2237,blue,.059),twill=mix(blue,navy,.54),bag=bags[look.bag]
 const sporty=look.uniform===0,tee=look.uniform===1,hood=look.uniform===2,polo=tee||look.uniform===3
 const hq=low?1:2,n=low?10:24,m=low?8:16
 const chest=joints.chest,root=joints.root,head=joints.head
 const cloth=(c,x,y,z)=>shade(c,1+.021*sin(x*.058+y*.033)*cos(z*.08-y*.025)+.014*sin(x*.081-z*.063+y*.017))
 mesh.joint=(x,y)=>[chest,head,smooth(y,1415,1510)]
 loft((u,v,x,y,z)=>shade(skin,.68+.135*v-.18*cos(TAU*u)*smooth(y,1420,1480)),[
  [1360,71*w,61,6],[1408,59*w,53,5],[1450,46*w,43,0],[1492,46*w,48,-4],[1526,49*w,53,-2]
 ],m)
 // Overlapping continuous torso fields leave room to bend at the waist.
 mesh.joint=(x,y)=>[root,chest,smooth(y,920,1090)]
 const hem=hood?888:911
 const body=[
  [hem+1,144,98],[hem+6,161,108],[hem+31,162,109],[hem+45,167,113],[hem+56,166,115],
  [991,157,111],[1034,158,105],[1077,151,101],[1144,157,101],[1227,166,105],
  [1279,173,106],[1318,175,96],[1355,183,86],[1377,177,79],[1391,155,73],
  [1402,117,65],[1414,78,58],[1419,58,51],[1414,49,43]
 ].map(([y,x,z])=>[y,x*w,z*d,(y>1190?-3:0),0,.845])
 function dye(u,v,x,y,z){
  const line=1273+.232*abs(x)-(z>0?54:0),border=y-line
  let c=white
  if(cut){
   const panel=1189+.652*abs(x)/w-(z>0?32:0)
   if(cut.vee)c=y<panel?cut.deep:cut.sky
   else c=low&&abs(abs(x)-83*w)<16&&z<0?cut.deep:cut.sky
   if(y<hem+36)c=cut.deep
  }else if(sporty){
   c=border<13?blue:white
   if(y<hem+36)c=twill
  }else if(hood){
   c=y<hem+33?shade(blue,.77):blue
  }
  return cloth(shade(c,(.93+.064*smooth(y,953,1023))*(1-.19*smooth(y,1365,1416))),x,y,z)
 }
 loft(dye,body,n,hq)
 mesh.joint=chest
 // Lines and straps follow the front of the non-circular garment.
 const front=(x,y,rear=false)=>{
   let i=0;while(i<body.length-3&&y>body[i+1][0])i++
   const r=body[i],b=body[i+1],u=clamp((y-r[0])/(b[0]-r[0]))
   const f=k=>r[k]+(b[k]-r[k])*u
   return f(3)+(rear?1:-1)*f(2)*pow(max(0,1-pow(abs(x)/f(1),2/.845)),.845/2)
 }
 if(!low){
  if(sporty){
   for(const s of [-1,1]){
    for(const back of [false,true]){
     const border=(u,v)=>{
      const x=s*u*161*w,y=1211+v*111+.235*abs(x)-(back?54:0)
      const z=front(x,y)-2.48
      return [x,y,back?-z-5.67:z]
     }
     grid(17,3,(u,v)=>border(u,0.43+v*.57),white,false,(s<0)!==back)
     grid(17,2,(u,v)=>border(u,.447*v),blue,false,(s<0)!==back)
     grid(17,2,(u,v)=>{const [x,y,z]=border(u,.397+v*.07);return [x,y,z+(back?-.69:.69)*-1]},twill,false,(s<0)!==back)
    }
   }
  }
  if(polo)for(const s of [-1,1]){
   grid(8,26,(u,v)=>{
    // Contrast side panel cut on the bias at the waist.
    const a=.44*(2*u-1)*(1-.42*smooth(v,.46,1))
    const [y,x,z,k]=sample(body,.645*v+.04)
    return [s*(x+1.47)*pow(cos(a),.845),y,k+(z+1.47)*Math.sign(a)*pow(abs(sin(a)),.845)]
   },blue,false,s<0)
  }
  if(!polo&&!cut)for(const s of [-1,1]){
   const pocket=[]
   for(let i=0;i<9;i++){
    const y=hem+78+12*i,x=s*w*(66+6*i)
    pocket.push([x,y,front(x,y)-2.05,3.3])
   }
   sweep(hood?shade(blue,.67):twill,pocket)
  }
  if(cut)piping(mesh,{cut,root,chest,front,body,hem,w})
  else if(sporty){
   mesh.joint=(x,y)=>[root,chest,smooth(y,920,1090)]
   const zip=body.slice(0,-1).map(([y])=>[0,y,front(0,y)-2.63,4.54,2.32])
   sweep(shadow,zip,7,2)
   sweep(white,zip.map(([x,y,z])=>[x,y,z-1.94,1.71]),5,2)
   mesh.joint=chest
   sweep(0x4b5367,[[0,1405,-68,4.5],[0,1385,-82,5.69],[0,1378,-86,4]],5)
  }else if(hood){
   for(const s of [-1,1])sweep(pearl,[[s*31,1410,-84,2.64],[s*43,1360,-95*d,2.79],[s*49,1290,-113*d,2.72],[s*42,1247,-118*d,2.83]],6,3)
  }else{
   sweep(pearl,[[0,1410,-63*d,12,2],[0,1372,-87*d,12,2],[0,1327,-102*d,12,2],[0,1296,-111*d,12,2]],6,3)
   for(let j=0;j<3;j++){let y=1314+j*32;ell(0xb1bbc8,0,y,front(0,y)-5,3.81,3.81,1.77,7,4)}
  }
  // Two-tone woven crest and arched wing, no texture dependencies.
  const bx=84*w,by=1341
  function badge(x,y,r,c){
   grid(18,3,(u,v)=>{const q=x+(v+.003)*r*sin(u*TAU),k=y+(v+.003)*r*cos(u*TAU);return [q,k,front(q,k)-3+(c===white?-1:0)]},c,true)
  }
  if(cut)wings(mesh,front,cut.vee?-bx:-42*w,cut.vee?1328:1317,cut.deep,cut.sky)
  else{
   badge(bx,by,17,hood?pearl:blue)
   const stitch=hood?blue:white
   for(let j=0;j<3;j++)sweep(stitch,[[-11,2],[-5,-5-j*2],[4,6-j*3],[10,9-j*3]].map(([x,y],i)=>[bx+x,by+y+j*1.22,front(bx+x,by+y+j*1.22)-5,i===0?.7:1.3]),5,2)
  }
  if(look.mark===4){
   const x=-94*w,y=1334
   badge(x,y,15,0xffc04c)
   for(let i of [-4,4])ell(navy,x+i,y+3,front(x+i,y+3)-4.5,1.41,2.26,1.12,6,4)
   sweep(navy,[-7,0,7].map(k=>[x+k,y-7+.066*k*k,front(x+k,y-7+.066*k*k)-5,1.04]),5,4)
  }
 }
 if(hood){
  loft(shade(blue,.73),[[1218,29,15,105],[1274,96,32,115],[1380,149,47,86],[1427,121,59,76],[1436,90,36,52]],m,hq)
  loft(blue,[[1378,99,69],[1400,109,84],[1432,87,82],[1441,57,54]],m,hq)
 }else{
  loft(sporty?twill:blue,[[1398,77,64],[1411,80,66],[1435,67,60],[1441,60,58],[1439,53,49]],m)
  if(!low){
   loft(cut?cut.sky:sporty?pearl:mix(blue,white,.46),[[1427,73,63],[1431,72,62]],m)
   if(cut)loft(cut.edge,[[1434,69.4,61.2],[1436,68.8,61]],m)
   if(polo)for(const s of [-1,1]){
    grid(6,5,(u,v)=>[s*(6+u*61+(1-v)*(39-u*48)),1350+v*78+u*24*(1-v),-111*d+v*(40+u*25)],blue,false,s<0)
   }
  }
 }
 // Backpack shell and piping, contrasted back pocket and a visible zip pull.
 if(bag){
  const by=hood?29:0,B=(a)=>a.map(([y,x,l,z])=>[y,w*x,l,z+by,0,.639])
  loft((u,v,x,y,z)=>cloth(shade(bag,.68+.32*smooth(y,1000,1080)),x,y,z),
   B([[960,124,52,152],[965,143,69,152],[983,149,74,153],[1205,145,71,155],[1300,128,69,151],[1341,92,59,152],[1354,56,43,152],[1358,6,12,152]]),m,hq)
  loft(shade(bag,1.25),B([[996,108,17,228],[1004,126,30,225],[1104,124,30,224],[1121,111,25,219],[1125,93,15,214]]),m)
  if(!low){
   sweep(0x1a2235,[[-49,1344,115+by,8],[-41,1387,117+by,10],[0,1391,119+by,10],[41,1387,117+by,10],[49,1344,115+by,8]],8,2)
   sweep(0x263346,[[-121*w,1079,245+by,3.6],[-92*w,1080,253+by,3.7],[0,1080,257+by,4],[92*w,1080,253+by,3.7],[121*w,1079,245+by,3.6]],6,3)
   sweep(pearl,[[83*w,1081,256+by,4],[86*w,1055,258+by,3]],6)
   sweep(0xdfcda7,[[-36,1194,230+by,11],[36,1194,230+by,11]],7)
   for(const s of [-1,1]){
    const points=[[0,1357],[66,1345],[106,1321],[124,1284],[136,1209],[143,1053],[132,981]]
    sweep(shade(bag,.48),points.map(([x,y])=>[x*w*s,y,183+by,3]),6,3)
   }
  }
  for(const s of [-1,1]){
   mesh.joint=(x,y)=>[root,chest,smooth(y,920,1090)]
   const over=[[89,1326,136+by],[94,1380,76+by*.63],[99,1406,25],[105,1404,-27]].map(([x,y,z])=>[x*w*s,y,z,20,8])
   const across=[[109,1382],[114,1355],[118,1321],[123,1276],[128,1225],[134,1178],[141,1140],[149,1121]].map(([x,y])=>[x*w*s,y,front(x*w,y)-6.6,19,8.5])
   const under=[[158,1105,-23],[160,1091,16],[150,1060,63],[137,1038,123+by]].map(([x,y,z])=>[x*w*s,y,z*d,15,6])
   const strap=[...over,...across,...under]
   sweep(shade(bag,.85),strap,low?5:8,hq,[0,0,1])
   if(!low){
    sweep(shade(bag,1.3),across.map(([x,y,z])=>[x-11*s,y,z-8,1.3]),5,2)
    const buckle=across.slice(4,6)
    sweep(0x293034,buckle.map(([x,y,z])=>[x,y,z-2,23,11]),8)
    for(let j of [0,1]){
     const [x,y,z]=buckle[j]
     sweep(0x788181,[[x-16,y,z-10,2.4],[x,y,z-13.2,2.4],[x+16,y,z-10,2.4]],5)
    }
   }
  }
 }
 // Pants seat. Hem sits over upper edge.
 mesh.joint=root
 loft(navy,[[812,99*w,47,5],[826,137*w,76,4],[866,162*w,103,4],[915,156*w,102,4],[956,144*w,99,4]],n,hq)
 for(const a of joints.sides){
  const {s,ax,lx,arm,fore,hand,fingers,thigh,shin,foot}=a
  // Sleeve. Where the forearm is bent the elbow needs both joint weights.
  const sleeve=[
   [818,39,42],[840,41,44],[859,48,50],[887,49,50],[970,49,54],[1033,49,53],
   [1054,53,57],[1065,54,57],[1080,54,57],[1128,52,56],[1170,54,58],[1196,57,60],
   [1214,56,59],[1277,59,66],[1320,61,65],[1354,56,59],[1373,49,47],[1388,39,32],[1394,15,14]
  ].map(([y,r,l])=>[y,r*w,l*d,1,s*(ax-(max(0,y-1320))*.43)])
  const sleeveColor=(u,v,x,y,z)=>{
   let c=hood?blue:tee&&y<1197?blue:!polo&&y<994?blue:white
   if(low&&abs(x)-ax>34*w&&y>1160)c=blue
   if(cut){
    c=y>1353?cut.sky:cut.deep
    if(y>1053&&y<1345)c=cut.sky
    if(low&&abs(x)-ax>31*w&&y>1215)c=cut.sky
   }
   if(y<854)c=twill
   return cloth(c,x,y,z)
  }
  const armJoint=(x,y)=>y<945?[fore,hand,1-smooth(y,792,846)]:y<1240?[fore,arm,smooth(y,1027,1102)]:[arm,chest,(1-smooth(abs(x),133*w,191*w))*smooth(y,1307,1375)]
  mesh.joint=armJoint
  loft(sleeveColor,tee?sleeve.slice(10):sleeve,m,hq)
  if(tee){
   loft((u,v,x,y,z)=>shade(skin,.73+.27*smooth(y,826,892)*smooth(y,1190,1128)),[
    [800,26,28],[870,31,34],[976,44,43],[1040,45,43],[1064,41,43],[1089,39,41],[1188,47,49],[1218,47,49]
   ].map(([y,r,l])=>[y,r*w,l*d,0,s*ax]),m,hq)
  }
  if(!low){
   if(!hood){
    const stripe=sleeve.slice(tee?10:9,-1)
    function panel(theta,v,k){
     const [y,r,l,z,x]=sample(stripe,v)
     return [x+s*(r+k)*cos(theta),y,z+(l+k)*sin(theta)]
    }
    if(cut){
     const hem=1050
     for(const [dy,band] of [[-6,cut.deep],[0,cut.edge],[4,cut.sky]]){
      const path=[[hem+dy,55.1,59],[hem+dy+(dy===-6?6.2:4.2),55.7,59.4]]
      loft(band,path.map(([y,r,l])=>[y,r*w,l*d,1,s*ax]),16)
     }
     grid(8,25,(u,v)=>panel((u-.5)*1.66,v,1.82),cut.sky,false,s<0)
     for(const j of [-1,1])grid(2,25,(u,v)=>panel(j*.716+(u-.5)*.056,v,2.65),cut.edge,false,s<0)
    }else grid(8,24,(u,v)=>panel((u-.5)*1.449,v,1.56),blue,false,s<0)
    for(const side of [-1,1])grid(2,24,(u,v)=>panel(.17*side+(u-.5)*.063,v,2.36),cut?cut.deep:white,false,s<0)
   }
   if(cut)for(const j of [0,1]){
    const y=826+j*8
    loft(j===0?cut.sky:cut.edge,[[y,42*w,44*d,1,s*ax],[y+3.11,42*w,45*d,1,s*ax]],12)
   }
   if(look.mark&&s<0){
    if(look.mark===1)loft(0xc53040,[[797,30,36,0,s*ax],[802,31,36,0,s*ax]],m)
    if(look.mark===2){
     loft(navy,[[797,32,34,0,s*ax],[818,33,35,0,s*ax]],m)
     ell(0x8390a5,s*(ax+33),808,0,6,20,21)
     ell(0x182136,s*(ax+38),808,0,3,17,18)
    }
   }
  }
  loft(skin,[[756,24,27,0,s*ax],[797,23,31,0,s*ax],[817,24,32,0,s*ax],[840,26,35,0,s*ax]],low?7:10)
  mesh.joint=hand
  ell(skin,s*ax,757,-4,26*w,62,40*d,low?7:10,low?5:8)
  if(!low){
   mesh.joint=(x,y)=>[hand,fingers,1-smooth(y,690,714)]
   for(let j=0;j<4;j++){
    const z=j*17-30,l=[61,65,60,49][j]
    sweep((u,v)=>shade(skin,.94+.06*sin(v*PI)),[
     [s*ax,729,z,12,10.5],[s*ax,707,z,11,10.5],[s*(ax-5),723-l*.719,z-.91,9,8.7],
     [s*(ax-15),723-l,z-1,7,7],[s*(ax-18),719-l,z-1.2,2,2]
    ],7,2)
   }
   mesh.joint=hand
   sweep(skin,[[s*(ax-6),778,-29,15],[s*(ax-18),744,-48,13],[s*(ax-22),724,-47,10],[s*(ax-23),718,-44,3]],8,2)
  }else ell(skin,s*ax,698,-4,15,38,32,6,4)
  mesh.joint=(x,y)=>y>682?[thigh,root,(1-smooth(abs(x),40,120))*smooth(y,828,938)]:[shin,thigh,smooth(y,422,516)]
  const legRows=[
   [109,54,61],[116,59,62],[145,56,58],[162,58,66],[202,56,66],[278,55,63],
   [368,58,67],[414,60,69],[448,62,68],[465,63,72],[488,62,73],[514,64,74],
   [598,66,75],[736,75,84],[808,83,91],[858,89,92],[908,78,83],[930,69,79]
  ].map(([y,r,l])=>[y,r*w,l*d,y===465?-6:0,s*lx])
  loft((u,v,x,y,z)=>cloth(shade(navy,.94+.07*cos(u*15)),x,y,z),legRows,m,hq)
  if(!low){
   for(const side of [-1,1]){
    sweep(side<0?shadow:twill,legRows.slice(1,-2).map(([y,r,l,z])=>[s*(lx+r+.74),y,z+side*5,side<0?2.77:3.51]),6,2)
   }
  }
  mesh.joint=shin
  loft(pearl,[[55,42,41,0,s*lx],[123,44,44,0,s*lx]],low?6:10)
  mesh.joint=foot
  const sneaker=shoeColors[look.shoes],edge=look.shoes===0?shadow:mix(sneaker,0x354161,.3)
  const soles=[[0,48,112,-56],[4,52,120,-59],[19,54,127,-64],[29,54,128,-66],[34,52,125,-66]]
  const pair=rows=>rows.map(([y,x,a,z])=>[y,x,a,z,s*lx,.77])
  loft((u,v)=>v>.24?white:edge,pair(soles),m)
  loft((u,v)=>v<.4?sneaker:mix(sneaker,white,.31),pair([[33,52,127,-64],[49,54,124,-66],[62,53,111,-55],[83,51,83,-22],[101,49,65,-8],[104,40,52,-9],[92,38,42,-1]]),m,hq)
  if(!low){
   for(let i=0;i<4;i++)sweep(white,[[-28,0],[0,3],[28,0]].map(([x,y])=>[s*lx+x,66+8.2*i+y,-150+17*i,3.65]),6,2)
   sweep(edge,[[s*(lx+49),36,-96,5],[s*(lx+54),57,-52,8],[s*(lx+47),71,15,6]],6,2)
  }
 }
}

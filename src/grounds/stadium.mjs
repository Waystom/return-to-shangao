// May 2025 and the autumn assembly photographs, sources in REFERENCES-125.
// Datum and stepped risers stay aligned to the existing walking surfaces.
// No event banner is permanently attached to an ordinary school day.
import {pi,tau,sin,cos,sqrt,max,abs,ceil,mix,seed} from './form.mjs'
const sy=144.4,floor=4.674,low=1.156,railX=-18.24
const group='西看台 · 主席台与田径场'
function roof(c){
 const canopy=c.part(group,'主席台 · 双向弧面与封檐',{camera:true})
 const seams=c.part(group,'主席台 · 乳白色吊顶与伸缩缝',{range:95})
 const truss=c.part(group,'主席台 · 分叉混凝土悬臂',{camera:true})
 const fittings=c.part(group,'主席台 · 落水斗、檐沟与卡箍',{range:82})
 const rig=c.part(group,'主席台 · 悬灯、线槽与扬声器',{range:86})
 const bulb=c.part(group,'主席台 · 灯罩内的阵列透镜',{range:40,shadow:false})
 // The bowed leading edge projects over the middle of the low bleachers.
 function point(t,y,z=0){
  const q=y/14.16,s=sin(.936*pi*t)
  return [-29.58+10.33*t+1.625*t*t*(1-q*q),sy+y,8.541+t*.879+s*.887+.24*t*(1-q*q)+z]
 }
 const ny=20,nx=24
 for(let j=0;j<ny;j++){
  const y=-14.16+28.32*j/ny,Y=-14.16+28.32*(j+1)/ny
  for(let i=0;i<nx;i++){
   const a=i/nx,b=(i+1)/nx
   for(const z of [0,.293]){
    const vs=[point(a,y,z),point(b,y,z),point(b,Y,z),point(a,Y,z)]
    canopy.quad(...(z?vs:vs.reverse()),z?'roofGrey':'roofIvory')
   }
   // Shallow linear joints between long underside panels.
   if(i)seams.beam(point(a,y,-.003),point(a,Y,-.003),.017,.016,'seam')
   if(j%4===2)seams.beam(point(a,y,-.005),point(b,y,-.005),.016,.014,'seam')
  }
  for(const t of [0,1]){
   const p=point(t,y,.017),q=point(t,Y,.017)
   canopy.beam(p,q,.203,.447,'plaster')
   canopy.beam(point(t,y,.27),point(t,Y,.27),.231,.083,'roofGrey')
   seams.beam(point(t,y,-.219),point(t,Y,-.219),.172,.036,'rim')
  }
 }
 for(const d of [-1,1]){
  const y=d*14.16
  for(let j=0;j<nx;j++){
   const a=j/nx,b=(j+1)/nx
   canopy.beam(point(a,y,.048),point(b,y,.048),.218,.438,'plaster')
   canopy.beam(point(a,y,.252),point(b,y,.252),.244,.067,'roofGrey')
  }
 }
 for(let j=0;j<4;j++){
  const base=(j-1.5)*7.567,s=(j-1.5)*.29
  // Each rib grows from its column instead of intersecting a solid box.
  const rings=[[floor-.056,.584,.492,0],[5.134,.553,.452,0],[6.483,.526,.43,.07],[7.22,.814,.445,.16],[7.727,1.358,.462,.22],[8.243,2.36,.479,.245],[8.85,3.38,.488,.27]]
  truss.loft(rings.map(([h,w,d,t])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k])=>
   [-26.851+i*w*.5,sy+base+t*s+k*d*.5,h+i*.028*w*t])),'plaster')
  const under=t=>.174+.926*max(0,1-abs(t-.274)*1.54)**2
  const rib=t=>{
   const y=base+s*t,w=.236-.052*t
   return [point(t,y-w,-under(t)),point(t,y+w,-under(t)),point(t,y+w,.032),point(t,y-w,.032)]
  }
  truss.loft(Array.from({length:33},(_,i)=>rib(.007+i/32*.977)),'plaster')
  truss.box(-26.851,sy+base,floor,.612,.528,.128,'plinth')
  if(j===0||j===3){
   const y=sy+base+(j===0?-.22:.22)
   fittings.post(-27.224,y,floor,3.355,.069,'milk',12)
   fittings.pipe([-27.224,y,8.022],[-27.395,y,8.238],.073,'milk')
   fittings.pipe([-27.395,y,8.238],[-29.55,y,8.311],.073,'milk')
   for(let i=0;i<3;i++){
    fittings.post(-27.224,y,floor+.32+i*1.24,.06,.084,'rim',10)
    fittings.box(-27.153,y,floor+.323+i*1.24,.138,.028,.053,'rim')
   }
  }
  for(const t of [.17,.89]){
   const [x,y,h]=point(t,base+s*t,-under(t))
   const face=h-.418
   rig.box(x,y,h-.274,.115,.099,.331,'iron')
   rig.box(x,y,face,.296,.717,.39,'iron')
   rig.box(x+.154,y,face+.041,.037,.631,.307,'steel')
   rig.box(x+.177,y,face+.057,.023,.575,.274,'lum')
   for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++){
    const dy=y+.075*i,dz=face+.196+j*.078
    bulb.pipe([x+.193,dy,dz],[x+.212,dy,dz],.029,'plaster',6,.036)
   }
  }
  for(const d of [-1,1]){
   const [x,y,h]=point(.616,base+s*.616+d*1.051)
   rig.post(x,y,h-.163,.2,.032,'steel')
   rig.lathe(x,y,h-.289,[[0,.121],[.085,.117],[.128,.044]],'rim',12)
   rig.post(x,y,h-.311,.023,.108,'lum',12)
  }
  // Utility box, downward-firing side speaker and its mounting bracket.
  if(j===0||j===3){
   const y=sy+base
   rig.box(-26.819,y,5.023,.458,.534,.42,'rim')
   rig.beam([-26.681,y,7.151],[-26.038,y,7.239],.114,.061,'iron')
   rig.box(-26.057,y,6.573,.381,.462,.737,'iron')
   rig.box(-25.848,y,6.6,.045,.408,.683,'rubber')
   for(let k=0;k<22;k++)bulb.box(-25.824,y,6.637+k*.028,.011,.396,.009,'steel')
  }
 }
 fittings.beam(point(0,-14.1,-.218),point(0,14.1,-.218),.24,.132,'rim')
}


const archX=t=>-22.914+1.14*max(0,1-(t/14.48)**2)
function rails(c){
 const apron=c.part(group,'主席台 · 弧形白墙和外沿线脚',{camera:true})
 const top=c.part(group,'主席台 · 前栏、横向分格和槽钢压顶',{range:148})
 const bars=c.part(group,'主席台 · 防护栏扁钢',{range:90,shadow:false})
 const back=c.part(group,'主席台 · 内侧护栏、挡水墙和后通道')
 const hatch=c.part(group,'主席台 · 场边收线箱和插座',{range:53})
 function segment(i){
  const y=-14.475+i*28.95/40
  const x=archX(y)
  return {x,y:sy+y}
 }
 for(let j=0;j<40;j++){
  const p=segment(j),q=segment(j+1)
  const tier=(z,d,offset=0,k='plaster')=>{
   apron.loft([p,q].map(({x,y})=>[[-23.238,y,z],[-23.238,y,z+d],[x+offset,y,z+d],[x+offset,y,z]]),k)
  }
  tier(4.008,.648)
  tier(3.911,.119,-.057,'roofIvory')
  tier(4.644,.038,.04,'plinth')
  const post=(v,h=.868)=>{
   const {x,y}=v
   top.box(x-.062,y,floor,.047,.044,h,'iron')
   bars.box(x-.062,y,floor,.113,.091,.036,'steel')
  }
  post(p)
  if(j===39)post(q)
  for(const [z,w,h] of [[.111,.042,.043],[.694,.036,.036],[.854,.071,.063]]){
   top.beam([p.x-.059,p.y,floor+z],[q.x-.059,q.y,floor+z],w,h,'iron')
  }
  for(let k=1;k<5;k++){
   const y=p.y+(q.y-p.y)*k/5
   bars.box(archX(y-sy)-.056,y,floor+.099,.029,.022,.605,'iron')
  }
  apron.beam([p.x+.026,p.y,4.576],[q.x+.026,q.y,4.576],.017,.039,'plaster')
 }
 // Rear and end returns stand clear of the two top landings.
 function line(x,y,X,Y,z,Z,h,n,frame,thin,step=.142){
  const a=[x,y,z],b=[X,Y,Z]
  for(let i=0;i<=n;i++){
   const [u,v,w]=mix(a,b,i/n)
   frame.box(u,v,w-.039,.056,.054,h+.048,'iron')
   thin.box(u,v,w-.014,.105,.103,.053,'iron')
  }
  for(const [r,size] of [[.142,.039],[.766,.039],[1,.061]]){
   frame.beam([x,y,z+h*r],[X,Y,Z+h*r],size,size,'iron')
  }
  const slots=ceil(Math.hypot(x-X,y-Y)/(n*step))
  for(let j=0;j<n;j++)for(let i=1;i<slots;i++){
   const [u,v,w]=mix(a,b,(j+i/slots)/n)
   thin.box(u,v,w+.142*h,.025,.023,h*.624,'iron')
  }
 }
 line(-28.827,sy-14.48,-28.827,sy+14.48,floor,floor,.998,22,back,bars)
 for(const d of [-1,1]){
  const u=sy+d*14.48
  line(-22.916,u,-26.406,u,floor,floor,.876,3,back,bars)
  back.box(-28.725,sy+5.34*d,floor,.147,1.385,.513,'plaster')
  back.box(-28.75,sy+5.34*d,floor+.512,.197,1.417,.064,'plinth')
  hatch.box(-26.348,sy+3.769*d,floor,.468,.358,.397,'rubber')
  for(let i=0;i<3;i++){
   hatch.box(-26.102,sy+3.769*d,floor+.071+i*.115,.042,.25,.072,'steel')
   hatch.box(-26.08,sy+3.769*d,floor+.081+i*.115,.021,.19,.051,'rubber')
  }
  hatch.box(-22.973,sy+10.77*d,3.694,.139,.365,.175,'steel')
  hatch.box(-22.918,sy+10.77*d,3.711,.104,.331,.1,'rubber')
 }
 for(const d of [-1,1]){
  const frame=c.part(group,'西看台 · '+(d<0?'南':'北')+'段栏杆、上下口扶手')
  const thin=c.part(group,'西看台 · '+(d<0?'南':'北')+'段细格栅',{range:79,low:52,shadow:false})
  for(const [a,b]of [[0,14.28],[17.12,53.97]]){
   line(railX,sy+d*a,railX,sy+d*b,low,low,.901,ceil((b-a)/1.47),frame,thin,.136)
   for(const i of a?[a,b]:[b]){
    const y=sy+d*i
    line(railX,y,-20.812,y,low,low,.901,2,frame,thin)
    line(-17.979,y+.023*d,-20.85,y+.023*d,.169,low,.883,3,frame,thin)
   }
  }
  line(-28.888,sy+d*14.45,-28.888,sy+d*56.484,4.825,4.825,.928,34,frame,thin,.157)
  const y=sy+d*17.11
  line(-20.853,y,-23.814,y,low+.18,low+1.698,.91,3,frame,thin)
 }
}


function lights(c){
 const mast=c.part(group,'田径场 · 高杆灯和抱箍（点位估计）',{camera:true})
 const beam=c.part(group,'田径场 · 双排投光灯和后爬架',{range:239})
 const fine=c.part(group,'田径场 · 灯杆检修盒、编号贴和地脚螺帽',{range:41})
 // Tall poles outside the run-off area. Distances to the bends are estimates.
 const anchors=[[-16.378,97.78,.099,.31],[-16.378,190.315,.099,-.31],[81.736,98.9,.1,pi-.31],[81.736,190.9,.1,pi+.31]]
 for(const [x,y,z,a] of anchors){
  mast.put(x,y,z,a);beam.put(x,y,z,a);fine.put(x,y,z,a)
  c.obstacle(x,y,.304)
 }
 mast.box(0,0,0,.628,.607,.159,'plinth')
 mast.post(0,0,.14,.092,.277,'steel',12)
 mast.post(0,0,.205,.502,.184,'zinc',12,.149)
 mast.post(0,0,.681,8.79,.147,'zinc',12,.108)
 mast.post(0,0,9.432,8.497,.118,'zinc',12,.083)
 for(const [z,r] of [[.351,.205],[.595,.18],[9.389,.14],[16.478,.11],[17.6,.128]])mast.post(0,0,z,.085,r,'rim')
 for(let j=0;j<8;j++){
  const a=tau*j/8
  fine.post(.226*cos(a),.226*sin(a),.216,.079,.026,'iron',6)
 }
 fine.box(-.152,0,1.118,.039,.188,.491,'rim')
 fine.box(-.181,0,1.151,.026,.163,.424,'steel')
 fine.box(-.201,0,1.352,.016,.113,.122,'ochre')
 fine.pipe([-.185,.116,.231],[-.172,.111,1.194],.019,'steel')
 fine.pipe([-.101,.069,.299],[-.18,.1,.451],.026,'steel')
 mast.box(0,0,17.807,.189,3.906,.131,'steel')
 mast.box(0,0,16.93,.209,3.904,.136,'steel')
 for(const d of [-1,1]){
  beam.beam([0,0,15.71],[0,1.703*d,17.027],.058,.049,'steel')
  beam.post(0,d*1.91,16.9,1.157,.039,'steel',6)
 }
 for(const z of [17.098,17.971])for(let j=0;j<5;j++){
  const y=(j-2)*.769,ang=.52+(17.971-z)*.26
  const fwd=[cos(ang),0,-sin(ang)],up=[sin(ang),0,cos(ang)]
  const at=(d,v=0)=>[d*fwd[0]+v*up[0],y,z+.245+d*fwd[2]+v*up[2]]
  const panel=(width,height,depth,m,k)=>{
   beam.frame(at(m),fwd.map(x=>x*depth),[0,width,0],up.map(x=>x*height),k)
  }
  beam.box(0,y,z-.141,.114,.095,.331,'iron')
  panel(.641,.533,.24,.118,'iron')
  panel(.573,.453,.031,.25,'steel')
  panel(.505,.398,.033,.278,'lum')
  for(const d of [-1,1])beam.beam([.077,y+.303*d,z-.036],[.105,y+.302*d,z+.246],.032,.04,'steel')
 }
}
function surround(c){
 const edge=c.part(group,'直道外侧 · 草绿塑胶缓冲带',{shadow:false})
 // Preserve the existing white outer edge at x=-13.84. Leave the run-up,
 // transverse timing markings and all eight competition lanes untouched.
 const left=-18.12,right=-13.875
 const y0=82.08,y1=205.852
 edge.box((left+right)*.5,(y0+y1)*.5,.084,right-left,y1-y0,.017,'runner')
 edge.box(right-.079,(y0+y1)*.5,.101,.028,y1-y0,.002,'trackedge')
 const details=c.part(group,'直道 · 地钉、检查井、雨水篦',{range:76,shadow:false})
 for(let i=0;i<7;i++){
  const y=90.43+17.181*i
  details.box(-17.363,y,.101,.354,.812,.019,'iron')
  for(let j=-7;j<=7;j++)details.box(-17.361,y+.051*j,.12,.332,.023,.008,'steel')
 }
 for(let i=0;i<49;i++){
  const y=y0+2.536*i
  details.box(-16,y,.102,4.221,.009,.003,'trackedge')
 }
}
export function stadium(c){
 c.paint('seam','顶棚 · 分缝','9c9689',31,.77)
 c.paint('roofIvory','主席台 · 浅米色吊顶','e5d9c9',31,.78)
 c.paint('roofGrey','主席台 · 浅灰面板','c6c5bf',20,.43,.39)
 c.paint('trackedge','跑道 · 绿色接缝','386b56',51,.87)
 c.paint('runner','跑道 · 旧绿面层','448576',51,.9)
 roof(c);rails(c);lights(c);surround(c)
}

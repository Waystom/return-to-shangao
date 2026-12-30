import {pi,tau,sin,cos,seed,mix,add,mul,axis} from './form.mjs'
const area='钟楼前庭'
const side=[-1,1]
// The two entrance planters are the same collision footprints as 119.
// The other 237 potted plants in the school are left alone.
export const gatePlants=['门厅盆栽 1.030','门厅盆栽 0.050']
export const atSteps=(k,m)=>k.startsWith('门厅盆栽 ')&&Math.abs(Math.abs(m[3])-7.97)<.09&&Math.abs(m[7]+8.63)<.09&&m[11]<.17
function cycad(c){
 const p=c.part(area,'行政楼 · 廊下双缸与苏铁主干',{range:118,low:94})
 const fronds=c.part(area,'行政楼 · 羽状长叶与新芽',{range:109,low:72})
 const rand=seed(68)
 p.lathe(0,0,0,[[0,.33],[.052,.36],[.087,.353],[.123,.386],[.443,.459],[.491,.443],[.518,.407],[.556,.417]],'olivePot',28)
 for(const h of [.079,.47,.535])p.lathe(0,0,h,[[0,h<.28?.366:h<.5?.459:.419],[.013,h<.28?.365:h<.5?.455:.424]],'potTrim',28,false)
 p.lathe(0,0,.54,[[0,.373],[.021,.379]],'earth125',28)
 p.lathe(0,0,.54,[[0,.117],[.17,.147],[.269,.126],[.411,.169],[.522,.096]],'trunk125',13)
 for(let j=0;j<63;j++){
  const a=j*2.4,z=.596+.0066*j
  p.beam([.117*cos(a),.117*sin(a),z],[.176*cos(a+.072),.176*sin(a+.072),z+.074],.061,.046,j%3?'trunk125':'trunkRind')
 }
 for(let i=0;i<46;i++){
  const angle=i*2.4+rand(-.21,.21),k=i/45
  const spread=rand(.883,1.205)*(1.027-.551*k*k)
  const rise=k*.889+rand(.181,.436),drop=(1-k)*rand(.521,.882)
  const u=[cos(angle),sin(angle),0],v=[-sin(angle),cos(angle),0]
  const head=t=>axis(axis([0,0,.948+.061*k+rise*t-drop*(1.34*t*t-.34*t)],u,spread*(1.42*t-.42*t*t)),v,.076*sin(i+4*t)*t)
  const bright=rand(0,1)
  const f=fronds
  for(let j=0;j<8;j++){
   const a=head(j/8),b=head((j+1)/8),r=.0098-j*.0008
   f.pipe(a,b,r,k>.6?'frondLime':'frondStem',4,r-.00076,false)
  }
  // Paired folded leaflets follow the arch of each rib. Neighbouring
  // leaflets tip up or down independently and taper towards the crown.
  for(const side of [-1,1])for(let j=0;j<27;j++){
   const t=(j+(side>0?.27:.58))/27,off=.166+.814*t
   const a=head(off)
   const d=(.019+.165*(1-t*t)+.014*sin(t*3.81))*rand(.883,1.123)
   const L=rand(.081,.163)*(1-.71*t*t)
   const b=axis(head(off+L),v,d*side),e=axis(head(off+.021),v,side*.013)
   const m=axis(mix(a,b,.51),u,.01)
   b[2]+=rand(-.062,.039)*(1-t)-.031*t
   m[2]+=d*.278
   const l=axis(m,u,-.024)
   const leaf=k*.63+bright*.168+rand(-.164,.277)
   const paint=leaf>.86?'frondLime':leaf>.627?'frondLight':leaf>.3?'frond':'frondDeep'
   f.tri(a,m,l,paint);f.tri(b,l,m,paint)
   if(d>.077)f.tri(a,e,m,leaf>.64?'frondLight':'frond')
  }
 }
 for(const s of side){
  const x=s*7.97,y=-8.63,h=s<0?1.13:1.062
  p.put(x,y,.097,.35*s,1,1,1)
  fronds.put(x,y,.097,1.728*s,1,1,h)
 }
}
function globe(c){
 const rand=seed(10387)
 const core=c.part(area,'两侧 · 球形修剪灌木',{range:122,low:103})
 const leaves=c.part(area,'两侧 · 蜡质圆叶和梢头',{range:61,low:34})
 const height=.836
 const around=(a,b,r=1)=>{
  const radius=.819*r*(1+.017*sin(6*a+7*b)+.027*cos(7*a-4*b))
  return [radius*cos(a)*cos(b),radius*sin(a)*cos(b),height+.745*r*sin(b)]
 }
 core.post(0,0,0,.44,.054,'trunk125',7,.041)
 for(let l=0;l<12;l++){
  const b=-1.524+l*3.048/12
  for(let j=0;j<23;j++){
   const a=j*tau/23
   const at=(u,v)=>around(a+u*tau/23,b+v*3.048/12,.924)
   core.quad(at(0,0),at(1,0),at(1,1),at(0,1),l<5?'hedgeShade':l<9?'hedgeHeart':'hedgeTop')
  }
 }
 for(let i=0;i<873;i++){
  const a=i*2.39996,b=Math.asin(2*(i+.5)/873-1)
  const p=around(a,b,.907)
  for(let k=0;k<3;k++){
   const d=a+rand(-.087,.087),e=b+rand(-.096,.096)
   const q=around(d,e,rand(.958,1.051)),h=rand(.014,.033)
   const v=[cos(a)*sin(b)*h,sin(a)*sin(b)*h,-cos(b)*h]
   const u=[-sin(a)*h,cos(a)*h,0]
   const angle=k*1.796+rand(0,2.5)
   const drift=axis(mul(v,sin(angle)),u,cos(angle))
   const m=mix(p,q,.52)
   const bright=.48+.29*sin(b)+rand(-.312,.309)
   leaves.quad(p,axis(m,drift,-1),q,axis(m,drift,1),bright<.18?'hedgeShade':bright<.44?'hedgeHeart':bright<.618?'hedgeTop':bright<.787?'hedgeWax':bright<.944?'hedgeGreen':'hedgeGold')
  }
 }
 for(const s of side){
  for(let i=0;i<8;i++){
   const x=9.145+i*1.927+rand(-.135,.135),y=bedY(x),size=i===4?.843:rand(.865,1.107)
   const a=rand(-pi,pi),h=size*rand(1,1.217)
   for(const p of [core,leaves])p.put(x*s,y,.148,a,size,size,h)
  }
 }
}
const bedY=x=>Math.min(-6.42,-8.314+(x-8.2)*.149)
function edging(c){
 const p=c.part(area,'两翼 · 贴墙花坛的白石收边',{range:109,low:81})
 const rand=seed(345)
 for(const s of side){
  const start=8.667
  for(let j=0;j<13;j++){
   const x=start+1.213*j,X=x+1.213,y=bedY(x),Y=bedY(X)
   const a=[s*x,y,.134],b=[s*X,Y,.134]
   p.beam(a,b,1.746,.152,'earth125')
   for(const d of side){
    const first=add(a,[0,.858*d,.017]),last=add(b,[0,.858*d,.017])
    p.beam(first,last,.149,.202,'plinth')
    p.beam(add(first,[0,0,.109]),add(last,[0,0,.109]),.166,.038,'plaster')
    p.box(...add(first,[0,0,.131]),.014,.166,.003,'ash')
    if(d===-1)c.line(first[0],first[1],last[0],last[1])
   }
   c.line(a[0],a[1],b[0],b[1])
   for(let i=0;i<11;i++){
    const v=add(mix(a,b,rand()),[0,rand(-.733,-.454),.07])
    for(let k=0;k<6;k++){
     const u=rand(-pi,pi),h=rand(.093,.217)
     p.tri(add(v,[.036*cos(u),.036*sin(u),0]),v,add(v,[.126*sin(u),-.096*cos(u),h]),k%2?'potShade':'potLeaf')
    }
   }
  }
  for(const x of [start,start+1.213*13]){
   const y=bedY(x)
   p.box(x*s,y,.05,.144,1.796,.198,'plinth')
   p.box(x*s,y,.239,.175,1.883,.037,'plaster')
   c.line(x*s,y-.86,x*s,y+.86)
  }
  // The metal light plinth on each side of the stair landing.
  const x=s*8.007
  p.box(x,-7.91,.079,.673,.583,.572,'plinth')
  p.box(x,-7.91,.629,.724,.618,.069,'milk')
  p.box(x,-8.203,.196,.552,.024,.306,'steel')
  for(let j=0;j<8;j++)p.box(x,-8.231,.207+.038*j,.505,.035,.011,'rim')
  c.obstacle(x,-7.91,.274)
 }
}
export function forecourt(c){
 for(const row of [
  ['earth125','花池 · 潮土','322920'],['olivePot','花缸 · 紫砂','652d23'],
  ['potTrim','花缸 · 褐釉','8f593f',0,.44],['trunk125','树干 · 老皮','604533',31],['trunkRind','树干 · 枯鳞','8d7048',31],
  ['frondStem','苏铁 · 叶轴','76854c'],['frond','苏铁 · 老叶','34602a'],['frondDeep','苏铁 · 下叶','254920'],
  ['frondLight','苏铁 · 顶叶','568227'],['frondLime','苏铁 · 新叶','7da32d'],
  ['hedgeShade','绿篱 · 背阴','23381b'],['hedgeHeart','绿篱 · 内层','2e4924'],
  ['hedgeTop','绿篱 · 中层','2f5a27'],['hedgeWax','绿篱 · 蜡叶','476934',0,.51],
  ['hedgeGreen','绿篱 · 葱绿','588139'],['hedgeGold','绿篱 · 芽尖','809f45']
 ])c.paint(...row)
 edging(c);cycad(c);globe(c)
}

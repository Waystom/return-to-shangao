// Dishes in metres. Geometry is shared between the serving line, the tray
// you carry, your deskmates' plates, and the linked meshes in Blender.
import {Piece,cos,sin,pi,tau,seed,transform} from './form.mjs'
import {mainKeys,sideKeys,drinkKeys,recipe,steelTray} from '../../shared/lunch.mjs'
export function foodColours(c){
 const rules=[
  ['inox','拉丝钢 · 餐具','ced3d0',134,.22,.66],
  ['tin','钢 · 内壁','898f8e',134,.32,.68],
  ['depression','钢 · 折边阴影','576468',134,.35,.61],
  ['porcelain','瓷 · 青边','f0f0e0',136,.26],
  ['bamboo','竹 · 蒸屉','d79648',104,.67],
  ['sleeve','筷套 · 牛皮纸','ecd5a8',0,.83],
  ['biscuit','托盘 · 麦秆','ebe7e2',136,.36],
  ['stone','托盘 · 压边','cfc7bf',136,.39],
  ['malt','托盘 · 凹槽','aba3a0',136,.45],
  ['grain','米 · 蒸饭','fff9da',137,.68],
  ['rice','米 · 光泽','fffff4',137,.62],
  ['bun','面 · 麦香','ffeed0',137,.66],
  ['pasta','面 · 细条','f7ca7e',135,.49],
  ['miso','汁 · 卤','82300e',135,.27],
  ['pork','肉 · 酱油色','af3d14',135,.35],
  ['barbecue','肉 · 蜜色','dc6527',135,.34],
  ['fillet','肉 · 油边','f8b06c',135,.43],
  ['batter','肉 · 炸粉','f5a02c',137,.72],
  ['toasted','肉 · 焦边','c66213',137,.68],
  ['mustard','乳黄 · 酱','ffdb75',135,.46],
  ['yolk','蛋 · 蛋黄','ffbc26',135,.45],
  ['kernels','玉米 · 甜糯','ffdf28',135,.45],
  ['beet','番茄 · 皮','d42e10',135,.46],
  ['pepper','番茄 · 肉','ff592d',135,.46],
  ['carrot','胡萝卜 · 亮橙','ff801d',135,.48],
  ['leek','葱 · 新绿','abd94b',135,.54],
  ['pea','菜 · 毛豆','77b531',135,.43],
  ['leaf','菜 · 菠菜','2e801d',135,.46],
  ['stem','菜 · 菜心','c1d967',135,.51],
  ['herb','菜 · 深绿','2e5825',135,.45],
  ['seaweed','紫菜 · 海苔','192c21',135,.54],
  ['tea','汤 · 琥珀','ce8137',135,.26],
  ['stock','汤 · 清汤','dfac57',135,.27],
  ['soyEgg','蛋 · 卤蛋','be6b32',135,.45],
  ['bottle','橘子水 · 玻璃','f7940d',136,.19],
  ['cyan','饮品 · 蓝','177caf',0,.52]
 ]
 for(const row of rules)c.paint(...row)
}
// Rounded rectangle winding counterclockwise. Rings have matching point counts.
export function rect(x,y,w,d,r,n=3){
 const points=[]
 for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
  const a=(i+j/n)*pi/2
  points.push([x+(i===0||i===3?1:-1)*(w*.5-r)+cos(a)*r,
               y+(i<2?1:-1)*(d*.5-r)+sin(a)*r])
 }
 return points
}
const ring=(x,y,z,w,d,r,n)=>rect(x,y,w,d,r,n).map(([a,b])=>[a,b,z])
const sheet=(p,z,outline,k,holes)=>p.extrude([0,0,z],[1,0,0],[0,1,0],outline,k,0,holes)
export function stamp(out,p,x=0,y=0,z=0,a=0,sx=1,sy=sx,sz=sx){
 const off=out.points.length,t=[x,y,z,a,sx,sy,sz]
 for(const v of p.points)out.points.push(transform(v,t))
 if(p.tint){
  out.tint||={}
  for(const [k,v] of Object.entries(p.tint))out.tint[off+Number(k)]=v
 }
 for(const [i,j,k,c] of p.faces)out.faces.push([i+off,j+off,k+off,c])
 return out
}
export const blank=(id='盘')=>new Piece('食堂 · 餐具',id,{moving:true,shadow:false})
// Approximate the lunch close-up in 怀念（嘉善高级中学）, 06:20.
// From the diner's viewpoint the long utensil well is on the left,
// rice below two dishes and a round recess near the right thumb.
export const wells=[
 [-.039,-.069,.236,.145,.031],
 [-.062,.079,.191,.123,.025],
 [.128,.079,.168,.123,.024],
 [.150,-.068,.123,.138,.057],
 [-.19,0,.041,.277,.019]
]
const brushed=wells.map(([x,y,w,d,r],i)=>i===3?[x,y,w,d,.033]:[x,y,w,d,i===4?r:r*.736])
export function lunchTray(p,steel=false,simple=false,sticks=true){
 const [top,side,dark]=steel?['inox','tin','depression']:['biscuit','stone','malt']
 const n=simple?1:3
 const edge=(z,d,r)=>ring(0,0,z,.462-d,.322-d,r,n)
 p.loft([edge(.001,.04,.024),edge(.029,.016,.031),edge(.031,0,.032),edge(.038,0,.032)],side,false)
 sheet(p,.001,rect(0,0,.422,.282,.024,n).map(([a,b])=>[a,-b]).reverse(),side)
 const change=rect(0,0,.462,.322,.032,n)
 const holes=[]
 for(const [x,y,w,d,r] of (steel?brushed:wells)){
  const radius=b=>Math.min(r-b*.28,(d-b)*.46,(w-b)*.46)
  const mk=(z,b)=>ring(x,y,z,w-b,d-b,radius(b),n)
  holes.push(rect(x,y,w,d,r,n))
  // The inside of the cavity faces up and inward.
  p.loft([mk(.038,0),mk(.034,.007),mk(.012,.019)],side,false)
  if(!simple)p.loft([mk(.012,.019),mk(.009,.023)],dark,false)
  const off=simple?.019:.023
  sheet(p,simple?.012:.009,rect(x,y,w-off,d-off,radius(off),n),top)
 }
 sheet(p,.038,change,top,holes)
 if(!simple){
  p.loft([edge(.038,.002,.031),edge(.041,.006,.03),edge(.041,.012,.027),edge(.038,.016,.026)],top,false)
  for(let i=0;i<3;i++)for(const s of [-1,1])p.soft(.218*s,.021-.021*i,.038,.004,.011,.0017,.0014,side,1)
 }
 p.tint||={}
 for(let i=0;i<p.points.length;i++){
  if(p.points[i][2]<.025)p.tint[i]=.82
 }
 if(sticks)stamp(p,chopsticks(blank(),simple),wells[4][0],.005,.017,pi/2)
 return p
}
// A pair of tapered bamboo chopsticks. The unwrapped pair can be picked up.
// +X is the fine eating end. Turn one stick to close it against the other.
export function chopsticks(p,simple=false,gap=0,single=0){
 for(const s of [-1,1]){
  if(single&&single!==s)continue
  const y=.005*s
  p.pipe([-.125,y,0],[.121,y+s*gap,0],.0041,'timber',7,.0024)
  if(!simple)for(const x of [-.117,-.11])p.pipe([x,y,0],[x+.0028,y,0],.0043,'gold',7)
 }
 return p
}
// Local shading patch inside a recess. Colour fades into the tray's own
// ceramic at the edge. No transparent polygons or extra draws.
function seatShadow(p,x,y,w,d,deep=false){
 p.tint||={}
 const levels=[[1,.82],[.795,.566],[.564,.273],[.31,.14],[.076,.137]]
 const layers=levels.map(([s])=>ring(x,y,.01016,w*s,d*s,Math.min(w,d)*.288*s,2))
 const start=p.points.length
 p.loft(layers,'biscuit',false)
 for(let i=start;i<p.points.length;i++){
  const k=Math.floor((i-start)/layers[0].length)
  p.tint[i]=levels[k][1]*(deep&&k===2?.84:1)
 }
 p.poly([[x,y,.01017],...layers.at(-1)],layers[0].map((_,i)=>[0,i+1,(i+1)%layers[0].length+1]),'biscuit')
 for(let i=p.points.length-1-layers[0].length;i<p.points.length;i++)p.tint[i]=.137
}
function dumpling(p,x,y,z,r,k='bun',n=10){
 const points=[]
 for(const [h,a] of [[0,.59],[.26,.97],[.64,1],[1.06,.65],[1.32,.226],[1.4,.273],[1.38,.15],[1.27,.098]]){
  const row=[]
  for(let i=0;i<n;i++){
   const t=tau*i/n+h*.46,R=r*a*((i&1)&&h>.71?.78:1)
   row.push([x+R*cos(t),y+R*sin(t),z+h*r])
  }
  points.push(row)
 }
 p.loft(points,k)
}
const morsel=(p,x,y,z,r,k,sx=1,sy=1,height=1,n=6)=>{
 const R=r*height
 p.lathe(x,y,z,[[-R*.428,r*.603],[-.08*R,r],[.377*R,.877*r],[.674*R,.421*r]],k,n,true,sx,sy)
}
function scatter(p,rng,x,y,z,w,d,n,k,r=.0024){
 for(let i=0;i<n;i++){
  const a=rng(0,tau),b=rng(.04,1)**.55
  const X=x+cos(a)*b*w,Y=y+sin(a)*b*d
  const b1=rng(0,tau),R=r*rng(.77,1.2)
  p.pipe([X,Y,z],[X+R*cos(b1)*2,Y+R*sin(b1)*2,z+rng(0,R)],R,k[i%k.length],4,R*.76)
 }
}
function steamedRice(p,x,y,z,rng,simple){
 const R=.087
 const levels=[[0,.69],[.014,.945],[.027,.974],[.043,.867],[.056,.663],[.065,.34],[.067,.122]]
 const sides=simple?9:19
 p.loft(levels.map(([h,s],j)=>Array.from({length:sides},(_,i)=>{
  const a=tau*i/sides,r=R*s*rng(.95,1.048)
  return [x+cos(a)*r,y+sin(a)*r*1.049,z+h+(j?rng(-.002,.002):0)]
 })),'grain')
 if(simple)return
 const grains=['rice','rice','bun','grain','rice','rice','grain','rice','rice','grain']
 const n=157
 for(let i=0;i<n;i++){
  const a=i*2.391+rng(-.037,.055),r=R*.949*Math.sqrt((i+.56)/n),t=rng(0,tau)
  const X=x+cos(a)*r,Y=y+sin(a)*r*1.047
  let h=0,b=0
  for(let j=2;j<levels.length-1;j++){
   const [z0,r0]=levels[j],[z1,r1]=levels[j+1]
   if(r>=r1*R){
    h=z1+(z0-z1)*(r/R-r1)/(r0-r1)
    b=(z1-z0)/(r0-r1)
    break
   }
  }
  if(!h)h=.067
  const k=grains[i%grains.length],d=rng(.0023,.00397)
  const Z=z+h+.0008,D=Math.min(.0024,b*cos(t-a)*d/R)
  p.pipe([X-cos(t)*d,Y-sin(t)*d,Z+D],[X+cos(t)*d,Y+sin(t)*d,Z-D],rng(.0016,.0023),k,4,rng(.0011,.0019))
 }
 for(let i=0;i<7;i++){
  const u=x+rng(-.016,.017),v=y+rng(-.018,.019)
  p.pipe([u,v,z+.069],[u+rng(-.004,.005),v+.004,z+.069],.0014,i%2?'miso':'seaweed',5)
 }
}
function bowl(p,x,y,z,r,k,small=false){
 const n=small?10:18
 p.lathe(x,y,z,[[0,r*.49],[r*.074,r*.52],[r*.152,r*.707],[r*.43,r*.958],
   [r*.62,r],[r*.625,r*.938],[r*.564,r*.905]],'porcelain',n)
 p.post(x,y,z+r*.563,r*.013,r*.911,k,n)
 p.post(x,y,z+r*.49,r*.031,r*.979,'jade',n,.989*r)
 return z+r*.58
}

// Portions are centred at the origin. The same recipe goes in both the
// heated steel pan and the smaller pocket on an individual tray.
function puddle(p,rng,w,d,k){
 const rows=[[0,.91],[.007,1],[.009,.898],[.011,.581]]
 const points=rect(0,0,w,d,Math.min(w,d)*.46,4)
 const shape=points.map(([x,y])=>[x*rng(.789,1),y*rng(.79,1)])
 p.loft(rows.map(([z,s])=>shape.map(([x,y])=>[x*s,y*s,z])),k)
}
function glaze(p,x,y,z,w,d,h,k,rng,fat){
 const a=rng(-pi,pi),ol=rect(0,0,w,d,Math.min(w,d)*.282,1)
 const shape=ol.map(([x,y])=>[x*rng(.828,1.169),y*rng(.86,1.133)])
 const layer=(t,f)=>shape.map(([u,v])=>[
   x+f*(u*cos(a)-v*sin(a))+t*.003,y+f*(v*cos(a)+u*sin(a)),z+t*h+u*t*.309])
 const stack=[layer(0,.676),layer(.34,.983),layer(.613,1),layer(.813,.945),layer(1,.676),layer(1.061,.324)]
 p.loft(stack.slice(0,3),'pork',false)
 p.loft(stack.slice(2,4),fat?'fillet':k,false)
 p.loft(stack.slice(3),k,false)
 p.poly(stack.at(-1),[ol.map((_,i)=>i)],k)
 p.poly(stack[0],[ol.map((_,i)=>ol.length-1-i)],'miso')
}
function crumbed(p,rng,simple){
 for(let i=0;i<7;i++){
  const b=i-3
  const x=b*.0224,y=.0049*b,l=.052-.025*(b/3)**2,h=.028+.003*cos(i)+rng(-.002,.002)
  const corner=rect(0,0,.021,l*2,.007,1)
  const shape=corner.map(([x,y])=>[x*rng(.95,1.131),y*rng(.94,1.08)])
  const layer=(t,s)=>shape.map(([u,v])=>[x+(u+.229*v)*s+t*.003,y+v*s,h*t+Math.abs(v)*t*.063])
  const stack=[layer(0,.84),layer(.22,1),layer(.806,.967),layer(.908,1.043),layer(1,.88)]
  p.loft(stack.slice(0,2),'toasted',false)
  p.loft(stack.slice(1,3),'bun',false)
  p.loft(stack.slice(2),'batter',false)
  p.poly(stack.at(-1),[corner.map((_,i)=>i)],'batter')
  p.poly(stack[0],[corner.map((_,i)=>corner.length-1-i)],'toasted')
  if(!simple)for(let j=0;j<17;j++){
   const v=rng(-l,l),u=x+rng(-.009,.009)+.23*v+.003
   p.pipe([u,y+v,h- .002],[u+.001,y+v,h+rng(0,.0042)+Math.abs(v)*.064],rng(.0017,.0049),
    ['batter','toasted','batter','batter','mustard'][j%5],4,.001)
  }
 }
 let prev
 for(let i=0;i<=23;i++){
  const x=-.068+i*.0061,y=.022*cos(i*.978)+x*.211
  const v=[x,y,.033+.0021*cos((x+.067)/.022)]
  if(prev)p.pipe(prev,v,.0025,'mustard',5,.0024)
  prev=v
 }
}
function scrambled(p,rng,x,y,z,r,k){
 // Soft curds and irregular cut wedges instead of spherical morsels.
 const t=rng(0,tau),s=k==='beet'||k==='pepper'
 const outline=s?[[-1,-.51],[-.55,-.954],[.19,-.837],[.98,-.54],[.71,.35],[-.088,.667],[-.81,.599]]:
  [[-1,-.13],[-1,-.669],[-.4,-.71],[.062,-1],[.42,-.888],[.736,-.284],[1,.057],[.885,.56],[.34,.71],[-.138,.976],[-.851,.533]]
 const points=outline.map(([u,v])=>[r*(u*cos(t)-v*sin(t)),r*(u*sin(t)+v*cos(t)),rng(.432,1.147)])
 const layer=(w,h)=>points.map(([u,v,b])=>[x+u*w,y+v*w,z+r*h*b])
 const top=layer(.639,1.06)
 p.loft([layer(.601,-.469),layer(1,.147),layer(.961,.457)],s?'beet':'yolk',false)
 p.loft([layer(.961,.457),top],k,false)
 const faces=points.map((_,i)=>[0,i+1,(i+1)%points.length+1])
 p.poly([[x-.002,y+.001,z+r],...top],faces,s?'pepper':k==='mustard'?'bun':'mustard')
 if(s)for(const m of [-1,1])p.pipe([x+.004*m,y,z+r],[x+.004*m,y+.003*m,z+r+.001],.0012,'mustard',4)
}
function mainPortion(p,id,rng,simple){
 if(id==='cutlet')return crumbed(p,rng,simple)
 const tomato=id==='tomato'
 puddle(p,rng,.178,.104,tomato?'beet':'miso')
 const toppings=[]
 for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++){
  const x=i*.031+rng(-.011,.012),y=j*.029+rng(-.009,.009)
  const z=rng(.002,.008)+(2-Math.abs(i))*.002
  const height=rng(.024,.039)-(i*i+j*j)*.001
  const r=rng(.013,.021)
  const fat=id==='pork'&&(i-j)%2===0
  const potato=id==='stew'&&rng()>.47
  const k=tomato?['pepper','yolk','mustard','beet','yolk'][(i+3*j+5)%5]:
   potato?'mustard':fat?'barbecue':i*j?'pork':'miso'
  if(simple){
   morsel(p,x,y,z+.41*height,r*1.15,k,1,.86,height/r,5)
  }else if(tomato){
   scrambled(p,rng,x,y,z+.011,1.144*r,k)
   scrambled(p,rng,x+.002,y-.004,z+.018,.685*r,k)
  }else glaze(p,x,y,z,2.15*r,1.732*r,height,k,rng,fat)
  toppings.push([x,y,z+(tomato?.028:height)])
 }
 if(!simple){
  for(let i=1;i<toppings.length;i+=2){
   const [x,y,z]=toppings[i]
   scatter(p,rng,x,y,z,.007,.006,3,['leaf','leek',tomato?'leek':'pepper'],.0027)
  }
  for(let i=0;i<5;i++)p.box(rng(-.061,.061),rng(-.03,.03),rng(.028,.033),rng(.009,.021),.004,.003,'leaf',rng(-2,2))
 }
}
function soyEgg(p,x,y,z,s=1){
 const r=.027*s
 p.lathe(x,y,z,[[0,r*.42],[.006*s,r*.79],[.014*s,r*.951],[.021*s,r]],'soyEgg',12,true,.866,1.17)
 p.post(x,y,z+.021*s,.0013*s,r*.924,'bun',12,.902*r)
 p.post(x,y-.003*s,z+.0223*s,.0017*s,r*.621,'yolk',12)
}
function sidePortion(p,id,rng,simple){
 if(id==='egg'){
  soyEgg(p,-.018,-.008,.002,.923)
  soyEgg(p,.019,.009,.004,.86)
  scatter(p,rng,.006,0,.037,.023,.025,4,['leek','leaf'],.0013)
 }else if(id==='corn'){
  p.lathe(0,0,.002,[[0,.032],[.02,.041],[.025,.032]],'pea',10)
  for(let i=0;i<(simple?12:39);i++){
   const a=i*2.323,r=.034*Math.sqrt(i/(simple?11:38)),x=r*cos(a)+rng(-.003,.003),y=r*sin(a)+rng(-.004,.003)
   const k=['kernels','pea','carrot','pea','kernels'][i%5]
   morsel(p,x,y,.038-.33*r,rng(.005,.0088),k,k==='pea'?1.32:1,.883,1.01,4)
  }
 }else if(id==='broccoli'){
  for(let j=0;j<6;j++){
   const x=(j%3-1)*.026,y=(j<3?-.016:.015),K=j%2?['leaf','pea']:['bun','rice']
   p.pipe([x*.36,y*.25,.003],[x,y,.028],.008,j%2?'stem':'bun',5,.016)
   morsel(p,x,y,.027,.016,K[0],1,.96,1,5)
   if(!simple)for(let i=0;i<4;i++)morsel(p,x+.009*cos(i*1.65),y+.009*sin(i*1.65),.038,.008,K[(i+j)%2],1,1,1,4)
  }
 }else{
  for(let j=0;j<(simple?5:11);j++){
   const a=j*2.418,X=.027*cos(a),Y=.024*sin(a),Z=.015+.0021*j
   p.pipe([-X*.93,-Y*.91,Z-.004],[X*.8,Y*.8,Z+.001],.0036,j%2?'stem':'leek',5,.006)
   morsel(p,X,Y,Z+.002,.013,['leaf','herb','pea'][j%3],1,.871,.66,5)
  }
 }
}
function seaRoll(p,x,y,z,k=0,simple=false){
 p.post(x,y,z,.039,.025,'seaweed',simple?8:13,.0253)
 p.post(x,y,z+.039,.0014,.022,'rice',simple?8:11)
 for(let i=0;i<4;i++){
  const a=k+i*pi/2
  p.box(x+cos(a)*.009,y+sin(a)*.009,z+.04,.012,.012,.0027,['carrot','pea','yolk','pork'][i],a-.73)
 }
}
function riceBall(p,x,y,z,rng,simple){
 const R=.038
 const shape=[]
 for(const [t,r] of [[-.079,.5],[-.067,.86],[-.043,1],[.041,1],[.071,.84],[.076,.746]]){
  const slice=[]
  for(let i=0;i<10;i++){
   const a=tau*i/10
   slice.push([x+R*r*cos(a),y+t,z+R-R*r*sin(a)])
  }
  shape.push(slice)
 }
 p.loft(shape,'grain')
 p.pipe([x,y-.021,z+R],[x,y+.021,z+R],R+.0015,'seaweed',10)
 const X=x,Y=y+.076,Z=z+R
 for(let i=0;i<4;i++){
  const a=i*pi/2
  p.pipe([X+.011*cos(a),Y,Z+.011*sin(a)],[X+.011*cos(a),Y+.002,Z+.011*sin(a)],.009,['pork','herb','batter','yolk'][i],6)
 }
 if(!simple)for(const s of [-1,1])scatter(p,rng,x,y+s*.042,z+.071,.019,.015,10,['rice','rice','grain','miso'],.0018)
}

function noodles(p,x,y,z,rng,simple){
 const h=bowl(p,x,y,z,.087,'tea',simple)
 p.post(x,y,h-.0002,.003,.073,'stock',14,.069)
 p.post(x,y,h+.002,.005,.057,'pasta',11,.053)
 for(let j=0;j<(simple?3:9);j++){
  const l=rng(0,2*pi),u=x+.022*cos(l),v=y+.023*sin(l)
  let last
  for(let i=0;i<=9;i++){
   const a=i*.713+l*.21,r=.03+.007*cos(i*1.24+l)
   const next=[u+r*cos(a),v+r*sin(a),h+.011+.0011*cos(i*3+l)]
   if(last)p.pipe(last,next,.0035,j%2?'rice':'bun',5,.0037,false)
   last=next
  }
 }
 for(let i=0;i<(simple?6:16);i++){
  const a=rng(-.12,pi),u=x+cos(a)*rng(.025,.057),v=y+sin(a)*rng(.026,.052)
  p.box(u,v,h+.009+.0006*i,.03,.007,.007,['fillet','leaf','pea','fillet','herb'][i%5],rng(-1,1))
 }
 soyEgg(p,x-.033,y-.023,h+.006,.794)
}
function cucumber(p,rng,simple){
 puddle(p,rng,.164,.092,'herb')
 for(let j=0;j<(simple?9:17);j++){
  const a=j*2.41,r=Math.sqrt(j/(simple?9:17))
  const x=.061*r*cos(a),y=.032*r*sin(a),z=.015+.013*(1-r),t=rng(0,tau)
  const dx=.02*cos(t),dy=.016*sin(t)
  p.pipe([x-dx,y-dy,z-.009],[x+dx,y+dy,z+.008],.012,'leaf',6,.013)
  p.pipe([x-dx,y-dy,z-.001],[x+dx,y+dy,z+.016],.009,j%2?'stem':'leek',6,.011)
  if(!simple){
   p.box(x+dx,y+dy,z+.022,.008,.007,.004,j%3?'pepper':'bun',a)
   if(j%2)p.box(x,y,z+.016,.018,.003,.003,'beet',t+.31)
  }
 }
}
export function drinkPart(p,key,simple=false,lift=false){
 if(!simple&&!lift)seatShadow(p,0,0,.071,.081)
 const x=0,y=0,rng=seed(362316)
 if(key==='soup'){
  const z=bowl(p,x,y,.012,.047,'stock',simple)
  for(let i=0;i<(simple?5:16);i++){
   const a=i*2.411,t=rng(.005,.031)
   p.box(x+t*cos(a),y+t*sin(a),z+.0001*i,.019,.006,.002,
    ['mustard','seaweed','bun','seaweed','leaf'][i%5],a)
  }
 }else if(key==='juice'){
  p.lathe(x,y,.016,[[0,.03],[.009,.035],[.111,.035],[.128,.028],[.137,.015],[.152,.014]],'bottle',12)
  p.post(x,y,.04,.061,.0359,'paper',12)
  p.post(x,y,.093,.005,.0362,'orange',12)
  p.post(x,y,.043,.003,.0361,'jade',12)
  if(!lift)p.post(x,y,.158,.016,.018,'orange',12)
  if(!simple){
   p.pipe([x,y-.034,.068],[x,y-.0377,.068],.017,'bottle',12)
   p.pipe([x,y-.036,.085],[x+.011,y-.036,.091],.0028,'leaf',6,.0038)
   for(let i=0;i<4;i++)p.post(x,y,.027+i*.009,.002,.0361,'bottle',12)
  }
 }else{
  carton(p,x,y,.011,key==='milkBox',simple)
 }
 return p
}

export function carton(p,x=0,y=0,z=0,milk=true,simple=false){
 const k=milk?'cyan':'jade',tone=milk?'paper':'sleeve'
 p.box(x,y,z,.061,.052,.102,tone)
 p.loft([ring(x,y,z+.101,.061,.052,.002,1),ring(x,y,z+.122,.061,.006,.002,1)],k)
 p.box(x,y,z+.12,.061,.005,.012,tone)
 p.box(x,y,z+.002,.0619,.0526,.017,k)
 p.box(x,y,z+.024,.0619,.0526,.003,k)
 for(const s of [-1,1]){
  const b=y+.026*s
  p.pipe([x,b,z+.068],[x,b+.0008*s,z+.068],.021,k,10)
  if(!simple){
   if(milk){
    const front=[x,b+.0012*s,z+.063]
    p.extrude(front,[-s*.014,0,0],[0,0,.014],[[0,1.32],[-.561,.338],[-.58,-.12],[-.39,-.394],[0,-.541],[.39,-.394],[.58,-.12],[.561,.338]],'paper')
   }else{
    for(const a of [-.008,.006])p.pipe([x+a,b+.0005*s,z+.064+a*.34],[x+a,b+.0014*s,z+.064+a*.34],.007,'mustard',8)
   }
   for(const u of [-1,1])p.box(x+.03*u,y,z+.059,.0017,.033,.003,k)
   p.box(x,b,z+.095,.045,.001,.003,k)
  }
 }
 if(!simple){
  p.pipe([x+.022,y+.009,z+.107],[x+.022,y+.019,z+.171],.0031,'red',6)
  p.pipe([x+.022,y+.019,z+.171],[x+.017,y-.004,z+.178],.0031,'red',6)
  p.pipe([x+.022,y+.009,z+.113],[x+.022,y+.019,z+.155],.0033,'paper',6)
 }
 return p
}
export function mainPart(p,id,simple=false){
 const rng=seed(12789)
 const [X,Y]=wells[0],Z=.011
 const [U,V]=wells[1]
 if(!simple){seatShadow(p,X,Y,.213,.122,true);seatShadow(p,U,V,.168,.099,true)}
 const rice=blank()
 if(id==='noodle'){
  noodles(rice,0,0,0,rng,simple)
  stamp(p,rice,X,Y,Z+.003,0,.81)
 }else if(id==='bun'){
  rice.lathe(0,0,0,[[0,.075],[.008,.087],[.034,.088],[.034,.083],[.015,.082]],'bamboo',14)
  for(let i=0;i<4;i++)dumpling(rice,(i%2?-.034:.034),(i<2?-.035:.035),.015,.033,'bun',simple?6:14)
  stamp(p,rice,X,Y,Z+.002,0,.78)
 }else if(id==='roll'){
  for(let j=-1;j<=1;j+=2)for(let i=-1.5;i<=1.5;i++)seaRoll(p,X+i*.052,Y+j*.029,Z,.57*i+.47*j,simple)
 }else if(id==='onigiri'){
  riceBall(rice,0,0,0,rng,simple)
  for(let i=0;i<2;i++)stamp(p,rice,X-.012+i*.024,Y-.028+i*.056,Z,pi/2,.799)
 }else{
  steamedRice(rice,0,0,0,rng,simple)
  stamp(p,rice,X,Y,Z,-.054,1.148,.704,1)
 }
 const main=blank()
 if(['bun','roll','onigiri','noodle'].includes(id))cucumber(main,rng,simple)
 else mainPortion(main,id,rng,simple)
 stamp(p,main,U,V,Z,0,.914,.902,.996)
 if(id==='stew')stamp(p,main,X-.014,Y+.002,Z+.055,.019,.807,.693,.612)
 return p
}
export function sidePart(p,id,simple=false){
 const dish=blank(),[x,y]=wells[2]
 if(!simple)seatShadow(p,x,y,.145,.099)
 sidePortion(dish,id,seed(30817),simple)
 return stamp(p,dish,x,y,.011,0,1.498,1.139,1.091)
}
export function trayPart(p,slot,key,simple=false){
 if(slot===-2)return stamp(p,chopsticks(blank(),simple),wells[4][0],.005,.017,pi/2)
 if(slot===-3)return lunchTray(p,!!key,simple,false)
 if(slot<0)return lunchTray(p,!!key,simple)
 if(slot===0)return mainPart(p,mainKeys[key],simple)
 if(slot===1)return sidePart(p,sideKeys[key],simple)
 return stamp(p,drinkPart(blank(),drinkKeys[key],simple),wells[3][0],wells[3][1])
}
export function plated(p,code,simple=false,bites=0){
 trayPart(p,-1,steelTray(code),simple)
 recipe(code).forEach((k,i)=>{if(!(bites&(1<<i)))trayPart(p,i,k,simple)})
 return p
}

export function cookPan(p,id){
 const rng=seed(59219)
 if(id==='bun'){
  for(const x of [-.142,0,.142]){
   p.lathe(x,0,0,[[0,.065],[.027,.069],[.055,.073],[.055,.066],[.033,.063]],'bamboo',11,true,1,2.124)
   for(const y of [-.084,0,.084])dumpling(p,x,y,.038,.052,'bun',12)
  }
 }else if(id==='onigiri'){
  for(const x of [-.172,-.087,0,.087,.172])for(const y of [-.084,.084])riceBall(p,x,y,.016,rng,true)
  for(let i=0;i<3;i++)riceBall(p,-.082+i*.081,.029,.083,rng,true)
 }else if(id==='roll'){
  for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
   seaRoll(p,i*.061+rng(-.003,.003),j*.065,.012,rng(0,2),true)
  }
 }else if(id==='soy'){
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)carton(p,.084*i,.093*j,.004,i%2===0,true)
 }else if(id==='soup'){
  const z=.047
  p.soft(0,0,.002,.447,.342,z,.032,'stock')
  for(let i=0;i<89;i++){
   const x=rng(-.191,.191),y=rng(-.147,.147)
   p.box(x,y,z+rng(.0006,.0044),rng(.011,.059),rng(.006,.015),rng(.003,.009),['seaweed','leaf','mustard','seaweed','rice'][i%5],rng(-3,3))
  }
 }else if(id==='noodle'){
  for(const x of [-.101,.101])for(const y of [-.086,.086])noodles(p,x,y,.002,rng,true)
 }else if(sideKeys.includes(id)){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const portion=blank()
   sidePortion(portion,id,rng,true)
   stamp(p,portion,i*.143,j*.106,.006,rng(-.31,.31),1.666,1.22,1.611)
  }
 }else{
  for(let j=0;j<2;j++){
   const portion=blank()
   mainPortion(portion,id,rng,false)
   stamp(p,portion,0,(j-.5)*.157,.013,rng(-.074,.074),2.22,1.347,1.688)
  }
 }
 return p
}

// Shared by distant and close eating poses. The small bite is independent
// of the food wells and should disappear at the lips, not when lifted.
export function mouthful(p,slot,choice){
 const key=(slot?sideKeys:mainKeys)[choice]
 const rng=seed(73837+choice)
 if(key==='egg')soyEgg(p,0,0,-.009,.56)
 else if(key==='roll')seaRoll(p,0,0,-.019,1,true)
 else if(key==='bun')dumpling(p,0,0,-.014,.021)
 else if(key==='noodle'){
  for(let j=0;j<4;j++){
   let a=[j*.006-.01,0,.004]
   for(let i=1;i<=6;i++){
    const b=[a[0]+.0027*sin(i+j),a[1]+.0026*cos(1.63*i),.004-i*.012-j*.001]
    p.pipe(a,b,.0022,j%2?'pasta':'bun',5,.0021,false)
    a=b
   }
  }
 }else if(key==='onigiri'){
  morsel(p,0,0,0,.017,'grain',1,.93,1.08)
  p.box(0,0,.005,.013,.029,.006,'seaweed')
 }else if(key==='greens'||key==='corn'||key==='broccoli'){
  const k=key==='corn'?'kernels':'leaf'
  p.pipe([.002,-.003,-.014],[.003,0,.003],.005,'stem',5,.009)
  for(let i=0;i<5;i++)morsel(p,rng(-.009,.009),rng(-.006,.009),.004,rng(.006,.012),i%2?k:'pea')
 }else{
  const k=key==='tomato'?'yolk':key==='cutlet'?'batter':'barbecue'
  glaze(p,0,0,-.011,.031,.024,.023,k,rng,key==='pork')
  scatter(p,rng,.002,.004,.012,.005,.004,4,['leek','pepper'],.0018)
 }
 return p
}
